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

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const apiKey = Deno.env.get("RESEND_API_KEY") || "";
    if (!url || !serviceKey || !apiKey) {
      return json({ error: "Email service is not configured." }, 503);
    }

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid or expired." }, 401);

    const body = await req.json();
    const kind = String(body.kind || "");
    const to = String(body.to || "").trim();
    const subject = String(body.subject || "").trim();
    const html = String(body.html || "");
    const textBody = body.text == null ? undefined : String(body.text);

    if (!["system", "staff_invite"].includes(kind)) {
      return json({ error: "Unsupported email type. Use Supabase Auth for verification codes." }, 400);
    }
    if (!emailPattern.test(to) || to.length > 320 || !subject || subject.length > 200 || !html || html.length > 100_000) {
      return json({ error: "Email recipient or content is invalid." }, 400);
    }
    if (textBody && textBody.length > 100_000) return json({ error: "Email text is too long." }, 400);

    if (kind === "staff_invite") {\n      const inviteUrl = String(body.inviteUrl || "");\n      const origin = req.headers.get("origin") || "";\n      let parsedInvite: URL;\n      try { parsedInvite = new URL(inviteUrl); } catch { return json({ error: "Invitation URL is invalid." }, 400); }\n      if (parsedInvite.protocol !== "https:" || !origin || parsedInvite.origin !== origin) {\n        return json({ error: "Invitation links must point to this secure Grobaltech application." }, 400);\n      }\n    }\n\n    if (kind === "system") {
      const { data: platformAdmin } = await admin.from("platform_admins")
        .select("role,active").eq("user_id", authData.user.id).maybeSingle();
      if (platformAdmin?.active !== true || platformAdmin.role !== "super_admin") {
        return json({ error: "Only an active Grobaltech super administrator can send system emails." }, 403);
      }
    } else {
      const tenantId = String(body.tenantId || "");
      if (!tenantId) return json({ error: "Business Suite workspace is required." }, 400);

      const { data: tenant } = await admin.from("grobaltech_tenants")
        .select("id,feature_key").eq("id", tenantId).maybeSingle();
      if (!tenant || tenant.feature_key !== "business_suite") {
        return json({ error: "The Business Suite workspace is not active." }, 403);
      }

      const { data: membership } = await admin.from("business_suite_members")
        .select("role,active").eq("tenant_id", tenantId)
        .eq("user_id", authData.user.id).maybeSingle();
      const { data: ownedTenant } = await admin.from("grobaltech_tenants")
        .select("id").eq("id", tenantId).eq("owner_user_id", authData.user.id).maybeSingle();

      const allowedRoles = ["owner", "admin", "manager"];
      const hasMembership = membership?.active === true && allowedRoles.includes(membership.role || "");
      if (!ownedTenant && !hasMembership) {
        return json({ error: "You are not authorized to invite members to this workspace." }, 403);
      }
    }

    const fromEmail = Deno.env.get("SYSTEM_EMAIL_FROM") || "noreply@grobaltechtechnologies.com";
    const fromName = Deno.env.get("SYSTEM_EMAIL_NAME") || "Grobaltech Technologies";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        subject,
        html,
        ...(textBody ? { text: textBody } : {}),
      }),
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.id) {
      return json({ error: result.message || `Email provider returned ${response.status}.` }, 502);
    }
    return json({ success: true, messageId: result.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to send email.";
    return json({ error: message }, 400);
  }
});
