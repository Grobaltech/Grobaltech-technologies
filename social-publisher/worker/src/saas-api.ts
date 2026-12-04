import {
  createSession, getIdentity, hashPassword, hasPlatformRole, readCookie,
  revokeSession, sessionCookie, expiredSessionCookie, verifyPassword,
  writePlatformAudit, type SecurityEnv, type Identity
} from "./security";

interface SaasEnv extends SecurityEnv {
  APP_BASE_URL: string;
  PLATFORM_BOOTSTRAP_KEY?: string;
}

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });

function sameOrigin(request: Request, env: SaasEnv): boolean {
  const origin = request.headers.get("Origin");
  try { return !!origin && origin === new URL(env.APP_BASE_URL).origin; }
  catch { return false; }
}

function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

async function bodyJson<T>(request: Request): Promise<T | null> {
  const length = Number(request.headers.get("content-length") || "0");
  if (length > 32_000) return null;
  try { return await request.json() as T; } catch { return null; }
}

function canReviewApplications(identity: Identity): boolean {
  return hasPlatformRole(identity, ["super_admin", "support_admin"]);
}

async function requirePlatform(request: Request, env: SaasEnv, roles: ("super_admin" | "support_admin" | "billing_admin")[]) {
  const identity = await getIdentity(request, env);
  if (!identity || !hasPlatformRole(identity, roles)) return null;
  return identity;
}

export async function handleSaasApi(request: Request, env: SaasEnv): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path === "/api/saas/health" && method === "GET") {
    return json({ ok: true, service: "Grobaltech Social Publisher", mode: "approval-based-saas", providers: ["facebook"] });
  }

  if (path === "/api/saas/applications" && method === "POST") {
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const body = await bodyJson<{
      applicant_name?: string; business_name?: string; email?: string; phone?: string;
      country?: string; website_url?: string; intended_use?: string;
    }>(request);
    if (!body) return json({ error: "Invalid or oversized request." }, 400);
    const applicantName = typeof body.applicant_name === "string" ? body.applicant_name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const businessName = typeof body.business_name === "string" ? body.business_name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const country = typeof body.country === "string" ? body.country.trim() : "";
    const intendedUse = typeof body.intended_use === "string" ? body.intended_use.trim() : "";
    const websiteInput = typeof body.website_url === "string" ? body.website_url.trim() : "";
    if ((body.business_name !== undefined && typeof body.business_name !== "string") ||
        (body.phone !== undefined && typeof body.phone !== "string") ||
        (body.country !== undefined && typeof body.country !== "string") ||
        (body.intended_use !== undefined && typeof body.intended_use !== "string") ||
        (body.website_url !== undefined && typeof body.website_url !== "string")) {
      return json({ error: "Application fields must be submitted as text." }, 400);
    }
    if (applicantName.length < 2 || applicantName.length > 120 || !validEmail(email)) {
      return json({ error: "Enter your name and a valid email address." }, 400);
    }
    if (businessName.length > 160 || phone.length > 40 ||
        country.length > 100 || intendedUse.length > 2000) {
      return json({ error: "One or more fields exceed the allowed length." }, 400);
    }
    let website: string | null = null;
    if (websiteInput) {
      try {
        const parsed = new URL(websiteInput);
        if (parsed.protocol !== "https:") throw new Error("https required");
        website = parsed.toString();
      } catch {
        return json({ error: "Website address must be a valid HTTPS URL." }, 400);
      }
    }
    const duplicate = await env.DB.prepare(`
      SELECT id FROM customer_applications
      WHERE email=? COLLATE NOCASE AND status IN ('pending','under_review','more_information','approved')
      ORDER BY created_at DESC LIMIT 1
    `).bind(email).first<{ id: string }>();
    if (duplicate) return json({ ok: true, message: "An application for this email is already in progress." }, 200);
    const id = crypto.randomUUID();
    await env.DB.prepare(`
      INSERT INTO customer_applications
        (id,applicant_name,business_name,email,phone,country,website_url,intended_use)
      VALUES (?,?,?,?,?,?,?,?)
    `).bind(
      id, applicantName, businessName || null, email, phone || null,
      country || null, website, intendedUse || null
    ).run();
    return json({ ok: true, application_id: id, message: "Your application has been submitted for Grobaltech review." }, 201);
  }

  if (path === "/api/saas/bootstrap" && method === "POST") {
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    if (!env.PLATFORM_BOOTSTRAP_KEY) return json({ error: "Platform bootstrap is not configured." }, 503);
    const supplied = request.headers.get("x-platform-bootstrap-key") || "";
    const expectedHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(env.PLATFORM_BOOTSTRAP_KEY));
    const suppliedHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(supplied));
    const expected = new Uint8Array(expectedHash), actual = new Uint8Array(suppliedHash);
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++) mismatch |= expected[i] ^ actual[i];
    if (mismatch !== 0 || !supplied) return json({ error: "Invalid bootstrap credential." }, 403);
    const existing = await env.DB.prepare("SELECT COUNT(*) AS count FROM platform_roles WHERE role='super_admin'")
      .first<{ count: number }>();
    if ((existing?.count || 0) > 0) return json({ error: "Platform bootstrap has already been completed." }, 409);
    const body = await bodyJson<{ email?: string; full_name?: string; password?: string }>(request);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName = typeof body?.full_name === "string" ? body.full_name.trim() : "";
    if (!body || !validEmail(email) || fullName.length < 2 || fullName.length > 120 ||
        typeof body.password !== "string" || body.password.length < 12) {
      return json({ error: "Provide a valid name, email and password of at least 12 characters." }, 400);
    }
    const userId = crypto.randomUUID();
    try {
      const passwordHash = await hashPassword(body.password);
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO users (id,email,full_name,password_hash)
          SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM platform_roles WHERE role='super_admin')`)
          .bind(userId, email, fullName, passwordHash),
        env.DB.prepare(`INSERT INTO platform_roles (user_id,role)
          SELECT id,'super_admin' FROM users
          WHERE id=? AND NOT EXISTS (SELECT 1 FROM platform_roles WHERE role='super_admin')`)
          .bind(userId)
      ]);
      const bootstrapped = await env.DB.prepare("SELECT user_id FROM platform_roles WHERE user_id=? AND role='super_admin'")
        .bind(userId).first<{ user_id: string }>();
      if (!bootstrapped) return json({ error: "Platform bootstrap has already been completed." }, 409);
      await writePlatformAudit(env.DB, userId, "platform_super_admin_bootstrapped", { entityType: "user", entityId: userId });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Could not create platform administrator." }, 400);
    }
    const token = await createSession(env.DB, userId);
    return json({ ok: true }, 201, { "set-cookie": sessionCookie(token, 604800) });
  }

  if (path === "/api/saas/auth/login" && method === "POST") {
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const body = await bodyJson<{ email?: string; password?: string }>(request);
    if (!body || !validEmail(body.email) || typeof body.password !== "string" || body.password.length > 1024) {
      return json({ error: "Enter a valid email and password." }, 400);
    }
    const user = await env.DB.prepare("SELECT id,password_hash,status FROM users WHERE email=? COLLATE NOCASE")
      .bind(body.email.trim()).first<{ id: string; password_hash: string; status: string }>();
    if (!user || user.status !== "active" || !(await verifyPassword(body.password, user.password_hash))) {
      return json({ error: "Email or password is incorrect." }, 401);
    }
    const token = await createSession(env.DB, user.id);
    return json({ ok: true }, 200, { "set-cookie": sessionCookie(token, 604800) });
  }

  if (path === "/api/saas/auth/logout" && method === "POST") {
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    await revokeSession(env.DB, request);
    return json({ ok: true }, 200, { "set-cookie": expiredSessionCookie() });
  }

  if (path === "/api/saas/auth/me" && method === "GET") {
    const identity = await getIdentity(request, env);
    if (!identity) return json({ error: "Authentication required." }, 401);
    return json({
      user: { id: identity.userId, email: identity.email, full_name: identity.fullName },
      platform_roles: identity.platformRoles
    });
  }

  if (path === "/api/saas/admin/applications" && method === "GET") {
    const identity = await requirePlatform(request, env, ["super_admin", "support_admin"]);
    if (!identity) return json({ error: "Platform permission required." }, 403);
    const status = url.searchParams.get("status") || "pending";
    const allowed = ["pending", "under_review", "more_information", "approved", "rejected", "withdrawn"];
    if (!allowed.includes(status)) return json({ error: "Invalid application status." }, 400);
    const rows = await env.DB.prepare(`
      SELECT id,applicant_name,business_name,email,phone,country,website_url,intended_use,
        status,review_notes,created_at,updated_at
      FROM customer_applications WHERE status=? ORDER BY created_at ASC LIMIT 200
    `).bind(status).all();
    return json(rows.results);
  }

  const reviewMatch = path.match(/^\/api\/saas\/admin\/applications\/([a-f0-9-]+)\/review$/);
  if (reviewMatch && method === "POST") {
    const identity = await requirePlatform(request, env, ["super_admin", "support_admin"]);
    if (!identity) return json({ error: "Platform permission required." }, 403);
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const body = await bodyJson<{ status?: string; review_notes?: string }>(request);
    const allowed = ["under_review", "more_information", "rejected"];
    if (!body || !allowed.includes(body.status || "") ||
        (body.review_notes !== undefined && typeof body.review_notes !== "string") ||
        (body.review_notes || "").length > 4000) {
      return json({ error: "Choose a review decision; workspace approval is handled by the provisioning workflow. Keep notes under 4,000 characters." }, 400);
    }
    const applicationId = reviewMatch[1];
    const current = await env.DB.prepare("SELECT id,status FROM customer_applications WHERE id=?")
      .bind(applicationId).first<{ id: string; status: string }>();
    if (!current || ["rejected", "withdrawn"].includes(current.status)) {
      return json({ error: "Application not found or no longer reviewable." }, 404);
    }
    await env.DB.prepare(`
      UPDATE customer_applications SET status=?,review_notes=?,reviewed_by=?,reviewed_at=?,
        updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?
    `).bind(body.status, body.review_notes?.trim() || null, identity.userId, new Date().toISOString(), applicationId).run();
    await writePlatformAudit(env.DB, identity.userId, "customer_application_reviewed", {
      entityType: "customer_application", entityId: applicationId,
      details: { previous_status: current.status, new_status: body.status }
    });
    return json({ ok: true, status: body.status });
  }

  return json({ error: "Not found." }, 404);
}
