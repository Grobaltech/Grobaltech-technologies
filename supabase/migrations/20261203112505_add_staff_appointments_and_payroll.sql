-- Staff appointments, salary add-ons and school payroll
create table if not exists public.school_staff_appointments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  staff_user_id uuid not null references auth.users(id) on delete restrict,
  job_title text not null check (length(trim(job_title)) between 2 and 120),
  employment_type text not null default 'permanent' check (employment_type in ('permanent','contract','temporary','part_time','casual')),
  start_date date not null,
  end_date date,
  base_salary numeric(14,2) not null check (base_salary >= 0),
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  base_frequency text not null default 'monthly' check (base_frequency in ('monthly','weekly','daily','per_appearance')),
  status text not null default 'active' check (status in ('active','on_leave','ended')),
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);
create index if not exists school_staff_appointments_school_idx on public.school_staff_appointments(school_id,status);
create index if not exists school_staff_appointments_user_idx on public.school_staff_appointments(staff_user_id);

create table if not exists public.school_salary_addons (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  appointment_id uuid not null references public.school_staff_appointments(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 120),
  amount numeric(14,2) not null check (amount > 0),
  frequency text not null check (frequency in ('daily','weekly','monthly','per_appearance')),
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  starts_on date not null default current_date,
  ends_on date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on)
);
create index if not exists school_salary_addons_appointment_idx on public.school_salary_addons(appointment_id,active);

create table if not exists public.school_payroll_runs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  status text not null default 'draft' check (status in ('draft','approved','closed')),
  notes text,
  prepared_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (school_id,period_start,period_end),
  check (period_end >= period_start)
);
create index if not exists school_payroll_runs_school_period_idx on public.school_payroll_runs(school_id,period_start desc);

create table if not exists public.school_payroll_items (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  payroll_run_id uuid not null references public.school_payroll_runs(id) on delete cascade,
  appointment_id uuid not null references public.school_staff_appointments(id) on delete restrict,
  staff_user_id uuid not null references auth.users(id) on delete restrict,
  currency_code text not null default 'UGX' check (currency_code ~ '^[A-Z]{3}$'),
  base_amount numeric(14,2) not null default 0 check (base_amount >= 0),
  addon_breakdown jsonb not null default '[]'::jsonb check (jsonb_typeof(addon_breakdown)='array'),
  gross_due numeric(14,2) not null check (gross_due >= 0),
  created_at timestamptz not null default now(),
  unique (payroll_run_id,appointment_id)
);
create index if not exists school_payroll_items_run_idx on public.school_payroll_items(payroll_run_id);

create table if not exists public.school_payroll_payments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  payroll_item_id uuid not null references public.school_payroll_items(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  paid_on date not null default current_date,
  payment_method text not null default 'cash' check (payment_method in ('cash','mobile_money','bank','cheque','card','other')),
  reference text,
  notes text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists school_payroll_payments_item_idx on public.school_payroll_payments(payroll_item_id,paid_on desc);

alter table public.school_staff_appointments enable row level security;
alter table public.school_salary_addons enable row level security;
alter table public.school_payroll_runs enable row level security;
alter table public.school_payroll_items enable row level security;
alter table public.school_payroll_payments enable row level security;

revoke all on public.school_staff_appointments,public.school_salary_addons,public.school_payroll_runs,public.school_payroll_items,public.school_payroll_payments from anon,authenticated;
grant select,insert,update on public.school_staff_appointments,public.school_salary_addons,public.school_payroll_runs to authenticated;
grant select,insert on public.school_payroll_items to authenticated;
grant select,insert on public.school_payroll_payments to authenticated;

drop policy if exists "School managers view staff appointments" on public.school_staff_appointments;
create policy "School managers view staff appointments" on public.school_staff_appointments for select to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));
drop policy if exists "School managers create staff appointments" on public.school_staff_appointments;
create policy "School managers create staff appointments" on public.school_staff_appointments for insert to authenticated
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]));
drop policy if exists "School managers update staff appointments" on public.school_staff_appointments;
create policy "School managers update staff appointments" on public.school_staff_appointments for update to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]))
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]));

drop policy if exists "School managers view salary add-ons" on public.school_salary_addons;
create policy "School managers view salary add-ons" on public.school_salary_addons for select to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));
drop policy if exists "School managers create salary add-ons" on public.school_salary_addons;
create policy "School managers create salary add-ons" on public.school_salary_addons for insert to authenticated
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]));
drop policy if exists "School managers update salary add-ons" on public.school_salary_addons;
create policy "School managers update salary add-ons" on public.school_salary_addons for update to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]))
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher']::public.member_role[]));

drop policy if exists "Finance staff view payroll runs" on public.school_payroll_runs;
create policy "Finance staff view payroll runs" on public.school_payroll_runs for select to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));
drop policy if exists "Finance staff create payroll runs" on public.school_payroll_runs;
create policy "Finance staff create payroll runs" on public.school_payroll_runs for insert to authenticated
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));
drop policy if exists "Finance staff update payroll runs" on public.school_payroll_runs;
create policy "Finance staff update payroll runs" on public.school_payroll_runs for update to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]))
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));

drop policy if exists "Finance staff view payroll items" on public.school_payroll_items;
create policy "Finance staff view payroll items" on public.school_payroll_items for select to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));
drop policy if exists "Finance staff create payroll items" on public.school_payroll_items;
create policy "Finance staff create payroll items" on public.school_payroll_items for insert to authenticated
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));

drop policy if exists "Finance staff view payroll payments" on public.school_payroll_payments;
create policy "Finance staff view payroll payments" on public.school_payroll_payments for select to authenticated
using (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));
drop policy if exists "Finance staff record payroll payments" on public.school_payroll_payments;
create policy "Finance staff record payroll payments" on public.school_payroll_payments for insert to authenticated
with check (private.has_school_role(school_id,array['owner','admin','school_director','headteacher','bursar','assistant_bursar']::public.member_role[]));

-- Allow finance officers to view staff names for salary preparation without granting staff-management actions.
create or replace function public.platform_list_school_members(p_school_id uuid)
returns table(user_id uuid,email text,full_name text,role text,active boolean,created_at timestamptz,email_confirmed_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not private.is_super_admin()
     and not exists (
       select 1 from public.school_members sm
       where sm.school_id = p_school_id
         and sm.user_id = (select auth.uid())
         and sm.active = true
         and sm.role::text in ('owner','school_director','admin','headteacher','bursar','assistant_bursar')
     )
  then
    raise exception 'You do not have permission to view this school staff directory';
  end if;

  return query
  select sm.user_id,u.email::text,
    coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name','')::text,
    sm.role::text,sm.active,sm.created_at,u.email_confirmed_at
  from public.school_members sm
  join auth.users u on u.id=sm.user_id
  where sm.school_id=p_school_id
  order by sm.active desc,sm.created_at asc;
end;
$function$;

-- Enforce tenant membership and same-school references at the database boundary.
create or replace function private.validate_school_staff_appointment()
returns trigger language plpgsql set search_path = '' as $$
begin
 if not exists(select 1 from public.school_members m where m.school_id=new.school_id and m.user_id=new.staff_user_id and m.active is true) then
  raise exception 'The selected staff account is not an active member of this school';
 end if;
 return new;
end; $$;
revoke all on function private.validate_school_staff_appointment() from public;
drop trigger if exists validate_school_staff_appointment_before_write on public.school_staff_appointments;
create trigger validate_school_staff_appointment_before_write before insert or update of school_id,staff_user_id on public.school_staff_appointments for each row execute function private.validate_school_staff_appointment();

create or replace function private.validate_school_salary_addon()
returns trigger language plpgsql set search_path = '' as $$
begin
 if not exists(select 1 from public.school_staff_appointments a where a.id=new.appointment_id and a.school_id=new.school_id) then
  raise exception 'Salary add-on appointment must belong to the same school';
 end if;
 return new;
end; $$;
revoke all on function private.validate_school_salary_addon() from public;
drop trigger if exists validate_school_salary_addon_before_write on public.school_salary_addons;
create trigger validate_school_salary_addon_before_write before insert or update of school_id,appointment_id on public.school_salary_addons for each row execute function private.validate_school_salary_addon();

create or replace function private.validate_school_payroll_item()
returns trigger language plpgsql set search_path = '' as $$
declare v_run_school uuid; v_start date; v_end date; v_appointment_school uuid; v_staff uuid; v_appointment_start date; v_appointment_end date;
begin
 select school_id,period_start,period_end into v_run_school,v_start,v_end from public.school_payroll_runs where id=new.payroll_run_id;
 select school_id,staff_user_id,start_date,end_date into v_appointment_school,v_staff,v_appointment_start,v_appointment_end from public.school_staff_appointments where id=new.appointment_id;
 if v_run_school is null or v_appointment_school is null then raise exception 'Payroll run or staff appointment not found'; end if;
 if v_run_school<>new.school_id or v_appointment_school<>new.school_id or v_staff<>new.staff_user_id then raise exception 'Payroll item references must belong to the same school and staff member'; end if;
 if v_appointment_start>v_end or (v_appointment_end is not null and v_appointment_end<v_start) then raise exception 'Staff appointment does not overlap this payroll period'; end if;
 return new;
end; $$;
revoke all on function private.validate_school_payroll_item() from public;
drop trigger if exists validate_school_payroll_item_before_insert on public.school_payroll_items;
create trigger validate_school_payroll_item_before_insert before insert on public.school_payroll_items for each row execute function private.validate_school_payroll_item();

-- Prevent duplicate/overpaid salary payments even if multiple users submit concurrently.
create or replace function private.validate_school_payroll_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_school_id uuid;
  v_gross_due numeric(14,2);
  v_paid numeric(14,2);
begin
  perform pg_advisory_xact_lock(hashtext(new.payroll_item_id::text));
  select school_id,gross_due into v_school_id,v_gross_due
  from public.school_payroll_items where id=new.payroll_item_id;
  if not found then raise exception 'Payroll item not found'; end if;
  if v_school_id <> new.school_id then raise exception 'Payroll payment school does not match payroll item'; end if;
  select coalesce(sum(amount),0) into v_paid from public.school_payroll_payments where payroll_item_id=new.payroll_item_id;
  if v_paid + new.amount > v_gross_due then raise exception 'Salary payment exceeds the outstanding payroll balance'; end if;
  return new;
end;
$$;
revoke all on function private.validate_school_payroll_payment() from public;
drop trigger if exists validate_school_payroll_payment_before_insert on public.school_payroll_payments;
create trigger validate_school_payroll_payment_before_insert
before insert on public.school_payroll_payments
for each row execute function private.validate_school_payroll_payment();

-- Keep the expense ledger synchronized with actual salary payments.
create or replace function private.record_payroll_payment_as_expense()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_job_title text;
  v_period_start date;
  v_period_end date;
begin
  select a.job_title,r.period_start,r.period_end into v_job_title,v_period_start,v_period_end
  from public.school_payroll_items i
  join public.school_staff_appointments a on a.id=i.appointment_id
  join public.school_payroll_runs r on r.id=i.payroll_run_id
  where i.id=new.payroll_item_id;
  insert into public.school_expenses
    (school_id,expense_date,category,description,amount,currency_code,payment_method,reference,is_recurring,period_label,notes,created_by,is_demo_data)
  values
    (new.school_id,new.paid_on,'salaries','Payroll payment - '||coalesce(v_job_title,'staff'),new.amount,
     (select currency_code from public.school_payroll_items where id=new.payroll_item_id),
     new.payment_method,new.reference,false,to_char(v_period_start,'Mon YYYY')||' - '||to_char(v_period_end,'Mon YYYY'),
     'Automatically generated from the staff payroll register.',new.recorded_by,false);
  return new;
end;
$$;
revoke all on function private.record_payroll_payment_as_expense() from public;
drop trigger if exists record_payroll_payment_as_expense_after_insert on public.school_payroll_payments;
create trigger record_payroll_payment_as_expense_after_insert
after insert on public.school_payroll_payments
for each row execute function private.record_payroll_payment_as_expense();
