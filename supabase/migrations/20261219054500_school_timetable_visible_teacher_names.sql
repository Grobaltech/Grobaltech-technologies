create or replace function public.school_list_timetable_staff(
 p_school_id uuid,p_academic_year_id uuid,p_term_id uuid
)
returns table(user_id uuid,full_name text)
language sql
stable
security definer
set search_path=''
as $$
 select distinct on (ta.teacher_user_id)
  ta.teacher_user_id,
  coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name','')::text
 from public.school_teacher_assignments ta
 join auth.users u on u.id=ta.teacher_user_id
 where ta.school_id=p_school_id
  and ta.academic_year_id=p_academic_year_id
  and ta.active=true
  and exists(
   select 1 from public.school_timetable_entries te
   where te.school_id=p_school_id and te.academic_year_id=p_academic_year_id
    and te.term_id=p_term_id and te.teacher_user_id=ta.teacher_user_id
    and te.status='published'
  )
  and (
   private.has_school_role(p_school_id,array[
    'owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies'
   ]::public.member_role[])
   or ta.teacher_user_id=(select auth.uid())
   or exists(
    select 1 from public.school_teacher_assignments mine
    where mine.school_id=p_school_id and mine.academic_year_id=p_academic_year_id
     and mine.teacher_user_id=(select auth.uid()) and mine.active=true
     and mine.is_class_teacher=true and mine.class_id=ta.class_id
   )
   or exists(
    select 1 from public.school_student_enrolments se
    where se.school_id=p_school_id and se.academic_year_id=p_academic_year_id
     and se.term_id=p_term_id and se.class_id=ta.class_id and se.status='active'
     and private.can_access_student(se.student_id)
   )
  )
 order by ta.teacher_user_id,ta.id;
$$;
revoke all on function public.school_list_timetable_staff(uuid,uuid,uuid) from public,anon;
grant execute on function public.school_list_timetable_staff(uuid,uuid,uuid) to authenticated;
