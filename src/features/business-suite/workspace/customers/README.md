# Customers

This folder owns the customer relationship and account directory module for Grobaltech Business Suite.

## Module responsibilities

- Individual, business and institutional customer profiles
- Customer codes, contact persons and communication details
- Billing and delivery addresses and tax identifiers
- Customer account status and duplicate detection
- Approved credit limits and account balance visibility
- Customer activity timeline across quotations, orders, invoices, payments and returns

## Folder structure

- `types/`: customer, contact, credit status and activity contracts
- `config/`: customer categories, statuses and directory sections
- `components/`: summary, directory, credit and activity panels
- `pages/`: customers workspace page
- `index.ts`: public module exports

## Integration safeguards

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Customer records and related contacts must be tenant-scoped and protected by RLS.
- Enforce unique customer codes per tenant and carefully handle duplicate phone/email matches.
- Keep personal contact details private and expose only fields permitted by the current user's role.
- Credit limits require explicit approval and must be checked by server-side sales workflows.
- Outstanding balances must derive from posted invoices, credit notes and reconciled payments; do not store a second independently editable balance.
- Sales and POS must reference the same customer identity model.
- Do not create a separate database, authentication system or Cloudflare Worker.
- Do not enable writes until customer tables, tenant RLS, duplicate detection and Sales/POS/Accounting integrations are reviewed and tested.

The current screens are a UI and type foundation only. They do not claim that customer profiles, contacts, credit limits or balances exist in the database.
