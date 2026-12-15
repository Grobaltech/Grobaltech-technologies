# Business Suite authentication

This folder ports the original Smart ERP authentication helpers to the Grobaltech React + Supabase architecture.

- `account-auth.ts`: shared Grobaltech account sign-in, Google OAuth, user lookup and global sign-out.
- `index.ts`: resolves account authentication into an active Business Suite workspace; workspace access is verified against owner records and active memberships.
- `events.ts`: cross-tab account/workspace login and logout notifications.
- `permission-cache.ts`: five-minute tenant-scoped cache for optional custom-role and built-in-role overrides.
- `rate-limit.ts`: client-side UX throttle only. It is not a brute-force security boundary.
- `require-company.ts`: React-side workspace guard result (401/403 shape rather than NextResponse).
- `resolve-user.ts`: resolves the canonical Supabase Auth user ID and verifies workspace membership.
- `roles.ts`: original role names, permission catalog, categories, labels, business-type filtering, hierarchy and permission helpers.
- `session-manager.ts`: uses Supabase Auth as the source of truth; exposes current-session helpers.

## Architecture changes and limitations

NextAuth handlers, Next.js route responses, Drizzle account tables, bcrypt credential verification, custom JWT signing, and direct server cookie management do not belong in this Vite React client. Authentication is delegated to the central Grobaltech Supabase Auth instance. Business Suite is a workspace context, not a second identity provider.

The original persistent database rate limiter and cross-device session registry require trusted server-side implementation. The included browser throttle is advisory only; individual device-session listing/revocation is not represented as complete. Supabase Auth owns token refresh and global sign-out.

The permission cache expects optional `business_suite_role_permission_overrides` and `business_suite_custom_roles` tables. Those schemas are not created by this port. Until they are provisioned, default role permissions apply. All actual authorization must be enforced by Supabase RLS and trusted RPCs; client permission helpers are for UI gating only.

No separate accounts, passwords, tenant user records, or auth sessions are created by this feature.
