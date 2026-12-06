-- Controlled payroll adjustments for Money Lending draft payrolls.
create or replace function public.lending_update_payroll_item(
  p_payroll_item_id uuid,
  p_allowances numeric,
  p_deductions numeric
) returns void
language plpgsql
security invoker
set search_path = ''
as $adjustment$
declare
  v_institution_id uuid;
  v_payroll_run_id uuid;
  v_base_salary numeric(16,2);
begin
  if p_allowances is null or p_deductions is null or p_allowances < 0 or p_deductions < 0 then
    raise exception 'Allowances and deductions must be non-negative amounts';
  end if;

  select item.institution_id, item.payroll_run_id, item.base_salary
    into v_institution_id, v_payroll_run_id, v_base_salary
  from public.lending_payroll_items item
  join public.lending_payroll_runs run
    on run.institution_id = item.institution_id and run.id = item.payroll_run_id
  where item.id = p_payroll_item_id and run.status = 'draft'
  for update of item, run;

  if v_institution_id is null then
    raise exception 'Draft payroll item not found';
  end if;

  if not private.lending_is_member(v_institution_id, array['director','accountant']::text[]) then
    raise exception 'Only the director or accountant can adjust payroll' using errcode = '42501';
  end if;

  if v_base_salary + p_allowances - p_deductions < 0 then
    raise exception 'Deductions cannot exceed gross pay';
  end if;

  update public.lending_payroll_items
  set allowances = p_allowances,
      deductions = p_deductions,
      net_pay = v_base_salary + p_allowances - p_deductions,
      updated_at = now()
  where id = p_payroll_item_id and institution_id = v_institution_id;

  update public.lending_payroll_runs
  set gross_total = coalesce((
        select sum(base_salary + allowances)
        from public.lending_payroll_items
        where institution_id = v_institution_id and payroll_run_id = v_payroll_run_id
      ), 0),
      deductions_total = coalesce((
        select sum(deductions)
        from public.lending_payroll_items
        where institution_id = v_institution_id and payroll_run_id = v_payroll_run_id
      ), 0),
      net_total = coalesce((
        select sum(net_pay)
        from public.lending_payroll_items
        where institution_id = v_institution_id and payroll_run_id = v_payroll_run_id
      ), 0),
      updated_at = now()
  where id = v_payroll_run_id and institution_id = v_institution_id and status = 'draft';
end;
$adjustment$;

revoke all on function public.lending_update_payroll_item(uuid,numeric,numeric) from public, anon;
grant execute on function public.lending_update_payroll_item(uuid,numeric,numeric) to authenticated;
