create table public.hospital_discharge_plans (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 admission_id uuid not null, patient_id uuid not null,
 discharge_type text not null default 'routine' check(discharge_type in ('routine','against_medical_advice','transferred')),
 principal_diagnosis text not null check(length(trim(principal_diagnosis)) between 2 and 500),
 secondary_diagnoses text, procedures text,
 hospital_course text not null check(length(trim(hospital_course)) between 2 and 12000),
 condition_at_discharge text not null check(length(trim(condition_at_discharge)) between 2 and 3000),
 discharge_destination text not null check(length(trim(discharge_destination)) between 2 and 300),
 medications_at_discharge text, diet_activity text, warning_signs text, followup_instructions text,
 followup_at timestamptz, followup_department_id uuid, status text not null default 'draft' check(status in ('draft','approved','completed','cancelled')),
 medical_record_id uuid, created_by uuid not null default auth.uid(), approved_by uuid, approved_at timestamptz,
 completed_by uuid, completed_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(hospital_id,id), unique(hospital_id,admission_id),
 foreign key(hospital_id,admission_id) references public.hospital_admissions(hospital_id,id) on delete restrict,
 foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict,
 foreign key(hospital_id,followup_department_id) references public.hospital_departments(hospital_id,id),
 foreign key(hospital_id,medical_record_id) references public.hospital_medical_records(hospital_id,id)
);
create table public.hospital_discharge_checklist_items (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null, plan_id uuid not null,
 category text not null check(category in ('clinical','nursing','pharmacy','billing','records','follow_up','transport')),
 task_key text not null, label text not null check(length(trim(label)) between 3 and 240),
 required boolean not null default true, status text not null default 'pending' check(status in ('pending','completed','not_applicable')),
 notes text, completed_by uuid, completed_at timestamptz, created_at timestamptz not null default now(),
 unique(plan_id,task_key), foreign key(hospital_id,plan_id) references public.hospital_discharge_plans(hospital_id,id) on delete cascade
);
create index hospital_discharge_plans_queue_idx on public.hospital_discharge_plans(hospital_id,status,created_at desc);
create index hospital_discharge_checklist_plan_idx on public.hospital_discharge_checklist_items(hospital_id,plan_id,category);
alter table public.hospital_discharge_plans enable row level security;
alter table public.hospital_discharge_checklist_items enable row level security;
grant select,insert,update on public.hospital_discharge_plans to authenticated;
grant select,insert,update on public.hospital_discharge_checklist_items to authenticated;
revoke all on public.hospital_discharge_plans,public.hospital_discharge_checklist_items from anon;
create policy "hospital discharge staff read plans" on public.hospital_discharge_plans for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','receptionist','pharmacist','accountant','records_officer','auditor']));
create policy "hospital clinicians create discharge plans" on public.hospital_discharge_plans for insert to authenticated with check(created_by=(select auth.uid()) and status='draft' and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife']));
create policy "hospital clinicians edit draft discharge plans" on public.hospital_discharge_plans for update to authenticated using(status='draft' and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife'])) with check(status='draft' and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife']));
create policy "hospital discharge staff read checklist" on public.hospital_discharge_checklist_items for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','receptionist','pharmacist','accountant','records_officer','auditor']));
create policy "hospital discharge checklist create" on public.hospital_discharge_checklist_items for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife']));
create policy "hospital discharge checklist update" on public.hospital_discharge_checklist_items for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','receptionist','pharmacist','accountant','records_officer'])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','receptionist','pharmacist','accountant','records_officer']));
create or replace function private.guard_hospital_discharge_plan()
returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if old.status<>'draft' then raise exception 'Only draft discharge plans can be edited'; end if;
  if new.hospital_id<>old.hospital_id or new.admission_id<>old.admission_id or new.patient_id<>old.patient_id or new.created_by<>old.created_by or new.status<>old.status or new.medical_record_id is distinct from old.medical_record_id or new.approved_by is distinct from old.approved_by or new.approved_at is distinct from old.approved_at or new.completed_by is distinct from old.completed_by or new.completed_at is distinct from old.completed_at then raise exception 'Discharge plan identity and workflow fields are immutable'; end if;
 end if;
 new.updated_at:=now(); return new;
end $$;
create trigger hospital_discharge_plan_guard before update on public.hospital_discharge_plans for each row execute function private.guard_hospital_discharge_plan();
create or replace function private.guard_hospital_discharge_checklist()
returns trigger language plpgsql set search_path='' as $$
declare v_allowed boolean:=false;
begin
 if tg_op='UPDATE' then
  if new.hospital_id<>old.hospital_id or new.plan_id<>old.plan_id or new.category<>old.category or new.task_key<>old.task_key or new.label<>old.label or new.required<>old.required then raise exception 'Checklist task identity is immutable'; end if;
  if old.status<>'pending' then raise exception 'Completed checklist items cannot be changed'; end if;
  v_allowed:=case new.category
   when 'clinical' then private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','doctor','midwife'])
   when 'nursing' then private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','doctor','nurse'])
   when 'pharmacy' then private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','pharmacist'])
   when 'billing' then private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','accountant'])
   when 'records' then private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','records_officer'])
   when 'follow_up' then private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife','receptionist'])
   when 'transport' then private.has_hospital_access(new.hospital_id,array['hospital_owner','hospital_admin','nurse','receptionist'])
   else false end;
  if not v_allowed then raise exception 'Your role cannot complete this discharge checklist category'; end if;
  if new.status='pending' then raise exception 'Checklist item must be completed or marked not applicable'; end if;
  if new.status='not_applicable' and length(trim(coalesce(new.notes,'')))<5 then raise exception 'Explain why this checklist item is not applicable'; end if;
  new.completed_by:=(select auth.uid()); new.completed_at:=now();
 end if;
 return new;
end $$;
create trigger hospital_discharge_checklist_guard before update on public.hospital_discharge_checklist_items for each row execute function private.guard_hospital_discharge_checklist();
create trigger hospital_discharge_plans_audit after insert or update on public.hospital_discharge_plans for each row execute function private.capture_hospital_audit();
create trigger hospital_discharge_checklist_audit after insert or update on public.hospital_discharge_checklist_items for each row execute function private.capture_hospital_audit();
create or replace function public.hospital_create_discharge_plan(p_hospital_id uuid,p_admission_id uuid,p_details jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_admission public.hospital_admissions%rowtype; v_id uuid;
begin
 if auth.uid() is null or not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','midwife']) then raise exception 'Not authorised to prepare discharge plans'; end if;
 select * into v_admission from public.hospital_admissions where hospital_id=p_hospital_id and id=p_admission_id and status='admitted' for update;
 if not found then raise exception 'Active admission not found'; end if;
 insert into public.hospital_discharge_plans(hospital_id,admission_id,patient_id,discharge_type,principal_diagnosis,secondary_diagnoses,procedures,hospital_course,condition_at_discharge,discharge_destination,medications_at_discharge,diet_activity,warning_signs,followup_instructions,followup_at,followup_department_id,created_by)
 values(p_hospital_id,p_admission_id,v_admission.patient_id,coalesce(nullif(p_details->>'discharge_type',''),'routine'),trim(coalesce(p_details->>'principal_diagnosis',v_admission.diagnosis,'')),nullif(trim(p_details->>'secondary_diagnoses'),''),nullif(trim(p_details->>'procedures'),''),trim(coalesce(p_details->>'hospital_course','')),trim(coalesce(p_details->>'condition_at_discharge','')),trim(coalesce(p_details->>'discharge_destination','')),nullif(trim(p_details->>'medications_at_discharge'),''),nullif(trim(p_details->>'diet_activity'),''),nullif(trim(p_details->>'warning_signs'),''),nullif(trim(p_details->>'followup_instructions'),''),nullif(p_details->>'followup_at','')::timestamptz,nullif(p_details->>'followup_department_id','')::uuid,auth.uid()) returning id into v_id;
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
 update public.hospital_admissions set status='discharged',discharged_at=now(),diagnosis=v_plan.principal_diagnosis,discharge_summary=concat_ws(E'\\n\\n','Principal diagnosis: '||v_plan.principal_diagnosis,nullif('Secondary diagnoses: '||v_plan.secondary_diagnoses,'Secondary diagnoses: '),nullif('Procedures: '||v_plan.procedures,'Procedures: '),'Hospital course: '||v_plan.hospital_course,'Condition at discharge: '||v_plan.condition_at_discharge,'Destination: '||v_plan.discharge_destination),discharge_instructions=v_instruction,updated_at=now() where id=v_admission.id and hospital_id=p_hospital_id;
 update public.hospital_beds set status='available' where id=v_admission.bed_id and hospital_id=p_hospital_id and status not in ('maintenance','closed');
 perform set_config('app.hospital_discharge_transition','complete',true);
 update public.hospital_discharge_plans set status='completed',completed_by=auth.uid(),completed_at=now(),updated_at=now() where id=p_plan_id and hospital_id=p_hospital_id;
end $$;
create or replace function public.hospital_discharge_admission(p_hospital_id uuid,p_admission_id uuid,p_summary text,p_instructions text default null)
returns void language plpgsql security invoker set search_path='' as $$
begin raise exception 'Direct discharge is disabled. Prepare and approve a discharge plan in the Discharge Planning module.'; end $$;
revoke all on function public.hospital_create_discharge_plan(uuid,uuid,jsonb) from public,anon;
revoke all on function public.hospital_approve_discharge_plan(uuid,uuid,uuid) from public,anon;
revoke all on function public.hospital_complete_discharge_plan(uuid,uuid) from public,anon;
revoke all on function public.hospital_discharge_admission(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_create_discharge_plan(uuid,uuid,jsonb) to authenticated;
grant execute on function public.hospital_approve_discharge_plan(uuid,uuid,uuid) to authenticated;
grant execute on function public.hospital_complete_discharge_plan(uuid,uuid) to authenticated;