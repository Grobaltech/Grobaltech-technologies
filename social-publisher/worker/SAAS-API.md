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
| GET/POST | `/api/saas/admin/plans` | List or create subscription plans | Super admin or billing admin |
| POST | `/api/saas/admin/applications/:id/approve` | Approve application and provision workspace, pending subscription/payment and owner invitation | Super admin only |
| POST | `/api/saas/admin/workspaces/:id/owner-invitation` | Reissue an unaccepted owner invitation | Super admin only |
| POST | `/api/saas/invitations/accept` | Accept owner invitation and create/join user account | Invitation token; existing accounts must authenticate |
| GET | `/api/saas/admin/subscriptions?status=pending_payment` | List subscriptions and payment status | Super admin or billing admin |
| POST | `/api/saas/admin/subscriptions/:id/confirm-payment` | Manually confirm payment and activate workspace subscription | Super admin or billing admin |

The static portal now provides a public customer application form, SaaS sign-in, application review, plan creation, application approval/provisioning, invitation acceptance/reissue, subscription payment queue, and manual payment confirmation. Customer social publishing screens are not yet available.

Application approval is a separate super-admin action. It creates a customer workspace, a pending subscription, a pending payment record, and a seven-day owner invitation in one D1 batch. The invitation token is stored only as a hash; the plaintext invitation URL is returned once to the super-admin for secure delivery. An unaccepted invitation can be reissued from the approved application queue.

Payment confirmation is currently manual: a super admin or billing admin records the payment provider/reference after independently verifying receipt. Confirmation activates the subscription and workspace for the plan's configured number of days. This is not yet a Pesapal or other payment-provider webhook integration.

## First platform administrator

1. Deploy only to a protected test/staging Worker first.
2. Set `APP_BASE_URL` to the exact HTTPS origin serving the Worker.
3. Add a high-entropy `PLATFORM_BOOTSTRAP_KEY` as a Cloudflare Worker secret.
4. Send one same-origin POST request to `/api/saas/bootstrap` with header `x-platform-bootstrap-key` and JSON fields `email`, `full_name`, and `password`. The password must be at least 12 characters.
5. The first successful call creates the super administrator and an authenticated session. Later bootstrap attempts are rejected.
6. Remove the `PLATFORM_BOOTSTRAP_KEY` secret immediately after successful bootstrap.

Do not place the bootstrap key, passwords, Meta credentials, or token-encryption key in source control or browser code.

## Legacy API protection

The original single-operator API routes are disabled by default. They return HTTP 410 unless the Worker variable `LEGACY_OPERATOR_MODE=enabled` is explicitly set. Do not enable this compatibility switch in a public SaaS environment. The original single-operator UI and API are not the SaaS flow.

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

- Automated email delivery for owner invitations.
- Automated payment-provider integration, recurring renewals, refunds and payment reconciliation.
- Subscription plan editing/deactivation and subscription upgrades/downgrades.
- Tenant-aware Facebook OAuth and tenant-scoped social connection/post APIs.
- Customer workspace publishing interface and complete tenant-scoped provider APIs.
- Billing administration, email delivery, password reset and email verification.
- Threads publishing adapter, scheduling and usage limits.
- End-to-end tests, staging deployment and live Meta publishing verification.

Do not expose the service as a paid public SaaS until these gates are implemented and tested. See `../META-INTEGRATION.md` for the Meta setup and App Review checklist.
