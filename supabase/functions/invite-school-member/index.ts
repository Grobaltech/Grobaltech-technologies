import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
    if (!url || !serviceKey || !anonKey) return json({ error: "Supabase function environment is incomplete." }, 500);

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid or expired." }, 401);
    const actorId = authData.user.id;

    const body = await req.json();
    const schoolId = String(body.school_id || "");
    const email = String(body.email || "").trim().toLowerCase();
    const role = String(body.role || "");
    const allowedRoles = [
      "school_director", "headteacher", "deputy_headteacher", "director_of_studies",
      "assistant_director_of_studies", "bursar", "assistant_bursar", "secretary",
      "assistant_secretary", "class_teacher", "subject_teacher", "general_teacher",
      "registrar", "teacher", "catering", "sports", "staff",
    ];
    if (!schoolId || !/^\S+@\S+\.\S+$/.test(email) || !allowedRoles.includes(role)) {
      return json({ error: "Provide a valid school, email address and school role." }, 400);
    }

    const { data: platformAdmin } = await admin.from("platform_admins")
      .select("role,active").eq("user_id", actorId).maybeSingle();
    const isSuperAdmin = platformAdmin?.active === true && platformAdmin.role === "super_admin";
    let actorRole = "";
    if (!isSuperAdmin) {
      const { data: membership } = await admin.from("school_members")
        .select("role").eq("school_id", schoolId).eq("user_id", actorId).eq("active", true).maybeSingle();
      actorRole = membership?.role || "";
      if (!["owner", "school_director", "admin", "headteacher"].includes(actorRole)) {
        return json({ error: "Only the School Director or Headteacher can invite staff to this school." }, 403);
      }
      if (role === "school_director" || role === "owner" || role === "admin") {
        return json({ error: "Only Grobaltech Super Administrator can appoint a School Director." }, 403);
      }
      if (["admin", "headteacher"].includes(actorRole) &&
          ["headteacher", "deputy_headteacher"].includes(role)) {
        return json({ error: "Only the School Director or Grobaltech Super Administrator can appoint senior school leaders." }, 403);
      }
    }

    const { data: school, error: schoolError } = await admin.from("schools")
      .select("id,name").eq("id", schoolId).is("deleted_at", null).maybeSingle();
    if (schoolError || !school) return json({ error: "School tenant not found." }, 404);

    let targetUser: { id: string; email?: string } | null = null;
    let invited = false;
    for (let page = 1; page <= 10 && !targetUser; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      const found = data.users.find(user => user.email?.toLowerCase() === email);
      if (found) targetUser = { id: found.id, email: found.email };
      if (data.users.length < 1000) break;
    }

    if (!targetUser) {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo: new URL("/auth/complete", req.headers.get("origin") || url).toString(),
        data: { invited_for_school: school.name },
      });
      if (error) throw error;
      if (!data.user) return json({ error: "The invitation could not create a user account." }, 500);
      targetUser = { id: data.user.id, email: data.user.email };
      invited = true;
    }

    if (targetUser.id === actorId) return json({ error: "You cannot change your own school role." }, 400);

    const { error: membershipError } = await admin.from("school_members").upsert({
      school_id: schoolId, user_id: targetUser.id, role, active: true,
    }, { onConflict: "school_id,user_id" });
    if (membershipError) throw membershipError;

    return json({
      success: true, invited, email, role, school: school.name,
      message: invited
        ? "Invitation sent. The staff member can use the email link to finish setting up their account."
        : "Existing account assigned to the selected school role.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to invite or assign this staff member.";
    return json({ error: message }, 400);
  }
});
