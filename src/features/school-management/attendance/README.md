# Attendance

Daily learner attendance registers, class-based records, boarding sessions, late arrivals, absence reasons, corrections and term-locked history.

## Implemented structure

- `SchoolAttendance.tsx`: daily class register workspace integrated into the school dashboard.
- `services/attendance.service.ts`: school-scoped setup, enrolment, roster, history and save operations.

## Existing database model

- `student_attendance_records` stores learner, school, date, session, status, arrival time, remarks and recorder.
- Unique attendance identity is school + learner + date + session.
- `school_student_enrolments`, `students` and `persons` provide the class roster and learner identity.
- Supported sessions are `school_day`, `winter` and `prep`; winter and prep registers include boarders only.
- Existing RLS policies govern who may read, record and update attendance.
- The database trigger `guard_attendance_for_closed_terms` rejects writes to dates within closed terms. The UI reflects this lock but does not replace database enforcement.

## Architecture rules

- Use the central Supabase project and authenticated user identity.
- Scope every query and write by the active `school_id`; resolve class membership through active term enrolments.
- Do not add duplicate attendance tables, a separate Worker, or another database.
- Preserve existing routes, shared theme and compatibility imports.
- Future attendance history/reporting must respect the same term-closure rule.
