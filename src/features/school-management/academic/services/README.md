# Academic services

- `subject-policy.service.ts` loads and saves the school's O-Level subject-selection policy.
- `academic-workflow.service.ts` loads the data required by class enrolment, teacher allocation, timetabling, assessments, marks and report-card screens.

The React screens retain presentation, local state, academic calculations, validation and user feedback. The service functions preserve the existing Supabase tables, RPC, selected columns, storage bucket, school filters and existing non-fatal staff-directory behavior. No schema changes are included.

Write operations will continue moving into this folder as the academic workflow is refactored. Supabase Row Level Security remains the authoritative tenant and permission boundary.
