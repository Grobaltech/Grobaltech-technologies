import {
  createSession, digest, getIdentity, hashPassword, hasPlatformRole, randomToken,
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
    const memberships = await env.DB.prepare(`
      SELECT w.id AS workspace_id,w.name AS workspace_name,w.slug,w.status AS workspace_status,
        wm.role,s.status AS subscription_status,s.starts_at,s.ends_at,p.name AS plan_name,
        pay.status AS payment_status
      FROM workspace_members wm JOIN workspaces w ON w.id=wm.workspace_id
      LEFT JOIN subscriptions s ON s.workspace_id=w.id
      LEFT JOIN subscription_plans p ON p.id=s.plan_id
      LEFT JOIN subscription_payments pay ON pay.subscription_id=s.id
      WHERE wm.user_id=? ORDER BY w.created_at DESC
    `).bind(identity.userId).all();
    return json({
      user: { id: identity.userId, email: identity.email, full_name: identity.fullName },
      platform_roles: identity.platformRoles,
      workspaces: memberships.results
    });
  }

  if (path === "/api/saas/admin/applications" && method === "GET") {
    const identity = await requirePlatform(request, env, ["super_admin", "support_admin"]);
    if (!identity) return json({ error: "Platform permission required." }, 403);
    const status = url.searchParams.get("status") || "pending";
    const allowed = ["pending", "under_review", "more_information", "approved", "rejected", "withdrawn"];
    if (!allowed.includes(status)) return json({ error: "Invalid application status." }, 400);
    const rows = await env.DB.prepare(`
      SELECT a.id,a.applicant_name,a.business_name,a.email,a.phone,a.country,a.website_url,a.intended_use,
        a.status,a.review_notes,a.created_at,a.updated_at,w.id AS workspace_id,w.status AS workspace_status,w.owner_user_id
      FROM customer_applications a LEFT JOIN workspaces w ON w.application_id=a.id
      WHERE a.status=? ORDER BY a.created_at ASC LIMIT 200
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


  // Platform plan catalogue. Billing administrators can manage commercial plans;
  // support administrators cannot change pricing or payment state.
  if (path === "/api/saas/admin/plans" && method === "GET") {
    const identity = await requirePlatform(request, env, ["super_admin", "billing_admin"]);
    if (!identity) return json({ error: "Billing permission required." }, 403);
    const rows = await env.DB.prepare(`
      SELECT id,code,name,description,price_minor,currency,billing_interval,
        max_social_accounts,max_team_members,max_scheduled_posts,duration_days,is_active
      FROM subscription_plans ORDER BY price_minor ASC,name ASC
    `).all();
    return json(rows.results);
  }

  if (path === "/api/saas/admin/plans" && method === "POST") {
    const identity = await requirePlatform(request, env, ["super_admin", "billing_admin"]);
    if (!identity) return json({ error: "Billing permission required." }, 403);
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const body = await bodyJson<{
      code?: string; name?: string; description?: string; price_minor?: number; currency?: string;
      billing_interval?: string; duration_days?: number; max_social_accounts?: number;
      max_team_members?: number; max_scheduled_posts?: number;
    }>(request);
    const code = typeof body?.code === "string" ? body.code.trim().toLowerCase() : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const currency = typeof body?.currency === "string" ? body.currency.trim().toUpperCase() : "UGX";
    const interval = body?.billing_interval || "monthly";
    const numeric = [body?.price_minor, body?.duration_days ?? 30,
      body?.max_social_accounts ?? 1, body?.max_team_members ?? 1, body?.max_scheduled_posts ?? 0];
    if (!body || !/^[a-z0-9][a-z0-9_-]{1,39}$/.test(code) || name.length < 2 || name.length > 100 ||
        typeof body.price_minor !== "number" || !Number.isSafeInteger(body.price_minor) || body.price_minor < 0 ||
        !/^[A-Z]{3}$/.test(currency) || !["monthly","quarterly","annually","custom"].includes(interval) ||
        numeric.some((value) => typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) ||
        (body.duration_days ?? 30) < 1 || (body.duration_days ?? 30) > 3660 ||
        (body.max_social_accounts ?? 1) < 1 || (body.max_team_members ?? 1) < 1) {
      return json({ error: "Enter a valid plan code, name, price, currency, billing interval, duration and usage limits." }, 400);
    }
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare(`
        INSERT INTO subscription_plans
          (id,code,name,description,price_minor,currency,billing_interval,duration_days,
           max_social_accounts,max_team_members,max_scheduled_posts)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)
      `).bind(id, code, name, typeof body.description === "string" ? body.description.trim().slice(0,1000) : null,
        body.price_minor, currency, interval, body.duration_days ?? 30,
        body.max_social_accounts ?? 1, body.max_team_members ?? 1, body.max_scheduled_posts ?? 0).run();
    } catch {
      return json({ error: "Could not create plan. Check that its plan code is unique." }, 409);
    }
    await writePlatformAudit(env.DB, identity.userId, "subscription_plan_created", {
      entityType: "subscription_plan", entityId: id,
      details: { code, currency, price_minor: body.price_minor, duration_days: body.duration_days ?? 30 }
    });
    return json({ ok: true, plan_id: id }, 201);
  }

  const approveMatch = path.match(/^\/api\/saas\/admin\/applications\/([a-f0-9-]+)\/approve$/);
  if (approveMatch && method === "POST") {
    const identity = await requirePlatform(request, env, ["super_admin"]);
    if (!identity) return json({ error: "Only a platform super administrator can approve and provision customers." }, 403);
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const body = await bodyJson<{ plan_id?: string }>(request);
    if (!body || typeof body.plan_id !== "string") return json({ error: "Select a subscription plan." }, 400);
    const applicationId = approveMatch[1];
    const application = await env.DB.prepare(`
      SELECT id,applicant_name,business_name,email,status FROM customer_applications WHERE id=?
    `).bind(applicationId).first<{
      id: string; applicant_name: string; business_name: string | null; email: string; status: string;
    }>();
    if (!application || !["pending","under_review","more_information"].includes(application.status)) {
      return json({ error: "Application not found or is no longer eligible for approval." }, 404);
    }
    const plan = await env.DB.prepare(`
      SELECT id,price_minor,currency FROM subscription_plans WHERE id=? AND is_active=1
    `).bind(body.plan_id).first<{ id: string; price_minor: number; currency: string }>();
    if (!plan) return json({ error: "The selected subscription plan is unavailable." }, 400);
    const workspaceId = crypto.randomUUID();
    const subscriptionId = crypto.randomUUID();
    const paymentId = crypto.randomUUID();
    const inviteId = crypto.randomUUID();
    const inviteToken = randomToken(32);
    const tokenHash = await digest(inviteToken);
    const baseName = (application.business_name || application.applicant_name)
      .toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 38) || "workspace";
    const slug = baseName + "-" + randomToken(3).slice(0, 6);
    const inviteExpiry = new Date(Date.now() + 7 * 86400000).toISOString();
    await env.DB.batch([
      env.DB.prepare(`
        INSERT INTO workspaces (id,name,slug,application_id,account_type,status)
        SELECT ?,?,?,?,'customer','awaiting_payment'
        WHERE EXISTS (SELECT 1 FROM customer_applications WHERE id=? AND status IN ('pending','under_review','more_information'))
          AND EXISTS (SELECT 1 FROM subscription_plans WHERE id=? AND is_active=1)
          AND NOT EXISTS (SELECT 1 FROM workspaces WHERE application_id=?)
      `).bind(workspaceId, application.business_name || application.applicant_name, slug,
        applicationId, applicationId, plan.id, applicationId),
      env.DB.prepare(`
        INSERT INTO subscriptions (id,workspace_id,plan_id,status,approved_by)
        SELECT ?,?,?,'pending_payment',? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id=?)
      `).bind(subscriptionId, workspaceId, plan.id, identity.userId, workspaceId),
      env.DB.prepare(`
        INSERT INTO subscription_payments (id,subscription_id,workspace_id,amount_minor,currency,status)
        SELECT ?,?,?,?,?,'pending' WHERE EXISTS (SELECT 1 FROM subscriptions WHERE id=?)
      `).bind(paymentId, subscriptionId, workspaceId, plan.price_minor, plan.currency, subscriptionId),
      env.DB.prepare(`
        INSERT INTO workspace_invitations
          (id,workspace_id,email,role,token_hash,invited_by,expires_at)
        SELECT ?,?,?,'owner',?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id=?)
      `).bind(inviteId, workspaceId, application.email, tokenHash, identity.userId, inviteExpiry, workspaceId),
      env.DB.prepare(`
        UPDATE customer_applications SET status='approved',reviewed_by=?,reviewed_at=?,
          updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id=? AND status IN ('pending','under_review','more_information')
          AND EXISTS (SELECT 1 FROM workspaces WHERE application_id=?)
      `).bind(identity.userId, new Date().toISOString(), applicationId, applicationId)
    ]);
    const provisioned = await env.DB.prepare("SELECT id FROM workspaces WHERE id=? AND application_id=?")
      .bind(workspaceId, applicationId).first<{ id: string }>();
    if (!provisioned) return json({ error: "The application could not be provisioned. It may have been processed already." }, 409);
    await writePlatformAudit(env.DB, identity.userId, "customer_application_approved_workspace_provisioned", {
      workspaceId, entityType: "customer_application", entityId: applicationId,
      details: { subscription_id: subscriptionId, plan_id: plan.id, payment_id: paymentId }
    });
    const inviteUrl = new URL("/#invite=" + encodeURIComponent(inviteToken), env.APP_BASE_URL).toString();
    return json({
      ok: true, workspace: { id: workspaceId, name: application.business_name || application.applicant_name, slug },
      subscription: { id: subscriptionId, status: "pending_payment" },
      payment: { id: paymentId, amount_minor: plan.price_minor, currency: plan.currency, status: "pending" },
      invitation: { email: application.email, expires_at: inviteExpiry, url: inviteUrl }
    }, 201);
  }


  const reissueInviteMatch = path.match(/^\/api\/saas\/admin\/workspaces\/([a-f0-9-]+)\/owner-invitation$/);
  if (reissueInviteMatch && method === "POST") {
    const identity = await requirePlatform(request, env, ["super_admin"]);
    if (!identity) return json({ error: "Only a platform super administrator can issue owner invitations." }, 403);
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const workspace = await env.DB.prepare(`
      SELECT w.id,w.name,w.owner_user_id,a.email
      FROM workspaces w JOIN customer_applications a ON a.id=w.application_id
      WHERE w.id=?
    `).bind(reissueInviteMatch[1]).first<{ id: string; name: string; owner_user_id: string | null; email: string }>();
    if (!workspace || workspace.owner_user_id) return json({ error: "Workspace not found or an owner has already accepted the invitation." }, 404);
    const invitationId = crypto.randomUUID();
    const token = randomToken(32);
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    await env.DB.batch([
      env.DB.prepare("UPDATE workspace_invitations SET expires_at=? WHERE workspace_id=? AND accepted_at IS NULL")
        .bind(new Date().toISOString(), workspace.id),
      env.DB.prepare(`
        INSERT INTO workspace_invitations (id,workspace_id,email,role,token_hash,invited_by,expires_at)
        VALUES (?,?,?,'owner',?,?,?)
      `).bind(invitationId, workspace.id, workspace.email, await digest(token), identity.userId, expiresAt)
    ]);
    await writePlatformAudit(env.DB, identity.userId, "workspace_owner_invitation_reissued", {
      workspaceId: workspace.id, entityType: "workspace_invitation", entityId: invitationId
    });
    return json({ ok: true, email: workspace.email, expires_at: expiresAt,
      url: new URL("/#invite=" + encodeURIComponent(token), env.APP_BASE_URL).toString() }, 201);
  }

  if (path === "/api/saas/invitations/accept" && method === "POST") {
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const body = await bodyJson<{ token?: string; full_name?: string; password?: string }>(request);
    if (!body || typeof body.token !== "string" || body.token.length < 32 ||
        typeof body.full_name !== "string" || body.full_name.trim().length < 2 ||
        body.full_name.trim().length > 120 || typeof body.password !== "string" ||
        body.password.length < 12 || body.password.length > 1024) {
      return json({ error: "Provide a valid invitation, full name and password of at least 12 characters." }, 400);
    }
    const invitation = await env.DB.prepare(`
      SELECT i.id,i.workspace_id,i.email,i.role,i.expires_at,w.name AS workspace_name
      FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id
      WHERE i.token_hash=? AND i.accepted_at IS NULL AND i.expires_at>?
    `).bind(await digest(body.token), new Date().toISOString()).first<{
      id: string; workspace_id: string; email: string; role: "owner" | "admin" | "editor" | "publisher" | "viewer";
      expires_at: string; workspace_name: string;
    }>();
    if (!invitation) return json({ error: "This invitation is invalid, expired or already used." }, 410);
    const existingIdentity = await getIdentity(request, env);
    let userId: string;
    if (existingIdentity) {
      if (existingIdentity.email.toLowerCase() !== invitation.email.toLowerCase()) {
        return json({ error: "Sign in using the email address that received this invitation." }, 403);
      }
      userId = existingIdentity.userId;
    } else {
      const existingUser = await env.DB.prepare("SELECT id,password_hash,status FROM users WHERE email=? COLLATE NOCASE")
        .bind(invitation.email).first<{ id: string; password_hash: string; status: string }>();
      if (existingUser) {
        if (existingUser.status !== "active" || !(await verifyPassword(body.password, existingUser.password_hash))) {
          return json({ error: "An account already exists for this email. Enter its existing password to accept this invitation." }, 401);
        }
        userId = existingUser.id;
      } else userId = crypto.randomUUID();
    }
    const statements = [];
    const userAlreadyExists = !!(await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(userId).first<{ id: string }>());
    if (!existingIdentity && !userAlreadyExists) {
      const passwordHash = await hashPassword(body.password);
      statements.push(env.DB.prepare(`
        INSERT INTO users (id,email,full_name,password_hash) VALUES (?,?,?,?)
      `).bind(userId, invitation.email, body.full_name.trim(), passwordHash));
    }
    statements.push(
      env.DB.prepare(`
        INSERT INTO workspace_members (workspace_id,user_id,role,invited_by)
        SELECT ?,?,?,invited_by FROM workspace_invitations WHERE id=? AND accepted_at IS NULL
          AND expires_at>? AND token_hash=?
      `).bind(invitation.workspace_id, userId, invitation.role, invitation.id,
        new Date().toISOString(), await digest(body.token)),
      env.DB.prepare("UPDATE workspaces SET owner_user_id=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND owner_user_id IS NULL")
        .bind(userId, invitation.workspace_id),
      env.DB.prepare("UPDATE workspace_invitations SET accepted_at=? WHERE id=? AND accepted_at IS NULL AND expires_at>?")
        .bind(new Date().toISOString(), invitation.id, new Date().toISOString())
    );
    try { await env.DB.batch(statements); }
    catch { return json({ error: "The invitation could not be accepted. It may already have been used." }, 409); }
    await writePlatformAudit(env.DB, userId, "workspace_owner_invitation_accepted", {
      workspaceId: invitation.workspace_id, entityType: "workspace_invitation", entityId: invitation.id
    });
    const token = existingIdentity ? null : await createSession(env.DB, userId);
    return json({ ok: true, workspace: { id: invitation.workspace_id, name: invitation.workspace_name } },
      200, token ? { "set-cookie": sessionCookie(token, 604800) } : {});
  }

  if (path === "/api/saas/admin/subscriptions" && method === "GET") {
    const identity = await requirePlatform(request, env, ["super_admin", "billing_admin"]);
    if (!identity) return json({ error: "Billing permission required." }, 403);
    const status = url.searchParams.get("status") || "pending_payment";
    if (!["pending_payment","active","past_due","cancelled","expired","suspended"].includes(status)) {
      return json({ error: "Invalid subscription status." }, 400);
    }
    const rows = await env.DB.prepare(`
      SELECT s.id AS subscription_id,s.status,s.starts_at,s.ends_at,w.id AS workspace_id,
        w.name AS workspace_name,p.name AS plan_name,p.price_minor,p.currency,
        pay.id AS payment_id,pay.status AS payment_status,pay.provider,pay.provider_reference
      FROM subscriptions s JOIN workspaces w ON w.id=s.workspace_id
      JOIN subscription_plans p ON p.id=s.plan_id
      LEFT JOIN subscription_payments pay ON pay.subscription_id=s.id
      WHERE s.status=? ORDER BY s.created_at DESC LIMIT 200
    `).bind(status).all();
    return json(rows.results);
  }

  const confirmPaymentMatch = path.match(/^\/api\/saas\/admin\/subscriptions\/([a-f0-9-]+)\/confirm-payment$/);
  if (confirmPaymentMatch && method === "POST") {
    const identity = await requirePlatform(request, env, ["super_admin", "billing_admin"]);
    if (!identity) return json({ error: "Billing permission required." }, 403);
    if (!sameOrigin(request, env)) return json({ error: "Invalid request origin." }, 403);
    const body = await bodyJson<{ provider?: string; provider_reference?: string }>(request);
    if (!body || (body.provider !== undefined && (typeof body.provider !== "string" || body.provider.length > 40)) ||
        (body.provider_reference !== undefined && (typeof body.provider_reference !== "string" || body.provider_reference.length > 160))) {
      return json({ error: "Invalid payment reference." }, 400);
    }
    const subscription = await env.DB.prepare(`
      SELECT s.id,s.workspace_id,s.status,p.billing_interval,p.duration_days
      FROM subscriptions s JOIN subscription_plans p ON p.id=s.plan_id WHERE s.id=?
    `).bind(confirmPaymentMatch[1]).first<{
      id: string; workspace_id: string; status: string; billing_interval: string; duration_days: number;
    }>();
    if (!subscription || subscription.status !== "pending_payment") {
      return json({ error: "Pending subscription not found." }, 404);
    }
    const payment = await env.DB.prepare("SELECT id,status FROM subscription_payments WHERE subscription_id=? AND status='pending'")
      .bind(subscription.id).first<{ id: string; status: string }>();
    if (!payment) return json({ error: "No pending payment is available for this subscription." }, 409);
    const startsAt = new Date();
    const endsAt = new Date(startsAt.getTime() + subscription.duration_days * 86400000).toISOString();
    await env.DB.batch([
      env.DB.prepare(`
        UPDATE subscription_payments SET status='confirmed',provider=?,provider_reference=?,
          paid_at=?,confirmed_by=? WHERE id=? AND status='pending'
      `).bind(body.provider?.trim() || "manual", body.provider_reference?.trim() || null,
        startsAt.toISOString(), identity.userId, payment.id),
      env.DB.prepare(`
        UPDATE subscriptions SET status='active',starts_at=?,ends_at=?,updated_at=?
        WHERE id=? AND status='pending_payment'
      `).bind(startsAt.toISOString(), endsAt, startsAt.toISOString(), subscription.id),
      env.DB.prepare(`
        UPDATE workspaces SET status='active',updated_at=? WHERE id=? AND status='awaiting_payment'
      `).bind(startsAt.toISOString(), subscription.workspace_id)
    ]);
    await writePlatformAudit(env.DB, identity.userId, "subscription_payment_confirmed", {
      workspaceId: subscription.workspace_id, entityType: "subscription", entityId: subscription.id,
      details: { payment_id: payment.id, provider: body.provider || "manual", ends_at: endsAt }
    });
    return json({ ok: true, subscription_status: "active", workspace_status: "active", starts_at: startsAt.toISOString(), ends_at: endsAt });
  }

  return json({ error: "Not found." }, 404);
}
