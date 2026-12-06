# Academic subject policy services

The O-Level subject-selection persistence and retrieval logic lives in `services/subject-policy.service.ts`.

The screen retains the 8-compulsory plus learner-selected elective policy, validation, user feedback, and the `canManage` presentation/interaction gate. The service preserves the existing Supabase tables, query filters, conflict target and payload fields. No schema changes are included.

All school-specific reads and writes retain the `school_id` scope and continue to rely on Supabase Row Level Security for authorization.
