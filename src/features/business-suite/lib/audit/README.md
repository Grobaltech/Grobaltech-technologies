# Business Suite audit (React + Supabase)

Port of all 13 files in the original Smart ERP `src/lib/audit/` folder. Drizzle `withTenant` queries are replaced with the shared Grobaltech Supabase client and explicit `tenant_id` filters. Server websocket broadcasts are replaced by client-readable progress and persisted `business_suite_ai_alerts`.

## Source-file mapping

| Original Smart ERP file | React destination | Status |
|---|---|---|
| accounting-audit.ts | accounting-audit.ts | Converted; runs checks supported by current ledger schema |
| customer-audit.ts | customer-audit.ts | Converted module contract; waiting for customer credit/loyalty tables |
| gift-card-audit.ts | gift-card-audit.ts | Converted module contract; waiting for gift-card tables |
| layaway-audit.ts | layaway-audit.ts | Converted module contract; waiting for layaway tables |
| pos-shift-audit.ts | pos-shift-audit.ts | Converted module contract; waiting for POS shift tables |
| purchase-audit.ts | purchase-audit.ts | Converted module contract; waiting for purchase item/stock/supplier audit tables |
| realtime-hooks.ts | realtime-hooks.ts | Converted to Supabase; sale hook active, other hooks wait for their module schemas |
| runner.ts | runner.ts | Converted to Supabase alert persistence and sequential progress tracking |
| sale-audit.ts | sale-audit.ts | Converted; current sales arithmetic, GL balancing and paid-total checks |
| stock-audit.ts | stock-audit.ts | Converted module contract; waiting for warehouse/stock movement tables |
| supplier-audit.ts | supplier-audit.ts | Converted module contract; waiting for supplier audit history |
| types.ts | types.ts | Converted TypeScript contracts |
| work-order-audit.ts | work-order-audit.ts | Converted module contract; waiting for work-order tables |

## Preserved audit coverage

The original source defines 42 checks across 10 categories: accounting (17), sales (7), purchases (4), stock (3), work orders (3), customers (2), layaways (2), POS shifts (2), suppliers (1), gift cards (1). The categories and check counts remain in the port. Checks that rely on operational tables not yet created in Business Suite deliberately raise `AuditSchemaNotReadyError`; the runner records an error alert rather than reporting a false clean audit.

## Current schema mapping

Active modules use `business_suite_gl_entries`, `business_suite_chart_of_accounts`, `business_suite_accounting_settings`, `business_suite_sales`, `business_suite_payment_entry_allocations`, and `business_suite_ai_alerts`. Every data query is tenant-scoped. The original audit logic requiring journal entries, stock movements, customer/supplier ledgers, work orders, layaways, gift cards, and POS opening/closing entries must be wired when those respective Smart ERP folders are ported.

No new migration is required for this folder. It uses the existing Business Suite AI alerts, accounting, payment, and sales migrations. Those migrations still need deployment to Supabase before runtime use.
