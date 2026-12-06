# Academic services

- `subject-policy.service.ts` loads and saves the school's O-Level subject-selection policy.
- `academic-workflow.service.ts` loads class, stream, year, term, learner, staff, subject, assignment, assessment, enrolment, marks, timetable, report, attendance, competency, progression and school-branding data. It also handles report persistence, assessment publication and learner-photo signed URLs.
- `academic-mutations.service.ts` handles enrolments, teacher allocations, timetable lessons, assessment creation, marks, grading profiles and promotion rules.

The React screens retain presentation, local state, academic calculations, validation and user feedback. Service functions preserve the existing Supabase tables, RPC, selected columns, conflict targets, storage bucket, school filters and non-fatal staff-directory behavior. No schema changes are included.

Supabase Row Level Security remains the authoritative tenant and permission boundary.
