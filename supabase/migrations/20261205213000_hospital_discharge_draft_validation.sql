alter table public.hospital_discharge_plans drop constraint hospital_discharge_plans_principal_diagnosis_check;
alter table public.hospital_discharge_plans add constraint hospital_discharge_plans_principal_diagnosis_check check(length(trim(principal_diagnosis)) between 0 and 500);
alter table public.hospital_discharge_plans drop constraint hospital_discharge_plans_hospital_course_check;
alter table public.hospital_discharge_plans add constraint hospital_discharge_plans_hospital_course_check check(length(trim(hospital_course)) between 0 and 12000);
alter table public.hospital_discharge_plans drop constraint hospital_discharge_plans_condition_at_discharge_check;
alter table public.hospital_discharge_plans add constraint hospital_discharge_plans_condition_at_discharge_check check(length(trim(condition_at_discharge)) between 0 and 3000);
alter table public.hospital_discharge_plans drop constraint hospital_discharge_plans_discharge_destination_check;
alter table public.hospital_discharge_plans add constraint hospital_discharge_plans_discharge_destination_check check(length(trim(discharge_destination)) between 0 and 300);
create or replace function private.guard_hospital_discharge_plan()
returns trigger language plpgsql set search_path='' as $$
declare v_transition text:=current_setting('app.hospital_discharge_transition',true);
begin
 if tg_op='UPDATE' then
  if old.status='completed' or old.status='cancelled' then raise exception 'Finalised discharge plans cannot be edited'; end if;
  if new.hospital_id<>old.hospital_id or new.admission_id<>old.admission_id or new.patient_id<>old.patient_id or new.created_by<>old.created_by then raise exception 'Discharge plan identity is immutable'; end if;
  if new.status is distinct from old.status then
   if not ((old.status='draft' and new.status='approved' and v_transition='approve' and new.medical_record_id is not null and new.approved_by=(select auth.uid()) and new.approved_at is not null) or (old.status='approved' and new.status='completed' and v_transition='complete' and new.completed_by=(select auth.uid()) and new.completed_at is not null)) then raise exception 'Discharge plan status changes must use the approved workflow'; end if;
   if new.principal_diagnosis is distinct from old.principal_diagnosis or new.secondary_diagnoses is distinct from old.secondary_diagnoses or new.procedures is distinct from old.procedures or new.hospital_course is distinct from old.hospital_course or new.condition_at_discharge is distinct from old.condition_at_discharge or new.discharge_destination is distinct from old.discharge_destination or new.medications_at_discharge is distinct from old.medications_at_discharge or new.diet_activity is distinct from old.diet_activity or new.warning_signs is distinct from old.warning_signs or new.followup_instructions is distinct from old.followup_instructions or new.followup_at is distinct from old.followup_at or new.followup_department_id is distinct from old.followup_department_id then raise exception 'Clinical discharge content cannot change during workflow transitions'; end if;
  else
   if old.status<>'draft' and (new.discharge_type is distinct from old.discharge_type or new.principal_diagnosis is distinct from old.principal_diagnosis or new.secondary_diagnoses is distinct from old.secondary_diagnoses or new.procedures is distinct from old.procedures or new.hospital_course is distinct from old.hospital_course or new.condition_at_discharge is distinct from old.condition_at_discharge or new.discharge_destination is distinct from old.discharge_destination or new.medications_at_discharge is distinct from old.medications_at_discharge or new.diet_activity is distinct from old.diet_activity or new.warning_signs is distinct from old.warning_signs or new.followup_instructions is distinct from old.followup_instructions or new.followup_at is distinct from old.followup_at or new.followup_department_id is distinct from old.followup_department_id) then raise exception 'Approved discharge content is immutable'; end if;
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
 if exists(select 1 from public.hospital_discharge_checklist_items where hospital_id=p_hospital_id and plan_id=p_plan_id and required and status='pending' and task_key<>'records_filed') then raise exception 'Complete all pre-approval departmental clearances before approval'; end if;
 select * into v_record from public.hospital_medical_records where id=p_medical_record_id and hospital_id=p_hospital_id and patient_id=v_plan.patient_id and record_type='discharge_summary' and status='draft' for update;
 if not found then raise exception 'A matching draft discharge summary is required'; end if;
 perform public.hospital_sign_medical_record(p_hospital_id,p_medical_record_id);
 perform set_config('app.hospital_discharge_transition','approve',true);
 update public.hospital_discharge_plans set status='approved',medical_record_id=p_medical_record_id,approved_by=auth.uid(),approved_at=now(),updated_at=now() where id=p_plan_id and hospital_id=p_hospital_id;
end $$;
revoke all on function public.hospital_approve_discharge_plan(uuid,uuid,uuid) from public,anon;
grant execute on function public.hospital_approve_discharge_plan(uuid,uuid,uuid) to authenticated;