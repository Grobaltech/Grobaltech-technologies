-- Distribute published master timetable entries only to the users entitled to see them.
-- Leadership can review drafts; teachers, learners and guardians only see their own portions.
drop policy if exists "school members read published timetables and leaders read drafts" on public.school_timetable_entries;
drop policy if exists "school members read timetables" on public.school_timetable_entries;

create policy "authorised users read their timetable portion"
on public.school_timetable_entries
for select to authenticated
using (
  (
    status = 'published'
    and (
      private.has_school_role(school_id,array[
        'owner','admin','school_director','headteacher','deputy_headteacher',
        'director_of_studies','assistant_director_of_studies','registrar'
      ]::public.member_role[])
      or exists (
        select 1 from public.school_teacher_assignments ta
        where ta.school_id = school_timetable_entries.school_id
          and ta.academic_year_id = school_timetable_entries.academic_year_id
          and ta.class_id = school_timetable_entries.class_id
          and ta.teacher_user_id = (select auth.uid())
          and ta.active = true
          and (
            ta.is_class_teacher = true
            or ta.subject_id = school_timetable_entries.subject_id
          )
      )
      or exists (
        select 1 from public.school_student_enrolments se
        where se.school_id = school_timetable_entries.school_id
          and se.academic_year_id = school_timetable_entries.academic_year_id
          and se.term_id = school_timetable_entries.term_id
          and se.class_id = school_timetable_entries.class_id
          and se.status = 'active'
          and (school_timetable_entries.stream_id is null or se.stream_id = school_timetable_entries.stream_id)
          and private.can_access_student(se.student_id)
      )
    )
  )
  or (
    status = 'draft'
    and private.has_school_role(school_id,array[
      'owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies'
    ]::public.member_role[])
  )
);
