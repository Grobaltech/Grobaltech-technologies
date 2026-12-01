-- School-configurable O-Level subject-selection policy.
-- Defaults follow the agreed rule: S1-S2 compulsory curriculum; selection begins before S3.
alter table public.school_academic_settings
  add column if not exists o_level_subject_selection_start_level text not null default 'S3',
  add column if not exists subject_selection_opens_on date,
  add column if not exists subject_selection_closes_on date;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.school_academic_settings'::regclass
      and conname = 'school_academic_settings_o_level_selection_level_check'
  ) then
    alter table public.school_academic_settings
      add constraint school_academic_settings_o_level_selection_level_check
      check (o_level_subject_selection_start_level in ('S1','S2','S3','S4'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.school_academic_settings'::regclass
      and conname = 'school_academic_settings_subject_selection_dates_check'
  ) then
    alter table public.school_academic_settings
      add constraint school_academic_settings_subject_selection_dates_check
      check (
        subject_selection_opens_on is null
        or subject_selection_closes_on is null
        or subject_selection_closes_on >= subject_selection_opens_on
      );
  end if;
end $$;

create table if not exists public.school_subject_rules (
  school_id uuid not null references public.schools(id) on delete cascade,
  framework_id uuid not null references public.curriculum_frameworks(id) on delete cascade,
  level_code text not null references public.levels(code),
  subject_id uuid not null references public.curriculum_subjects(id) on delete restrict,
  subject_status text not null check (subject_status in ('compulsory','elective','not_offered')),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (school_id, framework_id, level_code, subject_id)
);

create index if not exists school_subject_rules_school_level_idx
  on public.school_subject_rules (school_id, level_code);

alter table public.school_subject_rules enable row level security;
drop policy if exists "school admins manage subject rules" on public.school_subject_rules;
create policy "school admins manage subject rules"
  on public.school_subject_rules for all to authenticated
  using (
    private.has_school_role(
      school_id,
      array['owner','admin','school_director','headteacher']::public.member_role[]
    ) or private.is_platform_admin()
  )
  with check (
    private.has_school_role(
      school_id,
      array['owner','admin','school_director','headteacher']::public.member_role[]
    ) or private.is_platform_admin()
  );
drop policy if exists "school members read subject rules" on public.school_subject_rules;
create policy "school members read subject rules"
  on public.school_subject_rules for select to authenticated
  using (school_id in (select private.my_school_ids()) or private.is_platform_admin());

-- Headteachers are explicitly allowed to manage school academic settings as agreed.
drop policy if exists "school admins manage academic settings" on public.school_academic_settings;
create policy "school admins manage academic settings"
  on public.school_academic_settings for all to authenticated
  using (
    private.has_school_role(
      school_id,
      array['owner','admin','school_director','headteacher']::public.member_role[]
    ) or private.is_platform_admin()
  )
  with check (
    private.has_school_role(
      school_id,
      array['owner','admin','school_director','headteacher']::public.member_role[]
    ) or private.is_platform_admin()
  );

grant select, insert, update on public.school_academic_settings to authenticated;
grant select, insert, update, delete on public.school_subject_rules to authenticated;

-- Ensure every existing and newly provisioned school has its own default policy row.
insert into public.school_academic_settings (school_id)
select id from public.schools
on conflict (school_id) do nothing;

create or replace function private.ensure_school_academic_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.school_academic_settings (school_id)
  values (new.id)
  on conflict (school_id) do nothing;
  return new;
end;
$$;
revoke all on function private.ensure_school_academic_settings() from public, anon, authenticated;
drop trigger if exists ensure_school_academic_settings on public.schools;
create trigger ensure_school_academic_settings
  after insert on public.schools
  for each row execute function private.ensure_school_academic_settings();

-- Record policy changes in the existing platform audit ledger, tagged to the owning school.
create or replace function private.audit_school_academic_policy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb;
  new_row jsonb;
  sid uuid;
  entity text;
  old_safe jsonb;
  new_safe jsonb;
begin
  if tg_op <> 'INSERT' then old_row := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then new_row := to_jsonb(new); end if;
  sid := coalesce((new_row->>'school_id')::uuid, (old_row->>'school_id')::uuid);
  entity := coalesce(new_row->>'level_code', old_row->>'level_code', sid::text);

  if tg_table_name = 'school_academic_settings' then
    old_safe := jsonb_strip_nulls(jsonb_build_object(
      'o_level_subject_selection_start_level', old_row->'o_level_subject_selection_start_level',
      'subject_selection_opens_on', old_row->'subject_selection_opens_on',
      'subject_selection_closes_on', old_row->'subject_selection_closes_on'
    ));
    new_safe := jsonb_strip_nulls(jsonb_build_object(
      'o_level_subject_selection_start_level', new_row->'o_level_subject_selection_start_level',
      'subject_selection_opens_on', new_row->'subject_selection_opens_on',
      'subject_selection_closes_on', new_row->'subject_selection_closes_on'
    ));
  else
    old_safe := jsonb_strip_nulls(jsonb_build_object(
      'level_code', old_row->'level_code',
      'subject_id', old_row->'subject_id',
      'subject_status', old_row->'subject_status'
    ));
    new_safe := jsonb_strip_nulls(jsonb_build_object(
      'level_code', new_row->'level_code',
      'subject_id', new_row->'subject_id',
      'subject_status', new_row->'subject_status'
    ));
  end if;

  insert into public.platform_audit_logs
    (actor_user_id, action, entity_type, entity_id, school_id, old_values, new_values)
  values
    ((select auth.uid()), lower(tg_op), tg_table_name, entity, sid,
     case when tg_op = 'INSERT' then null else old_safe end,
     case when tg_op = 'DELETE' then null else new_safe end);
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke all on function private.audit_school_academic_policy() from public, anon, authenticated;

drop trigger if exists audit_school_academic_settings_policy on public.school_academic_settings;
create trigger audit_school_academic_settings_policy
  after insert or update or delete on public.school_academic_settings
  for each row execute function private.audit_school_academic_policy();

drop trigger if exists audit_school_subject_rules_policy on public.school_subject_rules;
create trigger audit_school_subject_rules_policy
  after insert or update or delete on public.school_subject_rules
  for each row execute function private.audit_school_academic_policy();
