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
grant select, insert on public.grobaltech_applications to authenticated;
