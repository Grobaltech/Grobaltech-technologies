-- Provide academic leaders a narrowly scoped staff directory for teacher allocation
-- and timetable generation without granting access to the full administrative directory.
create or replace function public.school_list_academic_staff(p_school_id uuid)
returns table(
 user_id uuid,
 email text,
 full_name text,
 role text,
 active boolean
)
language plpgsql
security definer
set search_path=''
as $function$
begin
 if (select auth.uid()) is null or not exists(
  select 1 from public.school_members sm
  where sm.school_id=p_school_id
   and sm.user_id=(select auth.uid())
   and sm.active=true
   and sm.role::text=any(array[
    'owner','school_director','admin','headteacher','deputy_headteacher',
    'director_of_studies','assistant_director_of_studies'
   ])
 ) then
  raise exception 'You do not have permission to view academic staff for this school';
 end if;

 return query
 select sm.user_id,u.email::text,
  coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name','')::text,
  sm.role::text,sm.active
 from public.school_members sm
 join auth.users u on u.id=sm.user_id
 where sm.school_id=p_school_id
  and sm.role::text=any(array[
   'teacher','subject_teacher','class_teacher','general_teacher',
   'director_of_studies','assistant_director_of_studies'
  ])
 order by sm.active desc,sm.created_at asc;
end;
$function$;

revoke all on function public.school_list_academic_staff(uuid) from public,anon;
grant execute on function public.school_list_academic_staff(uuid) to authenticated;
