# Business Suite admin services

Converted from the four original files in `ravindu2012/retail-smart-erp/src/lib/admin/`.

| Original source | React/Supabase destination |
| --- | --- |
| `audit.ts` | `audit.ts` — tenant-scoped administrator audit events |
| `index.ts` | `index.ts` — public exports |
| `rate-limit.ts` | `rate-limit.ts` — atomic PostgreSQL rate limiting |
| `session.ts` | `session.ts` — Grobaltech Auth plus tenant-scoped 15-minute admin activity sessions |

## Platform adaptations

- The original `super_admins` password table and `admin_session` HTTP-only cookie are not recreated. Business Suite uses the existing Grobaltech Supabase Auth identity.
- Original super-admin access is represented by an active Business Suite `owner` or `admin` membership. A tenant ID is accepted by session and rate-limit helpers; when omitted, exactly one eligible workspace must be available.
- The inactivity timeout remains 15 minutes and is enforced by PostgreSQL session RPCs.
- Rate limiting is atomic and keyed by authenticated user, tenant, and endpoint. Browser-supplied IP addresses are deliberately not trusted as security identities.
- Audit events are tenant-scoped and record the authenticated actor. Database RLS and the admin-membership check enforce access.

The migration `20261215130000_business_suite_admin_foundation.sql` must be applied before these services can run. No migration has been applied automatically.
