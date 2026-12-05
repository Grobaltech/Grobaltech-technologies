-- Blood bank and transfusion operational hardening.
-- Core blood bank entities and clinical RPCs are already established by
-- 20261205101947 and 20261205102010; this migration only adds the
-- transfusion-to-unit lifecycle synchronisation required by the UI.
drop policy if exists hospital_blood_donations_update on public.hospital_blood_donations;
create policy hospital_blood_donations_update on public.hospital_blood_donations
 for update to authenticated
 using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]))
 with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]));

drop policy if exists hospital_blood_units_create on public.hospital_blood_units;
create policy hospital_blood_units_create on public.hospital_blood_units
 for insert to authenticated
 with check(status='quarantined' and private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician']::text[]));

drop policy if exists hospital_blood_units_update on public.hospital_blood_units;
create policy hospital_blood_units_update on public.hospital_blood_units
 for update to authenticated
 using(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]))
 with check(private.has_hospital_access(hospital_id,array['hospital_owner','hospital_admin','blood_bank_technician','lab_technician']::text[]));

drop policy if exists hospital_blood_issues_update on public.hospital_blood_issues;
revoke update on public.hospital_blood_issues from authenticated;

create or replace function private.sync_hospital_transfusion_completion()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare
 v_role text;
 v_unit uuid;
 v_expiry timestamptz;
begin
 select role into v_role
 from public.hospital_memberships
 where hospital_id=new.hospital_id and user_id=auth.uid() and active=true;

 if v_role not in('hospital_owner','hospital_admin','doctor','nurse') then
  raise exception 'Clinical transfusion permission required';
 end if;

 if new.outcome in('completed','stopped_for_reaction','abandoned')
    and (tg_op='INSERT' or old.outcome is distinct from new.outcome) then
  select unit_id into v_unit
  from public.hospital_blood_issues
  where hospital_id=new.hospital_id and id=new.issue_id;

  select expiry_at into v_expiry
  from public.hospital_blood_units
  where hospital_id=new.hospital_id and id=v_unit;

  update public.hospital_blood_issues
  set return_status=case when new.outcome='abandoned' and v_expiry>now() then 'returned_unopened' when new.outcome in('abandoned','stopped_for_reaction') then 'discarded' else 'transfused' end,
      returned_at=coalesce(new.completed_at,now()),
      return_reason=case
        when new.outcome='stopped_for_reaction' then 'Stopped due to transfusion reaction; unit quarantined for investigation'
        when new.outcome='abandoned' then 'Transfusion abandoned'
        else null
      end
  where hospital_id=new.hospital_id and id=new.issue_id;

  update public.hospital_blood_units
  set status=case
    when new.outcome='abandoned' and v_expiry>now() then 'available'
    when new.outcome='abandoned' then 'expired'
    else 'transfused'
  end
  where hospital_id=new.hospital_id and id=v_unit;
 end if;
 return new;
end $$;

revoke all on function private.sync_hospital_transfusion_completion() from public,anon,authenticated;
drop trigger if exists hospital_transfusion_completion_sync on public.hospital_transfusions;
create trigger hospital_transfusion_completion_sync
 after insert or update of outcome on public.hospital_transfusions
 for each row execute function private.sync_hospital_transfusion_completion();

create or replace function private.guard_hospital_blood_storage_temperature()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.acceptable_min_c>new.acceptable_max_c then raise exception 'Acceptable minimum temperature cannot exceed maximum';end if;
 new.within_range:=new.temperature_c between new.acceptable_min_c and new.acceptable_max_c;
 if not new.within_range and nullif(trim(new.corrective_action),'') is null then raise exception 'Corrective action is required for an out-of-range temperature';end if;
 return new;
end $$;
revoke all on function private.guard_hospital_blood_storage_temperature() from public,anon,authenticated;
drop trigger if exists hospital_blood_storage_temperature_guard on public.hospital_blood_storage_temperatures;
create trigger hospital_blood_storage_temperature_guard before insert or update on public.hospital_blood_storage_temperatures for each row execute function private.guard_hospital_blood_storage_temperature();
