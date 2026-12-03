-- Student-facing O-Level elective selection with server-side 8+2 enforcement.
create table if not exists public.school_student_subject_selections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  academic_year_id uuid not null,
  framework_id uuid not null references public.curriculum_frameworks(id) on delete restrict,
  subject_ids uuid[] not null,
  selected_by uuid not null references auth.users(id) on delete restrict,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_student_subject_selections_two_distinct_subjects
    check (
      cardinality(subject_ids) = 2
      and subject_ids[1] is not null
      and subject_ids[2] is not null
      and subject_ids[1] <> subject_ids[2]
    ),
  constraint school_student_subject_selections_student_year_unique
    unique (school_id, student_id, academic_year_id),
  foreign key (student_id, school_id)
    references public.students(id, school_id) on delete cascade,
  foreign key (academic_year_id, school_id)
    references public.academic_years(id, school_id) on delete cascade
);

create index if not exists school_student_subject_selections_school_year_idx
  on public.school_student_subject_selections(school_id, academic_year_id);

alter table public.school_student_subject_selections enable row level security;
revoke all on public.school_student_subject_selections from anon, authenticated;
grant select on public.school_student_subject_selections to authenticated;

drop policy if exists "students and school leaders read subject selections" on public.school_student_subject_selections;
create policy "students and school leaders read subject selections"
  on public.school_student_subject_selections for select to authenticated
  using (
    private.can_access_student(student_id)
    or private.has_school_role(
      school_id,
      array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar']::public.member_role[]
    )
    or private.is_platform_admin()
  );

create or replace function public.get_student_o_level_subject_options(
  p_school_id uuid,
  p_academic_year_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_student_id uuid;
  v_framework_id uuid;
  v_start_level text;
  v_previous_level text;
  v_open_date date;
  v_close_date date;
  v_target_start date;
  v_latest_level text;
  v_selection uuid[];
  v_subjects jsonb;
  v_selection_exists boolean := false;
begin
  if (select auth.uid()) is null then
    raise exception 'You must sign in with the learner account to select subjects';
  end if;

  select s.id into v_student_id
  from public.students s
  where s.school_id = p_school_id
    and s.auth_user_id = (select auth.uid())
    and s.status = 'enrolled'
  limit 1;

  if v_student_id is null then
    raise exception 'This login is not linked to an enrolled student account for this school';
  end if;

  select coalesce(settings.o_level_subject_selection_start_level, 'S3'),
         settings.subject_selection_opens_on,
         settings.subject_selection_closes_on
    into v_start_level, v_open_date, v_close_date
  from public.school_academic_settings settings
  where settings.school_id = p_school_id;

  v_start_level := coalesce(v_start_level, 'S3');
  v_previous_level := case v_start_level
    when 'S2' then 'S1'
    when 'S3' then 'S2'
    when 'S4' then 'S3'
    else null
  end;

  select ay.starts_on into v_target_start
  from public.academic_years ay
  where ay.id = p_academic_year_id and ay.school_id = p_school_id;

  if v_target_start is null then
    raise exception 'The selected academic year does not belong to this school';
  end if;

  select cf.id into v_framework_id
  from public.school_curriculum_frameworks scf
  join public.curriculum_frameworks cf on cf.id = scf.framework_id
  where scf.school_id = p_school_id and cf.code = 'ug-secondary'
  limit 1;

  if v_framework_id is null then
    return jsonb_build_object(
      'eligible', false,
      'reason', 'The Uganda secondary curriculum is not configured for this school',
      'subjects', '[]'::jsonb,
      'selected_subject_ids', '[]'::jsonb
    );
  end if;

  if v_previous_level is null then
    return jsonb_build_object(
      'eligible', false,
      'reason', 'Subject selection must begin before S2, S3 or S4',
      'subjects', '[]'::jsonb,
      'selected_subject_ids', '[]'::jsonb
    );
  end if;

  select c.level_code into v_latest_level
  from public.school_student_enrolments e
  join public.classes c on c.id = e.class_id and c.school_id = e.school_id
  join public.academic_years ay on ay.id = e.academic_year_id and ay.school_id = e.school_id
  where e.school_id = p_school_id
    and e.student_id = v_student_id
    and e.status = 'active'
    and ay.ends_on < v_target_start
  order by ay.starts_on desc, e.enrolled_on desc
  limit 1;

  if v_latest_level is distinct from v_previous_level then
    return jsonb_build_object(
      'eligible', false,
      'reason', 'Subject selection is available to learners completing ' || v_previous_level || ' before entering ' || v_start_level,
      'subjects', '[]'::jsonb,
      'selected_subject_ids', '[]'::jsonb
    );
  end if;

  select selection.subject_ids into v_selection
  from public.school_student_subject_selections selection
  where selection.school_id = p_school_id
    and selection.student_id = v_student_id
    and selection.academic_year_id = p_academic_year_id;
  v_selection_exists := found;

  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', subject.id, 'name', subject.name, 'code', subject.code)
      order by subject.name
    ),
    '[]'::jsonb
  ) into v_subjects
  from public.school_subject_rules r3
  join public.school_subject_rules r4
    on r4.school_id = r3.school_id
   and r4.framework_id = r3.framework_id
   and r4.subject_id = r3.subject_id
   and r4.level_code = 'S4'
   and r4.subject_status = 'elective'
  join public.curriculum_subjects subject on subject.id = r3.subject_id
  where r3.school_id = p_school_id
    and r3.framework_id = v_framework_id
    and r3.level_code = 'S3'
    and r3.subject_status = 'elective';

  return jsonb_build_object(
    'eligible', true,
    'student_id', v_student_id,
    'school_id', p_school_id,
    'academic_year_id', p_academic_year_id,
    'framework_id', v_framework_id,
    'selection_start_level', v_start_level,
    'opens_on', v_open_date,
    'closes_on', v_close_date,
    'selection_open',
      (v_open_date is null or current_date >= v_open_date)
      and (v_close_date is null or current_date <= v_close_date),
    'already_submitted', v_selection_exists,
    'selected_subject_ids', coalesce(to_jsonb(v_selection), '[]'::jsonb),
    'subjects', coalesce(v_subjects, '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.get_student_o_level_subject_options(uuid, uuid) from public, anon;
grant execute on function public.get_student_o_level_subject_options(uuid, uuid) to authenticated;

create or replace function public.submit_student_o_level_subject_selection(
  p_school_id uuid,
  p_academic_year_id uuid,
  p_subject_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_context jsonb;
  v_student_id uuid;
  v_framework_id uuid;
  v_valid_count integer;
  v_selection_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'You must sign in with the learner account to submit subject choices';
  end if;

  if coalesce(cardinality(p_subject_ids), 0) <> 2
     or p_subject_ids[1] is null
     or p_subject_ids[2] is null
     or p_subject_ids[1] = p_subject_ids[2] then
    raise exception 'Choose exactly two different elective subjects';
  end if;

  v_context := public.get_student_o_level_subject_options(p_school_id, p_academic_year_id);

  if coalesce((v_context->>'eligible')::boolean, false) is not true then
    raise exception '%', coalesce(v_context->>'reason', 'This learner is not eligible to select subjects for this academic year');
  end if;

  if coalesce((v_context->>'selection_open')::boolean, false) is not true then
    raise exception 'The school subject-selection window is not currently open';
  end if;

  v_student_id := (v_context->>'student_id')::uuid;
  v_framework_id := (v_context->>'framework_id')::uuid;

  select count(distinct r3.subject_id)::integer into v_valid_count
  from public.school_subject_rules r3
  join public.school_subject_rules r4
    on r4.school_id = r3.school_id
   and r4.framework_id = r3.framework_id
   and r4.subject_id = r3.subject_id
   and r4.level_code = 'S4'
   and r4.subject_status = 'elective'
  where r3.school_id = p_school_id
    and r3.framework_id = v_framework_id
    and r3.level_code = 'S3'
    and r3.subject_status = 'elective'
    and r3.subject_id = any(p_subject_ids);

  if v_valid_count <> 2 then
    raise exception 'Both choices must be electives offered by this school in S3 and S4';
  end if;

  insert into public.school_student_subject_selections
    (school_id, student_id, academic_year_id, framework_id, subject_ids, selected_by, submitted_at, updated_at)
  values
    (p_school_id, v_student_id, p_academic_year_id, v_framework_id, p_subject_ids, (select auth.uid()), now(), now())
  on conflict (school_id, student_id, academic_year_id)
  do update set
    framework_id = excluded.framework_id,
    subject_ids = excluded.subject_ids,
    selected_by = excluded.selected_by,
    submitted_at = now(),
    updated_at = now()
  returning id into v_selection_id;

  return jsonb_build_object(
    'success', true,
    'selection_id', v_selection_id,
    'subject_ids', to_jsonb(p_subject_ids),
    'submitted_at', now()
  );
end;
$function$;

revoke all on function public.submit_student_o_level_subject_selection(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.submit_student_o_level_subject_selection(uuid, uuid, uuid[]) to authenticated;
