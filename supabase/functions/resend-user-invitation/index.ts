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
    const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
    if (!url || !serviceKey || !publicKey) {
      return json({ error: "Supabase function environment is incomplete." }, 500);
    }

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid or expired." }, 401);

    const body = await req.json();
    const schoolId = String(body.school_id || "");
    const userId = String(body.user_id || "");
    if (!schoolId || !userId) return json({ error: "Choose a school and a user account." }, 400);

    const { data: platformAdmin } = await admin.from("platform_admins")
      .select("role,active").eq("user_id", authData.user.id).maybeSingle();
    const isSuperAdmin = platformAdmin?.active === true && platformAdmin.role === "super_admin";

    if (!isSuperAdmin) {
      const { data: actorMembership } = await admin.from("school_members")
        .select("role").eq("school_id", schoolId).eq("user_id", authData.user.id)
        .eq("active", true).maybeSingle();
      if (!["owner", "school_director", "admin", "headteacher"].includes(actorMembership?.role || "")) {
        return json({ error: "Only an authorized school administrator can resend account invitations." }, 403);
      }
    }

    const { data: targetMembership } = await admin.from("school_members")
      .select("user_id").eq("school_id", schoolId).eq("user_id", userId).maybeSingle();
    if (!targetMembership) return json({ error: "This user is not a member of the selected school." }, 404);

    const { data: targetResult, error: targetError } = await admin.auth.admin.getUserById(userId);
    if (targetError || !targetResult.user) return json({ error: "The user account could not be found." }, 404);
    const target = targetResult.user;
    if (target.email_confirmed_at) return json({ error: "This email address is already verified." }, 409);
    if (!target.email) return json({ error: "This account has no email address to verify." }, 400);

    const publicClient = createClient(url, publicKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const origin = req.headers.get("origin") || "https://grobaltech-technologies.grobaltechtechnologies.workers.dev";
    const { error: resendError } = await publicClient.auth.resend({
      type: "signup",
      email: target.email,
      options: { emailRedirectTo: new URL("/auth/complete", origin).toString() },
    });
    if (resendError) throw resendError;

    return json({
      success: true,
      email: target.email,
      message: "A fresh verification email has been requested. The user can open it to verify their email and set their password.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to resend the verification email.";
    return json({ error: message }, 400);
  }
});
