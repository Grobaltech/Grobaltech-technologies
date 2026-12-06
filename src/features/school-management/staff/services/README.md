# Staff compensation services

This module owns Supabase access for staff appointments, salary add-ons, payroll runs, payroll items and salary payments.

## Boundary
- `compensation.service.ts` owns loading and persistence operations.
- `SchoolStaffCompensation.tsx` owns form state, validation, payroll calculations, confirmation prompts, notices and presentation.
- The service retains the existing table names, selected columns and write payloads. No schema migration is part of this extraction.

## Tenant safety
Every school-scoped read and mutation retains its `school_id` filter or writes the supplied `school_id`. Supabase Row Level Security remains the authoritative access boundary; callers must continue passing the active school ID.

## Partial operations
Creating an appointment and its optional salary add-ons remains a two-step operation. If add-ons fail, the error explicitly reports that the appointment itself was saved. Payroll run creation and payroll item insertion also remain separate; an item failure reports that the run was created so it can be investigated without silently retrying and creating a duplicate run.
