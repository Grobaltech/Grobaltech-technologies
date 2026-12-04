import { handleSaasApi } from "./saas-api";

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  META_APP_ID: string;
  META_APP_SECRET: string;
  META_REDIRECT_URI: string;
  META_GRAPH_VERSION: string;
  APP_BASE_URL: string;
  OPERATOR_PASSWORD: string;
  TOKEN_ENCRYPTION_KEY: string;
  PLATFORM_BOOTSTRAP_KEY?: string;
  LEGACY_OPERATOR_MODE?: string;
}

const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts"
].join(",");

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });

const randomHex = (bytes = 32) => {
  const value = crypto.getRandomValues(new Uint8Array(bytes));
  return [...value].map(x => x.toString(16).padStart(2, "0")).join("");
};

const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
};

const cookie = (request: Request, name: string) => {
  const raw = request.headers.get("Cookie") || "";
  const match = raw.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

const setCookie = (name: string, value: string, maxAge: number) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

const clearCookie = (name: string) =>
  `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

async function encryptToken(token: string, secret: string): Promise<string> {
  const keyBytes = Uint8Array.from(atob(secret), c => c.charCodeAt(0));
  if (keyBytes.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key");
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token));
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  return btoa(String.fromCharCode(...combined));
}

async function decryptToken(ciphertext: string, secret: string): Promise<string> {
  const keyBytes = Uint8Array.from(atob(secret), c => c.charCodeAt(0));
  if (keyBytes.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key");
  const combined = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: combined.slice(0, 12) }, key, combined.slice(12));
  return new TextDecoder().decode(plain);
}

function isSameOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get("Origin");
  return !!origin && origin === new URL(env.APP_BASE_URL).origin;
}

async function requireSession(request: Request, env: Env): Promise<boolean> {
  const token = cookie(request, "gtsp_session");
  if (!token) return false;
  const row = await env.DB.prepare(
    "SELECT id FROM operator_sessions WHERE token_hash = ? AND expires_at > ?"
  ).bind(await sha256(token), new Date().toISOString()).first();
  return !!row;
}

async function audit(env: Env, action: string, provider?: string, entityId?: string, details: object = {}) {
  await env.DB.prepare(
    "INSERT INTO audit_events (id, action, provider, entity_id, details_json) VALUES (?, ?, ?, ?, ?)"
  ).bind(crypto.randomUUID(), action, provider || null, entityId || null, JSON.stringify(details)).run();
}

async function graph<T>(env: Env, path: string, params: Record<string, string>, method: "GET" | "POST" = "GET"): Promise<T> {
  const url = new URL(`https://graph.facebook.com/${env.META_GRAPH_VERSION}/${path.replace(/^\//, "")}`);
  const options: RequestInit = { method };
  if (method === "GET") {
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  } else {
    options.headers = { "content-type": "application/x-www-form-urlencoded" };
    options.body = new URLSearchParams(params).toString();
  }
  const response = await fetch(url, options);
  const data = await response.json() as any;
  if (!response.ok || data.error) throw new Error(data.error?.message || "Meta Graph API request failed");
  return data as T;
}

async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path === "/api/health" && method === "GET") return json({ ok: true, service: "Grobaltech Social Publisher", providers: ["facebook"] });

  if (path === "/api/auth/login" && method === "POST") {
    if (!isSameOrigin(request, env)) return json({ error: "Invalid request origin" }, 403);
    const body = await request.json() as { password?: string };
    if (!body.password || body.password.length > 512 || body.password !== env.OPERATOR_PASSWORD) {
      return json({ error: "Invalid credentials" }, 401);
    }
    const session = randomHex();
    await env.DB.prepare("DELETE FROM operator_sessions WHERE expires_at <= ?").bind(new Date().toISOString()).run();
    await env.DB.prepare("INSERT INTO operator_sessions (id, token_hash, expires_at) VALUES (?, ?, ?)")
      .bind(crypto.randomUUID(), await sha256(session), new Date(Date.now() + 7 * 86400000).toISOString()).run();
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json", "cache-control": "no-store", "set-cookie": setCookie("gtsp_session", session, 604800) }
    });
  }

  if (path === "/api/auth/logout" && method === "POST") {
    if (!isSameOrigin(request, env)) return json({ error: "Invalid request origin" }, 403);
    const token = cookie(request, "gtsp_session");
    if (token) await env.DB.prepare("DELETE FROM operator_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "set-cookie": clearCookie("gtsp_session") } });
  }

  if (path === "/api/auth/meta/start" && method === "GET") {
    if (!await requireSession(request, env)) return json({ error: "Sign in first" }, 401);
    const state = randomHex();
    await env.DB.prepare("INSERT INTO oauth_states (state_hash, expires_at) VALUES (?, ?)")
      .bind(await sha256(state), new Date(Date.now() + 10 * 60 * 1000).toISOString()).run();
    const target = new URL(`https://www.facebook.com/${env.META_GRAPH_VERSION}/dialog/oauth`);
    target.searchParams.set("client_id", env.META_APP_ID);
    target.searchParams.set("redirect_uri", env.META_REDIRECT_URI);
    target.searchParams.set("state", state);
    target.searchParams.set("scope", META_SCOPES);
    target.searchParams.set("response_type", "code");
    return new Response(null, { status: 302, headers: { location: target.toString(), "set-cookie": setCookie("gtsp_oauth_state", state, 600), "cache-control": "no-store" } });
  }

  if (path === "/api/auth/meta/callback" && method === "GET") {
    const state = url.searchParams.get("state") || "";
    const stateCookie = cookie(request, "gtsp_oauth_state") || "";
    if (!state || !stateCookie || state !== stateCookie) return json({ error: "OAuth state validation failed" }, 400);
    const stateRow = await env.DB.prepare("SELECT state_hash FROM oauth_states WHERE state_hash = ? AND expires_at > ?")
      .bind(await sha256(state), new Date().toISOString()).first();
    if (!stateRow) return json({ error: "OAuth session expired. Please reconnect." }, 400);
    await env.DB.prepare("DELETE FROM oauth_states WHERE state_hash = ?").bind(await sha256(state)).run();
    const code = url.searchParams.get("code");
    if (!code) return json({ error: url.searchParams.get("error_description") || "Facebook authorization was cancelled" }, 400);
    const tokenData = await graph<any>(env, "oauth/access_token", {
      client_id: env.META_APP_ID, client_secret: env.META_APP_SECRET,
      redirect_uri: env.META_REDIRECT_URI, code
    });
    const longToken = await graph<any>(env, "oauth/access_token", {
      grant_type: "fb_exchange_token", client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET, fb_exchange_token: tokenData.access_token
    });
    const pages = await graph<any>(env, "me/accounts", {
      fields: "id,name,access_token,tasks", access_token: longToken.access_token
    });
    for (const page of pages.data || []) {
      if (!(page.tasks || []).some((task: string) => ["CREATE_CONTENT", "MANAGE"].includes(task))) continue;
      const encrypted = await encryptToken(page.access_token, env.TOKEN_ENCRYPTION_KEY);
      await env.DB.prepare(`INSERT INTO social_connections
        (id, provider, provider_account_id, account_name, access_token_ciphertext, status)
        VALUES (?, 'facebook', ?, ?, ?, 'connected')
        ON CONFLICT(provider, provider_account_id) DO UPDATE SET
          account_name=excluded.account_name, access_token_ciphertext=excluded.access_token_ciphertext,
          status='connected', connected_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')`)
        .bind(crypto.randomUUID(), page.id, page.name, encrypted).run();
    }
    await audit(env, "facebook_pages_connected", "facebook", undefined, { page_count: (pages.data || []).length });
    return new Response(null, { status: 302, headers: { location: new URL("/", env.APP_BASE_URL).toString(), "set-cookie": clearCookie("gtsp_oauth_state"), "cache-control": "no-store" } });
  }

  if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);
  if (!await requireSession(request, env)) return json({ error: "Authentication required" }, 401);

  if (path === "/api/connections" && method === "GET") {
    const result = await env.DB.prepare("SELECT id, provider, provider_account_id, account_name, status, connected_at FROM social_connections WHERE status = 'connected' ORDER BY account_name").all();
    return json(result.results);
  }

  if (path === "/api/posts" && method === "GET") {
    const result = await env.DB.prepare(`SELECT p.id,p.provider,p.connection_id,p.message,p.media_url,p.status,p.provider_post_id,p.error_message,p.created_at,p.published_at,c.account_name
      FROM social_posts p JOIN social_connections c ON c.id=p.connection_id ORDER BY p.created_at DESC LIMIT 100`).all();
    return json(result.results);
  }

  if (path === "/api/posts" && method === "POST") {
    if (!isSameOrigin(request, env)) return json({ error: "Invalid request origin" }, 403);
    const body = await request.json() as { connection_id?: string; message?: string; media_url?: string };
    if (!body.connection_id || !body.message?.trim() || body.message.length > 60000) return json({ error: "Choose a Page and enter a post message" }, 400);
    if (body.media_url) {
      try {
        if (new URL(body.media_url).protocol !== "https:") return json({ error: "Image URL must use HTTPS" }, 400);
      } catch {
        return json({ error: "Enter a valid public image URL" }, 400);
      }
    }
    const connection = await env.DB.prepare("SELECT id FROM social_connections WHERE id=? AND status='connected'").bind(body.connection_id).first();
    if (!connection) return json({ error: "Facebook Page connection not found" }, 404);
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO social_posts (id,provider,connection_id,message,media_url) VALUES (?,'facebook',?,?,?)")
      .bind(id, body.connection_id, body.message.trim(), body.media_url?.trim() || null).run();
    await audit(env, "draft_created", "facebook", id);
    return json({ id, status: "draft" }, 201);
  }

  const publishMatch = path.match(/^\/api\/posts\/([a-f0-9-]+)\/publish$/);
  if (publishMatch && method === "POST") {
    if (!isSameOrigin(request, env)) return json({ error: "Invalid request origin" }, 403);
    const id = publishMatch[1];
    const claim = await env.DB.prepare(`UPDATE social_posts
      SET status='publishing',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
      WHERE id=? AND status='draft'
      AND connection_id IN (SELECT id FROM social_connections WHERE status='connected')`).bind(id).run();
    if (!claim.meta?.changes) return json({ error: "Draft not found or it has already been submitted" }, 404);
    const post = await env.DB.prepare(`SELECT p.*,c.provider_account_id,c.access_token_ciphertext
      FROM social_posts p JOIN social_connections c ON c.id=p.connection_id
      WHERE p.id=? AND p.status='publishing' AND c.status='connected'`).bind(id).first<any>();
    if (!post) return json({ error: "Connected Facebook Page could not be loaded" }, 404);
    await audit(env, "publish_confirmed", "facebook", id);
    try {
      const pageToken = await decryptToken(post.access_token_ciphertext, env.TOKEN_ENCRYPTION_KEY);
      let result: any;
      if (post.media_url) {
        result = await graph<any>(env, `${post.provider_account_id}/photos`, {
          url: post.media_url, caption: post.message, access_token: pageToken
        }, "POST");
      } else {
        result = await graph<any>(env, `${post.provider_account_id}/feed`, {
          message: post.message, access_token: pageToken
        }, "POST");
      }
      await env.DB.prepare("UPDATE social_posts SET status='published',provider_post_id=?,published_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?")
        .bind(result.id || result.post_id || null, id).run();
      await audit(env, "post_published", "facebook", id, { provider_post_id: result.id || result.post_id || null });
      return json({ ok: true, status: "published", provider_post_id: result.id || result.post_id || null });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Publishing failed";
      await env.DB.prepare("UPDATE social_posts SET status='failed',error_message=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?")
        .bind(message.slice(0, 1000), id).run();
      await audit(env, "post_publish_failed", "facebook", id, { error: message.slice(0, 300) });
      return json({ error: "Facebook did not confirm publication. Check the Page before retrying.", detail: message }, 502);
    }
  }

  if (path === "/api/audit" && method === "GET") {
    const result = await env.DB.prepare("SELECT id,action,provider,entity_id,details_json,created_at FROM audit_events ORDER BY created_at DESC LIMIT 100").all();
    return json(result.results);
  }

  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const path = new URL(request.url).pathname;
      if (path.startsWith("/api/saas/")) return await handleSaasApi(request, env);
      if (path.startsWith("/api/") && path !== "/api/health" && env.LEGACY_OPERATOR_MODE !== "enabled") {
        return json({ error: "The legacy single-operator API is disabled. Use the SaaS endpoints." }, 410);
      }
      if (path.startsWith("/api/")) return await handleApi(request, env);
      return env.ASSETS.fetch(request);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected server error";
      return json({ error: message }, 500);
    }
  }
};
