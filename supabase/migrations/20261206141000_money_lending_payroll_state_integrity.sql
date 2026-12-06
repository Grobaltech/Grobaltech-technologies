-- Lock payroll line items after approval and keep settlement details on the pay run.
alter table public.lending_payroll_runs
  add column if not exists payment_method text
    check (payment_method is null or payment_method in ('cash','bank','mobile_money','other')),
  add column if not exists payment_reference text;

drop policy if exists lending_payroll_items_insert on public.lending_payroll_items;
create policy lending_payroll_items_insert on public.lending_payroll_items
  for insert to authenticated
  with check (
    private.lending_is_member(institution_id, array['director','accountant']::text[])
    and exists (
      select 1 from public.lending_payroll_runs run
      where run.institution_id = lending_payroll_items.institution_id
        and run.id = lending_payroll_items.payroll_run_id
        and run.status = 'draft'
    )
  );

drop policy if exists lending_payroll_items_update on public.lending_payroll_items;
create policy lending_payroll_items_update on public.lending_payroll_items
  for update to authenticated
  using (
    private.lending_is_member(institution_id, array['director','accountant']::text[])
    and exists (
      select 1 from public.lending_payroll_runs run
      where run.institution_id = lending_payroll_items.institution_id
        and run.id = lending_payroll_items.payroll_run_id
        and run.status = 'draft'
    )
  )
  with check (
    private.lending_is_member(institution_id, array['director','accountant']::text[])
    and exists (
      select 1 from public.lending_payroll_runs run
      where run.institution_id = lending_payroll_items.institution_id
        and run.id = lending_payroll_items.payroll_run_id
        and run.status = 'draft'
    )
  );

drop policy if exists lending_payroll_items_delete on public.lending_payroll_items;
create policy lending_payroll_items_delete on public.lending_payroll_items
  for delete to authenticated
  using (
    private.lending_is_member(institution_id, array['director','accountant']::text[])
    and exists (
      select 1 from public.lending_payroll_runs run
      where run.institution_id = lending_payroll_items.institution_id
        and run.id = lending_payroll_items.payroll_run_id
        and run.status = 'draft'
    )
  );

create or replace function public.lending_guard_payroll_run_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $guard$
begin
  if old.status in ('paid','cancelled') then
    raise exception 'Paid or cancelled payroll runs are immutable';
  end if;

  if old.status = 'draft' then
    if new.status not in ('draft','approved','cancelled') then
      raise exception 'Invalid payroll transition from draft';
    end if;
    if new.status = 'approved' then
      if new.approved_by is null or new.approved_at is null then
        raise exception 'Payroll approval actor and timestamp are required';
      end if;
      if (to_jsonb(new) - array['status','approved_by','approved_at','updated_at'])
         is distinct from
         (to_jsonb(old) - array['status','approved_by','approved_at','updated_at']) then
        raise exception 'Payroll values cannot be changed while approving';
      end if;
    end if;
  elsif old.status = 'approved' then
    if new.status <> 'paid' then
      raise exception 'Approved payroll can only transition to paid';
    end if;
    if new.payment_method is null or new.paid_by is null or new.paid_at is null then
      raise exception 'Payment method, actor and timestamp are required';
    end if;
    if (to_jsonb(new) - array['status','payment_method','payment_reference','paid_by','paid_at','updated_at'])
       is distinct from
       (to_jsonb(old) - array['status','payment_method','payment_reference','paid_by','paid_at','updated_at']) then
      raise exception 'Approved payroll values are locked';
    end if;
  end if;

  return new;
end;
$guard$;

drop trigger if exists lending_guard_payroll_run_update on public.lending_payroll_runs;
create trigger lending_guard_payroll_run_update
  before update on public.lending_payroll_runs
  for each row execute function public.lending_guard_payroll_run_update();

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
  if p_payment_method is null or p_payment_method not in ('cash','bank','mobile_money','other') then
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

  update public.lending_payroll_runs
  set status = 'paid',
      payment_method = p_payment_method,
      payment_reference = nullif(trim(p_payment_reference), ''),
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

revoke all on function public.lending_guard_payroll_run_update() from public, anon;
revoke all on function public.lending_mark_payroll_paid(uuid,text,text) from public, anon;
grant execute on function public.lending_mark_payroll_paid(uuid,text,text) to authenticated;
