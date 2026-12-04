/**
 * Shared identity, password, session and authorization primitives for the
 * Social Publisher SaaS. API handlers must obtain identity here and scope
 * every tenant query with the returned workspace membership.
 */

export type PlatformRole = "super_admin" | "support_admin" | "billing_admin";
export type WorkspaceRole = "owner" | "admin" | "editor" | "publisher" | "viewer";

export interface SecurityEnv {
  DB: D1Database;
}

export interface Identity {
  userId: string;
  email: string;
  fullName: string;
  platformRoles: PlatformRole[];
  status: "active" | "suspended" | "disabled";
}

export interface WorkspaceAccess {
  workspaceId: string;
  workspaceName: string;
  workspaceStatus: string;
  role: WorkspaceRole;
  subscriptionStatus: string | null;
  subscriptionEndsAt: string | null;
}

const encoder = new TextEncoder();
const PASSWORD_ITERATIONS = 310_000;
const PASSWORD_BYTES = 32;
const SESSION_COOKIE = "gtsp_session";

export function randomToken(bytes = 32): string {
  const value = crypto.getRandomValues(new Uint8Array(bytes));
  return [...value].map((part) => part.toString(16).padStart(2, "0")).join("");
}

export async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(bytes)].map((part) => part.toString(16).padStart(2, "0")).join("");
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

/** Stores PBKDF2-SHA-256 hashes; plaintext passwords are never persisted. */
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || password.length > 1024) {
    throw new Error("Password must contain at least 12 characters.");
  }
  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: saltBuffer, iterations: PASSWORD_ITERATIONS },
    key,
    PASSWORD_BYTES * 8
  );
  return `pbkdf2_sha256$${PASSWORD_ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterationText, saltText, expectedText] = stored.split("$");
  const iterations = Number(iterationText);
  if (scheme !== "pbkdf2_sha256" || !Number.isInteger(iterations) || iterations < 100_000 ||
      iterations > 1_000_000 || !saltText || !expectedText) return false;
  try {
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const saltBytes = fromBase64(saltText);
    const saltBuffer = new ArrayBuffer(saltBytes.byteLength);
    new Uint8Array(saltBuffer).set(saltBytes);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: saltBuffer, iterations },
      key,
      fromBase64(expectedText).length * 8
    );
    const actual = new Uint8Array(bits);
    const expected = fromBase64(expectedText);
    if (actual.length !== expected.length) return false;
    let mismatch = 0;
    for (let index = 0; index < actual.length; index++) mismatch |= actual[index] ^ expected[index];
    return mismatch === 0;
  } catch {
    return false;
  }
}

export function readCookie(request: Request, name: string): string | null {
  const raw = request.headers.get("Cookie") || "";
  const item = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(name + "="));
  if (!item) return null;
  try { return decodeURIComponent(item.slice(name.length + 1)); } catch { return null; }
}

export function sessionCookie(token: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function expiredSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function createSession(db: D1Database, userId: string, lifetimeSeconds = 7 * 86400): Promise<string> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + lifetimeSeconds * 1000).toISOString();
  await db.prepare("DELETE FROM auth_sessions WHERE expires_at <= ?").bind(new Date().toISOString()).run();
  await db.prepare("INSERT INTO auth_sessions (id,user_id,token_hash,expires_at) VALUES (?,?,?,?)")
    .bind(crypto.randomUUID(), userId, await digest(token), expiresAt).run();
  return token;
}

export async function revokeSession(db: D1Database, request: Request): Promise<void> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await db.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(await digest(token)).run();
}

export async function getIdentity(request: Request, env: SecurityEnv): Promise<Identity | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare(`
    SELECT u.id AS user_id,u.email,u.full_name,u.status
    FROM auth_sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND u.status='active'
  `).bind(await digest(token), new Date().toISOString()).first<{
    user_id: string; email: string; full_name: string; status: Identity["status"];
  }>();
  if (!row) return null;
  const roles = await env.DB.prepare("SELECT role FROM platform_roles WHERE user_id=?")
    .bind(row.user_id).all<{ role: PlatformRole }>();
  return {
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    status: row.status,
    platformRoles: roles.results.map((item) => item.role)
  };
}

export function hasPlatformRole(identity: Identity, allowed: PlatformRole[]): boolean {
  return identity.platformRoles.includes("super_admin") ||
    identity.platformRoles.some((role) => allowed.includes(role));
}

export async function getWorkspaceAccess(
  db: D1Database,
  userId: string,
  workspaceId: string
): Promise<WorkspaceAccess | null> {
  const row = await db.prepare(`
    SELECT w.id AS workspace_id,w.name AS workspace_name,w.status AS workspace_status,
      wm.role,s.status AS subscription_status,s.ends_at AS subscription_ends_at
    FROM workspace_members wm
    JOIN workspaces w ON w.id=wm.workspace_id
    LEFT JOIN subscriptions s ON s.workspace_id=w.id
      AND s.status IN ('active','past_due')
      AND (s.ends_at IS NULL OR s.ends_at > ?)
    WHERE wm.user_id=? AND w.id=?
    ORDER BY CASE WHEN s.status='active' THEN 0 ELSE 1 END,s.ends_at DESC
    LIMIT 1
  `).bind(new Date().toISOString(), userId, workspaceId).first<{
    workspace_id: string; workspace_name: string; workspace_status: string;
    role: WorkspaceRole; subscription_status: string | null; subscription_ends_at: string | null;
  }>();
  return row ? {
    workspaceId: row.workspace_id,
    workspaceName: row.workspace_name,
    workspaceStatus: row.workspace_status,
    role: row.role,
    subscriptionStatus: row.subscription_status,
    subscriptionEndsAt: row.subscription_ends_at
  } : null;
}

export function canManageWorkspace(role: WorkspaceRole): boolean {
  return role === "owner" || role === "admin";
}

export function canEditContent(role: WorkspaceRole): boolean {
  return role === "owner" || role === "admin" || role === "editor" || role === "publisher";
}

export function canPublish(role: WorkspaceRole): boolean {
  return role === "owner" || role === "admin" || role === "publisher";
}

export function subscriptionAllowsPublishing(access: WorkspaceAccess, now = new Date()): boolean {
  if (access.workspaceStatus !== "active" || access.subscriptionStatus !== "active") return false;
  if (!access.subscriptionEndsAt) return true;
  return new Date(access.subscriptionEndsAt).getTime() > now.getTime();
}

export async function writePlatformAudit(
  db: D1Database,
  actorUserId: string | null,
  action: string,
  options: { workspaceId?: string; entityType?: string; entityId?: string; details?: Record<string, unknown> } = {}
): Promise<void> {
  await db.prepare(`
    INSERT INTO platform_audit_events
      (id,actor_user_id,workspace_id,action,entity_type,entity_id,details_json)
    VALUES (?,?,?,?,?,?,?)
  `).bind(
    crypto.randomUUID(), actorUserId, options.workspaceId || null, action,
    options.entityType || null, options.entityId || null, JSON.stringify(options.details || {})
  ).run();
}
