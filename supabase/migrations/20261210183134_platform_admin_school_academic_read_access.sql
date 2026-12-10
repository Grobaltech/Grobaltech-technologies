-- Allow active Grobaltech platform administrators to read school academic records
-- across tenants. Ordinary school users remain restricted by the existing
-- school-membership and learner-portal RLS policies.

create policy "platform admins read school student enrolments"
on public.school_student_enrolments
for select
to authenticated
using (private.is_platform_admin());

create policy "platform admins read school assessments"
on public.school_assessments
for select
to authenticated
using (private.is_platform_admin());

create policy "platform admins read school assessment marks"
on public.school_assessment_marks
for select
to authenticated
using (private.is_platform_admin());

create policy "platform admins read student attendance"
on public.student_attendance_records
for select
to authenticated
using (private.is_platform_admin());

create policy "platform admins read school timetables"
on public.school_timetable_entries
for select
to authenticated
using (private.is_platform_admin());

create policy "platform admins read school teacher assignments"
on public.school_teacher_assignments
for select
to authenticated
using (private.is_platform_admin());

create policy "platform admins read school staff appointments"
on public.school_staff_appointments
for select
to authenticated
using (private.is_platform_admin());
