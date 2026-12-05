create or replace function public.hospital_transfer_admission(p_hospital_id uuid,p_admission_id uuid,p_to_ward_id uuid,p_to_bed_id uuid,p_reason text default null)
returns void language plpgsql security invoker set search_path=public,private as $$
declare v_from_ward uuid; v_from_bed uuid; v_status text;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']) then raise exception 'You are not authorised to transfer this patient'; end if;
 select ward_id,bed_id,status into v_from_ward,v_from_bed,v_status from public.hospital_admissions where id=p_admission_id and hospital_id=p_hospital_id for update;
 if not found or v_status <> 'admitted' then raise exception 'Active admission not found'; end if;
 if not exists(select 1 from public.hospital_beds b where b.id=p_to_bed_id and b.ward_id=p_to_ward_id and b.hospital_id=p_hospital_id and b.status='available') then raise exception 'The selected bed is unavailable'; end if;
 if exists(select 1 from public.hospital_admissions a where a.bed_id=p_to_bed_id and a.status='admitted' and a.id<>p_admission_id) then raise exception 'The selected bed is already occupied'; end if;
 update public.hospital_admissions set ward_id=p_to_ward_id,bed_id=p_to_bed_id,updated_at=now() where id=p_admission_id and hospital_id=p_hospital_id;
 insert into public.hospital_admission_transfers(hospital_id,admission_id,from_ward_id,from_bed_id,to_ward_id,to_bed_id,reason,transferred_by)
 values(p_hospital_id,p_admission_id,v_from_ward,v_from_bed,p_to_ward_id,p_to_bed_id,p_reason,(select auth.uid()));
end; $$;
create or replace function public.hospital_discharge_admission(p_hospital_id uuid,p_admission_id uuid,p_summary text,p_instructions text default null)
returns void language plpgsql security invoker set search_path=public,private as $$
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']) then raise exception 'You are not authorised to discharge this patient'; end if;
 update public.hospital_admissions set status='discharged',discharged_at=now(),discharge_summary=nullif(trim(p_summary),''),discharge_instructions=nullif(trim(p_instructions),''),updated_at=now()
 where id=p_admission_id and hospital_id=p_hospital_id and status='admitted';
 if not found then raise exception 'Active admission not found'; end if;
end; $$;
revoke all on function public.hospital_transfer_admission(uuid,uuid,uuid,uuid,text) from public,anon;
revoke all on function public.hospital_discharge_admission(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_transfer_admission(uuid,uuid,uuid,uuid,text) to authenticated;
grant execute on function public.hospital_discharge_admission(uuid,uuid,text,text) to authenticated;