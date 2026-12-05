create table public.hospital_applications (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references auth.users(id) on delete restrict,
  institution_name text not null check (length(trim(institution_name)) between 2 and 180),
  requested_slug text not null check (requested_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  contact_name text not null check (length(trim(contact_name)) between 2 and 160),
  contact_email text not null,
  contact_phone text not null,
  country text not null default 'Uganda',
  district text,
  address text,
  notes text,
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz not null default now(),
  unique (requested_slug)
);
create index hospital_applications_submitter_idx on public.hospital_applications(submitted_by, created_at desc);
alter table public.hospital_applications enable row level security;
create policy "applicants can submit hospital applications"
on public.hospital_applications for insert to authenticated
with check (submitted_by = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null);
create policy "applicants can view their own hospital applications"
on public.hospital_applications for select to authenticated
using (submitted_by = (select auth.uid()));
-- No client update/delete policy: approval and provisioning are trusted admin operations.
