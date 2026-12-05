create policy "clinical staff release discharged beds" on public.hospital_beds for update to authenticated using(status='available' and private.has_hospital_access(hospital_id,array['doctor','nurse'])) with check(status='available' and private.has_hospital_access(hospital_id,array['doctor','nurse']));
create or replace function private.guard_hospital_bed_release()
returns trigger language plpgsql set search_path='' as $$
begin
 if private.has_hospital_access(old.hospital_id,array['hospital_owner','hospital_admin']) then return new; end if;
 if not private.has_hospital_access(old.hospital_id,array['doctor','nurse']) then raise exception 'Not authorised to update this bed'; end if;
 if old.status in ('maintenance','closed') or new.status<>'available' then raise exception 'Clinical staff may only release an occupied bed to available status'; end if;
 if new.hospital_id<>old.hospital_id or new.ward_id<>old.ward_id or new.bed_number<>old.bed_number or new.bed_type<>old.bed_type or new.notes is distinct from old.notes or new.created_at<>old.created_at then raise exception 'Clinical staff cannot modify bed configuration'; end if;
 if exists(select 1 from public.hospital_admissions a where a.hospital_id=old.hospital_id and a.bed_id=old.id and a.status='admitted') then raise exception 'Bed cannot be released while an active admission is assigned'; end if;
 return new;
end $$;
create trigger hospital_bed_release_guard before update on public.hospital_beds for each row execute function private.guard_hospital_bed_release();