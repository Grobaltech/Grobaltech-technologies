-- Grobaltech Universal Professional Profile (GUPP)
-- Shared identity only; service memberships and permissions remain in their own tables.

create table if not exists public.grobaltech_user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  professional_title text,
  occupation text,
  biography text,
  avatar_url text,
  phone text,
  country text,
  district text,
  city text,
  website_url text,
  profile_visibility text not null default 'private'
    check (profile_visibility in ('private','grobaltech_members','public')),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.grobaltech_profile_experience (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_name text not null,
  job_title text not null,
  employment_type text,
  location text,
  description text,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint grobaltech_experience_dates_check
    check (end_date is null or start_date is null or end_date >= start_date),
  constraint grobaltech_experience_current_check
    check (not is_current or end_date is null)
);

create table if not exists public.grobaltech_profile_education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  institution_name text not null,
  qualification text not null,
  field_of_study text,
  location text,
  description text,
  start_date date,
  end_date date,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint grobaltech_education_dates_check
    check (end_date is null or start_date is null or end_date >= start_date)
);

create table if not exists public.grobaltech_profile_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_name text not null,
  proficiency text check (proficiency in ('beginner','intermediate','advanced','expert')),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint grobaltech_profile_skill_unique unique (user_id, skill_name)
);

create table if not exists public.grobaltech_profile_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  link_type text not null
    check (link_type in ('linkedin','portfolio','github','facebook','instagram','youtube','x','other')),
  label text,
  url text not null,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.grobaltech_profile_verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  verification_type text not null
    check (verification_type in ('identity','education','employment','professional_credential')),
  evidence_description text,
  evidence_file_path text,
  status text not null default 'pending'
    check (status in ('pending','under_review','verified','rejected')),
  reviewer_user_id uuid references auth.users(id) on delete set null,
  reviewer_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists grobaltech_profile_experience_user_order_idx
  on public.grobaltech_profile_experience(user_id, display_order);
create index if not exists grobaltech_profile_education_user_order_idx
  on public.grobaltech_profile_education(user_id, display_order);
create index if not exists grobaltech_profile_skills_user_order_idx
  on public.grobaltech_profile_skills(user_id, display_order);
create index if not exists grobaltech_profile_links_user_order_idx
  on public.grobaltech_profile_links(user_id, display_order);
create index if not exists grobaltech_profile_verification_user_idx
  on public.grobaltech_profile_verification_requests(user_id, created_at desc);
create index if not exists grobaltech_profile_verification_reviewer_idx
  on public.grobaltech_profile_verification_requests(reviewer_user_id)
  where reviewer_user_id is not null;

create or replace function public.grobaltech_set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function public.grobaltech_set_profile_updated_at() from public, anon, authenticated;

drop trigger if exists grobaltech_user_profiles_updated_at on public.grobaltech_user_profiles;
create trigger grobaltech_user_profiles_updated_at before update on public.grobaltech_user_profiles
for each row execute function public.grobaltech_set_profile_updated_at();

drop trigger if exists grobaltech_experience_updated_at on public.grobaltech_profile_experience;
create trigger grobaltech_experience_updated_at before update on public.grobaltech_profile_experience
for each row execute function public.grobaltech_set_profile_updated_at();

drop trigger if exists grobaltech_education_updated_at on public.grobaltech_profile_education;
create trigger grobaltech_education_updated_at before update on public.grobaltech_profile_education
for each row execute function public.grobaltech_set_profile_updated_at();

drop trigger if exists grobaltech_verification_updated_at on public.grobaltech_profile_verification_requests;
create trigger grobaltech_verification_updated_at before update on public.grobaltech_profile_verification_requests
for each row execute function public.grobaltech_set_profile_updated_at();

create or replace function public.grobaltech_create_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Grobaltech User'
  );

  insert into public.grobaltech_user_profiles (user_id, display_name)
  values (new.id, v_display_name)
  on conflict (user_id) do nothing;

  return new;
end;
$$;
revoke all on function public.grobaltech_create_user_profile() from public, anon, authenticated;
grant execute on function public.grobaltech_create_user_profile() to service_role;

drop trigger if exists on_auth_user_created_grobaltech_profile on auth.users;
create trigger on_auth_user_created_grobaltech_profile
after insert on auth.users
for each row execute function public.grobaltech_create_user_profile();

insert into public.grobaltech_user_profiles (user_id, display_name)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Grobaltech User'
  )
from auth.users u
on conflict (user_id) do nothing;

alter table public.grobaltech_user_profiles enable row level security;
alter table public.grobaltech_profile_experience enable row level security;
alter table public.grobaltech_profile_education enable row level security;
alter table public.grobaltech_profile_skills enable row level security;
alter table public.grobaltech_profile_links enable row level security;
alter table public.grobaltech_profile_verification_requests enable row level security;

drop policy if exists grobaltech_profiles_select on public.grobaltech_user_profiles;
create policy grobaltech_profiles_select on public.grobaltech_user_profiles
for select to authenticated
using (user_id = (select auth.uid()) or profile_visibility = 'public');

drop policy if exists grobaltech_profiles_insert on public.grobaltech_user_profiles;
create policy grobaltech_profiles_insert on public.grobaltech_user_profiles
for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists grobaltech_profiles_update on public.grobaltech_user_profiles;
create policy grobaltech_profiles_update on public.grobaltech_user_profiles
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'grobaltech_profile_experience',
    'grobaltech_profile_education',
    'grobaltech_profile_skills',
    'grobaltech_profile_links'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', tbl || '_owner_all', tbl);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      tbl || '_owner_all', tbl
    );
  end loop;
end;
$$;

drop policy if exists grobaltech_verification_select_own on public.grobaltech_profile_verification_requests;
create policy grobaltech_verification_select_own on public.grobaltech_profile_verification_requests
for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists grobaltech_verification_insert_own on public.grobaltech_profile_verification_requests;
create policy grobaltech_verification_insert_own on public.grobaltech_profile_verification_requests
for insert to authenticated
with check (user_id = (select auth.uid()));

grant select, insert, update on public.grobaltech_user_profiles to authenticated;
grant select, insert, update, delete on public.grobaltech_profile_experience to authenticated;
grant select, insert, update, delete on public.grobaltech_profile_education to authenticated;
grant select, insert, update, delete on public.grobaltech_profile_skills to authenticated;
grant select, insert, update, delete on public.grobaltech_profile_links to authenticated;
grant select, insert on public.grobaltech_profile_verification_requests to authenticated;
