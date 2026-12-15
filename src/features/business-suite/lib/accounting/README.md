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
| `auto-post.ts` | — | Not yet ported; see constraints below |

## Supabase foundation

The accounting migrations add tenant-scoped fiscal years, chart of accounts,
accounting settings, payment modes, general-ledger entries, payment entries,
allocations, payment schedules, purchases, and the payment sub-ledger.

- `20261215120000_business_suite_accounting_foundation.sql`
- `20261215123000_business_suite_payment_accounting.sql`

All GL posting is performed by a database function in one transaction. The
browser does not insert individual GL lines or update account balances itself.
Tenant access is checked inside the database functions as well as through RLS.

## Remaining source dependency: auto-post

The original `auto-post.ts` contains 18 posting workflows for sales, purchases,
payments, stock movements, work orders, gift cards, customer credit, POS shift
variance, layaways, commissions, and related operations. It is not a browser
module: it accepts a Drizzle transaction and reads/writes numerous original
ERP tables (including sales, purchase, stock, work-order, gift-card, and
commission records). Those original tables and their business-suite equivalents
are not all present yet.

It must be ported as transaction-safe Supabase database/Edge Function logic and
connected to each corresponding module workflow. Copying the Drizzle source into
the React bundle or replacing it with a generic "post voucher" wrapper would
break its security and business rules, so this file is deliberately not
represented as complete.

## Integration notes

- The migrations are committed for review; they have not been applied to the
  central Supabase project.
- No production data or schema was changed by these commits.
- The React services use the existing central Supabase client and Grobaltech
  tenant access model; no separate database or authentication system is added.
- Run the repository build and apply migrations in a controlled environment
  before enabling accounting workflows.
