# Grobaltech Social Publisher

Social Publisher is a feature inside the existing Grobaltech Technologies website. It is not a separate site, Cloudflare Worker, or database.

## JSON page configuration

The `social-publisher/` directory also contains versioned JSON configuration, following the organisation used by `school-sites/`:

- `platform.json` — product identity, integration readiness and source-of-truth boundaries.
- `navigation.json` — canonical public, customer and administration page paths.
- `pages/landing.json`, `application.json`, `login.json`, `workspace.json`, and `administration.json` — page copy, labels, navigation tabs and presentation configuration.

The React pages import these JSON files at build time. This keeps page content and navigation independently editable without turning the whole website into one route-driven screen. Live customer records and operational data still come from Supabase; JSON files must never contain customer secrets, access tokens or live account data.

## Production architecture

- **Frontend:** existing React/Vite application in the repository root.
- **Routes:** `/social-publisher/`, `/social-publisher/apply/`, `/social-publisher/login/`, `/social-publisher/workspace/`, and `/social-publisher/admin/` (also supported at `/platform/social-publisher`). The main React SPA also handles these paths as a fallback, so the pages remain reachable even when Cloudflare serves the root SPA entry for a deep link.
- **Hosting:** existing `grobaltech-technologies` Cloudflare Worker and website deployment.
- **Database and authentication:** the existing Grobaltech-technologies Supabase project.
- **Backend:** Supabase Edge Functions `social-publisher-admin`, `social-publisher-team`, and `social-publisher-facebook`.
- **Tenant isolation:** feature-prefixed `social_*` tables with Row Level Security. Each workspace's posts, members, connections, subscriptions and history are scoped to its workspace.
- **Credentials:** Facebook Page access tokens are encrypted before storage. Token and OAuth-state tables are service-role-only; no Page token is returned to the browser.

**Do not deploy `social-publisher/worker`.** That directory contains an earlier D1/standalone Worker prototype retained for historical reference only. It is not used by the current application. Do not create or bind a D1 database for this feature.

## Included functionality

### Public application
- Organisation and contact application form.
- Application status is reviewed by Grobaltech platform administrators.
- No Facebook credentials or Page passwords are collected from customers.

### Grobaltech control centre
- Review, approve, reject, or request more information on applications.
- Provision a workspace and invite the customer owner.
- Create and price subscription plans, set durations, activate/deactivate plans.
- Confirm payment references, activate subscriptions, suspend subscriptions.
- View customer workspaces and their subscription state.
- Internal Grobaltech test tenant is provisioned on a private, inactive Internal Test plan for 30 days; this plan is not offered to external customers.

### Customer workspace
- Supabase Auth sign-in and invited-account activation.
- Overview, content library, draft creation, scheduled queue, connected accounts, team roles, publishing history and subscription details.
- Workspace roles: owner, admin, editor, publisher and viewer.
- Team invitations and access suspension/restoration.
- Publishing is blocked when the subscription is inactive or expired.

### Facebook pilot
- OAuth state is one-time, hashed and expires.
- Page access tokens are encrypted with AES-GCM and stored in a service-role-only table.
- Page listing and text/photo URL publishing use the Meta Graph API.
- Scheduled posts are processed every minute by Supabase Cron; due rows are claimed with row locking to prevent duplicate attempts.
- Failed publishing attempts are logged; the UI does not silently retry uncertain requests.
- Facebook connection and publishing remain unavailable until the Meta credentials and permissions below are configured and tested. The scheduled-post runner is already configured and will begin publishing due posts once the Facebook integration is connected.

## Facebook setup for the pilot

Add these as **Supabase Edge Function secrets** in the existing Grobaltech-technologies project. Do not add them to Vite variables, GitHub, the browser, or a separate Cloudflare Worker.

| Secret | Value |
|---|---|
| `META_APP_ID` | Meta Developer App ID |
| `META_APP_SECRET` | Meta Developer App Secret |
| `META_REDIRECT_URI` | `https://fqrqhfyfzlemhpjzvizb.supabase.co/functions/v1/social-publisher-facebook?action=callback` |
| `META_GRAPH_VERSION` | `v27.0` |
| `APP_ORIGIN` | `https://grobaltech-technologies.grobaltechtechnologies.workers.dev` |

Supabase provides the function runtime with its project URL and service credentials. Never expose the service-role key in frontend variables.

The AES-256-GCM token-encryption key has already been generated and stored in Supabase Vault. The Edge Function retrieves it server-side; it does not need to be copied into the browser or added as a Meta secret.

Add the exact redirect URI above to the Meta app's valid OAuth redirect URI list. The pilot requests these Page permissions:

- `pages_show_list`
- `pages_read_engagement`
- `pages_manage_posts`

Meta's current Graph API version is `v27.0`. The Page Feed publishing endpoint requires a Page access token and the Page's `CREATE_CONTENT` task, together with `pages_manage_posts`, `pages_read_engagement` and `pages_show_list`. Advanced Access/App Review and Business Verification are required before onboarding external customers at scale.

Official references:
- [Meta Graph API](https://developers.facebook.com/docs/graph-api/)
- [Meta Page Feed API](https://developers.facebook.com/docs/graph-api/reference/page/feed/)
- [Meta Platform Versioning](https://developers.facebook.com/docs/graph-api/guides/versioning/)

## Current test readiness

- Supabase schema and RLS are applied to the existing project.
- Internal Grobaltech workspace and 30-day test subscription are provisioned.
- Admin, team and Facebook Edge Functions are deployed.
- Frontend type-check and Vite build have passed in GitHub Actions.
- Facebook connection and publishing are intentionally waiting for the Meta secrets and the Meta app's permission/review status.
- The root website still needs its next normal Cloudflare dashboard build/deployment before the new frontend routes are live on the public Worker. No new Worker or Cloudflare API token is required for this feature.
