alter table public.hospital_appointments add constraint hospital_appointments_hospital_id_id_key unique(hospital_id,id);
alter table public.hospital_discharge_plans add column followup_appointment_id uuid;
alter table public.hospital_discharge_plans add constraint hospital_discharge_plan_followup_appointment_fk foreign key(hospital_id,followup_appointment_id) references public.hospital_appointments(hospital_id,id);
drop policy "hospital clinicians edit draft discharge plans" on public.hospital_discharge_plans;
create policy "hospital clinicians update discharge workflow" on public.hospital_discharge_plans for update to authenticated using(status in ('draft','approved') and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife'])) with check(status in ('draft','approved','completed') and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife']));
create or replace function private.guard_hospital_discharge_plan()
returns trigger language plpgsql set search_path='' as $$
declare v_transition text:=current_setting('app.hospital_discharge_transition',true);
begin
 if tg_op='UPDATE' then
  if old.status='completed' or old.status='cancelled' then raise exception 'Finalised discharge plans cannot be edited'; end if;
  if new.hospital_id<>old.hospital_id or new.admission_id<>old.admission_id or new.patient_id<>old.patient_id or new.created_by<>old.created_by then raise exception 'Discharge plan identity is immutable'; end if;
  if new.status is distinct from old.status then
   if not ((old.status='draft' and new.status='approved' and v_transition='approve' and new.medical_record_id is not null and new.approved_by=(select auth.uid()) and new.approved_at is not null) or (old.status='approved' and new.status='completed' and v_transition='complete' and new.completed_by=(select auth.uid()) and new.completed_at is not null)) then raise exception 'Discharge plan status changes must use the approved workflow'; end if;
  else
   if new.medical_record_id is distinct from old.medical_record_id or new.approved_by is distinct from old.approved_by or new.approved_at is distinct from old.approved_at or new.completed_by is distinct from old.completed_by or new.completed_at is distinct from old.completed_at or new.followup_appointment_id is distinct from old.followup_appointment_id then raise exception 'Discharge workflow fields are immutable'; end if;
  end if;
 end if;
 new.updated_at:=now(); return new;
end $$;
create or replace function public.hospital_approve_discharge_plan(p_hospital_id uuid,p_plan_id uuid,p_medical_record_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare v_plan public.hospital_discharge_plans%rowtype; v_record public.hospital_medical_records%rowtype;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','midwife']) then raise exception 'Only an authorised clinician can approve a discharge plan'; end if;
 select * into v_plan from public.hospital_discharge_plans where id=p_plan_id and hospital_id=p_hospital_id for update;
 if not found or v_plan.status<>'draft' then raise exception 'Draft discharge plan not found'; end if;
 if length(trim(v_plan.principal_diagnosis))<2 or length(trim(v_plan.hospital_course))<2 or length(trim(v_plan.condition_at_discharge))<2 then raise exception 'Complete the diagnosis, hospital course and discharge condition first'; end if;
 if exists(select 1 from public.hospital_discharge_checklist_items where hospital_id=p_hospital_id and plan_id=p_plan_id and required and status='pending') then raise exception 'Complete all required discharge clearances before approval'; end if;
 select * into v_record from public.hospital_medical_records where id=p_medical_record_id and hospital_id=p_hospital_id and patient_id=v_plan.patient_id and record_type='discharge_summary' and status='draft' for update;
 if not found then raise exception 'A matching draft discharge summary is required'; end if;
 perform public.hospital_sign_medical_record(p_hospital_id,p_medical_record_id);
 perform set_config('app.hospital_discharge_transition','approve',true);
 update public.hospital_discharge_plans set status='approved',medical_record_id=p_medical_record_id,approved_by=auth.uid(),approved_at=now(),updated_at=now() where id=p_plan_id and hospital_id=p_hospital_id;
end $$;
create or replace function public.hospital_complete_discharge_plan(p_hospital_id uuid,p_plan_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare v_plan public.hospital_discharge_plans%rowtype; v_admission public.hospital_admissions%rowtype; v_instruction text; v_followup_id uuid;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']) then raise exception 'Not authorised to complete patient discharge'; end if;
 select * into v_plan from public.hospital_discharge_plans where id=p_plan_id and hospital_id=p_hospital_id for update;
 if not found or v_plan.status<>'approved' then raise exception 'An approved discharge plan is required'; end if;
 if exists(select 1 from public.hospital_discharge_checklist_items where hospital_id=p_hospital_id and plan_id=p_plan_id and required and status='pending') then raise exception 'Required discharge clearances are incomplete'; end if;
 select * into v_admission from public.hospital_admissions where id=v_plan.admission_id and hospital_id=p_hospital_id and status='admitted' for update;
 if not found then raise exception 'Active admission not found'; end if;
 perform 1 from public.hospital_beds where id=v_admission.bed_id and hospital_id=p_hospital_id for update;
 if not found then raise exception 'Assigned bed could not be verified'; end if;
 v_instruction:=concat_ws(E'\\n\\n',nullif(v_plan.medications_at_discharge,''),nullif(v_plan.diet_activity,''),nullif(v_plan.warning_signs,''),nullif(v_plan.followup_instructions,''));
 if v_plan.followup_at is not null then
  insert into public.hospital_appointments(hospital_id,patient_id,department_id,scheduled_at,duration_minutes,reason,status,created_by)
  values(p_hospital_id,v_plan.patient_id,v_plan.followup_department_id,v_plan.followup_at,30,'Post-discharge follow-up · '||v_admission.admission_number,'scheduled',auth.uid()) returning id into v_followup_id;
 end if;
 update public.hospital_admissions set status='discharged',discharged_at=now(),diagnosis=v_plan.principal_diagnosis,discharge_summary=concat_ws(E'\\n\\n','Principal diagnosis: '||v_plan.principal_diagnosis,nullif('Secondary diagnoses: '||v_plan.secondary_diagnoses,'Secondary diagnoses: '),nullif('Procedures: '||v_plan.procedures,'Procedures: '),'Hospital course: '||v_plan.hospital_course,'Condition at discharge: '||v_plan.condition_at_discharge,'Destination: '||v_plan.discharge_destination),discharge_instructions=v_instruction,updated_at=now() where id=v_admission.id and hospital_id=p_hospital_id;
 update public.hospital_beds set status='available' where id=v_admission.bed_id and hospital_id=p_hospital_id and status not in ('maintenance','closed');
 perform set_config('app.hospital_discharge_transition','complete',true);
 update public.hospital_discharge_plans set status='completed',completed_by=auth.uid(),completed_at=now(),followup_appointment_id=v_followup_id,updated_at=now() where id=p_plan_id and hospital_id=p_hospital_id;
end $$;
revoke all on function public.hospital_approve_discharge_plan(uuid,uuid,uuid) from public,anon;
revoke all on function public.hospital_complete_discharge_plan(uuid,uuid) from public,anon;
grant execute on function public.hospital_approve_discharge_plan(uuid,uuid,uuid) to authenticated;
grant execute on function public.hospital_complete_discharge_plan(uuid,uuid) to authenticated;