# Business Suite accounting

This folder is the React/Supabase adaptation of the original
`ravindu2012/retail-smart-erp/src/lib/accounting/` module.

## Converted files

| Original source | Business Suite destination | State |
|---|---|---|
| `default-coa.ts` | `default-coa.ts` | Ported verbatim; source comparison verified |
| `gl.ts` | `gl.ts` | React/Supabase service; ledger writes use an atomic PostgreSQL RPC |
| `payment-entry.ts` | `payment-entry.ts` | Payment posting, allocations, ledger movements, schedule calculation, and entry numbering adapted |
| `reports.ts` | `reports.ts` | Trial balance, P&L, balance sheet, and paginated GL detail |
| `validate-config.ts` | `validate-config.ts` | Client-safe preflight guard; replaces NextResponse with a typed thrown error |
| `auto-post.ts` | `auto-post.ts` | All 18 posting workflows ported; source calculation rules retained, data access and ledger posting adapted to Supabase |

## Supabase foundation

The accounting migrations add tenant-scoped fiscal years, chart of accounts,
accounting settings, payment modes, general-ledger entries, payment entries,
allocations, payment schedules, purchases, and the payment sub-ledger.

- `20261215120000_business_suite_accounting_foundation.sql`
- `20261215123000_business_suite_payment_accounting.sql`

All GL posting is performed by a database function in one transaction. The
browser does not insert individual GL lines or update account balances itself.
Tenant access is checked inside the database functions as well as through RLS.

## Transaction integration constraints

All 18 source posting workflows are present in `auto-post.ts`. The original
posting calculations, required-account checks, tax breakdown handling, payment
method resolution, return reversals, and voucher types have been retained. Its
Drizzle settings and payment-mode lookups now use the central Supabase client,
and ledger writes call the atomic `business_suite_create_gl_entries` RPC.

The posting functions still need to be wired to their corresponding sales,
purchase, stock, work-order, gift-card, customer-credit, POS-shift, layaway,
and commission workflows as those modules are converted. The current database
foundation does not yet include every source ERP operational table. The GL RPC
is deliberately limited to accounting-authorized roles; cashier-triggered
posting must be invoked through a trusted workflow rather than granting cashiers
arbitrary journal-entry privileges.

## Integration notes

- The migrations are committed for review; they have not been applied to the
  central Supabase project.
- No production data or schema was changed by these commits.
- The React services use the existing central Supabase client and Grobaltech
  tenant access model; no separate database or authentication system is added.
- Run the repository build and apply migrations in a controlled environment
  before enabling accounting workflows.
