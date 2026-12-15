# Business Suite integrity audit

Port of the original 13-file Smart ERP audit folder. All 10 categories and their original 42-check inventory are represented. The checks listed below are the ones currently executable against the migrated schema; some source checks remain documented but are not yet implemented because their original source-of-truth fields or ledger semantics are absent.

## Modules
- Accounting: ledger voucher balance, account balance reconciliation, orphan parent accounts, duplicate voucher numbers, posting-date checks and account-type consistency. Some legacy checks are not available in the current chart/ledger contract (for example `allow_negative`, journal/payment source-voucher reconciliation and closed accounting periods).
- Sales: sale arithmetic, line subtotal, confirmed payment total and GL balancing. Stock/customer-credit/activity-log checks are not in this module.
- Purchases: purchase arithmetic, item totals, payment allocations and purchase stock receipt references.
- Stock: negative warehouse balances, missing tenant item/warehouse references and movements attached to void/missing sales or cancelled/missing purchases. Movement-vs-opening-stock reconciliation is intentionally not inferred because no opening-stock baseline is recorded in the movement stream.
- Customers: customer credit balance and loyalty-point balance versus their latest ledger transaction.
- Suppliers: supplier balance compared with unpaid purchase invoices. This is a proxy reconciliation; opening balances, credit notes and journal-entry payables must be considered before acting on a finding.
- Work orders: services/parts subtotal, invoice sale linkage and invoice total comparison.
- Layaways: paid amount versus payment records and completed layaway sale linkage.
- Gift cards: current balance versus latest transaction.
- POS shifts: submitted closing total and transaction count versus sales assigned to the opening shift.

## Runtime
- All module reads are made through the shared Supabase client and include the tenant ID.
- The runner persists findings to `business_suite_ai_alerts`, tracks progress in memory per Worker/browser instance, and catches module failures separately.
- The AI alerts table and tenant RLS policies must exist before the runner can persist findings.
- Large tenants may exceed client-side query limits; use paginated reads or move expensive audits to a tenant-checked Edge Function/RPC before production-scale runs.

## Notes
Audit findings are diagnostic. They do not automatically alter balances, stock, payments, invoices or accounting entries. Review source transactions before making corrections. No build or tests were run.
