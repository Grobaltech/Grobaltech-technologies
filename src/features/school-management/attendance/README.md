# Attendance

Learner attendance registers, boarding sessions, late arrivals, absence reasons, period summaries and term-locked history.

## Implemented structure

- `SchoolAttendance.tsx`: daily class register and attendance-history workspace, integrated into the School Dashboard.
- `services/attendance.service.ts`: tenant-scoped academic setup, term enrolments, learner roster, attendance writes and paginated history reads.
- `index.ts`: public exports for the attendance feature.

## Register capabilities

- Select academic year, term, class, date and session.
- Record present, absent, late, excused, sick and permission statuses.
- Capture arrival time and remarks/reasons.
- Search the class list and review status totals before saving.
- Separate school-day, morning winter and evening prep sessions. Winter and prep registers include boarders only.
- Dates are constrained to the selected term.
- Closed terms are read-only in the interface and are independently protected by the database trigger.

## History and summaries

- Weekly, monthly and full-term history filters.
- Per-period totals and an attendance rate based only on recorded entries. Unrecorded calendar dates are not incorrectly counted as absences.
- Daily breakdown of present, absent, late, excused and other statuses.
- History is loaded for learners enrolled in the selected class and term, including historical enrolments, and paginated to avoid the Supabase row cap.

## Existing database model

- `student_attendance_records` stores school, learner, date, session, status, arrival time, remarks, demo-data flag and recorder.
- Unique attendance identity is school + learner + date + session.
- `school_student_enrolments`, `students` and `persons` provide class membership and learner identity.
- Supported session values are `school_day`, `winter` and `prep`.
- Existing RLS policies govern reading, recording and updating attendance.
- The database trigger `guard_attendance_for_closed_terms` rejects inserts, updates and deletes for dates within closed terms.

## Architecture rules

- Use the central Supabase project and authenticated user identity.
- Scope every query and write by the active `school_id`; resolve class membership through term enrolments.
- Do not add duplicate attendance tables, a separate Worker, or another database.
- Preserve existing routes, shared theme, role permissions and compatibility imports.
- Attendance permissions in the dashboard align with the existing database insert policy.
