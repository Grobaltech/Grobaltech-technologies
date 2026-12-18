drop policy if exists "school members read timetables" on public.school_timetable_entries;
create policy "school members read published timetables and leaders read drafts"
on public.school_timetable_entries for select to authenticated
using (
 private.has_school_role(school_id,array[
  'owner','admin','school_director','headteacher','deputy_headteacher',
  'director_of_studies','assistant_director_of_studies','registrar',
  'class_teacher','subject_teacher','teacher','general_teacher'
 ]::public.member_role[])
 and (
  status='published'
  or private.has_school_role(school_id,array[
   'owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies'
  ]::public.member_role[])
 )
);
