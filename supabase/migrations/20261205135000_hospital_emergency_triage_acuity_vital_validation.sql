alter table public.hospital_emergency_triage
 add constraint hospital_emergency_triage_acuity_category_check check (
  (acuity=1 and triage_category='resuscitation') or
  (acuity=2 and triage_category='emergency') or
  (acuity=3 and triage_category='urgent') or
  (acuity=4 and triage_category='less_urgent') or
  (acuity=5 and triage_category='non_urgent')
);
create or replace function public.hospital_record_emergency_triage(
 p_hospital_id uuid,p_emergency_visit_id uuid,p_acuity smallint,p_triage_category text,
 p_chief_complaint text,p_pain_score smallint default null,p_vital_signs jsonb default '{}'::jsonb,
 p_red_flags text[] default '{}',p_triage_notes text default null
) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_triage_id uuid; v_key text; v_value text; v_num numeric;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]) then raise exception 'Not authorised to perform emergency triage'; end if;
 if p_acuity not between 1 and 5 then raise exception 'Acuity must be between 1 and 5'; end if;
 if p_triage_category <> (case p_acuity when 1 then 'resuscitation' when 2 then 'emergency' when 3 then 'urgent' when 4 then 'less_urgent' else 'non_urgent' end) then raise exception 'Triage category must match the selected acuity level'; end if;
 if coalesce(trim(p_chief_complaint),'')='' then raise exception 'Triage complaint is required'; end if;
 if p_pain_score is not null and p_pain_score not between 0 and 10 then raise exception 'Pain score must be between 0 and 10'; end if;
 if jsonb_typeof(coalesce(p_vital_signs,'{}'::jsonb))<>'object' then raise exception 'Vital signs must be an object'; end if;
 for v_key,v_value in select key,value from jsonb_each_text(coalesce(p_vital_signs,'{}'::jsonb)) loop
  if v_key not in ('bp_systolic','bp_diastolic','pulse','respiratory_rate','temperature_c','spo2','weight_kg','glucose_mmol','gcs') or v_value !~ '^[0-9]+([.][0-9]+)?$' then raise exception 'Vital signs contain an unsupported field or non-numeric value'; end if;
  v_num:=v_value::numeric;
  if v_num<0 then raise exception 'Vital sign values cannot be negative'; end if;
  if v_key='spo2' and v_num>100 then raise exception 'SpO2 must not exceed 100 percent'; end if;
  if v_key='gcs' and (v_num<3 or v_num>15) then raise exception 'GCS must be between 3 and 15'; end if;
  if v_key='temperature_c' and (v_num<20 or v_num>50) then raise exception 'Temperature entry must be between 20 and 50 degrees Celsius'; end if;
 end loop;
 perform 1 from public.hospital_emergency_visits where hospital_id=p_hospital_id and id=p_emergency_visit_id and status in ('waiting','triaged','in_treatment') for update;
 if not found then raise exception 'Open emergency visit not found'; end if;
 insert into public.hospital_emergency_triage(hospital_id,emergency_visit_id,assessed_by,acuity,triage_category,chief_complaint,pain_score,vital_signs,red_flags,triage_notes)
 values(p_hospital_id,p_emergency_visit_id,auth.uid(),p_acuity,p_triage_category,trim(p_chief_complaint),p_pain_score,coalesce(p_vital_signs,'{}'::jsonb),coalesce(p_red_flags,'{}'),nullif(trim(p_triage_notes),'')) returning id into v_triage_id;
 update public.hospital_emergency_visits set status='triaged',triage_acuity=p_acuity,triage_category=p_triage_category,assigned_clinician_user_id=coalesce(assigned_clinician_user_id,auth.uid()),updated_at=now()
 where hospital_id=p_hospital_id and id=p_emergency_visit_id;
 return v_triage_id;
end $$;