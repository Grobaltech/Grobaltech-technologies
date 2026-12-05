drop table if exists public.hospital_queue_counters;
grant insert,update on public.hospital_queue_tickets to authenticated;
grant insert on public.hospital_queue_events to authenticated;
create policy "hospital queue staff issue tickets" on public.hospital_queue_tickets for insert to authenticated with check(created_by=(select auth.uid()) and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']));
create policy "hospital queue staff update tickets" on public.hospital_queue_tickets for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']));
create policy "hospital queue staff append events" on public.hospital_queue_events for insert to authenticated with check(actor_user_id=(select auth.uid()) and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']));
create or replace function public.hospital_issue_queue_ticket(p_hospital_id uuid,p_queue_id uuid,p_patient_id uuid default null,p_appointment_id uuid default null,p_priority text default 'routine',p_reason text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_date date:=current_date; v_number integer; v_prefix text; v_ticket_id uuid;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','midwife','lab_technician','radiologist','pharmacist']) then raise exception 'Not authorised to issue queue tickets'; end if;
 if p_priority not in ('routine','urgent','emergency') then raise exception 'Invalid queue priority'; end if;
 select code into v_prefix from public.hospital_service_queues where id=p_queue_id and hospital_id=p_hospital_id and active for share;
 if v_prefix is null then raise exception 'Queue is unavailable'; end if;
 if p_patient_id is not null and not exists(select 1 from public.hospital_patients where id=p_patient_id and hospital_id=p_hospital_id and is_active) then raise exception 'Patient is not active in this hospital'; end if;
 if p_appointment_id is not null and not exists(select 1 from public.hospital_appointments where id=p_appointment_id and hospital_id=p_hospital_id) then raise exception 'Appointment does not belong to this hospital'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_hospital_id::text||':'||p_queue_id::text||':'||v_date::text,0));
 select coalesce(max(sequence_number),0)+1 into v_number from public.hospital_queue_tickets where hospital_id=p_hospital_id and queue_id=p_queue_id and service_date=v_date;
 v_ticket_id:=gen_random_uuid();
 insert into public.hospital_queue_tickets(id,hospital_id,queue_id,patient_id,appointment_id,service_date,sequence_number,token,priority,reason)
 values(v_ticket_id,p_hospital_id,p_queue_id,p_patient_id,p_appointment_id,v_date,v_number,v_prefix||'-'||lpad(v_number::text,3,'0'),p_priority,nullif(trim(p_reason),''));
 insert into public.hospital_queue_events(hospital_id,ticket_id,event_type,to_status,note) values(p_hospital_id,v_ticket_id,'issued','waiting',nullif(trim(p_reason),''));
 return v_ticket_id;
end $$;
revoke all on function public.hospital_issue_queue_ticket(uuid,uuid,uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_issue_queue_ticket(uuid,uuid,uuid,uuid,text,text) to authenticated;