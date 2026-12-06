-- Hospital payroll: confidential compensation, pay runs and payslip snapshots.
create table public.hospital_employee_salary_structures (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null, employee_id uuid not null,
 base_salary numeric(14,2) not null check(base_salary>0), currency text not null default 'UGX' check(currency ~ '^[A-Z]{3}$'),
 pay_frequency text not null default 'monthly' check(pay_frequency='monthly'), effective_from date not null, effective_to date,
 status text not null default 'active' check(status in('active','inactive')), notes text,
 created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,employee_id,effective_from),
 foreign key(hospital_id,employee_id) references public.hospital_employee_profiles(hospital_id,id) on delete restrict,
 check(effective_to is null or effective_to>=effective_from)
);
create table public.hospital_payroll_runs (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete restrict,
 period_start date not null, period_end date not null, pay_date date not null, currency text not null default 'UGX' check(currency ~ '^[A-Z]{3}$'),
 status text not null default 'draft' check(status in('draft','submitted','approved','paid','closed')),
 total_gross numeric(16,2) not null default 0, total_deductions numeric(16,2) not null default 0, total_net numeric(16,2) not null default 0,
 created_by uuid not null default auth.uid() references auth.users(id), approved_by uuid references auth.users(id), approved_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,period_start,period_end), check(period_end>=period_start), check(pay_date>=period_start)
);
create table public.hospital_payroll_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null, payroll_run_id uuid not null, employee_id uuid not null,
 employee_number text not null, employee_name text not null, job_title text not null,
 base_pay numeric(14,2) not null default 0 check(base_pay>=0), allowances numeric(14,2) not null default 0 check(allowances>=0),
 overtime numeric(14,2) not null default 0 check(overtime>=0), bonuses numeric(14,2) not null default 0 check(bonuses>=0),
 paye numeric(14,2) not null default 0 check(paye>=0), employee_nssf numeric(14,2) not null default 0 check(employee_nssf>=0),
 other_deductions numeric(14,2) not null default 0 check(other_deductions>=0), employer_nssf numeric(14,2) not null default 0 check(employer_nssf>=0),
 gross_pay numeric(14,2) generated always as (base_pay+allowances+overtime+bonuses) stored,
 total_deductions numeric(14,2) generated always as (paye+employee_nssf+other_deductions) stored,
 net_pay numeric(14,2) generated always as (base_pay+allowances+overtime+bonuses-paye-employee_nssf-other_deductions) stored,
 payment_status text not null default 'pending' check(payment_status in('pending','paid')), payment_reference text, paid_at timestamptz, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,payroll_run_id,employee_id),
 foreign key(hospital_id,payroll_run_id) references public.hospital_payroll_runs(hospital_id,id) on delete restrict,
 foreign key(hospital_id,employee_id) references public.hospital_employee_profiles(hospital_id,id) on delete restrict,
 check(base_pay+allowances+overtime+bonuses>=paye+employee_nssf+other_deductions),
 check((payment_status='pending' and paid_at is null) or (payment_status='paid' and paid_at is not null))
);
create index hospital_salary_employee_effective_idx on public.hospital_employee_salary_structures(hospital_id,employee_id,effective_from desc);
create index hospital_payroll_runs_period_idx on public.hospital_payroll_runs(hospital_id,period_start desc,status);
create index hospital_payroll_items_employee_idx on public.hospital_payroll_items(hospital_id,employee_id,payroll_run_id);
alter table public.hospital_employee_salary_structures enable row level security;
alter table public.hospital_payroll_runs enable row level security;
alter table public.hospital_payroll_items enable row level security;
grant select,insert,update on public.hospital_employee_salary_structures,public.hospital_payroll_runs,public.hospital_payroll_items to authenticated;
create policy "HR manages salary structures" on public.hospital_employee_salary_structures for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "Employees read own salary structure" on public.hospital_employee_salary_structures for select to authenticated using(exists(select 1 from public.hospital_employee_profiles ep join public.hospital_memberships m on m.hospital_id=ep.hospital_id and m.id=ep.membership_id where ep.hospital_id=hospital_employee_salary_structures.hospital_id and ep.id=hospital_employee_salary_structures.employee_id and m.user_id=(select auth.uid()) and m.active));
create policy "HR reads payroll runs" on public.hospital_payroll_runs for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "HR reads payroll items" on public.hospital_payroll_items for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']) or exists(select 1 from public.hospital_employee_profiles ep join public.hospital_memberships m on m.hospital_id=ep.hospital_id and m.id=ep.membership_id where ep.hospital_id=hospital_payroll_items.hospital_id and ep.id=hospital_payroll_items.employee_id and m.user_id=(select auth.uid()) and m.active));
create policy "HR inserts payroll runs through workflow" on public.hospital_payroll_runs for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "HR updates payroll runs through workflow" on public.hospital_payroll_runs for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "HR inserts payroll items through workflow" on public.hospital_payroll_items for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create policy "HR updates payroll items through workflow" on public.hospital_payroll_items for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin']));
create or replace function private.guard_hospital_payroll_run() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then if current_setting('app.hospital_payroll_workflow',true) is distinct from 'create' then raise exception 'Payroll runs must be created through the payroll workflow'; end if; return new; end if;
 if current_setting('app.hospital_payroll_totals',true)='refresh' then
  if new.id<>old.id or new.hospital_id<>old.hospital_id or new.period_start<>old.period_start or new.period_end<>old.period_end or new.pay_date<>old.pay_date or new.status<>old.status then raise exception 'Only payroll totals may be refreshed'; end if; return new;
 end if;
 if current_setting('app.hospital_payroll_workflow',true) is distinct from 'transition' then raise exception 'Payroll run changes must use the approval workflow'; end if;
 if new.id<>old.id or new.hospital_id<>old.hospital_id or new.period_start<>old.period_start or new.period_end<>old.period_end or new.pay_date<>old.pay_date or new.currency<>old.currency or new.total_gross<>old.total_gross or new.total_deductions<>old.total_deductions or new.total_net<>old.total_net then raise exception 'Payroll run details are immutable'; end if;
 return new;
end $$;
create trigger hospital_payroll_run_guard before insert or update on public.hospital_payroll_runs for each row execute function private.guard_hospital_payroll_run();
create or replace function private.guard_hospital_payroll_item() returns trigger language plpgsql set search_path='' as $$
declare v_status text;
begin
 if tg_op='INSERT' then if current_setting('app.hospital_payroll_workflow',true) is distinct from 'create' then raise exception 'Payroll items must be generated by a payroll run'; end if; return new; end if;
 if new.id<>old.id or new.hospital_id<>old.hospital_id or new.payroll_run_id<>old.payroll_run_id or new.employee_id<>old.employee_id or new.employee_number<>old.employee_number or new.employee_name<>old.employee_name or new.job_title<>old.job_title then raise exception 'Payroll employee identity is immutable'; end if;
 if current_setting('app.hospital_payroll_workflow',true)='payment' then
  if new.base_pay<>old.base_pay or new.allowances<>old.allowances or new.overtime<>old.overtime or new.bonuses<>old.bonuses or new.paye<>old.paye or new.employee_nssf<>old.employee_nssf or new.other_deductions<>old.other_deductions or new.employer_nssf<>old.employer_nssf then raise exception 'Payment action cannot alter payroll amounts'; end if;
 else
  select status into v_status from public.hospital_payroll_runs where hospital_id=old.hospital_id and id=old.payroll_run_id;
  if v_status<>'draft' then raise exception 'Payroll amounts can only be edited while the run is a draft'; end if;
  if new.payment_status<>old.payment_status or new.payment_reference is distinct from old.payment_reference or new.paid_at is distinct from old.paid_at then raise exception 'Payment fields can only be changed through payment workflow'; end if;
 end if; return new;
end $$;
create trigger hospital_payroll_item_guard before insert or update on public.hospital_payroll_items for each row execute function private.guard_hospital_payroll_item();
create or replace function private.refresh_hospital_payroll_totals() returns trigger language plpgsql set search_path='' as $$
declare v_hospital uuid; v_run uuid; v_previous text;
begin
 v_hospital:=coalesce(new.hospital_id,old.hospital_id); v_run:=coalesce(new.payroll_run_id,old.payroll_run_id); v_previous:=current_setting('app.hospital_payroll_totals',true);
 perform set_config('app.hospital_payroll_totals','refresh',true);
 update public.hospital_payroll_runs r set total_gross=x.gross,total_deductions=x.deductions,total_net=x.net,updated_at=now()
 from (select coalesce(sum(gross_pay),0) gross,coalesce(sum(total_deductions),0) deductions,coalesce(sum(net_pay),0) net from public.hospital_payroll_items where hospital_id=v_hospital and payroll_run_id=v_run) x where r.hospital_id=v_hospital and r.id=v_run;
 perform set_config('app.hospital_payroll_totals',coalesce(v_previous,''),true); return coalesce(new,old);
end $$;
create trigger hospital_payroll_totals_refresh after insert or update on public.hospital_payroll_items for each row execute function private.refresh_hospital_payroll_totals();
create or replace function public.hospital_create_payroll_run(p_hospital_id uuid,p_period_start date,p_period_end date,p_pay_date date,p_currency text default 'UGX') returns uuid language plpgsql security invoker set search_path='' as $$
declare v_run uuid; v_count integer;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin']) then raise exception 'Hospital HR manager access required'; end if;
 if p_period_start is null or p_period_end<p_period_start or p_pay_date<p_period_start or p_currency !~ '^[A-Z]{3}$' then raise exception 'Invalid payroll period or currency'; end if;
 if exists(select 1 from public.hospital_payroll_runs where hospital_id=p_hospital_id and daterange(period_start,period_end,'[]') && daterange(p_period_start,p_period_end,'[]')) then raise exception 'A payroll run already exists for an overlapping period'; end if;
 perform set_config('app.hospital_payroll_workflow','create',true);
 insert into public.hospital_payroll_runs(hospital_id,period_start,period_end,pay_date,currency,created_by) values(p_hospital_id,p_period_start,p_period_end,p_pay_date,p_currency,auth.uid()) returning id into v_run;
 insert into public.hospital_payroll_items(hospital_id,payroll_run_id,employee_id,employee_number,employee_name,job_title,base_pay)
 select p_hospital_id,v_run,ep.id,ep.employee_number,coalesce(m.email,'Staff member'),ep.job_title,
 round(ss.base_salary * greatest(0,least(p_period_end,coalesce(ss.effective_to,p_period_end),p_period_end)-greatest(p_period_start,ss.effective_from,coalesce(ep.hire_date,p_period_start))+1)::numeric / (p_period_end-p_period_start+1),2)
 from public.hospital_employee_profiles ep join public.hospital_memberships m on m.hospital_id=ep.hospital_id and m.id=ep.membership_id and m.active
 join lateral (select s.base_salary,s.effective_from,s.effective_to from public.hospital_employee_salary_structures s where s.hospital_id=ep.hospital_id and s.employee_id=ep.id and s.status='active' and s.effective_from<=p_period_end and (s.effective_to is null or s.effective_to>=p_period_start) order by s.effective_from desc limit 1) ss on true
 where ep.hospital_id=p_hospital_id and ep.employment_status in('active','probation') and (ep.hire_date is null or ep.hire_date<=p_period_end) and (ss.effective_to is null or ss.effective_to>=p_period_start);
 get diagnostics v_count=row_count; if v_count=0 then raise exception 'No active employees have an effective salary structure for this period'; end if; return v_run;
end $$;
create or replace function public.hospital_transition_payroll_run(p_hospital_id uuid,p_run_id uuid,p_action text) returns void language plpgsql security invoker set search_path='' as $$
declare v_run public.hospital_payroll_runs%rowtype;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin']) then raise exception 'Hospital HR manager access required'; end if;
 select * into v_run from public.hospital_payroll_runs where hospital_id=p_hospital_id and id=p_run_id for update; if not found then raise exception 'Payroll run not found'; end if;
 perform set_config('app.hospital_payroll_workflow','transition',true);
 if p_action='submit' and v_run.status='draft' then update public.hospital_payroll_runs set status='submitted' where hospital_id=p_hospital_id and id=p_run_id;
 elsif p_action='approve' and v_run.status='submitted' then update public.hospital_payroll_runs set status='approved',approved_by=auth.uid(),approved_at=now() where hospital_id=p_hospital_id and id=p_run_id;
 elsif p_action='close' and v_run.status='paid' then update public.hospital_payroll_runs set status='closed' where hospital_id=p_hospital_id and id=p_run_id;
 else raise exception 'Invalid payroll status transition'; end if;
end $$;
create or replace function public.hospital_mark_payroll_item_paid(p_hospital_id uuid,p_item_id uuid,p_reference text) returns void language plpgsql security invoker set search_path='' as $$
declare v_item public.hospital_payroll_items%rowtype; v_status text; v_all_paid boolean;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin']) then raise exception 'Hospital HR manager access required'; end if;
 if length(trim(coalesce(p_reference,'')))<3 then raise exception 'Enter a valid payment reference'; end if;
 select * into v_item from public.hospital_payroll_items where hospital_id=p_hospital_id and id=p_item_id for update; if not found then raise exception 'Payroll item not found'; end if;
 select status into v_status from public.hospital_payroll_runs where hospital_id=p_hospital_id and id=v_item.payroll_run_id for update;
 if v_status<>'approved' or v_item.payment_status<>'pending' then raise exception 'Only pending items in an approved run can be paid'; end if;
 perform set_config('app.hospital_payroll_workflow','payment',true);
 update public.hospital_payroll_items set payment_status='paid',payment_reference=trim(p_reference),paid_at=now(),updated_at=now() where hospital_id=p_hospital_id and id=p_item_id;
 select not exists(select 1 from public.hospital_payroll_items where hospital_id=p_hospital_id and payroll_run_id=v_item.payroll_run_id and payment_status<>'paid') into v_all_paid;
 if v_all_paid then perform set_config('app.hospital_payroll_workflow','transition',true); update public.hospital_payroll_runs set status='paid' where hospital_id=p_hospital_id and id=v_item.payroll_run_id; end if;
end $$;
revoke all on function public.hospital_create_payroll_run(uuid,date,date,date,text) from public,anon;
revoke all on function public.hospital_transition_payroll_run(uuid,uuid,text) from public,anon;
revoke all on function public.hospital_mark_payroll_item_paid(uuid,uuid,text) from public,anon;
grant execute on function public.hospital_create_payroll_run(uuid,date,date,date,text) to authenticated;
grant execute on function public.hospital_transition_payroll_run(uuid,uuid,text) to authenticated;
grant execute on function public.hospital_mark_payroll_item_paid(uuid,uuid,text) to authenticated;
do $$ declare t text; begin foreach t in array array['hospital_employee_salary_structures','hospital_payroll_runs','hospital_payroll_items'] loop execute format('create trigger %I after insert or update on public.%I for each row execute function private.capture_hospital_audit()',t||'_audit',t); end loop; end $$;