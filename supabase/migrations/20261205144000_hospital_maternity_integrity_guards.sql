alter table public.hospital_deliveries add constraint hospital_deliveries_episode_id_id_key unique(hospital_id,episode_id,id);
alter table public.hospital_newborn_records add constraint hospital_newborn_records_episode_id_id_key unique(hospital_id,episode_id,id);
alter table public.hospital_newborn_records add constraint hospital_newborn_delivery_episode_fk foreign key(hospital_id,episode_id,delivery_id) references public.hospital_deliveries(hospital_id,episode_id,id) on delete restrict;
alter table public.hospital_postnatal_checks add constraint hospital_postnatal_newborn_episode_fk foreign key(hospital_id,episode_id,newborn_id) references public.hospital_newborn_records(hospital_id,episode_id,id) on delete restrict;
create or replace function private.guard_hospital_maternity_tenant()
returns trigger language plpgsql set search_path='' as $$
begin
 if new.hospital_id is distinct from old.hospital_id then raise exception 'Hospital tenant ownership cannot be changed'; end if;
 return new;
end $$;
do $$
declare t text;
begin
 foreach t in array array['hospital_maternity_episodes','hospital_antenatal_visits','hospital_labour_observations','hospital_deliveries','hospital_newborn_records','hospital_postnatal_checks'] loop
  execute format('create trigger %I before update on public.%I for each row execute function private.guard_hospital_maternity_tenant()',t||'_tenant_guard',t);
 end loop;
end $$;