-- Complete Dotcom's demonstration examination dataset and configure 2026 streams.
-- Existing end-of-term marks and issued report snapshots are never overwritten.
-- The seeded beginning/midterm marks are explicitly labelled as demo-generated in remarks.
begin;

do $$
begin
  if not exists (
    select 1 from public.schools
    where id='241df673-7926-4229-863b-a2b0d7171860'::uuid
  ) then
    raise exception 'Dotcom demo school was not found; refusing to seed another tenant.';
  end if;
  if not exists (
    select 1 from public.academic_years
    where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid and name='2026'
  ) then
    raise exception 'Dotcom 2026 academic year was not found.';
  end if;
end $$;

-- Repair the existing stream-allocation trigger: its empty search_path requires
-- schema-qualified enum types when the function is first executed.
create or replace function private.guard_school_student_stream_changes()
returns trigger
language plpgsql
set search_path to ''
as $function$
declare selected_stream public.streams%rowtype;
begin
  if tg_op='INSERT' and new.stream_id is null then
    return new;
  end if;
  if tg_op='UPDATE'
     and new.stream_id is not distinct from old.stream_id
     and new.class_id is not distinct from old.class_id
     and new.academic_year_id is not distinct from old.academic_year_id then
    return new;
  end if;
  if not (
    private.is_platform_admin() or private.has_school_role(new.school_id,array[
      'owner'::public.member_role,'admin'::public.member_role,
      'school_director'::public.member_role,'headteacher'::public.member_role
    ])
  ) then
    raise exception 'Only school leadership can allocate or change a learner stream.';
  end if;
  if new.stream_id is not null then
    select * into selected_stream from public.streams
    where id=new.stream_id and school_id=new.school_id;
    if not found then raise exception 'The selected stream does not belong to this school.'; end if;
    if selected_stream.class_id<>new.class_id then
      raise exception 'The selected stream does not belong to this learner class.';
    end if;
    if selected_stream.academic_year_id is not null and selected_stream.academic_year_id<>new.academic_year_id then
      raise exception 'The selected stream belongs to a different academic year.';
    end if;
    if not selected_stream.active then
      raise exception 'The selected stream is inactive for new allocations.';
    end if;
  end if;
  return new;
end;
$function$;

-- Configure three streams for the current 2026 school year only.
-- Older A/B stream records remain untouched for historical reports.
insert into public.school_class_stream_settings
  (school_id,class_id,academic_year_id,stream_count,stream_names,updated_at)
select
  c.school_id,c.id,ay.id,3,array['Sunshine','Rainbow','Blossom']::text[],now()
from public.classes c
join public.academic_years ay on ay.school_id=c.school_id and ay.name='2026'
where c.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
on conflict (school_id,class_id,academic_year_id)
do update set
  stream_count=excluded.stream_count,
  stream_names=excluded.stream_names,
  updated_at=now();

insert into public.streams
  (school_id,class_id,academic_year_id,name,active,sort_order)
select c.school_id,c.id,ay.id,n.name,true,n.sort_order
from public.classes c
join public.academic_years ay on ay.school_id=c.school_id and ay.name='2026'
cross join (values ('Sunshine'::text,0::smallint),('Rainbow'::text,1::smallint),('Blossom'::text,2::smallint)) n(name,sort_order)
where c.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
  and not exists (
    select 1 from public.streams existing
    where existing.school_id=c.school_id
      and existing.class_id=c.id
      and existing.academic_year_id=ay.id
      and lower(existing.name)=lower(n.name)
  );

update public.streams s
set active=true,
    sort_order=case s.name when 'Sunshine' then 0 when 'Rainbow' then 1 when 'Blossom' then 2 else s.sort_order end
from public.academic_years ay
where s.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
  and ay.school_id=s.school_id and ay.name='2026'
  and s.academic_year_id=ay.id
  and s.name in ('Sunshine','Rainbow','Blossom');

-- This one-time, tenant-scoped seed is run by the database migration owner,
-- not a school login. Bypass only the leadership check for this controlled update;
-- the term/year validation trigger remains enabled.
alter table public.school_student_enrolments disable trigger guard_school_student_stream_changes;

-- Allocate each learner once by admission number, then apply that same stream
-- to all active term enrolments in 2026. The three buckets differ by at most one.
with year as (
  select id from public.academic_years
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid and name='2026'
),
roster as (
  select distinct e.class_id,e.student_id,coalesce(st.admission_no,e.student_id::text) admission_no
  from public.school_student_enrolments e
  join year ay on ay.id=e.academic_year_id
  join public.students st on st.id=e.student_id and st.school_id=e.school_id
  where e.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and e.term_id is not null and e.status='active'
),
ranked as (
  select class_id,student_id,
    row_number() over(partition by class_id order by admission_no,student_id) roster_position
  from roster
),
target_streams as (
  select s.class_id,s.id stream_id,
    row_number() over(partition by s.class_id order by s.sort_order,s.name) stream_position
  from public.streams s
  join year ay on ay.id=s.academic_year_id
  where s.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and s.active=true and s.name in ('Sunshine','Rainbow','Blossom')
),
assignments as (
  select r.class_id,r.student_id,t.stream_id
  from ranked r
  join target_streams t on t.class_id=r.class_id
    and t.stream_position=((r.roster_position-1)%3)+1
)
update public.school_student_enrolments e
set stream_id=a.stream_id
from assignments a,year ay
where e.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
  and e.academic_year_id=ay.id
  and e.class_id=a.class_id and e.student_id=a.student_id
  and e.term_id is not null and e.status='active'
  and e.stream_id is distinct from a.stream_id;

alter table public.school_student_enrolments enable trigger guard_school_student_stream_changes;

-- Validate the existing canonical end-of-term assessment coverage before cloning.
-- A failure aborts the entire transaction rather than manufacturing end-of-term marks.
do $$
begin
  if exists (
    with ranked as (
      select a.id,a.school_id,a.class_id,a.subject_id,a.academic_year_id,a.term_id,
        count(m.id) mark_count,
        row_number() over(
          partition by a.class_id,a.subject_id,a.academic_year_id,a.term_id
          order by count(m.id) desc,a.id::text asc
        ) rn
      from public.school_assessments a
      left join public.school_assessment_marks m
        on m.assessment_id=a.id and m.school_id=a.school_id
      where a.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
        and a.assessment_type='end_of_term'
      group by a.id,a.school_id,a.class_id,a.subject_id,a.academic_year_id,a.term_id
    )
    select 1
    from ranked a
    join public.school_student_enrolments e
      on e.school_id=a.school_id and e.class_id=a.class_id
      and e.academic_year_id=a.academic_year_id and e.term_id=a.term_id
      and e.status='active'
    left join public.school_assessment_marks m
      on m.school_id=a.school_id and m.assessment_id=a.id and m.student_id=e.student_id
    where a.rn=1 and m.id is null
  ) then
    raise exception 'Canonical end-of-term assessments have missing active-learner marks; seed aborted.';
  end if;
end $$;

-- Clone only the canonical end-of-term assessment per class/subject/year/term.
-- Existing duplicate end-of-term records remain intact and report selection remains deterministic.
with ranked as (
  select a.*,
    row_number() over(
      partition by a.class_id,a.subject_id,a.academic_year_id,a.term_id
      order by count(m.id) desc,a.id::text asc
    ) rn
  from public.school_assessments a
  left join public.school_assessment_marks m
    on m.assessment_id=a.id and m.school_id=a.school_id
  where a.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and a.assessment_type='end_of_term'
  group by a.id
),
canonical as (select * from ranked where rn=1),
needed as (
  select c.*,'beginning_of_term'::text new_assessment_type,'Beginning-of-Term Examination'::text new_title
  from canonical c
  union all
  select c.*,'midterm'::text,'Midterm Examination'::text
  from canonical c
)
insert into public.school_assessments
  (school_id,class_id,subject_id,academic_year_id,term_id,title,assessment_type,
   max_score,weight,scheduled_on,status,created_by,created_at,
   submitted_by,submitted_at,dos_reviewed_by,dos_reviewed_at,
   approved_by,approved_at,published_by,published_at)
select n.school_id,n.class_id,n.subject_id,n.academic_year_id,n.term_id,n.new_title,n.new_assessment_type,
  100,100,n.scheduled_on,'published',null,n.created_at,
  null,null,null,null,null,null,null,null
from needed n
where not exists (
  select 1 from public.school_assessments existing
  where existing.school_id=n.school_id and existing.class_id=n.class_id
    and existing.subject_id=n.subject_id and existing.academic_year_id=n.academic_year_id
    and existing.term_id=n.term_id and existing.assessment_type=n.new_assessment_type
);

-- Seed demo beginning/midterm marks from the canonical end-of-term scores.
-- These rows are generated by the migration owner from already-published demo marks.
-- Disable only the user-edit lock while inserting these derived rows; keep the
-- score-audit trigger enabled and validate every generated score within 0..100.
alter table public.school_assessment_marks disable trigger validate_school_assessment_mark;

-- End-of-term marks are preserved exactly; earlier exams are lower deterministic demo scores.
with ranked as (
  select a.id,a.school_id,a.class_id,a.subject_id,a.academic_year_id,a.term_id,
    row_number() over(
      partition by a.class_id,a.subject_id,a.academic_year_id,a.term_id
      order by count(m.id) desc,a.id::text asc
    ) rn
  from public.school_assessments a
  left join public.school_assessment_marks m
    on m.assessment_id=a.id and m.school_id=a.school_id
  where a.school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and a.assessment_type='end_of_term'
  group by a.id,a.school_id,a.class_id,a.subject_id,a.academic_year_id,a.term_id
),
canonical as (select * from ranked where rn=1),
targets as (
  select c.id source_assessment_id,t.id target_assessment_id,
    t.school_id,t.subject_id,t.term_id,t.assessment_type
  from canonical c
  join public.school_assessments t
    on t.school_id=c.school_id and t.class_id=c.class_id
    and t.subject_id=c.subject_id and t.academic_year_id=c.academic_year_id
    and t.term_id=c.term_id
    and t.assessment_type in ('beginning_of_term','midterm')
),
source_marks as (
  select t.school_id,t.target_assessment_id,t.assessment_type,t.subject_id,t.term_id,
    m.student_id,m.score
  from targets t
  join public.school_assessment_marks m
    on m.school_id=t.school_id and m.assessment_id=t.source_assessment_id
)
insert into public.school_assessment_marks
  (school_id,assessment_id,student_id,score,remarks,entered_by,updated_at)
select school_id,target_assessment_id,student_id,
  case when assessment_type='beginning_of_term'
    then greatest(0::numeric,score-(4+mod(abs(hashtext(concat_ws('|',student_id::text,subject_id::text,term_id::text,'beginning')))::bigint,8)))
    else greatest(0::numeric,score-(1+mod(abs(hashtext(concat_ws('|',student_id::text,subject_id::text,term_id::text,'midterm')))::bigint,4)))
  end,
  'DEMO GENERATED: seeded from the existing end-of-term demo mark for academic workflow demonstration. Replace with verified marks before live school use.',
  null,now()
from source_marks
on conflict (school_id,assessment_id,student_id) do nothing;

alter table public.school_assessment_marks enable trigger validate_school_assessment_mark;

commit;
