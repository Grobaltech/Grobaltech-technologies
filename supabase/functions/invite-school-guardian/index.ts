import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
    if (!url || !serviceKey || !publicKey) {
      return json({ error: "Supabase function environment is incomplete." }, 500);
    }

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid or expired." }, 401);

    const body = await req.json();
    const schoolId = String(body.school_id || "");
    const guardianId = String(body.guardian_id || "");
    if (!schoolId || !guardianId) return json({ error: "Choose a parent record first." }, 400);

    const actorId = authData.user.id;
    const { data: platformAdmin } = await admin.from("platform_admins")
      .select("role,active").eq("user_id", actorId).maybeSingle();
    const isSuperAdmin = platformAdmin?.active === true && platformAdmin.role === "super_admin";

    if (!isSuperAdmin) {
      const { data: membership, error: membershipError } = await admin.from("school_members")
        .select("role").eq("school_id", schoolId).eq("user_id", actorId).eq("active", true).maybeSingle();
      if (membershipError) throw membershipError;
      if (!["owner", "school_director", "admin", "headteacher"].includes(membership?.role || "")) {
        return json({ error: "Only the School Director, Headteacher or Grobaltech Super Administrator can invite parent accounts." }, 403);
      }
    }

    const { data: school, error: schoolError } = await admin.from("schools")
      .select("id,name").eq("id", schoolId).is("deleted_at", null).maybeSingle();
    if (schoolError || !school) return json({ error: "School tenant not found." }, 404);

    const { data: guardian, error: guardianError } = await admin.from("guardians")
      .select("id,school_id,person_id,auth_user_id")
      .eq("id", guardianId).eq("school_id", schoolId).maybeSingle();
    if (guardianError || !guardian) return json({ error: "The parent record was not found in this school." }, 404);

    const { count: childCount, error: linksError } = await admin.from("student_guardians")
      .select("student_id", { count: "exact", head: true })
      .eq("school_id", schoolId).eq("guardian_id", guardianId);
    if (linksError) throw linksError;
    if (!childCount) return json({ error: "This parent is not linked to a learner yet." }, 409);

    const { data: person, error: personError } = await admin.from("persons")
      .select("first_name,last_name,email")
      .eq("id", guardian.person_id).eq("school_id", schoolId).is("deleted_at", null).maybeSingle();
    if (personError || !person) return json({ error: "The parent contact record could not be verified." }, 404);

    const email = String(person.email || "").trim().toLowerCase();
    const generatedSchoolAlias = email.endsWith("@dotcomprimary.com") || email.endsWith("@dotcomsecondary.com");
    if (!/^\S+@\S+\.\S+$/.test(email) || email.endsWith("@example.invalid") || generatedSchoolAlias) {
      return json({ error: "Replace the generated school email with the parent's real, accessible email address before sending a login invitation." }, 400);
    }

    if (guardian.auth_user_id) {
      const { data: linkedUser, error: linkedUserError } = await admin.auth.admin.getUserById(guardian.auth_user_id);
      if (linkedUserError || !linkedUser.user || linkedUser.user.email?.toLowerCase() !== email) {
        return json({ error: "This parent is linked to a different account. Contact Grobaltech support before changing it." }, 409);
      }
      if (linkedUser.user.email_confirmed_at) {
        return json({ success: true, invited: false, linked: true, email, message: "This parent already has a verified login account." });
      }
      const publicClient = createClient(url, publicKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const origin = req.headers.get("origin") || "https://grobaltech-technologies.grobaltechtechnologies.workers.dev";
      const { error: resendError } = await publicClient.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: new URL("/auth/complete", origin).toString() },
      });
      if (resendError) throw resendError;
      return json({ success: true, invited: true, linked: true, email, message: "A fresh parent account activation email has been sent." });
    }

    let targetUser: { id: string; email?: string; email_confirmed_at?: string | null } | null = null;
    for (let page = 1; page <= 10 && !targetUser; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      const found = data.users.find(user => user.email?.toLowerCase() === email);
      if (found) targetUser = { id: found.id, email: found.email, email_confirmed_at: found.email_confirmed_at };
      if (data.users.length < 1000) break;
    }

    let invited = false;
    if (!targetUser) {
      const origin = req.headers.get("origin") || "https://grobaltech-technologies.grobaltechtechnologies.workers.dev";
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo: new URL("/auth/complete", origin).toString(),
        data: { account_type: "parent", school_id: schoolId, school_name: school.name },
      });
      if (error) throw error;
      if (!data.user) return json({ error: "The parent invitation could not create an account." }, 500);
      targetUser = { id: data.user.id, email: data.user.email, email_confirmed_at: data.user.email_confirmed_at };
      invited = true;
    } else if (!targetUser.email_confirmed_at) {
      const publicClient = createClient(url, publicKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error } = await publicClient.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: new URL("/auth/complete", req.headers.get("origin") || "https://grobaltech-technologies.grobaltechtechnologies.workers.dev").toString() },
      });
      if (error) throw error;
      invited = true;
    }

    const { data: linked, error: updateError } = await admin.from("guardians")
      .update({ auth_user_id: targetUser.id })
      .eq("id", guardianId).eq("school_id", schoolId).is("auth_user_id", null)
      .select("id").maybeSingle();
    if (updateError) throw updateError;
    if (!linked) return json({ error: "The parent account changed while the invitation was being prepared. Refresh and try again." }, 409);

    return json({
      success: true,
      invited,
      linked: true,
      email,
      message: invited
        ? "Parent login invitation sent. The parent can open the email, set a password and sign in to the Parent Portal."
        : "The existing verified account has been linked to this parent record. The parent can sign in with that email and password.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to prepare the parent login account.";
    return json({ error: message }, 400);
  }
});
