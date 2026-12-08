-- Per-school operational configuration. Shared application code stays central;
-- each tenant owns an independently editable configuration document.
create table if not exists public.school_operational_settings (
  school_id uuid primary key references public.schools(id) on delete cascade,
  schema_version integer not null default 1 check (schema_version >= 1),
  settings jsonb not null default '{
    "schema_version": 1,
    "locale": {"country_code":"UG","timezone":"Africa/Kampala","currency":"UGX","language":"en"},
    "school_profile": {"school_type":null,"ownership_type":null,"curriculum_profiles":[],"levels":[],"streams":[]},
    "academics": {"academic_years":[],"terms":[],"subjects":[],"subject_selection":{},"grading":{},"promotion":{}},
    "finance": {"fee_categories":[],"fee_structures":[],"payment_policies":{}},
    "attendance": {"policies":{},"registers":{}},
    "timetable": {"periods":[],"breaks":[],"schedules":[]},
    "boarding": {"enabled":null,"settings":{}},
    "transport": {"enabled":null,"settings":{}},
    "staff": {"departments":[],"positions":[],"appointment_policies":{}},
    "modules": {"enabled":[],"disabled":[],"preferences":{}},
    "ai": {"assistants":{},"instructions":{},"knowledge_source_ids":[]},
    "notes": {"categories":[],"templates":[],"permissions":{},"retention":{}},
    "website": {"branding":{},"theme":{},"publishing":{}},
    "integrations": {"providers":{},"credential_references":{}}
  }'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_operational_settings_object check (jsonb_typeof(settings) = 'object')
);

alter table public.school_operational_settings enable row level security;
revoke all on public.school_operational_settings from anon, authenticated;
grant select, insert, update on public.school_operational_settings to authenticated;

drop policy if exists "school members read their operational settings" on public.school_operational_settings;
create policy "school members read their operational settings"
  on public.school_operational_settings for select to authenticated
  using (school_id in (select private.my_school_ids()) or private.is_platform_admin());

drop policy if exists "school leaders manage operational settings" on public.school_operational_settings;
create policy "school leaders manage operational settings"
  on public.school_operational_settings for insert to authenticated
  with check (
    private.is_platform_admin()
    or private.has_school_role(school_id, array['school_director','headteacher']::public.member_role[])
  );

drop policy if exists "school leaders update operational settings" on public.school_operational_settings;
create policy "school leaders update operational settings"
  on public.school_operational_settings for update to authenticated
  using (
    private.is_platform_admin()
    or private.has_school_role(school_id, array['school_director','headteacher']::public.member_role[])
  )
  with check (
    private.is_platform_admin()
    or private.has_school_role(school_id, array['school_director','headteacher']::public.member_role[])
  );

drop policy if exists "platform admins delete operational settings" on public.school_operational_settings;
create policy "platform admins delete operational settings"
  on public.school_operational_settings for delete to authenticated
  using (private.is_platform_admin());

create or replace function public.ensure_school_operational_settings()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.school_operational_settings (school_id)
  values (new.id)
  on conflict (school_id) do nothing;
  return new;
end;
$$;
revoke all on function public.ensure_school_operational_settings() from public, anon, authenticated;
drop trigger if exists schools_operational_settings_record on public.schools;
create trigger schools_operational_settings_record
  after insert on public.schools for each row
  execute function public.ensure_school_operational_settings();

insert into public.school_operational_settings (school_id)
select id from public.schools where deleted_at is null
on conflict (school_id) do nothing;

create or replace function public.touch_school_operational_settings_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end;
$$;
revoke all on function public.touch_school_operational_settings_updated_at() from public, anon, authenticated;
drop trigger if exists school_operational_settings_touch_updated_at on public.school_operational_settings;
create trigger school_operational_settings_touch_updated_at
  before update on public.school_operational_settings
  for each row execute function public.touch_school_operational_settings_updated_at();

comment on table public.school_operational_settings is
  'Tenant-owned school configuration. Secrets and learner/staff records remain in dedicated secure stores.';
