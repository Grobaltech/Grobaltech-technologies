alter table public.hospital_emergency_visits drop constraint if exists hospital_emergency_visits_status_check;
alter table public.hospital_emergency_visits add constraint hospital_emergency_visits_status_check
 check (status in ('waiting','triaged','in_treatment','awaiting_admission','admitted','discharged','transferred','left_without_being_seen','deceased','referred'));
create or replace function public.hospital_set_emergency_disposition(p_hospital_id uuid,p_emergency_visit_id uuid,p_disposition text,p_notes text default null,p_admission_id uuid default null)
returns void language plpgsql security invoker set search_path='' as $$
declare v_visit public.hospital_emergency_visits%rowtype;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor']::text[]) then raise exception 'Only authorised clinicians can close or disposition an emergency visit'; end if;
 if p_disposition not in ('admitted','discharged','transferred','left_without_being_seen','deceased','referred') then raise exception 'Invalid emergency disposition'; end if;
 select * into v_visit from public.hospital_emergency_visits where hospital_id=p_hospital_id and id=p_emergency_visit_id and status in ('waiting','triaged','in_treatment','awaiting_admission') for update;
 if not found then raise exception 'Open emergency visit not found'; end if;
 if p_disposition='admitted' then
  if p_admission_id is null or not exists(select 1 from public.hospital_admissions where hospital_id=p_hospital_id and id=p_admission_id and patient_id=v_visit.patient_id and status in ('admitted','active')) then raise exception 'Select an active admission for this same patient before recording admitted disposition'; end if;
 elsif p_admission_id is not null then raise exception 'An admission can only be linked to an admitted disposition'; end if;
 update public.hospital_emergency_visits set status=case p_disposition when 'admitted' then 'admitted' when 'discharged' then 'discharged' when 'transferred' then 'transferred' when 'left_without_being_seen' then 'left_without_being_seen' when 'deceased' then 'deceased' else 'referred' end,
 disposition=p_disposition,disposition_notes=nullif(trim(p_notes),''),disposition_at=now(),admission_id=p_admission_id,updated_at=now()
 where hospital_id=p_hospital_id and id=p_emergency_visit_id;
end $$;