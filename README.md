# Grobaltech Technologies

Corporate website and integrated multi-school SaaS platform.

## Existing application stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 4
- React Router 7
- Supabase JS client
- Cloudflare Pages / Workers-compatible deployment

The existing corporate website, shop pages, visual sections and interactions remain in the same application.

## School management platform

The school platform is integrated into this repository; it is not a separate deployment or a separate Supabase project.

### Current foundation

- School director account registration and sign-in.
- School application submission with a pending-review state.
- Grobaltech platform approval desk.
- School tenant and first owner membership created only after approval.
- Domain preference capture: Grobaltech subdomain or school-owned custom domain.
- Uganda education reference hierarchy: Nursery (Baby/Middle/Top), Primary (P1-P7), O-Level (S1-S4), A-Level (S5-S6).
- Tenant-scoped school, class, stream, student, guardian, enrollment and completion records.
- PostgreSQL Row Level Security policies and composite school-scoped foreign keys.

### Routes

- `/schools/register` — director creates an account and submits the institution.
- `/schools/login` — school account sign-in.
- `/schools/status` — applicant checks review status.
- `/platform` — Grobaltech corporate/platform overview.
- `/platform/schools` — Grobaltech platform approval desk.

### Database setup

The migrations are applied in order to the Grobaltech original Supabase project:

1. `20261129102234_school_saas_foundation.sql`
2. `20261129103000_school_rls_hardening.sql`
3. `20261129133200_grobaltech_platform_operations.sql`
4. `20261129134000_platform_operations_indexes.sql`
5. `20261129135000_platform_audit_triggers.sql`

Then run `supabase/seed.sql` for Uganda's education hierarchy. The company profile seed is included in the platform operations migration.

Set these Cloudflare build variables (not Worker runtime secrets):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (recommended) or `VITE_SUPABASE_ANON_KEY` (legacy-compatible client key)

Never put a Supabase service-role or secret key in a `VITE_*` variable or browser bundle.

New public-schema tables are explicitly granted to the authenticated Data API role in the migration and protected by RLS. School registration requires an authenticated account.

### Bootstrap the first Grobaltech platform administrator

After the intended Grobaltech administrator has created and verified their Supabase Auth account, run this SQL once in the correct project's SQL editor, replacing the email:

```sql
insert into public.platform_admins (user_id, role)
select id, 'super_admin'
from auth.users
where lower(email) = lower('YOUR-ADMIN-EMAIL')
on conflict (user_id) do update
set role = excluded.role, active = true;
```

Platform privileges are not read from user-editable Auth metadata. Do not expose service-role credentials to the frontend.

### Grobaltech company operations

The same central database now also holds Grobaltech's own company profile, platform staff, service catalogue, business leads, school subscription plans, subscriptions, invoices, payment transaction ledger, support tickets, audit records and platform settings. These records are separate from school academic and school-owned finance records and are protected by platform-administrator-only RLS. The `/platform` overview reads live counts; detailed management workspaces are being built in stages.

### School domain lifecycle

- During development, every approved school website is reached through the existing Worker using `/school/<school-slug>`, for example `https://grobaltech-technologies.grobaltechtechnologies.workers.dev/school/green-valley`. The registration form displays this preview address.
- Configure the root hostname in the super-admin **Platform → System settings** workspace using the key `school_subdomain_root`. Store the value as a JSON string, for example `"schools.example.com"`.
- The current `workers.dev` hostname is the single development host; it is not treated as a wildcard DNS zone. Once a permanent Grobaltech domain with wildcard DNS and Worker routing is configured, school subdomains and verified custom hostnames can resolve through `resolve_school_website(hostname)`. The school website remains the same application and tenant; no separate deployment is created per school.
- A school can later add a verified custom domain as an additional domain record. Its pages, published content, branding, theme settings, media references and academic records remain attached to the same `school_id`; switching the primary domain does not copy or recreate website content.
- Cloudflare wildcard DNS/Worker routing and custom-hostname TLS provisioning must be configured after the final Grobaltech root domain is present in the Cloudflare account. Do not use the Tidori Ministries zone for this platform.

### Approval and domain provisioning

Approving an application creates the school tenant, grants its applicant the `owner` membership and creates a domain record. The school remains `pending_setup` until domain routing, DNS verification and workspace setup are completed.

The platform supports both domain paths. The final Grobaltech subdomain root has deliberately not been hardcoded; it must be selected and configured in Cloudflare before subdomains can be activated. Custom domains require DNS ownership verification and Cloudflare hostname configuration. Approval does not falsely mark either domain as live.

### Security model

- Every school-owned operational table carries `school_id`.
- RLS policies resolve memberships from `school_members`.
- Composite foreign keys prevent linking a student, class, stream or term across different schools.
- Platform administrators are stored in `platform_admins`, provisioned by trusted database administration.
- School applications cannot set their own review status, reviewer, or resulting school ID.
- The starter direct `create_school` flow from the supplied prototype is intentionally not used; approval is the only tenant-provisioning path.

## Local development

```bash
npm install
npm run dev
npm run build
```

For Cloudflare Pages, use the existing project deployment and build command `npm run build` with output directory `dist`. No Cloudflare API token is required for dashboard-connected Git deployments.

### Automatic GitHub school website folders

Every school tenant receives a version-controlled website folder in `school-sites/<school-slug>/` after approval. The provisioner exports the school profile, branding, website settings, navigation and each website page into JSON files. It also creates `media/` and `backups/` guidance folders. Media binaries remain in tenant-scoped Supabase Storage; live editable content remains in Supabase and is served by the shared school website application.

The platform Super Administrator can retry or refresh a school's folder from the tenant details screen. Provisioning is idempotent: it updates the existing files for that school rather than creating duplicate folders. This GitHub export is a versioned snapshot and is not the live content database.

**One-time GitHub connection setup:** create a GitHub fine-grained personal access token restricted to the `Grobaltech/Grobaltech-technologies` repository with **Contents: Read and write** permission. In the Grobaltech original Supabase project, open **Edge Functions → Secrets** and add `GITHUB_TOKEN` with that token value. The function defaults to owner `Grobaltech`, repository `Grobaltech-technologies` and branch `main`; optional overrides are `GITHUB_REPOSITORY_OWNER`, `GITHUB_REPOSITORY_NAME` and `GITHUB_DEFAULT_BRANCH`. Never commit the token or expose it to browser code. Once the secret is saved, no function redeployment is required.
