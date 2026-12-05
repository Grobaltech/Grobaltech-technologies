create table public.hospital_blood_donor_eligibility_history(
 id uuid primary key default gen_random_uuid(),hospital_id uuid not null references public.hospitals(id) on delete restrict,
 donor_id uuid not null,previous_status text not null,
 new_status text not null check(new_status in('pending','eligible','deferred','permanently_deferred')),
 reason text,changed_by uuid not null default auth.uid(),changed_at timestamptz not null default now(),
 foreign key(hospital_id,donor_id) references public.hospital_blood_donors(hospital_id,id) on delete restrict
);
alter table public.hospital_blood_donor_eligibility_history enable row level security;
create policy hospital_blood_donor_eligibility_history_read on public.hospital_blood_donor_eligibility_history
 for select to authenticated using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','doctor','nurse','auditor']::text[]));
grant select on public.hospital_blood_donor_eligibility_history to authenticated;
revoke all on public.hospital_blood_donor_eligibility_history from anon;
create trigger hospital_blood_donor_eligibility_history_audit after insert or update or delete on public.hospital_blood_donor_eligibility_history for each row execute function private.capture_hospital_audit();
revoke update on public.hospital_blood_donors from authenticated;
create or replace function public.hospital_set_blood_donor_eligibility(p_hospital_id uuid,p_donor_id uuid,p_new_status text,p_reason text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();v_role text;v_donor public.hospital_blood_donors%rowtype;v_history uuid;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','blood_bank_technician') then raise exception 'Donor eligibility permission required';end if;
 if p_new_status not in('pending','eligible','deferred','permanently_deferred') then raise exception 'Invalid donor eligibility status';end if;
 if p_new_status in('deferred','permanently_deferred') and nullif(trim(p_reason),'') is null then raise exception 'A reason is required for donor deferral';end if;
 select * into v_donor from public.hospital_blood_donors where hospital_id=p_hospital_id and id=p_donor_id for update;
 if not found then raise exception 'Donor not found in this hospital';end if;
 insert into public.hospital_blood_donor_eligibility_history(hospital_id,donor_id,previous_status,new_status,reason,changed_by)
 values(p_hospital_id,p_donor_id,v_donor.eligibility_status,p_new_status,nullif(trim(p_reason),''),v_uid) returning id into v_history;
 update public.hospital_blood_donors set eligibility_status=p_new_status,deferral_reason=case when p_new_status in('deferred','permanently_deferred') then nullif(trim(p_reason),'') else null end where hospital_id=p_hospital_id and id=p_donor_id;
 return v_history;
end $$;
revoke all on function public.hospital_set_blood_donor_eligibility(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_set_blood_donor_eligibility(uuid,uuid,text,text) to authenticated;
