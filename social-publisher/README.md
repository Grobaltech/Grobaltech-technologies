# Grobaltech Social Media Publisher

The Social Media Publisher is a product feature of the Grobaltech Technologies platform. Its code remains in this repository under `social-publisher/`, alongside other platform features such as the school management system. It is not a separate GitHub repository.

The feature has its own Worker backend and user experience within this monorepo. It may be independently routed or deployed as an application experience while remaining part of the Grobaltech platform.

## Product model

This is an approval-based, paid, multi-customer SaaS:

1. A visitor submits a customer application.
2. Grobaltech reviews the application.
3. On approval, Grobaltech provisions a customer workspace and owner invitation.
4. Grobaltech assigns a subscription plan and confirms payment.
5. The customer activates the account and connects their own social accounts.
6. Publishing is permitted only while the workspace, subscription, plan entitlement and user permission are valid.

Platform roles (`super_admin`, `support_admin`, `billing_admin`) are separate from workspace roles (`owner`, `admin`, `editor`, `publisher`, `viewer`). All customer data must be scoped by workspace membership.

## Repository layout

- `worker/` — Cloudflare Worker API, D1 schema, migrations and static application assets.
- `worker/src/security.ts` — password, session, platform-role and workspace-access primitives.
- `worker/src/saas-api.ts` — initial customer application, bootstrap, authentication and application-review endpoints.
- `worker/migrations/` — additive D1 migrations.
- `SAAS-ARCHITECTURE.md` — product and tenant-isolation architecture.
- `META-INTEGRATION.md` — Facebook/Threads app configuration, permissions and App Review release gates.
- `worker/SAAS-API.md` — implemented API endpoints, bootstrap instructions and remaining release gates.

## Current implementation status

Implemented in the development branch:
- Additive multi-tenant D1 schema foundation.
- PBKDF2 password hashing and verification.
- Hashed session tokens and secure session cookies.
- Separate platform and workspace role definitions.
- Workspace membership and subscription permission helpers.
- Public customer application submission endpoint.
- One-time first-super-admin bootstrap endpoint.
- SaaS login, logout and current-identity endpoints.
- Platform application queue and review-state endpoints.
- Public application form and SaaS sign-in screen.
- Initial platform application-review interface for super admins and support admins.
- Super-admin approval provisions a workspace, pending subscription, payment record and hashed seven-day owner invitation in a D1 batch.
- Owner invitation acceptance creates a customer account or securely joins an existing account to its workspace.
- Invitation reissue is available while no owner has accepted.
- Billing admins and super admins can create plans and inspect subscription/payment queues.
- Manual payment confirmation activates the subscription and workspace for the plan duration.
- Customer identity endpoint returns only the signed-in user's workspace memberships and subscription state.
- Legacy single-operator API disabled by default.
- Meta Facebook/Threads integration and App Review checklist.

Not yet implemented:
- Automated email delivery for owner invitations.
- Automated payment-provider integration, recurring renewals, refunds and reconciliation.
- Plan editing/deactivation and subscription upgrades/downgrades.
- Tenant-aware Facebook OAuth and tenant-scoped social connection/post APIs.
- Customer workspace publishing interface.
- Password recovery and email verification.
- Threads publishing adapter, scheduling and media uploads.
- Automated tests, staging deployment, Meta App Review and live publishing verification.

**This is not yet ready for paid public customers.** The current screens support application intake, review, workspace provisioning, owner invitation acceptance, plan creation and manual payment activation. They do not yet provide customer social publishing or automated email/payment-provider processing. Do not apply migrations to production or advertise live publishing until the remaining controls and end-to-end tests are complete.

## D1 database

Continue using the existing Cloudflare D1 database:
- Name: `grobaltech-social-publisher`
- ID: `f11dce07-3341-449e-b19d-9ca62a927702`

Do not create a replacement database without a deliberate migration plan. The initial SaaS migration is at `worker/migrations/0002_saas_multitenant.sql`. It has been committed to GitHub but must be validated and applied deliberately; it has not been applied to the live database.

## Cloudflare configuration

The Worker config is in `worker/wrangler.toml`. Keep credentials in Cloudflare Worker secrets, never in GitHub or browser assets.

Required values include:
- `APP_BASE_URL` — exact HTTPS origin used by the Worker.
- `PLATFORM_BOOTSTRAP_KEY` — high-entropy one-time first-admin bootstrap secret; remove it immediately after bootstrap.
- `META_APP_ID`, `META_APP_SECRET`, `META_REDIRECT_URI` — Meta OAuth configuration only after the tenant-aware callback route is implemented.
- `TOKEN_ENCRYPTION_KEY` — base64-encoded random 32-byte AES-GCM key.

The legacy `OPERATOR_PASSWORD` path is not part of the SaaS login. Legacy single-operator APIs are disabled unless `LEGACY_OPERATOR_MODE=enabled`; do not enable that switch in a public SaaS environment.

## Deployment and verification

Deploy from the Worker directory only after reviewing the migration and code. Use a staging Worker first. Verify:
1. D1 migration succeeds on a non-production copy.
2. First-admin bootstrap can run once only.
3. Invalid credentials and expired sessions are rejected.
4. Application submission and platform review permissions behave correctly.
5. Workspace APIs cannot read another tenant's records.
6. Publishing is blocked for unpaid, expired, suspended or unauthorized workspaces.
7. Meta OAuth and actual Page publishing work with the intended app permissions.

No live deployment or Meta publishing test is claimed by this repository documentation.
