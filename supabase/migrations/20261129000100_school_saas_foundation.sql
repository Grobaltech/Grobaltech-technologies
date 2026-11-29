-- Grobaltech multi-school SaaS foundation.
-- A school is provisioned only after a Grobaltech platform administrator approves its application.
-- Every school-owned record carries school_id and is protected by tenant-aware RLS.

create extension if not exists pgcrypto;

create type public.member_role as enum
  ('owner','admin','registrar','bursar','teacher','catering','sports','staff');

create type public.completion_kind as enum
  ('graduation_certificate','ple','uce','uace');

create type public.student_status as enum
  ('applicant','enrolled','transferred','completed','withdrawn');

create type public.school_application_status as enum ('pending','approved','rejected');
create type public.school_domain_type as enum ('subdomain','custom');
create type public.school_domain_status as enum
  ('pending_configuration','awaiting_dns','verified','active','rejected');
create type public.school_status as enum ('pending_setup','active','suspended');
create type public.platform_role as enum ('super_admin','platform_admin');

-- Platform administrators are provisioned by a trusted database administrator only.
create table public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.platform_role not null default 'platform_admin',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  country text not null default 'Uganda',
  district text,
  address text,
  contact_phone text,
  contact_email text,
  status public.school_status not null default 'pending_setup',
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, slug)
);

create table public.school_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_user_id uuid not null references auth.users(id) on delete cascade,
  school_name text not null,
  school_slug text not null check (school_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  contact_name text not null,
  contact_phone text not null,
  contact_email text not null,
  country text not null default 'Uganda',
  district text,
  address text,
  domain_type public.school_domain_type not null,
  desired_subdomain text,
  custom_domain text,
  status public.school_application_status not null default 'pending',
  review_notes text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  school_id uuid references public.schools(id),
  created_at timestamptz not null default now(),
  constraint application_domain_choice_check check (
    (domain_type = 'subdomain' and desired_subdomain is not null
      and desired_subdomain ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and custom_domain is null)
    or
    (domain_type = 'custom' and custom_domain is not null
      and custom_domain ~* '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$'
      and desired_subdomain is null)
  )
);

create unique index school_applications_pending_applicant_idx
  on public.school_applications (applicant_user_id)
  where status in ('pending','approved');
create unique index school_applications_pending_slug_idx
  on public.school_applications (school_slug)
  where status = 'pending';
create unique index school_applications_pending_subdomain_idx
  on public.school_applications (desired_subdomain)
  where status = 'pending' and domain_type = 'subdomain';
create unique index school_applications_pending_custom_domain_idx
  on public.school_applications (lower(custom_domain))
  where status = 'pending' and domain_type = 'custom';

create table public.school_domains (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  domain_type public.school_domain_type not null,
  subdomain_label text,
  hostname text,
  is_primary boolean not null default true,
  status public.school_domain_status not null default 'pending_configuration',
  verification_token text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint school_domain_target_check check (
    (domain_type = 'subdomain' and subdomain_label is not null and hostname is null)
    or (domain_type = 'custom' and hostname is not null and subdomain_label is null)
  )
);
create unique index school_domains_hostname_idx
  on public.school_domains (lower(hostname)) where hostname is not null;
create unique index school_domains_subdomain_idx
  on public.school_domains (lower(subdomain_label)) where subdomain_label is not null;
create unique index school_domains_one_primary_per_school_idx
  on public.school_domains (school_id) where is_primary = true;

create table public.school_members (
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (school_id, user_id, role)
);
create index school_members_user_idx on public.school_members (user_id);

-- RLS helper functions. They are callable by authenticated users only and expose no role mutation.
create or replace function public.my_school_ids()
returns setof uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select sm.school_id
  from public.school_members sm
  where sm.user_id = (select auth.uid()) and sm.active = true
$$;

create or replace function public.has_school_role(sid uuid, roles public.member_role[])
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.school_members sm
    where sm.user_id = (select auth.uid())
      and sm.school_id = sid
      and sm.active = true
      and sm.role = any(roles)
  )
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.platform_admins pa
    where pa.user_id = (select auth.uid()) and pa.active = true
  )
$$;

revoke all on function public.my_school_ids() from public, anon;
revoke all on function public.has_school_role(uuid, public.member_role[]) from public, anon;
revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.my_school_ids() to authenticated;
grant execute on function public.has_school_role(uuid, public.member_role[]) to authenticated;
grant execute on function public.is_platform_admin() to authenticated;

-- Reference hierarchy: Uganda's Nursery, Primary, O-Level and A-Level.
create table public.sections (
  code text primary key, name text not null, ordinal integer not null unique
);
create table public.cycles (
  code text primary key,
  name text not null,
  section_code text not null references public.sections(code),
  ordinal integer not null unique,
  completion_kind public.completion_kind not null
);
create table public.levels (
  code text primary key,
  name text not null,
  cycle_code text not null references public.cycles(code),
  ordinal integer not null unique,
  next_level_code text references public.levels(code),
  is_cycle_final boolean not null default false
);

-- School structure.
create table public.school_levels (
  school_id uuid not null references public.schools(id) on delete cascade,
  level_code text not null references public.levels(code),
  primary key (school_id, level_code)
);
create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  starts_on date not null,
  ends_on date not null,
  unique (school_id, name),
  unique (id, school_id),
  check (ends_on >= starts_on)
);
create table public.terms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  academic_year_id uuid not null,
  number integer not null check (number between 1 and 3),
  starts_on date not null,
  ends_on date not null,
  status text not null default 'open' check (status in ('open','closed')),
  unique (academic_year_id, number),
  unique (id, school_id),
  foreign key (academic_year_id, school_id) references public.academic_years(id, school_id),
  check (ends_on >= starts_on)
);
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  level_code text not null references public.levels(code),
  name text not null,
  unique (school_id, level_code, name),
  unique (id, school_id)
);
create table public.streams (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null,
  name text not null,
  unique (class_id, name),
  unique (id, school_id),
  foreign key (class_id, school_id) references public.classes(id, school_id)
);

-- People and student records.
create table public.persons (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  other_names text,
  date_of_birth date,
  sex text check (sex in ('female','male')),
  phone text,
  email text,
  custom jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, school_id)
);
create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  person_id uuid not null,
  admission_no text,
  learner_id text,
  status public.student_status not null default 'applicant',
  boarding boolean not null default false,
  unique (school_id, admission_no),
  unique (id, school_id),
  foreign key (person_id, school_id) references public.persons(id, school_id)
);
create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  person_id uuid not null,
  unique (id, school_id),
  foreign key (person_id, school_id) references public.persons(id, school_id)
);
create table public.student_guardians (
  school_id uuid not null,
  student_id uuid not null,
  guardian_id uuid not null,
  relationship text not null,
  pays_fees boolean not null default false,
  primary_sms boolean not null default false,
  primary key (student_id, guardian_id),
  foreign key (student_id, school_id) references public.students(id, school_id),
  foreign key (guardian_id, school_id) references public.guardians(id, school_id)
);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  student_id uuid not null,
  term_id uuid not null,
  class_id uuid not null,
  stream_id uuid,
  status text not null default 'active' check (status in ('active','repeated','left')),
  unique (student_id, term_id),
  unique (id, school_id),
  foreign key (student_id, school_id) references public.students(id, school_id),
  foreign key (term_id, school_id) references public.terms(id, school_id),
  foreign key (class_id, school_id) references public.classes(id, school_id),
  foreign key (stream_id, school_id) references public.streams(id, school_id)
);
create table public.completions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  student_id uuid not null,
  cycle_code text not null references public.cycles(code),
  kind public.completion_kind not null,
  issued_on date,
  certificate_no text,
  index_no text,
  unique (student_id, cycle_code),
  foreign key (student_id, school_id) references public.students(id, school_id)
);

-- Tenant membership policies.
alter table public.platform_admins enable row level security;
create policy "platform admins read own record" on public.platform_admins
  for select to authenticated using (user_id = (select auth.uid()));

alter table public.school_applications enable row level security;
create policy "applicants submit own application" on public.school_applications
  for insert to authenticated
  with check (
    applicant_user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and school_id is null
  );
create policy "applicants read own applications" on public.school_applications
  for select to authenticated using (applicant_user_id = (select auth.uid()));
create policy "platform admins read applications" on public.school_applications
  for select to authenticated using (public.is_platform_admin());

alter table public.schools enable row level security;
create policy "school members read their school" on public.schools
  for select to authenticated using (id in (select public.my_school_ids()));
create policy "platform admins read all schools" on public.schools
  for select to authenticated using (public.is_platform_admin());
create policy "school owners update school profile" on public.schools
  for update to authenticated
  using (public.has_school_role(id, array['owner','admin']::public.member_role[]))
  with check (public.has_school_role(id, array['owner','admin']::public.member_role[]));

alter table public.school_domains enable row level security;
create policy "school members read their domains" on public.school_domains
  for select to authenticated using (school_id in (select public.my_school_ids()));
create policy "platform admins manage domains" on public.school_domains
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.school_members enable row level security;
create policy "school members read colleagues" on public.school_members
  for select to authenticated using (school_id in (select public.my_school_ids()));
create policy "platform admins read all school members" on public.school_members
  for select to authenticated using (public.is_platform_admin());
create policy "platform admins read all school members" on public.school_members
  for select to authenticated using (public.is_platform_admin());

alter table public.sections enable row level security;
alter table public.cycles enable row level security;
alter table public.levels enable row level security;
create policy "authenticated read sections" on public.sections for select to authenticated using (true);
create policy "authenticated read cycles" on public.cycles for select to authenticated using (true);
create policy "authenticated read levels" on public.levels for select to authenticated using (true);

do $$
declare t text;
begin
  foreach t in array array['school_levels','academic_years','terms','classes','streams'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "school members read" on public.%I for select to authenticated using (school_id in (select public.my_school_ids()))', t);
    execute format('create policy "school admins manage" on public.%I for all to authenticated using (public.has_school_role(school_id, array[''owner'',''admin'']::public.member_role[])) with check (public.has_school_role(school_id, array[''owner'',''admin'']::public.member_role[]))', t);
  end loop;
  foreach t in array array['persons','students','guardians','student_guardians','enrollments','completions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "school members read" on public.%I for select to authenticated using (school_id in (select public.my_school_ids()))', t);
    execute format('create policy "school staff manage" on public.%I for all to authenticated using (public.has_school_role(school_id, array[''owner'',''admin'',''registrar'']::public.member_role[])) with check (public.has_school_role(school_id, array[''owner'',''admin'',''registrar'']::public.member_role[]))', t);
  end loop;
end $$;

-- Approval is the only path that provisions a school and grants its first owner membership.
create or replace function public.approve_school_application(p_application_id uuid)
returns uuid
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  app public.school_applications%rowtype;
  new_school_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Only Grobaltech platform administrators can approve school applications';
  end if;

  select * into app
  from public.school_applications
  where id = p_application_id
  for update;

  if not found then raise exception 'Application not found'; end if;
  if app.status <> 'pending' then raise exception 'Only pending applications can be approved'; end if;

  insert into public.schools (
    name, slug, country, district, address, contact_phone, contact_email, status
  ) values (
    app.school_name, app.school_slug, app.country, app.district, app.address,
    app.contact_phone, app.contact_email, 'pending_setup'
  ) returning id into new_school_id;

  insert into public.school_members (school_id, user_id, role, active)
  values (new_school_id, app.applicant_user_id, 'owner', true);

  if app.domain_type = 'subdomain' then
    insert into public.school_domains (school_id, domain_type, subdomain_label, status)
    values (new_school_id, 'subdomain', app.desired_subdomain, 'pending_configuration');
  else
    insert into public.school_domains (school_id, domain_type, hostname, status)
    values (new_school_id, 'custom', lower(app.custom_domain), 'awaiting_dns');
  end if;

  update public.school_applications
  set status = 'approved',
      reviewed_by = (select auth.uid()),
      reviewed_at = now(),
      school_id = new_school_id
  where id = p_application_id;

  return new_school_id;
end;
$$;

create or replace function public.reject_school_application(p_application_id uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Only Grobaltech platform administrators can reject school applications';
  end if;
  update public.school_applications
  set status = 'rejected',
      review_notes = nullif(trim(p_reason), ''),
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = p_application_id and status = 'pending';
  if not found then raise exception 'Pending application not found'; end if;
end;
$$;

revoke all on function public.approve_school_application(uuid) from public, anon;
revoke all on function public.reject_school_application(uuid, text) from public, anon;
grant execute on function public.approve_school_application(uuid) to authenticated;
grant execute on function public.reject_school_application(uuid, text) to authenticated;

-- Explicit Data API grants: newly created public-schema tables are not automatically exposed
-- on current Supabase projects. RLS remains the row-level security boundary.
grant usage on type public.member_role, public.completion_kind, public.student_status,
  public.school_application_status, public.school_domain_type, public.school_domain_status,
  public.school_status, public.platform_role to authenticated;

grant select on public.platform_admins, public.school_applications, public.schools,
  public.school_domains, public.school_members, public.sections, public.cycles, public.levels
  to authenticated;
grant insert on public.school_applications to authenticated;
grant update (name, country, district, address, contact_phone, contact_email)
  on public.schools to authenticated;
grant select, insert, update, delete on public.school_levels, public.academic_years,
  public.terms, public.classes, public.streams, public.persons, public.students,
  public.guardians, public.student_guardians, public.enrollments, public.completions
  to authenticated;
