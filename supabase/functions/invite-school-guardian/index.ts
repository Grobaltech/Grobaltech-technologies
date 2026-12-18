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
    const url = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!url || !serviceKey) return json({ error: "Supabase function environment is incomplete." }, 500);

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid or expired." }, 401);

    const body = await req.json();
    const schoolId = String(body.school_id || "");
    const guardianId = String(body.guardian_id || "");
    const password = String(body.password || "");
    if (!schoolId || !guardianId) return json({ error: "Choose a parent record first." }, 400);
    if (password.length < 8 || password.length > 72) return json({ error: "Use a password between 8 and 72 characters." }, 400);

    const actorId = authData.user.id;
    const { data: platformAdmin } = await admin.from("platform_admins")
      .select("role,active").eq("user_id", actorId).maybeSingle();
    const isSuperAdmin = platformAdmin?.active === true && platformAdmin.role === "super_admin";

    if (!isSuperAdmin) {
      const { data: membership, error: membershipError } = await admin.from("school_members")
        .select("role").eq("school_id", schoolId).eq("user_id", actorId).eq("active", true).maybeSingle();
      if (membershipError) throw membershipError;
      if (!["owner", "school_director", "admin", "headteacher"].includes(membership?.role || "")) {
        return json({ error: "Only the School Director, Headteacher or Grobaltech Super Administrator can create parent login accounts." }, 403);
      }
    }

    const { data: school, error: schoolError } = await admin.from("schools")
      .select("id,name").eq("id", schoolId).is("deleted_at", null).maybeSingle();
    if (schoolError || !school) return json({ error: "School tenant not found." }, 404);

    // Resolve the guardian by its primary key first, then enforce the tenant boundary.
    // This distinguishes a stale/wrong school context from an invalid guardian ID.
    const { data: guardian, error: guardianError } = await admin.from("guardians")
      .select("id,school_id,person_id,auth_user_id")
      .eq("id", guardianId).maybeSingle();
    if (guardianError) throw guardianError;
    if (!guardian) return json({ error: "The selected parent ID does not match any guardian record. Refresh the learner profile and select the parent again.", stage: "guardian_id_lookup" }, 404);
    if (guardian.school_id !== schoolId) {
      const { data: actualSchool } = await admin.from("schools").select("name").eq("id", guardian.school_id).maybeSingle();
      return json({ error: "This parent belongs to a different school (" + (actualSchool?.name || "another school") + "). The school context on this page is incorrect. Refresh the page and reopen the learner under the correct school.", stage: "school_context_mismatch" }, 409);
    }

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
    if (!/^\S+@\S+\.\S+$/.test(email) || email.endsWith("@example.invalid")) {
      return json({ error: "This parent record needs a valid login email/username before an account can be created." }, 400);
    }

    let userId = guardian.auth_user_id as string | null;
    let created = false;

    if (userId) {
      const { data: linkedUser, error: linkedError } = await admin.auth.admin.getUserById(userId);
      if (linkedError || !linkedUser.user || linkedUser.user.email?.toLowerCase() !== email) {
        return json({ error: "This parent is linked to a different account. Contact Grobaltech support before changing it." }, 409);
      }
      const { error: passwordError } = await admin.auth.admin.updateUserById(userId, {
        password, email_confirm: true,
        user_metadata: { ...(linkedUser.user.user_metadata || {}), account_type: "parent", school_id: schoolId, school_name: school.name },
      });
      if (passwordError) throw passwordError;
    } else {
      let existing: { id: string; user_metadata?: Record<string, unknown> } | null = null;
      for (let page = 1; page <= 10 && !existing; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) throw error;
        const found = data.users.find(user => user.email?.toLowerCase() === email);
        if (found) existing = { id: found.id, user_metadata: found.user_metadata || {} };
        if (data.users.length < 1000) break;
      }
      if (existing) {
        const metadata = existing.user_metadata || {};
        if (metadata.account_type !== "parent" || metadata.school_id !== schoolId) {
          return json({ error: "This email already belongs to another account. It has not been linked or changed." }, 409);
        }
        userId = existing.id;
        const { error: passwordError } = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true });
        if (passwordError) throw passwordError;
      } else {
        const { data, error } = await admin.auth.admin.createUser({
          email, password, email_confirm: true,
          user_metadata: { account_type: "parent", school_id: schoolId, school_name: school.name, full_name: [person.first_name, person.last_name].filter(Boolean).join(" ") },
        });
        if (error) throw error;
        if (!data.user) return json({ error: "Supabase did not return the created parent account." }, 500);
        userId = data.user.id;
        created = true;
      }
      const { data: linked, error: linkError } = await admin.from("guardians")
        .update({ auth_user_id: userId })
        .eq("id", guardianId).eq("school_id", schoolId).is("auth_user_id", null)
        .select("id").maybeSingle();
      if (linkError) throw linkError;
      if (!linked) {
        if (created && userId) await admin.auth.admin.deleteUser(userId);
        return json({ error: "The parent record changed while the account was being created. Refresh and try again." }, 409);
      }
    }

    return json({
      success: true, created, linked: true, email,
      message: created
        ? "Parent login account created and linked. The parent can now sign in with this email and the password you assigned."
        : "Parent login account is ready. The password has been set and the account remains linked to this parent record.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create the parent login account.";
    return json({ error: message }, 400);
  }
});
