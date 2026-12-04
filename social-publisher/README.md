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
