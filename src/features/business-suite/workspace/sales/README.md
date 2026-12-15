# Sales

This folder owns the sales and customer billing module for Grobaltech Business Suite.

## Module responsibilities

- Customer quotations and price offers
- Sales orders and order approval
- Order fulfilment and dispatch coordination
- Invoices, receipts and credit notes
- Customer returns, inspection and refund requests
- Sales history and outstanding invoice visibility

## Folder structure

- `types/`: sales documents, line items and return contracts
- `config/`: document labels, statuses and workflow configuration
- `components/`: summary, workflow, sales register and returns panel
- `pages/`: sales workspace page
- `index.ts`: public module exports

## Integration safeguards

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Every document, line and return must be tenant-scoped and protected by RLS.
- Customer references must resolve to the active tenant's customer records.
- POS checkout and back-office sales must share a consistent sale/document model.
- Fulfilment must use inventory reservations and stock ledger movements; never adjust stock silently.
- Invoice numbering, tax, discounts and totals must be calculated and validated server-side.
- Payment and refund state must reconcile with accounting and the payment provider.
- Returns must reference the original invoice and follow inspection/approval rules.
- Do not create a separate database, authentication system or Cloudflare Worker.
- Do not enable writes until sales tables, document numbering, role permissions, inventory integration and accounting integration are reviewed and tested.

The current screens are a UI and type foundation only. They do not claim that sales, customer, invoice, payment or stock records exist in the database.
