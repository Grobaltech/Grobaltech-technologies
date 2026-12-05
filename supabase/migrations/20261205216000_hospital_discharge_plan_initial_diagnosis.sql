create or replace function public.hospital_create_discharge_plan(p_hospital_id uuid,p_admission_id uuid,p_details jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_admission public.hospital_admissions%rowtype; v_id uuid;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife']) then raise exception 'Not authorised to prepare discharge plans'; end if;
 select * into v_admission from public.hospital_admissions where hospital_id=p_hospital_id and id=p_admission_id and status='admitted' for update;
 if not found then raise exception 'Active admission not found'; end if;
 insert into public.hospital_discharge_plans(hospital_id,admission_id,patient_id,discharge_type,principal_diagnosis,secondary_diagnoses,procedures,hospital_course,condition_at_discharge,discharge_destination,medications_at_discharge,diet_activity,warning_signs,followup_instructions,followup_at,followup_department_id,created_by)
 values(p_hospital_id,p_admission_id,v_admission.patient_id,coalesce(nullif(p_details->>'discharge_type',''),'routine'),coalesce(nullif(trim(p_details->>'principal_diagnosis'),''),v_admission.diagnosis,''),nullif(trim(p_details->>'secondary_diagnoses'),''),nullif(trim(p_details->>'procedures'),''),trim(coalesce(p_details->>'hospital_course','')),trim(coalesce(p_details->>'condition_at_discharge','')),coalesce(nullif(trim(p_details->>'discharge_destination'),''),'Home'),nullif(trim(p_details->>'medications_at_discharge'),''),nullif(trim(p_details->>'diet_activity'),''),nullif(trim(p_details->>'warning_signs'),''),nullif(trim(p_details->>'followup_instructions'),''),nullif(p_details->>'followup_at','')::timestamptz,nullif(p_details->>'followup_department_id','')::uuid,auth.uid()) returning id into v_id;
 insert into public.hospital_discharge_checklist_items(hospital_id,plan_id,category,task_key,label,required) values
 (p_hospital_id,v_id,'clinical','clinical_review','Final clinical review and diagnosis confirmed',true),
 (p_hospital_id,v_id,'nursing','nursing_education','Nursing discharge assessment and patient education completed',true),
 (p_hospital_id,v_id,'pharmacy','medication_reconciliation','Discharge medicines reconciled and supplied or documented',true),
 (p_hospital_id,v_id,'billing','billing_review','Billing reviewed; outstanding balance or payment arrangement documented',true),
 (p_hospital_id,v_id,'records','records_filed','Signed discharge summary filed in the patient record',true),
 (p_hospital_id,v_id,'follow_up','follow_up_plan','Follow-up appointment or plan documented',true),
 (p_hospital_id,v_id,'transport','destination_confirmed','Discharge destination and transport confirmed',true);
 return v_id;
end $$;
revoke all on function public.hospital_create_discharge_plan(uuid,uuid,jsonb) from public,anon;
grant execute on function public.hospital_create_discharge_plan(uuid,uuid,jsonb) to authenticated;