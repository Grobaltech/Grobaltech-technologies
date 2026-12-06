-- Money Lending HR operations: departments, attendance and payroll.
-- Additive tenant-scoped extension. Existing recruitment and employee records are preserved.

alter table public.lending_staff_profiles
  add constraint lending_staff_institution_id_unique unique (institution_id, id);

create table if not exists public.lending_departments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.lending_institutions(id) on delete cascade,
  name text not null,
  code text,
  description text,
  manager_staff_id uuid,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, id),
  unique (institution_id, name),
  foreign key (institution_id, manager_staff_id)
    references public.lending_staff_profiles(institution_id, id) on delete set null (manager_staff_id)
);

create unique index if not exists lending_departments_code_unique
  on public.lending_departments(institution_id, lower(code))
  where code is not null and length(trim(code)) > 0;

alter table public.lending_staff_profiles
  add column if not exists department_id uuid,
  add column if not exists employee_number text,
  add column if not exists job_title text,
  add column if not exists contract_start_date date,
  add column if not exists contract_end_date date,
  add column if not exists salary_frequency text not null default 'monthly';

alter table public.lending_staff_profiles
  drop constraint if exists lending_staff_profiles_salary_frequency_check;
alter table public.lending_staff_profiles
  add constraint lending_staff_profiles_salary_frequency_check
  check (salary_frequency in ('monthly','weekly','daily'));

create unique index if not exists lending_staff_employee_number_unique
  on public.lending_staff_profiles(institution_id, employee_number)
  where employee_number is not null and length(trim(employee_number)) > 0;

alter table public.lending_staff_profiles
  drop constraint if exists lending_staff_department_tenant_fk;
alter table public.lending_staff_profiles
  add constraint lending_staff_department_tenant_fk
  foreign key (institution_id, department_id)
  references public.lending_departments(institution_id, id) on delete set null (department_id);

create table if not exists public.lending_staff_attendance (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.lending_institutions(id) on delete cascade,
  staff_id uuid not null,
  attendance_date date not null default current_date,
  status text not null default 'present'
    check (status in ('present','absent','late','half_day','leave','off_day')),
  check_in_at timestamptz,
  check_out_at timestamptz,
  notes text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, id),
  unique (institution_id, staff_id, attendance_date),
  foreign key (institution_id, staff_id)
    references public.lending_staff_profiles(institution_id, id) on delete cascade,
  check (check_out_at is null or check_in_at is null or check_out_at >= check_in_at)
);

create index if not exists lending_staff_attendance_date_idx
  on public.lending_staff_attendance(institution_id, attendance_date desc);

create table if not exists public.lending_payroll_runs (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.lending_institutions(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  pay_date date,
  currency_code text not null default 'UGX',
  status text not null default 'draft'
    check (status in ('draft','approved','paid','cancelled')),
  gross_total numeric(16,2) not null default 0 check (gross_total >= 0),
  deductions_total numeric(16,2) not null default 0 check (deductions_total >= 0),
  net_total numeric(16,2) not null default 0 check (net_total >= 0),
  notes text,
  prepared_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  paid_by uuid references auth.users(id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, id),
  unique (institution_id, period_start, period_end, currency_code),
  check (period_end >= period_start)
);

create table if not exists public.lending_payroll_items (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null,
  payroll_run_id uuid not null,
  staff_id uuid not null,
  employee_name text not null,
  employee_number text,
  role_title text,
  base_salary numeric(16,2) not null default 0 check (base_salary >= 0),
  allowances numeric(16,2) not null default 0 check (allowances >= 0),
  deductions numeric(16,2) not null default 0 check (deductions >= 0),
  net_pay numeric(16,2) not null default 0 check (net_pay >= 0),
  payment_reference text,
  payment_method text check (payment_method is null or payment_method in ('cash','bank','mobile_money','other')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, id),
  unique (institution_id, payroll_run_id, staff_id),
  foreign key (institution_id, payroll_run_id)
    references public.lending_payroll_runs(institution_id, id) on delete cascade,
  foreign key (institution_id, staff_id)
    references public.lending_staff_profiles(institution_id, id) on delete restrict,
  check (net_pay = base_salary + allowances - deductions)
);

alter table public.lending_departments enable row level security;
alter table public.lending_staff_attendance enable row level security;
alter table public.lending_payroll_runs enable row level security;
alter table public.lending_payroll_items enable row level security;

drop policy if exists lending_departments_tenant_read on public.lending_departments;
create policy lending_departments_tenant_read on public.lending_departments
  for select to authenticated
  using (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer','accountant']::text[]));
drop policy if exists lending_departments_hr_manage on public.lending_departments;
create policy lending_departments_hr_manage on public.lending_departments
  for all to authenticated
  using (private.lending_is_member(institution_id, array['director','hr_officer']::text[]))
  with check (private.lending_is_member(institution_id, array['director','hr_officer']::text[]));

drop policy if exists lending_attendance_hr_read on public.lending_staff_attendance;
create policy lending_attendance_hr_read on public.lending_staff_attendance
  for select to authenticated
  using (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer','accountant']::text[]));
drop policy if exists lending_attendance_hr_manage on public.lending_staff_attendance;
create policy lending_attendance_hr_manage on public.lending_staff_attendance
  for all to authenticated
  using (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer']::text[]))
  with check (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer']::text[]));

drop policy if exists lending_payroll_runs_read on public.lending_payroll_runs;
create policy lending_payroll_runs_read on public.lending_payroll_runs
  for select to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant','hr_officer']::text[]));
drop policy if exists lending_payroll_runs_manage on public.lending_payroll_runs;
create policy lending_payroll_runs_manage on public.lending_payroll_runs
  for all to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant']::text[]))
  with check (private.lending_is_member(institution_id, array['director','accountant']::text[]));

drop policy if exists lending_payroll_items_read on public.lending_payroll_items;
create policy lending_payroll_items_read on public.lending_payroll_items
  for select to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant','hr_officer']::text[]));
drop policy if exists lending_payroll_items_manage on public.lending_payroll_items;
create policy lending_payroll_items_manage on public.lending_payroll_items
  for all to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant']::text[]))
  with check (private.lending_is_member(institution_id, array['director','accountant']::text[]));


create or replace function public.lending_mark_payroll_paid(
  p_payroll_run_id uuid,
  p_payment_method text,
  p_payment_reference text default null
) returns void
language plpgsql
security invoker
set search_path = ''
as $payroll$
declare
  v_institution_id uuid;
begin
  if p_payment_method not in ('cash','bank','mobile_money','other') then
    raise exception 'Unsupported payroll payment method';
  end if;

  select institution_id into v_institution_id
  from public.lending_payroll_runs
  where id = p_payroll_run_id and status = 'approved'
  for update;

  if v_institution_id is null then
    raise exception 'Approved payroll run not found';
  end if;

  if not private.lending_is_member(v_institution_id, array['director','accountant']::text[]) then
    raise exception 'Only the director or accountant can record payroll payment' using errcode = '42501';
  end if;

  update public.lending_payroll_items
  set payment_method = p_payment_method,
      payment_reference = nullif(trim(p_payment_reference), ''),
      paid_at = now(),
      updated_at = now()
  where institution_id = v_institution_id
    and payroll_run_id = p_payroll_run_id;

  update public.lending_payroll_runs
  set status = 'paid',
      paid_by = (select auth.uid()),
      paid_at = now(),
      updated_at = now()
  where institution_id = v_institution_id
    and id = p_payroll_run_id
    and status = 'approved';

  if not found then
    raise exception 'Payroll status changed before payment could be recorded';
  end if;
end;
$payroll$;

revoke all on function public.lending_mark_payroll_paid(uuid,text,text) from public, anon;
grant execute on function public.lending_mark_payroll_paid(uuid,text,text) to authenticated;

grant select, insert, update, delete on public.lending_departments,
  public.lending_staff_attendance, public.lending_payroll_runs,
  public.lending_payroll_items to authenticated;
grant update on public.lending_staff_profiles to authenticated;
