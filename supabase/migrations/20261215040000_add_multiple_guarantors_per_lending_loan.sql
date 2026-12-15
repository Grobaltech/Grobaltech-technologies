alter table public.lending_loan_products
  add column if not exists minimum_guarantors integer not null default 1
  check (minimum_guarantors between 0 and 10);

create table if not exists public.lending_loan_guarantors (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.lending_institutions(id) on delete cascade,
  loan_id uuid not null,
  full_name text not null,
  phone text not null,
  alternative_phone text,
  national_id text,
  relationship text,
  occupation text,
  district text,
  address text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','rejected')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (institution_id, loan_id)
    references public.lending_loans(institution_id, id) on delete cascade,
  unique (institution_id, loan_id, id)
);

create index if not exists lending_loan_guarantors_loan_idx
  on public.lending_loan_guarantors(institution_id, loan_id);

alter table public.lending_loan_guarantors enable row level security;

grant select, insert, update, delete on public.lending_loan_guarantors to authenticated;

drop policy if exists lending_loan_guarantors_tenant_read on public.lending_loan_guarantors;
create policy lending_loan_guarantors_tenant_read
  on public.lending_loan_guarantors for select to authenticated
  using (private.lending_can_access(institution_id));

drop policy if exists lending_loan_guarantors_staff_write on public.lending_loan_guarantors;
create policy lending_loan_guarantors_staff_write
  on public.lending_loan_guarantors for all to authenticated
  using (private.is_platform_admin() or private.lending_is_member(institution_id, array['director','branch_manager','loans_officer','secretary']))
  with check (private.is_platform_admin() or private.lending_is_member(institution_id, array['director','branch_manager','loans_officer','secretary']));
