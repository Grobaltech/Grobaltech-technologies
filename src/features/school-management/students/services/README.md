# Student services

Services in this folder own the Supabase data-access workflows for the student domain.

- `registers.service.ts`: loads class registers, enrolments, academic years and terms; loads and saves attendance; creates and ends prefect appointments.

UI components should call these functions and own only presentation, local form state and user feedback. Keep every tenant-scoped query filtered by the authenticated school context, and preserve existing database RLS as the security boundary.

When extracting another workflow, move its query and mutation together, preserve existing validation and partial-failure behaviour, and avoid changing table names or RPC contracts as part of a structural refactor.
