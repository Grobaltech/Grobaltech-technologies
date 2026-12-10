-- School-scoped academic approval workflow and report-card fields.
-- This migration is additive: existing learners, marks and issued reports are retained.

alter table public.school_assessments
  drop constraint if exists school_assessments_assessment_type_check;
alter table public.school_assessments
  add constraint school_assessments_assessment_type_check
  check (assessment_type = any (array[
    'beginning_of_term','midterm','end_of_term',
    'test','coursework','project','practical','mid_term','end_of_term','mock','examination'
  ]::text[]));

alter table public.school_assessments
  drop constraint if exists school_assessments_status_check;

alter table public.school_assessments
  add constraint school_assessments_status_check
  check (status = any (array[
    'draft','open','marked','submitted','dos_reviewed','approved','published'
  ]::text[]));

alter table public.school_assessments
  add column if not exists submitted_by uuid references auth.users(id),
  add column if not exists submitted_at timestamptz,
  add column if not exists dos_reviewed_by uuid references auth.users(id),
  add column if not exists dos_reviewed_at timestamptz,
  add column if not exists approved_by uuid references auth.users(id),
  add column if not exists approved_at timestamptz,
  add column if not exists published_by uuid references auth.users(id),
  add column if not exists published_at timestamptz;

alter table public.school_term_reports
  add column if not exists director_of_studies_remarks text,
  add column if not exists next_term_fees_note text,
  add column if not exists stream_position integer,
  add column if not exists stream_population integer,
  add column if not exists class_position integer,
  add column if not exists class_population integer,
  add column if not exists exam_column_totals jsonb not null default '{}'::jsonb;


-- Restrict assessment and mark reads to the assigned class/subject, except for academic leaders.
drop policy if exists "school members read marks" on public.school_assessment_marks;
create policy "school members read marks"
  on public.school_assessment_marks for select to authenticated
  using (
    private.has_school_role(school_id,array[
      'owner'::member_role,'admin'::member_role,'school_director'::member_role,
      'headteacher'::member_role,'deputy_headteacher'::member_role,
      'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,'registrar'::member_role
    ])
    or exists(
      select 1 from public.school_assessments a
      join public.school_teacher_assignments ta
        on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.academic_year_id=a.academic_year_id
      where a.id=school_assessment_marks.assessment_id and a.school_id=school_assessment_marks.school_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessment_marks.school_id,array['class_teacher'::member_role])
        and ta.is_class_teacher=true
    )
    or exists(
      select 1 from public.school_assessments a
      join public.school_teacher_assignments ta
        on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.subject_id=a.subject_id and ta.academic_year_id=a.academic_year_id
      where a.id=school_assessment_marks.assessment_id and a.school_id=school_assessment_marks.school_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessment_marks.school_id,array['subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role])
    )
  );

drop policy if exists "school members read assessments" on public.school_assessments;
create policy "school members read assessments"
  on public.school_assessments for select to authenticated
  using (
    private.has_school_role(school_id,array[
      'owner'::member_role,'admin'::member_role,'school_director'::member_role,
      'headteacher'::member_role,'deputy_headteacher'::member_role,
      'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,'registrar'::member_role
    ])
    or exists(
      select 1 from public.school_teacher_assignments ta
      where ta.school_id=school_assessments.school_id
        and ta.class_id=school_assessments.class_id
        and ta.academic_year_id=school_assessments.academic_year_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessments.school_id,array['class_teacher'::member_role])
        and ta.is_class_teacher=true
    )
    or exists(
      select 1 from public.school_teacher_assignments ta
      where ta.school_id=school_assessments.school_id
        and ta.class_id=school_assessments.class_id
        and ta.subject_id=school_assessments.subject_id
        and ta.academic_year_id=school_assessments.academic_year_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessments.school_id,array['subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role])
    )
  );

drop policy if exists "school staff read assessment mark history" on public.school_assessment_mark_history;
create policy "school staff read assessment mark history"
  on public.school_assessment_mark_history for select to authenticated
  using (
    private.has_school_role(school_id,array[
      'owner'::member_role,'admin'::member_role,'school_director'::member_role,
      'headteacher'::member_role,'deputy_headteacher'::member_role,
      'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,'registrar'::member_role
    ])
    or exists(
      select 1 from public.school_assessments a
      join public.school_teacher_assignments ta
        on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.academic_year_id=a.academic_year_id
      where a.id=school_assessment_mark_history.assessment_id and a.school_id=school_assessment_mark_history.school_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessment_mark_history.school_id,array['class_teacher'::member_role]) and ta.is_class_teacher=true
    )
    or exists(
      select 1 from public.school_assessments a
      join public.school_teacher_assignments ta
        on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.subject_id=a.subject_id and ta.academic_year_id=a.academic_year_id
      where a.id=school_assessment_mark_history.assessment_id and a.school_id=school_assessment_mark_history.school_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessment_mark_history.school_id,array['subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role])
    )
  );

drop policy if exists "school staff read assessment workflow events" on public.school_assessment_workflow_events;
create policy "school staff read assessment workflow events"
  on public.school_assessment_workflow_events for select to authenticated
  using (
    private.has_school_role(school_id,array[
      'owner'::member_role,'admin'::member_role,'school_director'::member_role,
      'headteacher'::member_role,'deputy_headteacher'::member_role,
      'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,'registrar'::member_role
    ])
    or exists(
      select 1 from public.school_assessments a
      join public.school_teacher_assignments ta
        on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.academic_year_id=a.academic_year_id
      where a.id=school_assessment_workflow_events.assessment_id and a.school_id=school_assessment_workflow_events.school_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessment_workflow_events.school_id,array['class_teacher'::member_role]) and ta.is_class_teacher=true
    )
    or exists(
      select 1 from public.school_assessments a
      join public.school_teacher_assignments ta
        on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.subject_id=a.subject_id and ta.academic_year_id=a.academic_year_id
      where a.id=school_assessment_workflow_events.assessment_id and a.school_id=school_assessment_workflow_events.school_id
        and ta.teacher_user_id=(select auth.uid()) and ta.active=true
        and private.has_school_role(school_assessment_workflow_events.school_id,array['subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role])
    )
  );

-- Permanent annual promotion decisions linked to the learner's year-by-year enrolment history.
create table if not exists public.school_learner_promotion_decisions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  from_academic_year_id uuid not null,
  to_academic_year_id uuid,
  from_class_id uuid not null,
  to_class_id uuid,
  from_term_id uuid not null,
  decision text not null check (decision in ('promoted','repeated','completed','pending_school_decision','pending_setup')),
  annual_average numeric(5,2),
  calculation_method text not null,
  passmark numeric(5,2) not null,
  decision_note text,
  created_by uuid references auth.users(id),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (school_id,student_id,from_academic_year_id),
  foreign key (student_id,school_id) references public.students(id,school_id) on delete cascade,
  foreign key (from_academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade,
  foreign key (to_academic_year_id,school_id) references public.academic_years(id,school_id),
  foreign key (from_class_id,school_id) references public.classes(id,school_id) on delete cascade,
  foreign key (to_class_id,school_id) references public.classes(id,school_id),
  foreign key (from_term_id,school_id) references public.terms(id,school_id) on delete cascade
);
create index if not exists school_learner_promotion_history_idx
  on public.school_learner_promotion_decisions(school_id,student_id,created_at desc);
alter table public.school_learner_promotion_decisions enable row level security;
drop policy if exists "school staff read learner promotion decisions" on public.school_learner_promotion_decisions;
create policy "school staff read learner promotion decisions"
  on public.school_learner_promotion_decisions for select to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,
    'registrar'::member_role,'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
  ]) or private.is_platform_admin());
drop policy if exists "headteachers record learner promotion decisions" on public.school_learner_promotion_decisions;
create policy "headteachers record learner promotion decisions"
  on public.school_learner_promotion_decisions for insert to authenticated
  with check (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin());
drop policy if exists "headteachers update learner promotion decisions" on public.school_learner_promotion_decisions;
create policy "headteachers update learner promotion decisions"
  on public.school_learner_promotion_decisions for update to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin())
  with check (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin());

-- Year-specific streams preserve historic stream labels and placements.
alter table public.streams
  add column if not exists academic_year_id uuid,
  add column if not exists active boolean not null default true,
  add column if not exists sort_order smallint not null default 0;

alter table public.streams
  drop constraint if exists streams_class_id_name_key;
alter table public.streams
  add constraint streams_academic_year_school_fk
  foreign key (academic_year_id,school_id)
  references public.academic_years(id,school_id) on delete cascade;

create unique index if not exists streams_legacy_class_name_unique
  on public.streams(class_id,name) where academic_year_id is null;
create unique index if not exists streams_year_class_name_unique
  on public.streams(class_id,academic_year_id,name) where academic_year_id is not null;
create index if not exists streams_school_class_year_active_idx
  on public.streams(school_id,class_id,academic_year_id,active);

create table if not exists public.school_class_stream_settings (
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null,
  academic_year_id uuid not null,
  stream_count smallint not null check (stream_count between 1 and 4),
  stream_names text[] not null,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (school_id,class_id,academic_year_id),
  foreign key (class_id,school_id) references public.classes(id,school_id) on delete cascade,
  foreign key (academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade,
  check (cardinality(stream_names)=stream_count)
);
alter table public.school_class_stream_settings enable row level security;
drop policy if exists "school members read class stream settings" on public.school_class_stream_settings;
create policy "school members read class stream settings"
  on public.school_class_stream_settings for select to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,
    'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
  ]) or private.is_platform_admin());
drop policy if exists "school leaders manage class stream settings" on public.school_class_stream_settings;
create policy "school leaders manage class stream settings"
  on public.school_class_stream_settings for all to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin())
  with check (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin());

drop policy if exists "school admins insert" on public.streams;
create policy "school admins insert"
  on public.streams for insert to authenticated
  with check (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin());
drop policy if exists "school admins update" on public.streams;
create policy "school admins update"
  on public.streams for update to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin())
  with check (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin());
drop policy if exists "school admins delete" on public.streams;
create policy "school admins delete"
  on public.streams for delete to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) or private.is_platform_admin());

create or replace function private.prevent_delete_used_school_stream()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if exists(select 1 from public.school_student_enrolments where stream_id=old.id) then
    raise exception 'This stream has learner history and cannot be deleted. Deactivate it instead.';
  end if;
  return old;
end;
$function$;
drop trigger if exists prevent_delete_used_school_stream on public.streams;
create trigger prevent_delete_used_school_stream
  before delete on public.streams
  for each row execute function private.prevent_delete_used_school_stream();

create or replace function private.guard_school_student_stream_changes()
returns trigger
language plpgsql
set search_path = ''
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
      'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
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

drop trigger if exists guard_school_student_stream_changes on public.school_student_enrolments;
create trigger guard_school_student_stream_changes
  before insert or update of stream_id,class_id,academic_year_id on public.school_student_enrolments
  for each row execute function private.guard_school_student_stream_changes();

create table if not exists public.school_assessment_workflow_events (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  assessment_id uuid not null references public.school_assessments(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_user_id uuid references auth.users(id),
  created_at timestamptz not null default now(),
  note text
);
alter table public.school_assessments
  add constraint school_assessments_id_school_id_key unique (id,school_id);
alter table public.school_assessment_workflow_events
  add constraint school_assessment_workflow_events_assessment_school_fk
  foreign key (assessment_id,school_id) references public.school_assessments(id,school_id) on delete cascade;
create index if not exists school_assessment_workflow_events_assessment_idx
  on public.school_assessment_workflow_events(school_id,assessment_id,created_at desc);
alter table public.school_assessment_workflow_events enable row level security;
drop policy if exists "school staff read assessment workflow events" on public.school_assessment_workflow_events;
create policy "school staff read assessment workflow events"
  on public.school_assessment_workflow_events for select to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,
    'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
  ]) or private.is_platform_admin());

drop policy if exists "school staff insert assessment workflow events" on public.school_assessment_workflow_events;
revoke all on function private.audit_school_assessment_workflow_event() from public, anon, authenticated;
create policy "school staff insert assessment workflow events"
  on public.school_assessment_workflow_events for insert to authenticated
  with check (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,
    'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
  ]) or private.is_platform_admin());

create table if not exists public.school_assessment_mark_history (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  assessment_id uuid not null references public.school_assessments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  previous_score numeric,
  new_score numeric not null,
  previous_remarks text,
  new_remarks text,
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now()
);
alter table public.school_assessment_mark_history
  drop constraint if exists school_assessment_mark_history_student_id_fkey;
alter table public.school_assessment_mark_history
  add constraint school_assessment_mark_history_student_school_fk
  foreign key (student_id,school_id) references public.students(id,school_id) on delete cascade,
  add constraint school_assessment_mark_history_assessment_school_fk
  foreign key (assessment_id,school_id) references public.school_assessments(id,school_id) on delete cascade;
create index if not exists school_assessment_mark_history_student_idx
  on public.school_assessment_mark_history(school_id,student_id,changed_at desc);
alter table public.school_assessment_mark_history enable row level security;
drop policy if exists "school staff read assessment mark history" on public.school_assessment_mark_history;
create policy "school staff read assessment mark history"
  on public.school_assessment_mark_history for select to authenticated
  using (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,
    'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
  ]) or private.is_platform_admin());
drop policy if exists "assigned school staff record mark history" on public.school_assessment_mark_history;
revoke all on function private.audit_school_assessment_mark() from public, anon, authenticated;
create policy "assigned school staff record mark history"
  on public.school_assessment_mark_history for insert to authenticated
  with check (private.has_school_role(school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,
    'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
  ]) or private.is_platform_admin());

create or replace function private.audit_school_assessment_mark()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'INSERT' then
    insert into public.school_assessment_mark_history(
      school_id,assessment_id,student_id,previous_score,new_score,
      previous_remarks,new_remarks,changed_by
    ) values (
      new.school_id,new.assessment_id,new.student_id,null,new.score,
      null,new.remarks,(select auth.uid())
    );
    return new;
  end if;

  if old.score is distinct from new.score or old.remarks is distinct from new.remarks then
    insert into public.school_assessment_mark_history(
      school_id,assessment_id,student_id,previous_score,new_score,
      previous_remarks,new_remarks,changed_by
    ) values (
      new.school_id,new.assessment_id,new.student_id,old.score,new.score,
      old.remarks,new.remarks,(select auth.uid())
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists audit_school_assessment_mark on public.school_assessment_marks;
create trigger audit_school_assessment_mark
  after insert or update on public.school_assessment_marks
  for each row execute function private.audit_school_assessment_mark();

create or replace function private.guard_school_assessment_workflow()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  is_assigned_teacher boolean;
  is_school_leader boolean;
begin
  is_school_leader := private.has_school_role(old.school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role
  ]) or private.is_platform_admin();

  select exists(
    select 1 from public.school_teacher_assignments ta
    where ta.school_id=old.school_id
      and ta.class_id=old.class_id
      and ta.subject_id=old.subject_id
      and ta.academic_year_id=old.academic_year_id
      and ta.teacher_user_id=(select auth.uid())
      and ta.active=true
  ) into is_assigned_teacher;

  if new.status is not distinct from old.status then
    if not is_school_leader and (
      new.school_id is distinct from old.school_id or
      new.class_id is distinct from old.class_id or
      new.subject_id is distinct from old.subject_id or
      new.academic_year_id is distinct from old.academic_year_id or
      new.term_id is distinct from old.term_id or
      new.title is distinct from old.title or
      new.assessment_type is distinct from old.assessment_type or
      new.max_score is distinct from old.max_score or
      new.weight is distinct from old.weight or
      new.scheduled_on is distinct from old.scheduled_on or
      new.created_by is distinct from old.created_by
    ) then
      raise exception 'Teachers may only submit their assigned examination results.';
    end if;
    return new;
  end if;

  if old.status in ('draft','open') and new.status='marked' and (is_assigned_teacher or is_school_leader)
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status='marked' and new.status='marked' and is_assigned_teacher
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status in ('draft','open','marked') and new.status='submitted' and is_assigned_teacher
     and (to_jsonb(new) - array['status','submitted_by','submitted_at','updated_at']) =
         (to_jsonb(old) - array['status','submitted_by','submitted_at','updated_at']) then
    new.submitted_by := (select auth.uid());
    new.submitted_at := now();
    return new;
  end if;

  if old.status='submitted' and new.status in ('dos_reviewed','marked')
     and private.has_school_role(old.school_id,array['director_of_studies'::member_role])
     and (to_jsonb(new) - array['status','dos_reviewed_by','dos_reviewed_at','updated_at']) =
         (to_jsonb(old) - array['status','dos_reviewed_by','dos_reviewed_at','updated_at']) then
    if new.status='dos_reviewed' then
      new.dos_reviewed_by := (select auth.uid());
      new.dos_reviewed_at := now();
    end if;
    return new;
  end if;

  if old.status in ('submitted','dos_reviewed') and new.status='marked'
     and private.has_school_role(old.school_id,array['headteacher'::member_role])
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status='dos_reviewed' and new.status='approved'
     and private.has_school_role(old.school_id,array['headteacher'::member_role])
     and (to_jsonb(new) - array['status','approved_by','approved_at','updated_at']) =
         (to_jsonb(old) - array['status','approved_by','approved_at','updated_at']) then
    new.approved_by := (select auth.uid());
    new.approved_at := now();
    return new;
  end if;

  if old.status='approved' and new.status='published'
     and private.has_school_role(old.school_id,array['headteacher'::member_role])
     and (to_jsonb(new) - array['status','published_by','published_at','updated_at']) =
         (to_jsonb(old) - array['status','published_by','published_at','updated_at']) then
    new.published_by := (select auth.uid());
    new.published_at := now();
    return new;
  end if;

  if is_school_leader and new.status is not distinct from old.status then
    return new;
  end if;

  raise exception 'This examination cannot move from % to % under your school role.',old.status,new.status;
end;
$function$;

drop trigger if exists guard_school_assessment_workflow on public.school_assessments;
create trigger guard_school_assessment_workflow
  before update on public.school_assessments
  for each row execute function private.guard_school_assessment_workflow();

create or replace function private.audit_school_assessment_workflow_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.status is distinct from old.status then
    insert into public.school_assessment_workflow_events(
      school_id,assessment_id,from_status,to_status,actor_user_id
    ) values (
      new.school_id,new.id,old.status,new.status,(select auth.uid())
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists audit_school_assessment_workflow_event on public.school_assessments;
create trigger audit_school_assessment_workflow_event
  after update of status on public.school_assessments
  for each row execute function private.audit_school_assessment_workflow_event();

drop policy if exists "assigned teachers submit their examinations" on public.school_assessments;
create policy "assigned teachers submit their examinations"
  on public.school_assessments for update to authenticated
  using (
    private.has_school_role(school_id,array[
      'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
    ])
    and exists(
      select 1 from public.school_teacher_assignments ta
      where ta.school_id=school_assessments.school_id
        and ta.class_id=school_assessments.class_id
        and ta.subject_id=school_assessments.subject_id
        and ta.academic_year_id=school_assessments.academic_year_id
        and ta.teacher_user_id=(select auth.uid())
        and ta.active=true
    )
  )
  with check (
    private.has_school_role(school_id,array[
      'class_teacher'::member_role,'subject_teacher'::member_role,'teacher'::member_role,'general_teacher'::member_role
    ])
    and exists(
      select 1 from public.school_teacher_assignments ta
      where ta.school_id=school_assessments.school_id
        and ta.class_id=school_assessments.class_id
        and ta.subject_id=school_assessments.subject_id
        and ta.academic_year_id=school_assessments.academic_year_id
        and ta.teacher_user_id=(select auth.uid())
        and ta.active=true
    )
  );

create or replace function private.validate_school_assessment_mark()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare a public.school_assessments%rowtype;
begin
  select * into a from public.school_assessments
  where id=new.assessment_id and school_id=new.school_id;
  if not found then
    raise exception 'Assessment not found in this school' using errcode='23503';
  end if;
  if a.status not in ('draft','open','marked') then
    raise exception 'Marks are locked while this examination is under review or approved.' using errcode='55000';
  end if;
  if new.score>a.max_score then
    raise exception 'The mark cannot exceed the assessment maximum score' using errcode='23514';
  end if;
  if not exists(
    select 1 from public.school_student_enrolments e
    where e.school_id=new.school_id and e.student_id=new.student_id
      and e.class_id=a.class_id and e.academic_year_id=a.academic_year_id
      and e.term_id=a.term_id and e.status='active'
  ) then
    raise exception 'The learner is not actively enrolled in this assessment class and term' using errcode='23514';
  end if;
  return new;
end;
$function$;

create or replace function private.guard_published_school_term_report()
returns trigger
language plpgsql
set search_path to 'public','private','pg_temp'
as $function$
begin
  if old.status='published' and (
    new.school_id is distinct from old.school_id or
    new.student_id is distinct from old.student_id or
    new.class_id is distinct from old.class_id or
    new.academic_year_id is distinct from old.academic_year_id or
    new.term_id is distinct from old.term_id or
    new.report_number is distinct from old.report_number or
    new.qr_token is distinct from old.qr_token or
    new.results_snapshot is distinct from old.results_snapshot or
    new.learner_snapshot is distinct from old.learner_snapshot or
    new.school_snapshot is distinct from old.school_snapshot or
    new.attendance_snapshot is distinct from old.attendance_snapshot or
    new.competency_snapshot is distinct from old.competency_snapshot or
    new.overall_percentage is distinct from old.overall_percentage or
    new.overall_grade is distinct from old.overall_grade or
    new.class_teacher_remarks is distinct from old.class_teacher_remarks or
    new.director_of_studies_remarks is distinct from old.director_of_studies_remarks or
    new.headteacher_remarks is distinct from old.headteacher_remarks or
    new.next_term_starts_on is distinct from old.next_term_starts_on or
    new.next_term_ends_on is distinct from old.next_term_ends_on or
    new.next_term_fees_note is distinct from old.next_term_fees_note or
    new.stream_position is distinct from old.stream_position or
    new.stream_population is distinct from old.stream_population or
    new.class_position is distinct from old.class_position or
    new.class_population is distinct from old.class_population or
    new.exam_column_totals is distinct from old.exam_column_totals or
    new.published_by is distinct from old.published_by or
    new.published_at is distinct from old.published_at
  ) then
    raise exception 'Published report cards are immutable. Withdraw and issue a corrected report instead.';
  end if;
  new.updated_at := now();
  return new;
end;
$function$;

create or replace function private.guard_school_term_report_role_updates()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  unchanged_except_class_remark boolean;
  unchanged_except_dos_remark boolean;
begin
  if private.is_platform_admin() or private.has_school_role(old.school_id,array[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,'headteacher'::member_role
  ]) then
    return new;
  end if;

  unchanged_except_class_remark :=
    (to_jsonb(new) - array['class_teacher_remarks','updated_at']) =
    (to_jsonb(old) - array['class_teacher_remarks','updated_at']);
  unchanged_except_dos_remark :=
    (to_jsonb(new) - array['director_of_studies_remarks','updated_at']) =
    (to_jsonb(old) - array['director_of_studies_remarks','updated_at']);

  if private.has_school_role(old.school_id,array['class_teacher'::member_role])
     and unchanged_except_class_remark
     and exists(
       select 1 from public.school_teacher_assignments ta
       where ta.school_id=old.school_id and ta.class_id=old.class_id
         and ta.academic_year_id=old.academic_year_id
         and ta.teacher_user_id=(select auth.uid())
         and ta.is_class_teacher=true and ta.active=true
     ) then
    return new;
  end if;

  if private.has_school_role(old.school_id,array['director_of_studies'::member_role])
     and unchanged_except_dos_remark then
    return new;
  end if;

  raise exception 'Your school role cannot change these report-card fields.';
end;
$function$;

drop trigger if exists guard_school_term_report_role_updates on public.school_term_reports;
create trigger guard_school_term_report_role_updates
  before update on public.school_term_reports
  for each row execute function private.guard_school_term_report_role_updates();

drop policy if exists "class teachers update their class report remarks" on public.school_term_reports;
create policy "class teachers update their class report remarks"
  on public.school_term_reports for update to authenticated
  using (
    private.has_school_role(school_id,array['class_teacher'::member_role])
    and exists(
      select 1 from public.school_teacher_assignments ta
      where ta.school_id=school_term_reports.school_id
        and ta.class_id=school_term_reports.class_id
        and ta.academic_year_id=school_term_reports.academic_year_id
        and ta.teacher_user_id=(select auth.uid())
        and ta.is_class_teacher=true and ta.active=true
    )
  )
  with check (
    private.has_school_role(school_id,array['class_teacher'::member_role])
    and exists(
      select 1 from public.school_teacher_assignments ta
      where ta.school_id=school_term_reports.school_id
        and ta.class_id=school_term_reports.class_id
        and ta.academic_year_id=school_term_reports.academic_year_id
        and ta.teacher_user_id=(select auth.uid())
        and ta.is_class_teacher=true and ta.active=true
    )
  );
