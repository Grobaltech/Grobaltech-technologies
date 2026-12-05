alter table public.hospital_memberships drop constraint if exists hospital_memberships_role_check;
alter table public.hospital_memberships add constraint hospital_memberships_role_check check(role=any(array['hospital_owner','hospital_admin','doctor','nurse','midwife','surgeon','anaesthetist','theatre_nurse','cssd_technician','vaccinator','blood_bank_technician','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor']::text[]));
create table public.hospital_blood_donors(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null references public.hospitals(id) on delete restrict,donor_number text not null,patient_id uuid,first_name text not null,last_name text not null,date_of_birth date,sex text check(sex is null or sex in('female','male','other','undisclosed')),phone text,email text,address text,blood_group text not null check(blood_group in('A+','A-','B+','B-','AB+','AB-','O+','O-','unknown')),eligibility_status text not null default 'pending' check(eligibility_status in('pending','eligible','deferred','permanently_deferred')),deferral_reason text,last_donation_date date,created_by uuid default auth.uid(),created_at timestamptz not null default now(),unique(hospital_id,id),unique(hospital_id,donor_number),foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict);
create table public.hospital_blood_donations(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null,donor_id uuid not null,donation_number text not null,donated_at timestamptz not null default now(),volume_ml integer not null check(volume_ml between 100 and 1000),collection_site text,collection_status text not null default 'collected' check(collection_status in('collected','screening','released','discarded')),haemoglobin_g_dl numeric(4,1),blood_pressure text,pulse_bpm integer,notes text,recorded_by uuid not null default auth.uid(),created_at timestamptz not null default now(),unique(hospital_id,id),unique(hospital_id,donation_number),foreign key(hospital_id,donor_id) references public.hospital_blood_donors(hospital_id,id) on delete restrict);
create table public.hospital_blood_screening(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null,donation_id uuid not null, hiv text not null default 'pending' check(hiv in('pending','negative','positive','indeterminate')),hepatitis_b text not null default 'pending' check(hepatitis_b in('pending','negative','positive','indeterminate')),hepatitis_c text not null default 'pending' check(hepatitis_c in('pending','negative','positive','indeterminate')),syphilis text not null default 'pending' check(syphilis in('pending','negative','positive','indeterminate')),malaria text not null default 'pending' check(malaria in('pending','negative','positive','indeterminate')),tested_by uuid default auth.uid(),tested_at timestamptz,notes text,created_at timestamptz not null default now(),unique(hospital_id,donation_id),foreign key(hospital_id,donation_id) references public.hospital_blood_donations(hospital_id,id) on delete restrict);
create table public.hospital_blood_units(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null,donation_id uuid,unit_number text not null,component_type text not null check(component_type in('whole_blood','red_cells','platelets','fresh_frozen_plasma','cryoprecipitate')),abo_group text not null check(abo_group in('A','B','AB','O')),rh_type text not null check(rh_type in('positive','negative')),volume_ml integer not null check(volume_ml>0),collected_at timestamptz not null default now(),expiry_at timestamptz not null,storage_location text,status text not null default 'quarantined' check(status in('quarantined','available','reserved','issued','transfused','discarded','expired')),created_by uuid default auth.uid(),created_at timestamptz not null default now(),unique(hospital_id,id),unique(hospital_id,unit_number),foreign key(hospital_id,donation_id) references public.hospital_blood_donations(hospital_id,id) on delete restrict,check(expiry_at>collected_at));
create index hospital_blood_units_inventory_idx on public.hospital_blood_units(hospital_id,status,expiry_at);
create table public.hospital_blood_crossmatches(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null,patient_id uuid not null,unit_id uuid not null,patient_blood_group text not null check(patient_blood_group in('A+','A-','B+','B-','AB+','AB-','O+','O-','unknown')),component_type text not null,compatibility_result text not null check(compatibility_result in('pending','compatible','incompatible')),method text,performed_by uuid default auth.uid(),performed_at timestamptz not null default now(),expires_at timestamptz,notes text,created_at timestamptz not null default now(),unique(hospital_id,id),foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict,foreign key(hospital_id,unit_id) references public.hospital_blood_units(hospital_id,id) on delete restrict);
create table public.hospital_blood_issues(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null,crossmatch_id uuid not null,patient_id uuid not null,unit_id uuid not null,issued_to text not null,ward text,issued_at timestamptz not null default now(),issued_by uuid not null default auth.uid(),return_status text not null default 'issued' check(return_status in('issued','returned_unopened','transfused','discarded')),returned_at timestamptz,return_reason text,created_at timestamptz not null default now(),unique(hospital_id,id),foreign key(hospital_id,crossmatch_id) references public.hospital_blood_crossmatches(hospital_id,id) on delete restrict,foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict,foreign key(hospital_id,unit_id) references public.hospital_blood_units(hospital_id,id) on delete restrict);
create table public.hospital_transfusions(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null,issue_id uuid not null,patient_id uuid not null,started_at timestamptz not null default now(),completed_at timestamptz,started_by uuid default auth.uid(),pre_transfusion_observations jsonb not null default '{}'::jsonb,post_transfusion_observations jsonb not null default '{}'::jsonb,volume_transfused_ml integer check(volume_transfused_ml is null or volume_transfused_ml>0),outcome text not null default 'in_progress' check(outcome in('in_progress','completed','stopped_for_reaction','abandoned')),notes text,created_at timestamptz not null default now(),unique(hospital_id,id),foreign key(hospital_id,issue_id) references public.hospital_blood_issues(hospital_id,id) on delete restrict,foreign key(hospital_id,patient_id) references public.hospital_patients(hospital_id,id) on delete restrict);
create table public.hospital_transfusion_reactions(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null,transfusion_id uuid not null,severity text not null check(severity in('mild','moderate','severe','life_threatening')),reaction_type text not null,symptoms text not null,management text,outcome text,reported_by uuid default auth.uid(),occurred_at timestamptz not null default now(),created_at timestamptz not null default now(),foreign key(hospital_id,transfusion_id) references public.hospital_transfusions(hospital_id,id) on delete restrict);
create or replace function public.hospital_issue_blood_unit(p_hospital_id uuid,p_crossmatch_id uuid,p_issued_to text,p_ward text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_uid uuid:=auth.uid();v_role text;v_match public.hospital_blood_crossmatches%rowtype;v_unit public.hospital_blood_units%rowtype;v_issue uuid;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','doctor','nurse','blood_bank_technician') then raise exception 'Blood issue permission required';end if;
 select * into v_match from public.hospital_blood_crossmatches where hospital_id=p_hospital_id and id=p_crossmatch_id for update;
 if not found or v_match.compatibility_result<>'compatible' then raise exception 'A compatible crossmatch is required before issue';end if;
 if v_match.expires_at is not null and v_match.expires_at<now() then raise exception 'Crossmatch has expired';end if;
 select * into v_unit from public.hospital_blood_units where hospital_id=p_hospital_id and id=v_match.unit_id for update;
 if not found or v_unit.status<>'available' or v_unit.expiry_at<=now() then raise exception 'Blood unit is unavailable, expired or already allocated';end if;
 if v_unit.component_type<>v_match.component_type then raise exception 'Crossmatch component does not match the selected unit';end if;
 insert into public.hospital_blood_issues(hospital_id,crossmatch_id,patient_id,unit_id,issued_to,ward,issued_by) values(p_hospital_id,p_crossmatch_id,v_match.patient_id,v_match.unit_id,nullif(trim(p_issued_to),''),nullif(trim(p_ward),''),v_uid) returning id into v_issue;
 update public.hospital_blood_units set status='issued' where hospital_id=p_hospital_id and id=v_unit.id;
 return v_issue;
end $$;
do $$ declare t text;begin foreach t in array array['hospital_blood_donors','hospital_blood_donations','hospital_blood_screening','hospital_blood_units','hospital_blood_crossmatches','hospital_blood_issues','hospital_transfusions','hospital_transfusion_reactions'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('create policy %I on public.%I for select to authenticated using(private.has_hospital_access(hospital_id,array[''hospital_owner'',''hospital_admin'',''doctor'',''nurse'',''midwife'',''blood_bank_technician'',''lab_technician'',''records_officer'',''auditor'']::text[]))',t||'_read',t);
 execute format('revoke all on public.%I from anon',t);
 execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.capture_hospital_audit()',t||'_audit',t);
end loop;end $$;
create policy hospital_blood_donors_create on public.hospital_blood_donors for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','nurse']::text[]));
create policy hospital_blood_donations_create on public.hospital_blood_donations for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','nurse']::text[]));
create policy hospital_blood_screening_manage on public.hospital_blood_screening for all to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]));
create policy hospital_blood_units_create on public.hospital_blood_units for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[]));
create policy hospital_blood_crossmatches_create on public.hospital_blood_crossmatches for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]));
create policy hospital_blood_issues_create on public.hospital_blood_issues for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','blood_bank_technician']::text[]));
create policy hospital_transfusions_create on public.hospital_transfusions for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]));
create policy hospital_transfusions_update on public.hospital_transfusions for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]));
create policy hospital_transfusion_reactions_create on public.hospital_transfusion_reactions for insert to authenticated with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse']::text[]));
grant select,insert,update on public.hospital_blood_donors,public.hospital_blood_donations,public.hospital_blood_screening,public.hospital_blood_units,public.hospital_blood_crossmatches,public.hospital_blood_issues,public.hospital_transfusions,public.hospital_transfusion_reactions to authenticated;
revoke all on function public.hospital_issue_blood_unit(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_issue_blood_unit(uuid,uuid,text,text) to authenticated;

create policy hospital_blood_donations_update on public.hospital_blood_donations for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[]));
create policy hospital_blood_units_update on public.hospital_blood_units for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[]));
grant update on public.hospital_blood_donations,public.hospital_blood_units to authenticated;
create or replace function public.hospital_release_blood_donation(p_hospital_id uuid,p_donation_id uuid)
returns integer language plpgsql security invoker set search_path='' as $$
declare v_uid uuid:=auth.uid();v_role text;v_tests public.hospital_blood_screening%rowtype;v_count integer;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','blood_bank_technician','lab_technician') then raise exception 'Blood screening release permission required';end if;
 select * into v_tests from public.hospital_blood_screening where hospital_id=p_hospital_id and donation_id=p_donation_id for update;
 if not found then raise exception 'Complete screening panel is required';end if;
 if v_tests.hiv<>'negative' or v_tests.hepatitis_b<>'negative' or v_tests.hepatitis_c<>'negative' or v_tests.syphilis<>'negative' or v_tests.malaria<>'negative' then raise exception 'Donation cannot be released until every screening result is negative';end if;
 update public.hospital_blood_donations set collection_status='released' where hospital_id=p_hospital_id and id=p_donation_id and collection_status in('collected','screening');
 if not found then raise exception 'Donation is not in a releasable state';end if;
 update public.hospital_blood_units set status='available' where hospital_id=p_hospital_id and donation_id=p_donation_id and status='quarantined';
 get diagnostics v_count=row_count;
 if v_count=0 then raise exception 'No quarantined component units exist for this donation';end if;
 return v_count;
end $$;
revoke all on function public.hospital_release_blood_donation(uuid,uuid) from public,anon;
grant execute on function public.hospital_release_blood_donation(uuid,uuid) to authenticated;
create or replace function public.add_hospital_member_by_email(p_hospital_id uuid,p_email text,p_role text)
returns uuid language plpgsql security definer set search_path to 'pg_catalog','public','auth','pg_temp'
as $function$
declare v_actor uuid:=auth.uid(); v_actor_role text; v_target uuid; v_membership_id uuid;
begin
 if v_actor is null then raise exception 'Authentication required'; end if;
 select hm.role into v_actor_role from public.hospital_memberships hm where hm.hospital_id=p_hospital_id and hm.user_id=v_actor and hm.active=true and hm.role in('hospital_owner','hospital_admin') limit 1;
 if v_actor_role is null then raise exception 'Hospital owner or administrator access required'; end if;
 if p_role not in('hospital_admin','doctor','nurse','midwife','surgeon','anaesthetist','theatre_nurse','cssd_technician','vaccinator','blood_bank_technician','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor') then raise exception 'Unsupported staff role'; end if;
 if v_actor_role<>'hospital_owner' and p_role='hospital_admin' then raise exception 'Only the hospital owner can appoint another hospital administrator'; end if;
 if not exists(select 1 from public.hospitals h where h.id=p_hospital_id and h.status='active') then raise exception 'Active hospital workspace not found'; end if;
 select u.id into v_target from auth.users u where lower(u.email)=lower(trim(p_email)) limit 1;
 if v_target is null then raise exception 'No Grobaltech account found for this email. Ask the staff member to sign in to Grobaltech first, then retry.'; end if;
 insert into public.hospital_memberships(hospital_id,user_id,role,active) values(p_hospital_id,v_target,p_role,true)
 on conflict(hospital_id,user_id,role) do update set active=true returning id into v_membership_id;
 return v_membership_id;
end;
$function$;

create policy hospital_blood_issues_update on public.hospital_blood_issues for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','blood_bank_technician']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','blood_bank_technician']::text[]));
drop policy hospital_blood_units_update on public.hospital_blood_units;
create policy hospital_blood_units_update on public.hospital_blood_units for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','blood_bank_technician']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','doctor','nurse','blood_bank_technician']::text[]));
grant update on public.hospital_blood_issues to authenticated;
create or replace function private.sync_hospital_transfusion_completion()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.outcome in('completed','stopped_for_reaction','abandoned') and (tg_op='INSERT' or old.outcome is distinct from new.outcome) then
  update public.hospital_blood_issues set return_status=case when new.outcome='abandoned' then 'returned_unopened' else 'transfused' end,returned_at=coalesce(new.completed_at,now()),return_reason=case when new.outcome='stopped_for_reaction' then 'Stopped due to transfusion reaction' when new.outcome='abandoned' then 'Transfusion abandoned' else null end where hospital_id=new.hospital_id and id=new.issue_id;
  update public.hospital_blood_units set status=case when new.outcome='abandoned' then 'available' else 'transfused' end where hospital_id=new.hospital_id and id=(select unit_id from public.hospital_blood_issues where hospital_id=new.hospital_id and id=new.issue_id);
 end if;
 return new;
end $$;
create trigger hospital_transfusion_completion_sync after insert or update of outcome on public.hospital_transfusions for each row execute function private.sync_hospital_transfusion_completion();

drop policy hospital_blood_units_create on public.hospital_blood_units;
create policy hospital_blood_units_create on public.hospital_blood_units for insert to authenticated with check(status='quarantined' and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[]));
drop policy hospital_blood_units_update on public.hospital_blood_units;
create policy hospital_blood_units_update on public.hospital_blood_units for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]));
drop policy hospital_blood_issues_update on public.hospital_blood_issues;
revoke update on public.hospital_blood_issues from authenticated;
revoke all on function private.sync_hospital_transfusion_completion() from public,anon,authenticated;
create or replace function private.sync_hospital_transfusion_completion()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_role text;v_unit uuid;v_expiry timestamptz;
begin
 select role into v_role from public.hospital_memberships where hospital_id=new.hospital_id and user_id=auth.uid() and active=true;
 if v_role not in('hospital_owner','hospital_admin','doctor','nurse') then raise exception 'Clinical transfusion permission required';end if;
 if new.outcome in('completed','stopped_for_reaction','abandoned') and (tg_op='INSERT' or old.outcome is distinct from new.outcome) then
  select unit_id into v_unit from public.hospital_blood_issues where hospital_id=new.hospital_id and id=new.issue_id;
  select expiry_at into v_expiry from public.hospital_blood_units where hospital_id=new.hospital_id and id=v_unit;
  update public.hospital_blood_issues set return_status=case when new.outcome='abandoned' then 'returned_unopened' else 'transfused' end,returned_at=coalesce(new.completed_at,now()),return_reason=case when new.outcome='stopped_for_reaction' then 'Stopped due to transfusion reaction' when new.outcome='abandoned' then 'Transfusion abandoned' else null end where hospital_id=new.hospital_id and id=new.issue_id;
  update public.hospital_blood_units set status=case when new.outcome='abandoned' and v_expiry>now() then 'available' when new.outcome='abandoned' then 'expired' else 'transfused' end where hospital_id=new.hospital_id and id=v_unit;
 end if;
 return new;
end $$;

create or replace function public.hospital_issue_blood_unit(p_hospital_id uuid,p_crossmatch_id uuid,p_issued_to text,p_ward text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_uid uuid:=auth.uid();v_role text;v_match public.hospital_blood_crossmatches%rowtype;v_unit public.hospital_blood_units%rowtype;v_issue uuid;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','blood_bank_technician') then raise exception 'Blood bank technician or hospital administrator access required';end if;
 select * into v_match from public.hospital_blood_crossmatches where hospital_id=p_hospital_id and id=p_crossmatch_id for update;
 if not found or v_match.compatibility_result<>'compatible' then raise exception 'A compatible crossmatch is required before issue';end if;
 if v_match.expires_at is not null and v_match.expires_at<now() then raise exception 'Crossmatch has expired';end if;
 select * into v_unit from public.hospital_blood_units where hospital_id=p_hospital_id and id=v_match.unit_id for update;
 if not found or v_unit.status<>'available' or v_unit.expiry_at<=now() then raise exception 'Blood unit is unavailable, expired or already allocated';end if;
 if v_unit.component_type<>v_match.component_type then raise exception 'Crossmatch component does not match the selected unit';end if;
 insert into public.hospital_blood_issues(hospital_id,crossmatch_id,patient_id,unit_id,issued_to,ward,issued_by) values(p_hospital_id,p_crossmatch_id,v_match.patient_id,v_match.unit_id,nullif(trim(p_issued_to),''),nullif(trim(p_ward),''),v_uid) returning id into v_issue;
 update public.hospital_blood_units set status='issued' where hospital_id=p_hospital_id and id=v_unit.id;
 return v_issue;
end $$;

drop policy hospital_blood_donations_update on public.hospital_blood_donations;
create policy hospital_blood_donations_update on public.hospital_blood_donations for update to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[])) with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]));
