-- HR indexes and command-specific policies remove redundant permissive SELECT policies.
create index if not exists lending_departments_manager_staff_idx
  on public.lending_departments(institution_id, manager_staff_id)
  where manager_staff_id is not null;
create index if not exists lending_departments_created_by_idx
  on public.lending_departments(created_by)
  where created_by is not null;
create index if not exists lending_staff_profiles_department_idx
  on public.lending_staff_profiles(institution_id, department_id)
  where department_id is not null;
create index if not exists lending_staff_attendance_recorded_by_idx
  on public.lending_staff_attendance(recorded_by)
  where recorded_by is not null;
create index if not exists lending_payroll_runs_prepared_by_idx
  on public.lending_payroll_runs(prepared_by)
  where prepared_by is not null;
create index if not exists lending_payroll_runs_approved_by_idx
  on public.lending_payroll_runs(approved_by)
  where approved_by is not null;
create index if not exists lending_payroll_runs_paid_by_idx
  on public.lending_payroll_runs(paid_by)
  where paid_by is not null;
create index if not exists lending_payroll_items_staff_idx
  on public.lending_payroll_items(institution_id, staff_id);

drop policy if exists lending_departments_hr_manage on public.lending_departments;
create policy lending_departments_hr_insert on public.lending_departments
  for insert to authenticated
  with check (private.lending_is_member(institution_id, array['director','hr_officer']::text[]));
create policy lending_departments_hr_update on public.lending_departments
  for update to authenticated
  using (private.lending_is_member(institution_id, array['director','hr_officer']::text[]))
  with check (private.lending_is_member(institution_id, array['director','hr_officer']::text[]));
create policy lending_departments_hr_delete on public.lending_departments
  for delete to authenticated
  using (private.lending_is_member(institution_id, array['director','hr_officer']::text[]));

drop policy if exists lending_attendance_hr_manage on public.lending_staff_attendance;
create policy lending_attendance_hr_insert on public.lending_staff_attendance
  for insert to authenticated
  with check (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer']::text[]));
create policy lending_attendance_hr_update on public.lending_staff_attendance
  for update to authenticated
  using (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer']::text[]))
  with check (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer']::text[]));
create policy lending_attendance_hr_delete on public.lending_staff_attendance
  for delete to authenticated
  using (private.lending_is_member(institution_id, array['director','branch_manager','hr_officer']::text[]));

drop policy if exists lending_payroll_runs_manage on public.lending_payroll_runs;
create policy lending_payroll_runs_insert on public.lending_payroll_runs
  for insert to authenticated
  with check (private.lending_is_member(institution_id, array['director','accountant']::text[]));
create policy lending_payroll_runs_update on public.lending_payroll_runs
  for update to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant']::text[]))
  with check (private.lending_is_member(institution_id, array['director','accountant']::text[]));
create policy lending_payroll_runs_delete on public.lending_payroll_runs
  for delete to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant']::text[]));

drop policy if exists lending_payroll_items_manage on public.lending_payroll_items;
create policy lending_payroll_items_insert on public.lending_payroll_items
  for insert to authenticated
  with check (private.lending_is_member(institution_id, array['director','accountant']::text[]));
create policy lending_payroll_items_update on public.lending_payroll_items
  for update to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant']::text[]))
  with check (private.lending_is_member(institution_id, array['director','accountant']::text[]));
create policy lending_payroll_items_delete on public.lending_payroll_items
  for delete to authenticated
  using (private.lending_is_member(institution_id, array['director','accountant']::text[]));
