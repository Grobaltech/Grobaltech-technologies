create table public.hospital_emergency_visits (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 patient_id uuid not null, emergency_number text not null,
 arrival_mode text not null default 'walk_in' check (arrival_mode in ('walk_in','ambulance','police','referral','other')),
 arrival_at timestamptz not null default now(), arrival_notes text, chief_complaint text not null, mechanism_of_injury text,
 status text not null default 'waiting' check (status in ('waiting','triaged','in_treatment','awaiting_admission','admitted','discharged','transferred','left_without_being_seen','deceased','referred')),
 triage_acuity smallint check (triage_acuity between 1 and 5), triage_category text, assigned_clinician_user_id uuid,
 disposition text check (disposition in ('admitted','discharged','transferred','left_without_being_seen','deceased','referred')),
 disposition_notes text, disposition_at timestamptz, admission_id uuid, created_by uuid not null default auth.uid(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint hospital_emergency_visits_patient_fk foreign key (hospital_id,patient_id) references public.hospital_patients(hospital_id,id),
 constraint hospital_emergency_visits_admission_fk foreign key (hospital_id,admission_id) references public.hospital_admissions(hospital_id,id),
 constraint hospital_emergency_visits_number_unique unique (hospital_id,emergency_number),
 constraint hospital_emergency_visits_hospital_id_id_key unique (hospital_id,id),
 constraint hospital_emergency_admission_outcome_check check ((disposition='admitted')=(admission_id is not null))
);
create unique index hospital_emergency_one_active_visit_per_patient on public.hospital_emergency_visits(hospital_id,patient_id)
 where status in ('waiting','triaged','in_treatment','awaiting_admission');
create index hospital_emergency_queue_idx on public.hospital_emergency_visits(hospital_id,status,triage_acuity,arrival_at);
create index hospital_emergency_patient_history_idx on public.hospital_emergency_visits(hospital_id,patient_id,arrival_at desc);
create table public.hospital_emergency_triage (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 emergency_visit_id uuid not null, assessed_by uuid not null default auth.uid(), assessed_at timestamptz not null default now(),
 acuity smallint not null check (acuity between 1 and 5),
 triage_category text not null check (triage_category in ('resuscitation','emergency','urgent','less_urgent','non_urgent')),
 chief_complaint text not null, pain_score smallint check (pain_score between 0 and 10),
 vital_signs jsonb not null default '{}'::jsonb check (jsonb_typeof(vital_signs)='object'),
 red_flags text[] not null default '{}', triage_notes text,
 constraint hospital_emergency_triage_visit_fk foreign key (hospital_id,emergency_visit_id) references public.hospital_emergency_visits(hospital_id,id) on delete restrict
);
create index hospital_emergency_triage_visit_idx on public.hospital_emergency_triage(hospital_id,emergency_visit_id,assessed_at desc);
create table public.hospital_emergency_interventions (
 id uuid primary key default gen_random_uuid(), hospital_id uuid not null references public.hospitals(id) on delete cascade,
 emergency_visit_id uuid not null, intervention_type text not null check (intervention_type in ('assessment','medication','procedure','fluid','oxygen','wound_care','monitoring','referral','other')),
 intervention text not null, details text, performed_by uuid not null default auth.uid(), performed_at timestamptz not null default now(), outcome text,
 constraint hospital_emergency_interventions_visit_fk foreign key (hospital_id,emergency_visit_id) references public.hospital_emergency_visits(hospital_id,id) on delete restrict
);
create index hospital_emergency_interventions_visit_idx on public.hospital_emergency_interventions(hospital_id,emergency_visit_id,performed_at desc);
alter table public.hospital_emergency_visits enable row level security;
alter table public.hospital_emergency_triage enable row level security;
alter table public.hospital_emergency_interventions enable row level security;
create policy hospital_emergency_visits_read on public.hospital_emergency_visits for select to authenticated
 using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer','auditor']::text[]));
create policy hospital_emergency_visits_create on public.hospital_emergency_visits for insert to authenticated
 with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist']::text[]) and created_by=(select auth.uid()));
create policy hospital_emergency_visits_update on public.hospital_emergency_visits for update to authenticated
 using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]))
 with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]));
create policy hospital_emergency_triage_read on public.hospital_emergency_triage for select to authenticated
 using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor']::text[]));
create policy hospital_emergency_triage_create on public.hospital_emergency_triage for insert to authenticated
 with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]) and assessed_by=(select auth.uid()));
create policy hospital_emergency_interventions_read on public.hospital_emergency_interventions for select to authenticated
 using (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor']::text[]));
create policy hospital_emergency_interventions_create on public.hospital_emergency_interventions for insert to authenticated
 with check (private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]) and performed_by=(select auth.uid()));
grant select,insert,update on public.hospital_emergency_visits to authenticated;
grant select,insert on public.hospital_emergency_triage,public.hospital_emergency_interventions to authenticated;
revoke all on public.hospital_emergency_visits,public.hospital_emergency_triage,public.hospital_emergency_interventions from anon;
create or replace function public.hospital_create_emergency_visit(p_hospital_id uuid,p_patient_id uuid,p_chief_complaint text,p_arrival_mode text default 'walk_in',p_arrival_notes text default null,p_mechanism_of_injury text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_number text;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','receptionist']::text[]) then raise exception 'Not authorised to register emergency patients'; end if;
 if coalesce(trim(p_chief_complaint),'')='' then raise exception 'Chief complaint is required'; end if;
 if p_arrival_mode not in ('walk_in','ambulance','police','referral','other') then raise exception 'Invalid arrival mode'; end if;
 if not exists(select 1 from public.hospital_patients where hospital_id=p_hospital_id and id=p_patient_id and is_active) then raise exception 'Active patient record not found in this hospital'; end if;
 v_number:='ER-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,5));
 insert into public.hospital_emergency_visits(hospital_id,patient_id,emergency_number,chief_complaint,arrival_mode,arrival_notes,mechanism_of_injury,created_by)
 values(p_hospital_id,p_patient_id,v_number,trim(p_chief_complaint),p_arrival_mode,nullif(trim(p_arrival_notes),''),nullif(trim(p_mechanism_of_injury),''),auth.uid())
 returning id into v_id; return v_id;
end $$;
create or replace function public.hospital_record_emergency_triage(p_hospital_id uuid,p_emergency_visit_id uuid,p_acuity smallint,p_triage_category text,p_chief_complaint text,p_pain_score smallint default null,p_vital_signs jsonb default '{}'::jsonb,p_red_flags text[] default '{}',p_triage_notes text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_triage_id uuid;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]) then raise exception 'Not authorised to perform emergency triage'; end if;
 if p_acuity not between 1 and 5 then raise exception 'Acuity must be between 1 and 5'; end if;
 if p_triage_category not in ('resuscitation','emergency','urgent','less_urgent','non_urgent') then raise exception 'Invalid triage category'; end if;
 if coalesce(trim(p_chief_complaint),'')='' then raise exception 'Triage complaint is required'; end if;
 if p_pain_score is not null and p_pain_score not between 0 and 10 then raise exception 'Pain score must be between 0 and 10'; end if;
 if jsonb_typeof(coalesce(p_vital_signs,'{}'::jsonb))<>'object' then raise exception 'Vital signs must be an object'; end if;
 if exists(select 1 from jsonb_each_text(coalesce(p_vital_signs,'{}'::jsonb)) x where x.key not in ('bp_systolic','bp_diastolic','pulse','respiratory_rate','temperature_c','spo2','weight_kg','glucose_mmol','gcs') or x.value !~ '^[0-9]+([.][0-9]+)?$') then raise exception 'Vital signs contain an unsupported field or non-numeric value'; end if;
 perform 1 from public.hospital_emergency_visits where hospital_id=p_hospital_id and id=p_emergency_visit_id and status in ('waiting','triaged','in_treatment') for update;
 if not found then raise exception 'Open emergency visit not found'; end if;
 insert into public.hospital_emergency_triage(hospital_id,emergency_visit_id,assessed_by,acuity,triage_category,chief_complaint,pain_score,vital_signs,red_flags,triage_notes)
 values(p_hospital_id,p_emergency_visit_id,auth.uid(),p_acuity,p_triage_category,trim(p_chief_complaint),p_pain_score,coalesce(p_vital_signs,'{}'::jsonb),coalesce(p_red_flags,'{}'),nullif(trim(p_triage_notes),'')) returning id into v_triage_id;
 update public.hospital_emergency_visits set status='triaged',triage_acuity=p_acuity,triage_category=p_triage_category,assigned_clinician_user_id=coalesce(assigned_clinician_user_id,auth.uid()),updated_at=now()
 where hospital_id=p_hospital_id and id=p_emergency_visit_id; return v_triage_id;
end $$;
create or replace function public.hospital_record_emergency_intervention(p_hospital_id uuid,p_emergency_visit_id uuid,p_intervention_type text,p_intervention text,p_details text default null,p_outcome text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 if not private.has_hospital_access(p_hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]) then raise exception 'Not authorised to record emergency treatment'; end if;
 if p_intervention_type not in ('assessment','medication','procedure','fluid','oxygen','wound_care','monitoring','referral','other') then raise exception 'Invalid intervention type'; end if;
 if coalesce(trim(p_intervention),'')='' then raise exception 'Intervention description is required'; end if;
 perform 1 from public.hospital_emergency_visits where hospital_id=p_hospital_id and id=p_emergency_visit_id and status in ('waiting','triaged','in_treatment') for update;
 if not found then raise exception 'Open emergency visit not found'; end if;
 insert into public.hospital_emergency_interventions(hospital_id,emergency_visit_id,intervention_type,intervention,details,performed_by,outcome)
 values(p_hospital_id,p_emergency_visit_id,p_intervention_type,trim(p_intervention),nullif(trim(p_details),''),auth.uid(),nullif(trim(p_outcome),'')) returning id into v_id;
 update public.hospital_emergency_visits set status='in_treatment',assigned_clinician_user_id=coalesce(assigned_clinician_user_id,auth.uid()),updated_at=now()
 where hospital_id=p_hospital_id and id=p_emergency_visit_id; return v_id;
end $$;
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
revoke all on function public.hospital_create_emergency_visit(uuid,uuid,text,text,text,text) from public,anon;
revoke all on function public.hospital_record_emergency_triage(uuid,uuid,smallint,text,text,smallint,jsonb,text[],text) from public,anon;
revoke all on function public.hospital_record_emergency_intervention(uuid,uuid,text,text,text,text) from public,anon;
revoke all on function public.hospital_set_emergency_disposition(uuid,uuid,text,text,uuid) from public,anon;
grant execute on function public.hospital_create_emergency_visit(uuid,uuid,text,text,text,text) to authenticated;
grant execute on function public.hospital_record_emergency_triage(uuid,uuid,smallint,text,text,smallint,jsonb,text[],text) to authenticated;
grant execute on function public.hospital_record_emergency_intervention(uuid,uuid,text,text,text,text) to authenticated;
grant execute on function public.hospital_set_emergency_disposition(uuid,uuid,text,text,uuid) to authenticated;
create trigger hospital_emergency_visits_audit after insert or update or delete on public.hospital_emergency_visits for each row execute function private.capture_hospital_audit();
create trigger hospital_emergency_triage_audit after insert or update or delete on public.hospital_emergency_triage for each row execute function private.capture_hospital_audit();
create trigger hospital_emergency_interventions_audit after insert or update or delete on public.hospital_emergency_interventions for each row execute function private.capture_hospital_audit();