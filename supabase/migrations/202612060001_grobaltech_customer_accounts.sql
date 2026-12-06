-- Central Grobaltech customer applications. Feature-specific tables remain the
-- operational source of truth; this table provides one cross-feature account view.
create table if not exists public.grobaltech_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature_key text not null,
  application_name text not null,
  status text not null default 'pending',
  details jsonb not null default '{}'::jsonb,
  source_record_id text,
  source_table text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint grobaltech_applications_status_check
    check (status in ('draft','pending','under_review','approved','rejected','needs_information','suspended','cancelled'))
);
create index if not exists grobaltech_applications_user_created_idx
  on public.grobaltech_applications(user_id, created_at desc);
create index if not exists grobaltech_applications_feature_status_idx
  on public.grobaltech_applications(feature_key, status);
alter table public.grobaltech_applications enable row level security;
drop policy if exists "Applicants can view their Grobaltech applications" on public.grobaltech_applications;
create policy "Applicants can view their Grobaltech applications"
  on public.grobaltech_applications for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "Applicants can submit their Grobaltech applications" on public.grobaltech_applications;
create policy "Applicants can submit their Grobaltech applications"
  on public.grobaltech_applications for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "Platform admins can view all Grobaltech applications" on public.grobaltech_applications;
create policy "Platform admins can view all Grobaltech applications"
  on public.grobaltech_applications for select to authenticated
  using (exists (
    select 1 from public.platform_admins pa
    where pa.user_id = auth.uid() and pa.active = true
  ));
drop policy if exists "Platform admins can update Grobaltech applications" on public.grobaltech_applications;
create policy "Platform admins can update Grobaltech applications"
  on public.grobaltech_applications for update to authenticated
  using (exists (select 1 from public.platform_admins pa where pa.user_id = auth.uid() and pa.active = true))
  with check (exists (select 1 from public.platform_admins pa where pa.user_id = auth.uid() and pa.active = true));
grant select, insert, update on public.grobaltech_applications to authenticated;

-- Social Publisher applications now belong to a signed-in Grobaltech customer.
alter table public.social_applications
  add column if not exists applicant_user_id uuid references auth.users(id) on delete cascade;
drop policy if exists "social public application intake" on public.social_applications;
drop policy if exists "social applicants can submit their applications" on public.social_applications;
create policy "social applicants can submit their applications"
  on public.social_applications for insert to authenticated
  with check (applicant_user_id = auth.uid() and status = 'pending' and reviewed_by is null and reviewed_at is null);
drop policy if exists "social applicants can view their applications" on public.social_applications;
create policy "social applicants can view their applications"
  on public.social_applications for select to authenticated
  using (applicant_user_id = auth.uid());
grant select, insert on public.social_applications to authenticated;

-- Keep the cross-feature account dashboard synchronized with existing
-- application tables without replacing their feature-specific workflows.
create unique index if not exists grobaltech_applications_source_unique
  on public.grobaltech_applications(source_table, source_record_id)
  where source_table is not null and source_record_id is not null;

create or replace function public.sync_grobaltech_feature_application()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  payload jsonb := to_jsonb(new);
  applicant uuid;
  record_id text;
  display_name text;
  application_status text;
  feature text;
begin
  applicant := coalesce(
    nullif(payload->>'applicant_user_id','')::uuid,
    nullif(payload->>'submitted_by','')::uuid,
    nullif(payload->>'user_id','')::uuid,
    nullif(payload->>'created_by','')::uuid
  );
  if applicant is null then return new; end if;
  record_id := coalesce(payload->>'id', gen_random_uuid()::text);
  display_name := coalesce(
    nullif(payload->>'institution_name',''),
    nullif(payload->>'school_name',''),
    nullif(payload->>'name',''),
    nullif(payload->>'title',''),
    initcap(replace(tg_table_name, '_', ' ')) || ' application'
  );
  application_status := coalesce(nullif(payload->>'status',''), 'pending');
  if application_status not in ('draft','pending','under_review','approved','rejected','needs_information','suspended','cancelled') then
    application_status := 'pending';
  end if;
  feature := case
    when tg_table_name like '%school%' then 'school_management'
    when tg_table_name like '%hospital%' then 'hospital_management'
    when tg_table_name like '%lending%' then 'money_lending'
    when tg_table_name like '%social%' then 'social_publisher'
    else tg_table_name
  end;
  insert into public.grobaltech_applications
    (user_id, feature_key, application_name, status, details, source_record_id, source_table)
  values
    (applicant, feature, display_name, application_status, payload, record_id, tg_table_name)
  on conflict (source_table, source_record_id)
    where source_table is not null and source_record_id is not null
  do update set application_name = excluded.application_name,
                status = excluded.status,
                details = excluded.details,
                updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'school_applications',
    'hospital_applications',
    'lending_applications',
    'social_applications',
    'social_publisher_applications'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists sync_grobaltech_application on public.%I', t);
      execute format(
        'create trigger sync_grobaltech_application after insert or update on public.%I for each row execute function public.sync_grobaltech_feature_application()',
        t
      );
    end if;
  end loop;
end $$;

revoke all on function public.sync_grobaltech_feature_application() from public;
grant execute on function public.sync_grobaltech_feature_application() to authenticated;
