drop policy if exists hospital_cssd_batches_update on public.hospital_cssd_batches;
create policy hospital_cssd_batches_update on public.hospital_cssd_batches for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','cssd_technician','theatre_nurse']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','cssd_technician','theatre_nurse']::text[]));
drop policy if exists hospital_cssd_movements_create on public.hospital_cssd_movements;
create policy hospital_cssd_movements_create on public.hospital_cssd_movements for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','cssd_technician','theatre_nurse']::text[]));
grant update on public.hospital_cssd_batches to authenticated;
grant insert on public.hospital_cssd_movements to authenticated;