# School Finance

This module owns school financial workflows and their data-access services. It uses the existing central Supabase project and the established `school_id` tenant boundary. It does not create a new database, Worker, or parallel ledger.

## Current structure

- `services/finance.service.ts`: fee schedules, term assessments, fee payments, receipt-backed collections, expense history and expense recording.
- `payroll/SchoolStaffCompensation.tsx`: staff appointments, salary components and payroll interface.
- `payroll/services/compensation.service.ts`: staff appointments, salary add-ons, payroll runs and payroll payments.
- `index.ts`: public exports for the finance module.

The existing School Operations screen remains the presentation surface for learner, staff, academic and financial workflows. Its fee and expense data access now delegates to this finance module. The existing payroll screen is also loaded from the finance module.

## Folder conventions

Add `components/`, `pages/`, `hooks/`, `types/` and `utils/` only when a real implementation needs them. Keep payroll-specific code under `payroll/`; do not duplicate shared finance logic.

## Data and security

- Use the existing Supabase client.
- Every tenant query and mutation is scoped by the authenticated school ID and backed by database RLS.
- Preserve the existing fee assessment/payment allocation and receipt-number database rules.
- Existing fee payment validation, overpayment protection, term allocation and generated receipt numbers remain enforced by Supabase database functions and triggers.
- Preserve existing school payroll tables and appointment workflows.
- UGX is the default currency; retain the stored currency code for multi-currency records.
- Never place provider credentials or service-role keys in frontend source.

## Compatibility

The former staff compensation component and service paths remain thin re-exports so existing imports continue to work. New code should import payroll and finance functionality from this module.
