# School Finance

This module owns school financial workflows and their data-access services. It uses the existing central Supabase project and the established `school_id` tenant boundary. It does not create a new database, Worker, or parallel ledger.

## Current ownership

- `payroll/`: staff appointments, salary components, payroll runs and payroll payments. The existing compensation UI and service have been relocated here.
- Fee schedules, term assessments, fee payments and receipts: currently rendered through the finance section of `operations/SchoolOperations.tsx`. Keep this as the active implementation until its UI and data access can be extracted as one tested change.
- Expenses: currently rendered through the same operations finance section and stored in `school_expenses`.

## Folder conventions

Add `components/`, `pages/`, `services/`, `hooks/`, `types/` and `utils/` only when a real module implementation needs them. Keep payroll-specific code under `payroll/`; do not duplicate shared finance logic.

## Data and security

- Use the existing Supabase client.
- Every tenant query and mutation must be scoped by the authenticated school ID and backed by database RLS.
- Preserve the existing fee assessment/payment allocation and receipt-number database rules.
- Preserve existing school payroll tables and appointment workflows.
- UGX is the default currency; retain the stored currency code for multi-currency records.
- Never place provider credentials or service-role keys in frontend source.

## Compatibility

The former staff compensation component and service paths remain thin re-exports so existing imports continue to work. New code should import payroll from this finance module.
