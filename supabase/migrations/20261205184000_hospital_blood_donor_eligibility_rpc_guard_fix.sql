create or replace function private.guard_hospital_blood_donor_eligibility()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='INSERT' and new.eligibility_status<>'pending' then
  raise exception 'New donors must remain pending until eligibility is assessed';
 end if;
 return new;
end $$;
revoke all on function private.guard_hospital_blood_donor_eligibility() from public,anon,authenticated;
