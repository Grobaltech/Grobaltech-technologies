drop policy if exists hospital_blood_screening_create on public.hospital_blood_screening;
drop policy if exists hospital_blood_screening_update on public.hospital_blood_screening;
create policy hospital_blood_screening_create on public.hospital_blood_screening
 for insert to authenticated with check(
  private.has_hospital_access(hospital_blood_screening.hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[])
  and exists(select 1 from public.hospital_blood_donations d where d.hospital_id=hospital_blood_screening.hospital_id and d.id=hospital_blood_screening.donation_id and d.collection_status in('collected','screening'))
 );
create policy hospital_blood_screening_update on public.hospital_blood_screening
 for update to authenticated using(
  private.has_hospital_access(hospital_blood_screening.hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[])
  and exists(select 1 from public.hospital_blood_donations d where d.hospital_id=hospital_blood_screening.hospital_id and d.id=hospital_blood_screening.donation_id and d.collection_status in('collected','screening'))
 ) with check(
  private.has_hospital_access(hospital_blood_screening.hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[])
  and exists(select 1 from public.hospital_blood_donations d where d.hospital_id=hospital_blood_screening.hospital_id and d.id=hospital_blood_screening.donation_id and d.collection_status in('collected','screening'))
 );
