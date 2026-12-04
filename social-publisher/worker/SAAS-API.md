# Social Publisher SaaS API — foundation phase

This API is implemented inside the existing Grobaltech Technologies repository. It is an initial backend foundation, not a production-ready public launch.

## Current endpoints

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/api/saas/health` | Service health and mode | Public |
| POST | `/api/saas/applications` | Submit a customer application | Public, same-origin |
| POST | `/api/saas/bootstrap` | Create the first platform super administrator | One-time bootstrap secret |
| POST | `/api/saas/auth/login` | Authenticate a platform/customer user | Public, same-origin |
| POST | `/api/saas/auth/logout` | Revoke current session | Authenticated cookie, same-origin |
| GET | `/api/saas/auth/me` | Return current identity and platform roles | Authenticated |
| GET | `/api/saas/admin/applications?status=pending` | List applications by status | Super admin or support admin |
| POST | `/api/saas/admin/applications/:id/review` | Mark under review, request information, or reject | Super admin or support admin |

Application submission validates and stores the applicant's details. The current review endpoint intentionally does not mark an application as approved. Approval must be coupled to workspace creation, an owner invitation, and a subscription/payment workflow; that provisioning workflow is the next implementation phase.

## First platform administrator

1. Deploy only to a protected test/staging Worker first.
2. Set `APP_BASE_URL` to the exact HTTPS origin serving the Worker.
3. Add a high-entropy `PLATFORM_BOOTSTRAP_KEY` as a Cloudflare Worker secret.
4. Send one same-origin POST request to `/api/saas/bootstrap` with header `x-platform-bootstrap-key` and JSON fields `email`, `full_name`, and `password`. The password must be at least 12 characters.
5. The first successful call creates the super administrator and an authenticated session. Later bootstrap attempts are rejected.
6. Remove the `PLATFORM_BOOTSTRAP_KEY` secret immediately after successful bootstrap.

Do not place the bootstrap key, passwords, Meta credentials, or token-encryption key in source control or browser code.

## Legacy API protection

The original single-operator endpoints are disabled by default. They return HTTP 410 unless the Worker variable `LEGACY_OPERATOR_MODE=enabled` is explicitly set. Do not enable this compatibility switch in a public SaaS environment. The old operator UI is not the SaaS customer or platform-admin UI.

## Security model

- Passwords are PBKDF2-SHA-256 hashes with per-user random salts.
- Session tokens are random and only SHA-256 token hashes are stored in D1.
- Session cookies are HttpOnly, Secure and SameSite=Lax.
- Platform roles and workspace roles are separate.
- Customer application review is limited to platform roles.
- Tenant data APIs must use `getIdentity` and `getWorkspaceAccess` from `src/security.ts`; never accept a browser-supplied workspace ID without membership validation.
- Publishing must additionally require an active workspace, active subscription, plan entitlement, and publisher-capable workspace role.
- Every administrative state change must be recorded with `writePlatformAudit`.

## Not implemented yet

- Customer-facing application and sign-in screens.
- Application approval and workspace provisioning.
- Owner invitations and password setup.
- Plan administration, subscription assignment, payment confirmation and renewal.
- Tenant-scoped social connection and post APIs.
- Customer workspace UI and platform administration UI.
- Email delivery, password reset and email verification.
- Scheduling, usage limits and provider-specific Meta App Review.
- End-to-end tests, deployment and live Meta publishing verification.

Do not expose the service as a paid public SaaS until these gates are implemented and tested.
