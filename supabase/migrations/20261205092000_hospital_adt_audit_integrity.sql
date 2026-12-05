alter table public.hospital_beds add constraint hospital_beds_id_ward_hospital_unique unique(id,ward_id,hospital_id);
alter table public.hospital_admissions add constraint hospital_admissions_bed_matches_ward_fk foreign key(bed_id,ward_id,hospital_id) references public.hospital_beds(id,ward_id,hospital_id) on delete restrict;
create or replace function public.validate_hospital_admission_bed()
returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 if not exists(select 1 from public.hospital_beds b where b.id=new.bed_id and b.ward_id=new.ward_id and b.hospital_id=new.hospital_id and b.status='available') then
   if tg_op='INSERT' or new.bed_id is distinct from old.bed_id then raise exception 'The selected bed is not available in the selected ward'; end if;
 end if;
 return new;
end; $$;
drop trigger if exists hospital_admission_bed_validation on public.hospital_admissions;
create trigger hospital_admission_bed_validation before insert or update of bed_id,ward_id,hospital_id on public.hospital_admissions for each row execute function public.validate_hospital_admission_bed();
revoke all on function public.validate_hospital_admission_bed() from public,anon;
grant execute on function public.validate_hospital_admission_bed() to authenticated;
do $$
declare t text;
begin
 foreach t in array array['hospital_wards','hospital_beds','hospital_admissions','hospital_admission_transfers','hospital_nursing_observations','hospital_nursing_care_plans','hospital_nursing_handovers'] loop
   execute format('drop trigger if exists %I on public.%I', t||'_audit', t);
   execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.capture_hospital_audit()', t||'_audit', t);
 end loop;
end $$;