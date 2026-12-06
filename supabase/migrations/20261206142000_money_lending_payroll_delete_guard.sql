-- Prevent deleting approved/paid payroll and keep draft totals consistent.
drop policy if exists lending_payroll_runs_delete on public.lending_payroll_runs;
create policy lending_payroll_runs_delete on public.lending_payroll_runs
  for delete to authenticated
  using (
    status = 'draft'
    and private.lending_is_member(institution_id, array['director','accountant']::text[])
  );

drop policy if exists lending_payroll_items_delete on public.lending_payroll_items;
