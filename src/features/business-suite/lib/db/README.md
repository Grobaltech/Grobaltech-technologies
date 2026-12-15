# Business Suite database layer

This folder replaces the original Smart ERP Node/Drizzle database layer with the central Grobaltech Supabase client.

## Runtime conversion
- `pool.ts` reuses the existing `src/lib/supabase.ts` client; there is no Node `pg` pool, `DATABASE_URL`, or second auth system.
- `tenant-context.ts` resolves an active Business Suite tenant for the signed-in user and passes the shared client plus verified access context to the callback.
- PostgreSQL RLS remains the final tenant boundary. Client-supplied tenant IDs are not authorization.
- Supabase Data API calls do not support arbitrary client-side transactions. Atomic multi-table operations must use tenant-guarded PostgreSQL RPCs.
- `withoutTenant` deliberately rejects client-side cross-tenant bypasses; privileged cross-tenant work belongs in trusted server workflows.
- `storage-quota.ts` preserves the source thresholds and 60-second cache but requires a repository adapter because the original Drizzle `tenant_usage` and subscription-tier tables are not part of the central platform schema.

## Source schema inventory
`schema.ts` records all 210 table declarations from the original Smart ERP schema and separately lists the currently provisioned Business Suite foundation and first operational tables. This is an inventory, not a claim that all 210 operational tables have been migrated. Platform identities, tenant records, account billing, and authentication remain in Grobaltech's central platform schema.

## Current database foundation
The currently provisioned Business Suite tables are the names in `BUSINESS_SUITE_TABLES` (44 tables after the POS/accounting foundation and the first inventory/customer/supplier group). Their migrations are in `supabase/migrations`; they were applied to the connected Grobaltech-technologies Supabase project during this work. Remaining Smart ERP operational tables must be migrated in domain groups with tenant_id, composite tenant foreign keys, indexes, and RLS policies before their old modules can be wired.

## Important
Do not import Drizzle, `pg`, Next.js response helpers, or the old Smart ERP account/tenant/auth schema into this React feature. Never expose a service-role key to the browser.
