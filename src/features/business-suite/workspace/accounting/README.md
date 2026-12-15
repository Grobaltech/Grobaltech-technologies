# Accounting

This folder owns the accounting module for Grobaltech Business Suite.

## Scope

- Tenant-specific chart of accounts: assets, liabilities, equity, income and expenses.
- Double-entry journal entries with debit/credit balancing and approval.
- Cash tills, bank accounts, statement matching and reconciliation.
- Expense capture, classification, supporting documents, approval and payment.
- Trial balance, general ledger, profit and loss, balance sheet and cash-flow reports.
- Future integrations with Sales, POS, Purchases, Suppliers, Customers and Inventory.

## Folder structure

- `types/`: account, journal, financial account and expense contracts.
- `config/`: labels, statuses and accounting section definitions.
- `components/`: focused accounting panels.
- `pages/`: workspace accounting page.
- `index.ts`: public module exports.

## Financial integrity requirements

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Scope every record to the active Business Suite tenant and enforce access with database RLS.
- Journal posting must be server-validated and balanced; clients must not calculate trusted ledger totals.
- Posted entries must be immutable; corrections should use controlled reversals with audit history.
- Use consistent currency precision, accounting periods, source-document references and idempotency controls.
- Sales receipts, purchase invoices, supplier settlements, expenses, refunds and inventory costs must post through controlled integrations rather than duplicate ledgers.
- Financial statements must derive only from posted ledger entries and respect reporting periods.
- Separate preparation, approval and posting permissions; protect sensitive financial reports.
- Keep category-specific tax and operational behaviour configurable.

## Current status

The page and typed UI foundation are present. No accounting tables, chart of accounts, journals, balances, expense records, reconciliation results or financial statements are connected yet. Transaction creation, posting and reporting remain disabled until the schema, RLS, audit controls and integrations are reviewed and tested.

No separate database, D1 database, authentication system or Cloudflare Worker is introduced.
