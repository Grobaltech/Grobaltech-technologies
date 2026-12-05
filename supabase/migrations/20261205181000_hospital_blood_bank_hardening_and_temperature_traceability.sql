-- Blood bank hardening: clinical crossmatch/issue RPCs, safe transfusion state transitions,
-- adverse-reaction atomicity, and storage temperature traceability.
alter table public.hospital_blood_issues
  add constraint hospital_blood_issues_crossmatch_once unique (hospital_id, crossmatch_id);
alter table public.hospital_transfusions
  add constraint hospital_transfusions_issue_once unique (hospital_id, issue_id);
drop policy if exists hospital_blood_crossmatches_create on public.hospital_blood_crossmatches;
revoke insert, update, delete on public.hospital_blood_crossmatches from authenticated;
drop policy if exists hospital_blood_issues_create on public.hospital_blood_issues;
revoke insert, update, delete on public.hospital_blood_issues from authenticated;
drop policy if exists hospital_blood_units_update on public.hospital_blood_units;
revoke update on public.hospital_blood_units from authenticated;
drop policy if exists hospital_blood_donations_update on public.hospital_blood_donations;
revoke update on public.hospital_blood_donations from authenticated;
create or replace function public.hospital_record_blood_crossmatch(p_hospital_id uuid,p_patient_id uuid,p_unit_id uuid,p_patient_blood_group text,p_compatibility_result text,p_method text,p_expires_at timestamptz,p_notes text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();v_role text;v_patient public.hospital_patients%rowtype;v_unit public.hospital_blood_units%rowtype;v_id uuid;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','blood_bank_technician','lab_technician') then raise exception 'Blood bank crossmatch permission required';end if;
 if p_compatibility_result not in('pending','compatible','incompatible') then raise exception 'Invalid crossmatch result';end if;
 select * into v_patient from public.hospital_patients where hospital_id=p_hospital_id and id=p_patient_id;
 if not found then raise exception 'Patient does not belong to this hospital';end if;
 if v_patient.blood_group is not null and v_patient.blood_group<>p_patient_blood_group then raise exception 'Entered patient blood group differs from the recorded patient blood group; resolve and verify the discrepancy first';end if;
 select * into v_unit from public.hospital_blood_units where hospital_id=p_hospital_id and id=p_unit_id for update;
 if not found or v_unit.status<>'available' or v_unit.expiry_at<=now() then raise exception 'Selected component is not available or has expired';end if;
 insert into public.hospital_blood_crossmatches(hospital_id,patient_id,unit_id,patient_blood_group,component_type,compatibility_result,method,performed_by,expires_at,notes)
 values(p_hospital_id,p_patient_id,p_unit_id,p_patient_blood_group,v_unit.component_type,p_compatibility_result,nullif(trim(p_method),''),v_uid,p_expires_at,nullif(trim(p_notes),'')) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.hospital_record_blood_crossmatch(uuid,uuid,uuid,text,text,text,timestamptz,text) from public,anon;
grant execute on function public.hospital_record_blood_crossmatch(uuid,uuid,uuid,text,text,text,timestamptz,text) to authenticated;
create or replace function public.hospital_issue_blood_unit(p_hospital_id uuid,p_crossmatch_id uuid,p_issued_to text,p_ward text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();v_role text;v_match public.hospital_blood_crossmatches%rowtype;v_unit public.hospital_blood_units%rowtype;v_issue uuid;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','doctor','nurse','blood_bank_technician') then raise exception 'Blood issue permission required';end if;
 select * into v_match from public.hospital_blood_crossmatches where hospital_id=p_hospital_id and id=p_crossmatch_id for update;
 if not found or v_match.compatibility_result<>'compatible' then raise exception 'A recorded compatible crossmatch is required before issue';end if;
 if v_match.expires_at is not null and v_match.expires_at<=now() then raise exception 'Crossmatch has expired';end if;
 select * into v_unit from public.hospital_blood_units where hospital_id=p_hospital_id and id=v_match.unit_id for update;
 if not found or v_unit.status<>'available' or v_unit.expiry_at<=now() then raise exception 'Blood unit is unavailable, expired or already allocated';end if;
 if v_unit.component_type<>v_match.component_type then raise exception 'Crossmatch component does not match the selected unit';end if;
 insert into public.hospital_blood_issues(hospital_id,crossmatch_id,patient_id,unit_id,issued_to,ward,issued_by)
 values(p_hospital_id,p_crossmatch_id,v_match.patient_id,v_match.unit_id,nullif(trim(p_issued_to),''),nullif(trim(p_ward),''),v_uid) returning id into v_issue;
 update public.hospital_blood_units set status='issued' where hospital_id=p_hospital_id and id=v_unit.id and status='available';
 if not found then raise exception 'Blood unit allocation conflict; refresh and retry';end if;
 return v_issue;
end $$;
revoke all on function public.hospital_issue_blood_unit(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_issue_blood_unit(uuid,uuid,text,text) to authenticated;
create or replace function public.hospital_release_blood_donation(p_hospital_id uuid,p_donation_id uuid)
returns integer language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();v_role text;v_tests public.hospital_blood_screening%rowtype;v_status text;v_count integer;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','blood_bank_technician','lab_technician') then raise exception 'Blood screening release permission required';end if;
 select collection_status into v_status from public.hospital_blood_donations where hospital_id=p_hospital_id and id=p_donation_id for update;
 if not found or v_status not in('collected','screening') then raise exception 'Donation is not in a releasable state';end if;
 select * into v_tests from public.hospital_blood_screening where hospital_id=p_hospital_id and donation_id=p_donation_id for update;
 if not found then raise exception 'Complete screening panel is required';end if;
 if v_tests.hiv<>'negative' or v_tests.hepatitis_b<>'negative' or v_tests.hepatitis_c<>'negative' or v_tests.syphilis<>'negative' or v_tests.malaria<>'negative' then raise exception 'Donation cannot be released until every required screening result is negative';end if;
 update public.hospital_blood_units set status='available' where hospital_id=p_hospital_id and donation_id=p_donation_id and status='quarantined' and expiry_at>now();
 get diagnostics v_count=row_count;
 if v_count=0 then raise exception 'No unexpired quarantined component units exist for this donation';end if;
 update public.hospital_blood_donations set collection_status='released' where hospital_id=p_hospital_id and id=p_donation_id;
 return v_count;
end $$;
revoke all on function public.hospital_release_blood_donation(uuid,uuid) from public,anon;
grant execute on function public.hospital_release_blood_donation(uuid,uuid) to authenticated;
create table public.hospital_blood_storage_temperatures(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null references public.hospitals(id) on delete restrict,
 equipment_code text not null,storage_type text not null check(storage_type in('blood_refrigerator','plasma_freezer','platelet_incubator','transport_cooler','other')),
 measured_at timestamptz not null default now(),temperature_c numeric(5,2) not null check(temperature_c between -100 and 100),
 acceptable_min_c numeric(5,2),acceptable_max_c numeric(5,2),
 within_range boolean generated always as ((acceptable_min_c is null or temperature_c>=acceptable_min_c) and (acceptable_max_c is null or temperature_c<=acceptable_max_c)) stored,
 recorded_by uuid not null default auth.uid(),corrective_action text,created_at timestamptz not null default now(),
 check(acceptable_min_c is null or acceptable_max_c is null or acceptable_min_c<=acceptable_max_c)
);
create index hospital_blood_storage_temp_history_idx on public.hospital_blood_storage_temperatures(hospital_id,equipment_code,measured_at desc);
alter table public.hospital_blood_storage_temperatures enable row level security;
create policy hospital_blood_storage_temp_read on public.hospital_blood_storage_temperatures for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician','auditor']::text[]));
create policy hospital_blood_storage_temp_create on public.hospital_blood_storage_temperatures for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[]));
grant select,insert on public.hospital_blood_storage_temperatures to authenticated;
revoke all on public.hospital_blood_storage_temperatures from anon;
create trigger hospital_blood_storage_temperatures_audit after insert or update or delete on public.hospital_blood_storage_temperatures for each row execute function private.capture_hospital_audit();
create or replace function private.guard_hospital_transfusion_write()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_role text;v_issue public.hospital_blood_issues%rowtype;
begin
 select role into v_role from public.hospital_memberships where hospital_id=new.hospital_id and user_id=auth.uid() and active=true;
 if v_role not in('hospital_owner','hospital_admin','doctor','nurse') then raise exception 'Clinical transfusion permission required';end if;
 if tg_op='INSERT' then
  select * into v_issue from public.hospital_blood_issues where hospital_id=new.hospital_id and id=new.issue_id for update;
  if not found or v_issue.return_status<>'issued' or v_issue.patient_id<>new.patient_id then raise exception 'An issued component for this patient is required';end if;
 else
  if old.hospital_id<>new.hospital_id or old.issue_id<>new.issue_id or old.patient_id<>new.patient_id or old.started_at<>new.started_at or old.started_by<>new.started_by then raise exception 'Transfusion identity fields are immutable';end if;
  if old.outcome<>'in_progress' then raise exception 'A completed transfusion cannot be edited';end if;
  if new.outcome not in('in_progress','completed','stopped_for_reaction','abandoned') then raise exception 'Invalid transfusion state transition';end if;
 end if;
 return new;
end $$;
drop trigger if exists hospital_transfusion_write_guard on public.hospital_transfusions;
create trigger hospital_transfusion_write_guard before insert or update on public.hospital_transfusions for each row execute function private.guard_hospital_transfusion_write();
revoke all on function private.guard_hospital_transfusion_write() from public,anon,authenticated;
revoke update on public.hospital_transfusions from authenticated;
grant update(outcome,completed_at,volume_transfused_ml,notes,post_transfusion_observations) on public.hospital_transfusions to authenticated;
create or replace function public.hospital_record_transfusion_reaction(p_hospital_id uuid,p_transfusion_id uuid,p_severity text,p_reaction_type text,p_symptoms text,p_management text,p_outcome text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();v_role text;v_transfusion public.hospital_transfusions%rowtype;v_id uuid;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','doctor','nurse') then raise exception 'Clinical transfusion permission required';end if;
 select * into v_transfusion from public.hospital_transfusions where hospital_id=p_hospital_id and id=p_transfusion_id for update;
 if not found or v_transfusion.outcome<>'in_progress' then raise exception 'Only an active transfusion can receive a reaction report';end if;
 insert into public.hospital_transfusion_reactions(hospital_id,transfusion_id,severity,reaction_type,symptoms,management,outcome,reported_by)
 values(p_hospital_id,p_transfusion_id,p_severity,nullif(trim(p_reaction_type),''),nullif(trim(p_symptoms),''),nullif(trim(p_management),''),nullif(trim(p_outcome),''),v_uid) returning id into v_id;
 update public.hospital_transfusions set outcome='stopped_for_reaction',completed_at=now() where hospital_id=p_hospital_id and id=p_transfusion_id;
 return v_id;
end $$;
revoke all on function public.hospital_record_transfusion_reaction(uuid,uuid,text,text,text,text,text) from public,anon;
grant execute on function public.hospital_record_transfusion_reaction(uuid,uuid,text,text,text,text,text) to authenticated;
create or replace function private.sync_hospital_transfusion_completion()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_unit uuid;
begin
 if new.outcome in('completed','stopped_for_reaction','abandoned') and (tg_op='INSERT' or old.outcome is distinct from new.outcome) then
  select unit_id into v_unit from public.hospital_blood_issues where hospital_id=new.hospital_id and id=new.issue_id;
  update public.hospital_blood_issues set return_status=case when new.outcome='completed' then 'transfused' else 'discarded' end,returned_at=coalesce(new.completed_at,now()),return_reason=case when new.outcome='stopped_for_reaction' then 'Stopped due to transfusion reaction' when new.outcome='abandoned' then 'Transfusion abandoned; unit quarantined for disposal review' else null end where hospital_id=new.hospital_id and id=new.issue_id;
  update public.hospital_blood_units set status=case when new.outcome='completed' then 'transfused' else 'discarded' end where hospital_id=new.hospital_id and id=v_unit;
 end if;
 return new;
end $$;
revoke all on function private.sync_hospital_transfusion_completion() from public,anon,authenticated;
