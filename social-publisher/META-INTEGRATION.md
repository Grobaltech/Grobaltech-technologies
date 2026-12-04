# Meta integration setup and App Review checklist

This document tracks the Meta configuration for Grobaltech Social Publisher. The app is being prepared for a public, approval-based SaaS in which each customer authorizes their own social accounts. Meta business portfolio verification is currently pending.

## Current implementation boundary

- The Facebook Login use case was selected during Meta app creation.
- The Threads API use case was also selected for a future, separate provider adapter.
- The Worker currently has a legacy single-operator Facebook OAuth flow in `src/index.ts`, but legacy routes return HTTP 410 by default. **Do not use that legacy callback URL in the Meta dashboard.**
- The new tenant-aware Facebook OAuth start/callback flow is not implemented yet. Do not configure a redirect URI or test customer publishing until that flow is implemented and deployed to a staging Worker.
- Do not set Meta app secrets in GitHub, source files, browser JavaScript, or chat. Use Cloudflare Worker secrets.

## Facebook Page publishing permissions

The initial Facebook Page publishing release should request only the permissions required for the implemented customer workflow:

| Permission | Intended use |
|---|---|
| `pages_show_list` | Let an authenticated customer select the Facebook Pages they manage and have authorized. |
| `pages_read_engagement` | Read Page-owned engagement and Page information needed by the connected-channel experience. |
| `pages_manage_posts` | Create and manage posts on a Page after the customer explicitly authorizes the app. |

Request Advanced Access and App Review when the Meta app is ready for external customers. Do not request advertising permissions merely to publish organic Page posts.

Meta's review process expects the reviewer to be able to reproduce the requested functionality. Prepare a reviewer walkthrough that demonstrates:
1. A customer signs in to Grobaltech Social Publisher.
2. The customer chooses **Connect Facebook Page**.
3. Meta's consent screen displays the requested Page permissions.
4. The customer selects a Page they manage and returns to the correct workspace.
5. The customer drafts a post, reviews it, and explicitly publishes it.
6. The published post is visible on the selected Facebook Page.

Provide a working staging account, test Page, clear reviewer instructions, and an unedited screen recording that covers the complete flow. Only request permissions actually used by the product.

## Threads is a separate integration

Threads requires its own authorization and provider-specific API flow. The Threads API documentation identifies permissions such as:
- `threads_basic` — access the authorized Threads profile.
- `threads_content_publish` — publish content.
- `threads_read_replies`, `threads_manage_replies` — read/manage replies if those features are built.
- `threads_manage_insights` — read insights if analytics are built.

Selecting the Threads use case in the Meta app does not automatically grant these permissions or make Threads publishing available. Implement and review it as a separate provider adapter after Facebook Page publishing is complete.

## Meta dashboard setup — what to do now

While business portfolio verification is pending:
1. Keep the app in Development mode.
2. Confirm the app name, contact email, app icon, privacy policy URL, terms URL, and data deletion instructions when those public pages are ready.
3. Associate the app with the correct Grobaltech business portfolio when Meta permits it.
4. Do not submit a permission for App Review until the working staging workflow and reviewer material exist.
5. Do not paste the legacy callback `/api/auth/meta/callback` into Valid OAuth Redirect URIs. It is intentionally disabled in the SaaS deployment path.

## Values to configure after the tenant OAuth flow is implemented

Set these as Cloudflare Worker variables/secrets:
- `META_APP_ID` — Meta App ID (not secret).
- `META_APP_SECRET` — Cloudflare secret.
- `META_REDIRECT_URI` — exact HTTPS callback URL implemented by the tenant-aware Worker route.
- `META_GRAPH_VERSION` — currently configured as `v27.0`; verify the supported version again at release time.
- `TOKEN_ENCRYPTION_KEY` — base64-encoded random 32-byte key stored as a Cloudflare secret.

The exact `META_REDIRECT_URI` and Meta Valid OAuth Redirect URI must match character-for-character, including scheme, hostname, path, and trailing-slash behavior. The final callback URL is intentionally left undecided until the correct tenant-aware route is implemented and the staging Worker hostname is confirmed.

## Release gates

- [ ] Grobaltech business portfolio verification complete.
- [ ] Meta app linked to the correct business portfolio.
- [ ] Tenant-aware Facebook OAuth start and callback implemented.
- [ ] OAuth state bound to the initiating user and workspace; state is single-use and expires.
- [ ] Page tokens encrypted at rest; never returned to the browser or written to logs.
- [ ] Each connection and post is scoped to a verified workspace membership.
- [ ] A Page connection cannot be used by a different workspace without separate authorization.
- [ ] Publishing requires an active workspace, active subscription, plan entitlement, and publisher-capable role.
- [ ] Staging OAuth, disconnect/reconnect, token expiry, and publishing tests pass.
- [ ] App Review submission includes a working reviewer path and complete screencast.
- [ ] Advanced Access approved before opening the integration to general customers.
- [ ] Live publishing confirmed with an explicitly authorized test Page.

## Official references

- Meta App Review FAQs: https://developers.facebook.com/docs/apps/review/faqs/
- Meta Page Graph API reference: https://developers.facebook.com/docs/graph-api/reference/page/
- Meta Graph API Explorer guide: https://developers.facebook.com/docs/graph-api/guides/explorer/
- Meta's Threads API workspace: https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api
- Meta Tech Providers: https://developers.facebook.com/docs/development/release/tech-providers/

This checklist is an implementation plan, not a claim that Meta verification, App Review, Advanced Access, or live publishing has been completed.
