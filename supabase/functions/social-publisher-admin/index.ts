import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply({ error: "Server configuration is incomplete." }, 503);

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return reply({ error: "Sign in required." }, 401);

  const caller = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: authData, error: authError } = await caller.auth.getUser(token);
  if (authError || !authData.user) return reply({ error: "Your session is invalid or expired." }, 401);

  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: platformRole, error: roleError } = await admin.from("platform_admins")
    .select("role,active").eq("user_id", authData.user.id).maybeSingle();
  if (roleError || !platformRole?.active || platformRole.role !== "super_admin") {
    return reply({ error: "Only the Grobaltech Super Administrator can perform this action." }, 403);
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid request body." }, 400); }

  if (body.action === "review") {
    const id = String(body.application_id || "");
    const status = String(body.status || "");
    const notes = String(body.review_notes || "").trim();
    if (!id || !["reviewing", "approved", "rejected", "more_info"].includes(status)) return reply({ error: "Choose a valid application status." }, 400);
    const { data, error } = await admin.from("social_applications").update({
      status, review_notes: notes || null, reviewed_by: authData.user.id, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString()
    }).eq("id", id).select("id,status").single();
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true, application: data });
  }

  if (body.action === "provision") {
    const applicationId = String(body.application_id || "");
    const planId = String(body.plan_id || "");
    const paid = body.payment_confirmed === true;
    const testAccess = body.test_access === true;
    if (!applicationId || !planId) return reply({ error: "Application and subscription plan are required." }, 400);

    const { data: application, error: appError } = await admin.from("social_applications")
      .select("*").eq("id", applicationId).single();
    if (appError || !application) return reply({ error: "Application could not be found." }, 404);
    if (application.status !== "approved") return reply({ error: "Approve the application before provisioning its workspace." }, 409);

    const { data: plan, error: planError } = await admin.from("social_subscription_plans")
      .select("id,name,duration_days,active").eq("id", planId).single();
    if (planError || !plan || !plan.active) return reply({ error: "Select an active plan." }, 400);

    const { data: existingUsers, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersError) return reply({ error: "Unable to check the invitation account." }, 500);
    let user = existingUsers.users.find((item) => item.email?.toLowerCase() === String(application.email).toLowerCase());
    let invitationSent = false;
    if (!user) {
      const origin = Deno.env.get("APP_ORIGIN") || "https://grobaltech-technologies.grobaltechtechnologies.workers.dev";
      const { data: invite, error: inviteError } = await admin.auth.admin.inviteUserByEmail(application.email, {
        data: { full_name: application.contact_name, organisation_name: application.organisation_name, social_publisher_invite: true },
        redirectTo: `${origin}/auth/complete`,
      });
      if (inviteError || !invite.user) return reply({ error: inviteError?.message || "Invitation could not be created." }, 400);
      user = invite.user;
      invitationSent = true;
    }

    const slugBase = String(application.organisation_name).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 38) || "workspace";
    const slug = `${slugBase}-${crypto.randomUUID().slice(0, 6)}`;
    const { data: workspace, error: workspaceError } = await admin.from("social_workspaces").insert({
      name: application.organisation_name, slug, application_id: application.id, status: "active", created_by: authData.user.id,
    }).select("id,name,slug").single();
    if (workspaceError || !workspace) return reply({ error: workspaceError?.message || "Workspace creation failed." }, 400);

    await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { ...(user.user_metadata || {}), social_publisher_workspace: workspace.id },
    });

    const { error: memberError } = await admin.from("social_workspace_members").insert({
      workspace_id: workspace.id, user_id: user.id, role: "owner", active: true,
    });
    if (memberError) {
      await admin.from("social_workspaces").delete().eq("id", workspace.id);
      return reply({ error: memberError.message }, 400);
    }

    const starts = new Date();
    const ends = new Date(starts.getTime() + Number(plan.duration_days) * 86400000);
    const subscriptionStatus = testAccess || paid ? "active" : "pending_payment";
    const { error: subscriptionError } = await admin.from("social_subscriptions").insert({
      workspace_id: workspace.id, plan_id: plan.id, status: subscriptionStatus,
      starts_at: subscriptionStatus === "active" ? starts.toISOString() : null,
      ends_at: subscriptionStatus === "active" ? ends.toISOString() : null,
      payment_confirmed_at: paid ? starts.toISOString() : null,
      confirmed_by: paid || testAccess ? authData.user.id : null,
      payment_reference: testAccess ? "GROBALTECH-INTERNAL-TEST" : null,
    });
    if (subscriptionError) {
      await admin.from("social_workspaces").delete().eq("id", workspace.id);
      return reply({ error: subscriptionError.message }, 400);
    }

    await admin.from("social_applications").update({
      status: "approved", reviewed_by: authData.user.id, reviewed_at: starts.toISOString(), updated_at: starts.toISOString(),
    }).eq("id", application.id);

    await admin.from("social_audit_logs").insert({
      actor_user_id: authData.user.id, workspace_id: workspace.id, action: "workspace_provisioned",
      entity_type: "social_workspace", entity_id: workspace.id,
      details: { application_id: application.id, plan_id: plan.id, test_access: testAccess, payment_confirmed: paid, invitation_sent: invitationSent },
    });

    return reply({ ok: true, workspace, subscription_status: subscriptionStatus, invitation_sent: invitationSent, account_email: application.email });
  }

  return reply({ error: "Unknown action." }, 400);
});
