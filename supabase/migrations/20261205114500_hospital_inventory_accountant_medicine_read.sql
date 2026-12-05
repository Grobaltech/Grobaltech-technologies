-- Accountants need read-only access to the medication catalogue for inventory valuation and reconciliation.
drop policy if exists "pharmacy staff view medication catalogue" on public.hospital_medications;
create policy "pharmacy staff view medication catalogue"
on public.hospital_medications for select to authenticated
using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','pharmacist','accountant','auditor']::text[]));