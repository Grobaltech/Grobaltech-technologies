-- A donor may only enter the register as pending; eligibility changes must use the audited RPC.
create or replace function private.guard_hospital_blood_donor_eligibility()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='INSERT' and new.eligibility_status<>'pending' then
  raise exception 'New donors must remain pending until eligibility is assessed';
 end if;
 if tg_op='UPDATE' and old.eligibility_status is distinct from new.eligibility_status then
  raise exception 'Use the donor eligibility workflow to record status changes';
 end if;
 return new;
end $$;
drop trigger if exists hospital_blood_donor_eligibility_guard on public.hospital_blood_donors;
create trigger hospital_blood_donor_eligibility_guard before insert or update of eligibility_status on public.hospital_blood_donors
for each row execute function private.guard_hospital_blood_donor_eligibility();
revoke all on function private.guard_hospital_blood_donor_eligibility() from public,anon,authenticated;
