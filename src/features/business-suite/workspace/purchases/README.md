# Purchases

This folder owns the purchasing and procurement module for Grobaltech Business Suite.

## Module responsibilities

- Supplier quotations and comparison
- Purchase requisitions and purchase orders
- Approval workflow and audit trail
- Goods received notes with quantity and condition checks
- Supplier invoice matching
- Purchase returns and supplier credit notes
- Reconciliation hand-off to accounting and inventory

## Folder structure

- `types/`: purchase documents, lines and supplier invoice contracts
- `config/`: document labels, statuses and workflow configuration
- `components/`: summary, workflow, purchase register and invoice control
- `pages/`: purchases workspace page
- `index.ts`: public module exports

## Integration safeguards

- Use the existing Grobaltech Supabase project, authentication and tenant architecture.
- Every document and line must be tenant-scoped and protected by RLS.
- Supplier references must resolve to the active tenant's supplier records.
- Approved receiving records must create inventory ledger movements exactly once.
- Invoice matching must reconcile against ordered and received quantities.
- Payment state belongs to accounting and must not be duplicated here.
- Do not create a separate database, authentication system or Cloudflare Worker.
- Do not enable writes until purchasing tables, approval permissions, stock integration and accounting integration are reviewed and tested.

The current screens are a UI and type foundation only. They do not claim that supplier or purchasing records exist in the database.
