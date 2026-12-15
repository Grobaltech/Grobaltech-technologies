# Business Suite database layer

This folder replaces the original Smart ERP Node/Drizzle database layer with Grobaltech's central Supabase client and tenant model.

## Runtime conversion
- `pool.ts` reuses `src/lib/supabase.ts`; there is no Node `pg` pool, `DATABASE_URL`, or second authentication system.
- `tenant-context.ts` resolves the signed-in user's active Business Suite tenant. PostgreSQL RLS is the final authorization boundary; a client-supplied tenant ID is never sufficient.
- Supabase Data API calls do not support arbitrary client-side transactions. Atomic multi-table workflows must use tenant-guarded PostgreSQL RPCs or trusted Edge Functions.
- `withoutTenant` deliberately rejects client-side cross-tenant bypasses.
- `storage-quota.ts` preserves the original quota thresholds and cache but requires an injected repository adapter; platform plan limits and usage are not duplicated into a Business Suite tenant table.

## Source schema conversion
- Original Smart ERP source: 210 Drizzle table declarations.
- Grobaltech-owned account, tenant, session, subscription, platform billing and super-admin declarations remain in the central platform schema and are not recreated.
- The source `users` table is represented by `business_suite_users`, which links staff profiles and legacy business roles to `auth.users.id`. Password hashes and the legacy super-admin flag are intentionally not migrated; Supabase Auth and Grobaltech platform administration own those concerns.
- All 188 eligible Business Suite source-domain declarations are represented as `business_suite_*` tables.
- The live project contains 201 Business Suite tables, including 13 foundation tables introduced for the Grobaltech implementation.
- `schema.ts` maps the source declarations to Supabase table names and retains the original 210-table inventory.

## Live database state
The migrations in `supabase/migrations` were applied to the connected Grobaltech-technologies Supabase project:
- 201 Business Suite tables; RLS enabled on all 201.
- Every Business Suite table has at least one RLS policy.
- 162 tenant/id composite unique indexes support tenant-safe foreign keys. The singleton settings tables in the source schema intentionally have no `id` column.
- 567 source-derived foreign-key constraints were added and validated; no unvalidated Business Suite foreign keys remained at the last check.
- Source enum domains were translated to text columns with 57 explicit check constraints on newly created tables. Existing foundation tables retain their own constraints where their modern contract differs from the legacy source.
- The eight unique indexes declared in the original Drizzle schema were recreated. Duplicate tenant/id indexes were removed after the advisor identified overlap with existing unique constraints.

## Security and advisor review
- All 201 tables have RLS enabled and at least one policy.
- Nullable-tenant shared reads are limited to intended global reference catalogs; tenant-owned records require membership.
- Payroll tables use the migrated staff role bridge for HR/finance access, and employees can read their own payslips and components.
- The Supabase security advisor still reports 13 authenticated-callable Business Suite SECURITY DEFINER RPCs. They are intentional server-side database workflows and perform tenant/role checks; they must not be granted to `anon`. Review each function before adding any new RPC.
- Performance advisor reports unused indexes because the new feature has no representative workload yet; this is not evidence that those indexes are redundant. It reports no remaining unindexed Business Suite foreign keys or duplicate Business Suite tenant/id indexes.

## Compatibility and remaining integration
The source's original enums are represented as text plus checks, not PostgreSQL enum types. Foundation/source status domains that differed are widened to accept both modern and legacy values (for example sales, purchasing, layaways, receipts and gift cards). Several existing foundation tables intentionally retain newer Grobaltech field contracts and have legacy-compatible columns added rather than being destructively replaced. Review source-to-Supabase aliases before wiring each old query module.

The migration creates schema and security boundaries; it does not automatically port all Drizzle query logic, triggers, transactional workflows, or business rules. Those belong in tenant-guarded RPCs/Edge Functions and repository adapters. Audit, reports, metrics, import jobs, serial-number operations, payroll persistence and other domain modules must use the new table names and approved write paths.

## Important
Do not import Drizzle, `pg`, Next.js response helpers, or the old Smart ERP account/tenant/auth schema into this React feature. Never expose a service-role key to the browser.
