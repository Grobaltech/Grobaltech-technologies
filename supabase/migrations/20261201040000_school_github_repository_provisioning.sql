-- Track each school's version-controlled website export in the Grobaltech repository.
create table if not exists public.school_repository_provisioning (
  school_id uuid primary key references public.schools(id) on delete cascade,
  repository_full_name text not null default 'Grobaltech/Grobaltech-technologies',
  repository_path text not null,
  branch_name text not null default 'main',
  status text not null default 'pending' check (status in ('pending','provisioning','synced','failed')),
  files_written integer not null default 0 check (files_written >= 0),
  last_commit_sha text,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.school_repository_provisioning enable row level security;
drop policy if exists "platform admins read school repository provisioning" on public.school_repository_provisioning;
create policy "platform admins read school repository provisioning"
  on public.school_repository_provisioning
  for select to authenticated
  using (private.is_platform_admin());

revoke all on public.school_repository_provisioning from anon, authenticated;
grant select on public.school_repository_provisioning to authenticated;

create index if not exists school_repository_provisioning_status_idx
  on public.school_repository_provisioning(status, updated_at);
