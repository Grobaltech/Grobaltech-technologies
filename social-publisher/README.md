# Grobaltech Social Publisher

A standalone, multi-network social publishing service. Facebook is the first provider; additional networks plug into the provider interface without changing the core publishing workflow.

## Isolation

This application lives in its own directory and has its own Cloudflare Worker configuration. It does not change the existing website build, routes, frontend, or Supabase setup. Configure Cloudflare with this directory as the Worker project root when deploying it separately.

## Release 1: Facebook

- Meta OAuth connection for a Page the operator manages.
- Draft, edit, preview, and explicit-confirmation publishing workflow.
- Image attachments and text posts.
- Publication status and audit history.
- Tokens encrypted at rest; never exposed to the browser or committed to Git.

## Extensibility

Provider-specific behavior belongs behind a provider adapter. The core model uses a provider key (for example `facebook`) and provider-neutral post records. Future adapters may add Instagram, LinkedIn, X, and other supported networks independently.

## Security requirements

- Keep Meta App Secret and encryption/session secrets in Cloudflare Worker secrets.
- Use a Cloudflare D1 binding for persistent state.
- Use HTTPS only in production.
- Require an authenticated operator session for all dashboard APIs.
- Require a separate explicit publish confirmation for every post.
- Never auto-publish drafts or silently retry an uncertain publish request.
- Record an audit event for connect, disconnect, draft changes, publish attempts, and results.

## Setup status

The scaffold is being built. Before deployment, create a D1 database, bind it as `DB`, configure Worker secrets and the Meta app callback URL, then run the SQL schema. See the root project README for the existing website; this service is independent.

## Deployment checklist (Facebook pilot)

1. The EU D1 database `grobaltech-social-publisher` has already been created and its schema applied. Its ID is `f11dce07-3341-449e-b19d-9ca62a927702`; the `DB` binding is already configured in `worker/wrangler.toml`.
2. After deploying the Worker, set `APP_BASE_URL` to its final HTTPS URL and set `META_REDIRECT_URI` to:
   `https://YOUR-WORKER-DOMAIN/api/auth/meta/callback`.
3. The schema is already installed. Verify it after deployment if needed; do not recreate the database.
4. Add these as Worker secrets (never as GitHub files or frontend variables):
   - `META_APP_ID`
   - `META_APP_SECRET`
   - `META_REDIRECT_URI`
   - `OPERATOR_PASSWORD` (use a long, unique password)
   - `TOKEN_ENCRYPTION_KEY` (base64-encoded 32 random bytes)
5. Add the exact callback URL to the Meta app's Facebook Login / OAuth redirect URI allowlist.
6. Deploy from this directory with `npx wrangler deploy`.

Generate the encryption key locally with:
`openssl rand -base64 32`

Do not send passwords, Meta app secrets, Page tokens, or encryption keys in ChatGPT messages. Enter them directly into Cloudflare's Worker secret settings.

The current Meta Graph API version is set to `v27.0`; review Meta's versioning documentation before a future upgrade. Required Page permissions in this pilot are `pages_show_list`, `pages_read_engagement`, and `pages_manage_posts`. Meta may require app roles during development and App Review / Advanced Access before other people can authorize the app. The Page user must have permission to create Page content.

Official references:
- Meta Graph API: https://developers.facebook.com/docs/graph-api/
- Meta Page Feed API: https://developers.facebook.com/docs/graph-api/reference/page/feed/
- Meta Platform Versioning: https://developers.facebook.com/docs/graph-api/guides/versioning/
- Cloudflare Workers: https://developers.cloudflare.com/workers/

## Pilot limitations

- The first version supports text posts and one image supplied as a publicly accessible HTTPS URL.
- Image upload from the user's device, post scheduling, editing/deleting published posts, and additional social networks are follow-on features.
- The Worker records an uncertain publishing response as failed and tells the operator to check Facebook before retrying. This avoids silently duplicating a post when Meta may have accepted a request but the response was lost.
- This scaffold has been committed to GitHub but has not yet been deployed or verified against a live Meta app/Page. Do not treat it as production-ready until the setup and live tests are complete.
