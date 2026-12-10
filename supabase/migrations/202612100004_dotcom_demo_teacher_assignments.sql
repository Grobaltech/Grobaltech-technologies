-- Assign Dotcom's existing demo teaching accounts to the 2026 academic year.
-- Class teachers are attached to English for their class; subject teachers own
-- the remaining subjects used by the school's agreed primary curriculum.
begin;

do $$
declare
  class_teacher_count integer;
  subject_teacher_count integer;
begin
  select count(*) into class_teacher_count
  from public.school_members
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and active=true and role::text='class_teacher';
  select count(*) into subject_teacher_count
  from public.school_members
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and active=true and role::text='subject_teacher';
  if class_teacher_count < 2 or subject_teacher_count < 4 then
    raise exception 'Dotcom demo teaching memberships are incomplete; expected at least 2 class teachers and 4 subject teachers.';
  end if;
end $$;

with year as (
  select id from public.academic_years
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid and name='2026'
),
class_teachers as (
  select user_id,
    row_number() over(order by user_id) teacher_position
  from public.school_members
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and active=true and role::text='class_teacher'
),
classes as (
  select c.id class_id,c.name class_name,
    row_number() over(order by
      case c.name
        when 'Baby Class' then 1 when 'Middle Class' then 2 when 'Top Class' then 3
        when 'Primary 1' then 4 when 'Primary 2' then 5 when 'Primary 3' then 6
        when 'Primary 4' then 7 when 'Primary 5' then 8 when 'Primary 6' then 9
        when 'Primary 7' then 10 else 99 end
    ) class_position
  from public.classes c
  where c.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and c.name in ('Baby Class','Middle Class','Top Class','Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6','Primary 7')
),
english as (
  select id subject_id from public.curriculum_subjects where code='ENG'
),
class_teacher_assignments as (
  select c.class_id,e.subject_id,ct.user_id teacher_user_id
  from classes c
  join class_teachers ct on ct.teacher_position=((c.class_position-1)%2)+1
  cross join english e
),
subject_teachers as (
  select user_id,
    row_number() over(order by user_id) teacher_position
  from public.school_members
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and active=true and role::text='subject_teacher'
),
subject_pairs as (
  select c.id class_id,cs.id subject_id,cs.code
  from public.classes c
  join public.curriculum_subjects cs on
    (c.name in ('Primary 1','Primary 2','Primary 3') and cs.code in ('ENG','MATH','LIT1','LIT2','RE'))
    or
    (c.name in ('Primary 4','Primary 5','Primary 6','Primary 7') and cs.code in ('ENG','MATH','SCI','SST'))
  where c.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
),
subject_teacher_assignments as (
  select p.class_id,p.subject_id,st.user_id teacher_user_id
  from subject_pairs p
  join subject_teachers st on st.teacher_position=case
    when p.code='MATH' then 1
    when p.code in ('LIT1','SCI') then 2
    when p.code in ('LIT2','SST') then 3
    when p.code='RE' then 4
    else null end
  where p.code<>'ENG'
),
all_assignments as (
  select class_id,subject_id,teacher_user_id,true is_class_teacher
  from class_teacher_assignments
  union all
  select class_id,subject_id,teacher_user_id,false
  from subject_teacher_assignments
)
insert into public.school_teacher_assignments
  (school_id,teacher_user_id,class_id,subject_id,academic_year_id,is_class_teacher,active,is_demo_data)
select
  '241df673-7926-4229-863b-a2b0d7171860'::uuid,
  a.teacher_user_id,a.class_id,a.subject_id,year.id,a.is_class_teacher,true,true
from all_assignments a cross join year
on conflict (school_id,teacher_user_id,class_id,subject_id,academic_year_id)
do update set
  is_class_teacher=excluded.is_class_teacher,
  active=true,
  is_demo_data=true;

do $$
declare assignment_count integer;
begin
  select count(*) into assignment_count
  from public.school_teacher_assignments
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and academic_year_id=(select id from public.academic_years where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid and name='2026')
    and active=true;
  if assignment_count < 30 then
    raise exception 'Expected at least 30 active 2026 teaching assignments, found %.',assignment_count;
  end if;
end $$;

commit;
