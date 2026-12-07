# Suppliers

This folder owns supplier relationship and payable-register foundations for Grobaltech Business Suite.

## Module responsibilities

- Supplier profiles for individuals, businesses, manufacturers, distributors and service providers
- Supplier codes, contacts, addresses and tax identifiers
- Agreed payment terms and settlement currencies
- Supplier invoice register and payable status
- Purchase history, delivery reliability, returns and supplier performance

## Folder structure

- `types/`: supplier, contact, invoice, payable and activity contracts
- `config/`: supplier categories, account states and payment terms
- `components/`: summary, directory, terms, invoices and performance panels
- `pages/`: suppliers workspace page
- `index.ts`: public module exports

## Integration safeguards

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Scope supplier records and contacts to the active tenant and enforce access through RLS.
- Enforce supplier codes per tenant and review duplicate tax identifiers, phone numbers and email addresses.
- Supplier invoices should match approved purchase orders and goods-received records before becoming payable.
- Payable balances must reconcile to posted supplier invoices, credit notes and payments; do not maintain a separate editable total.
- Purchase, Inventory and Accounting must reference the same supplier identity.
- Payment terms and supplier bank/payment details require role-based access and approval history.
- Do not create a separate database, authentication system or Cloudflare Worker.
- Do not enable writes until supplier tables, tenant RLS, purchase matching and accounting permissions are reviewed and tested.

The current screens are a UI and type foundation only. They do not claim that supplier profiles, invoices, payments or payable balances exist in the database.
