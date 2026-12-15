-- Join coarse workspace membership with the migrated Business Suite staff role for HR RLS.
begin;

create or replace function private.has_business_suite_staff_role(
  p_tenant_id uuid,
  p_roles text[]
) returns boolean
language sql
stable
security invoker
set search_path = public, private
as $$
  select private.has_business_suite_access(p_tenant_id)
     and exists (
       select 1 from public.business_suite_users u
       where u.tenant_id = p_tenant_id
         and u.id = (select auth.uid())
         and u.is_active = true
         and u.role = any(p_roles)
     );
$$;
revoke all on function private.has_business_suite_staff_role(uuid,text[]) from public;
grant execute on function private.has_business_suite_staff_role(uuid,text[]) to authenticated;

-- Employee profiles: staff can read their own profile; HR and platform/workspace admins manage records.
drop policy if exists business_suite_employee_profiles_tenant_read on public.business_suite_employee_profiles;
drop policy if exists business_suite_employee_profiles_tenant_insert on public.business_suite_employee_profiles;
drop policy if exists business_suite_employee_profiles_tenant_update on public.business_suite_employee_profiles;
drop policy if exists business_suite_employee_profiles_tenant_delete on public.business_suite_employee_profiles;
create policy business_suite_employee_profiles_read on public.business_suite_employee_profiles
 for select to authenticated using (
   user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id)
   or private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager','accounts_manager'])
 );
create policy business_suite_employee_profiles_insert on public.business_suite_employee_profiles
 for insert to authenticated with check (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 );
create policy business_suite_employee_profiles_update on public.business_suite_employee_profiles
 for update to authenticated using (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 ) with check (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 );
create policy business_suite_employee_profiles_delete on public.business_suite_employee_profiles
 for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));

-- Payroll setup and processing is restricted to finance/HR-authorized staff.
do $$
declare t text;
begin
 foreach t in array array[
 'business_suite_salary_components','business_suite_salary_structures',
 'business_suite_salary_structure_components','business_suite_payroll_runs',
 'business_suite_salary_slip_components'
 ] loop
   execute format('drop policy if exists %I on public.%I',t||'_tenant_read',t);
   execute format('drop policy if exists %I on public.%I',t||'_tenant_insert',t);
   execute format('drop policy if exists %I on public.%I',t||'_tenant_update',t);
   execute format('drop policy if exists %I on public.%I',t||'_tenant_delete',t);
   execute format('create policy %I on public.%I for select to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant'']) or private.has_business_suite_staff_role(tenant_id,array[''manager'',''hr_manager'',''accounts_manager'']))',t||'_hr_read',t);
   execute format('create policy %I on public.%I for insert to authenticated with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant'']) or private.has_business_suite_staff_role(tenant_id,array[''manager'',''hr_manager'']))',t||'_hr_insert',t);
   execute format('create policy %I on public.%I for update to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant'']) or private.has_business_suite_staff_role(tenant_id,array[''manager'',''hr_manager''])) with check (private.has_business_suite_access(tenant_id,array[''owner'',''admin'',''accountant'']) or private.has_business_suite_staff_role(tenant_id,array[''manager'',''hr_manager'']))',t||'_hr_update',t);
   execute format('create policy %I on public.%I for delete to authenticated using (private.has_business_suite_access(tenant_id,array[''owner'',''admin'']))',t||'_hr_delete',t);
 end loop;
end $$;

-- An employee can view their own pay slip and its component breakdown; payroll roles can view/process all tenant slips.
drop policy if exists business_suite_salary_slips_tenant_read on public.business_suite_salary_slips;
drop policy if exists business_suite_salary_slips_tenant_insert on public.business_suite_salary_slips;
drop policy if exists business_suite_salary_slips_tenant_update on public.business_suite_salary_slips;
drop policy if exists business_suite_salary_slips_tenant_delete on public.business_suite_salary_slips;
create policy business_suite_salary_slips_read on public.business_suite_salary_slips
 for select to authenticated using (
   (user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id))
   or private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager','accounts_manager'])
 );
create policy business_suite_salary_slips_insert on public.business_suite_salary_slips
 for insert to authenticated with check (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 );
create policy business_suite_salary_slips_update on public.business_suite_salary_slips
 for update to authenticated using (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 ) with check (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 );
create policy business_suite_salary_slips_delete on public.business_suite_salary_slips
 for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));

create policy business_suite_salary_slip_components_own_read
 on public.business_suite_salary_slip_components
 for select to authenticated using (
   exists (
     select 1 from public.business_suite_salary_slips s
     where s.tenant_id = business_suite_salary_slip_components.tenant_id
       and s.id = business_suite_salary_slip_components.salary_slip_id
       and s.user_id = (select auth.uid())
       and private.has_business_suite_access(s.tenant_id)
   )
 );

-- Staff can submit and read their own advance requests; only authorized HR/finance roles approve and disburse.
drop policy if exists business_suite_employee_advances_tenant_read on public.business_suite_employee_advances;
drop policy if exists business_suite_employee_advances_tenant_insert on public.business_suite_employee_advances;
drop policy if exists business_suite_employee_advances_tenant_update on public.business_suite_employee_advances;
drop policy if exists business_suite_employee_advances_tenant_delete on public.business_suite_employee_advances;
create policy business_suite_employee_advances_read on public.business_suite_employee_advances
 for select to authenticated using (
   (user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id))
   or private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager','accounts_manager'])
 );
create policy business_suite_employee_advances_insert on public.business_suite_employee_advances
 for insert to authenticated with check (
   (user_id = (select auth.uid()) and private.has_business_suite_access(tenant_id))
   or private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 );
create policy business_suite_employee_advances_update on public.business_suite_employee_advances
 for update to authenticated using (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 ) with check (
   private.has_business_suite_access(tenant_id,array['owner','admin','accountant'])
   or private.has_business_suite_staff_role(tenant_id,array['manager','hr_manager'])
 );
create policy business_suite_employee_advances_delete on public.business_suite_employee_advances
 for delete to authenticated using (private.has_business_suite_access(tenant_id,array['owner','admin']));

commit;
