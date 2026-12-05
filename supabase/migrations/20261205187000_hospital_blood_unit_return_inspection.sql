create or replace function public.hospital_return_blood_unit(p_hospital_id uuid,p_issue_id uuid,p_condition text,p_inspection_notes text)
returns text language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();v_role text;v_issue public.hospital_blood_issues%rowtype;v_unit public.hospital_blood_units%rowtype;v_status text;
begin
 if v_uid is null then raise exception 'Authentication required';end if;
 select role into v_role from public.hospital_memberships where hospital_id=p_hospital_id and user_id=v_uid and active=true;
 if v_role not in('hospital_owner','hospital_admin','blood_bank_technician') then raise exception 'Blood bank return inspection permission required';end if;
 if p_condition not in('sealed_intact','opened','damaged') then raise exception 'Select a valid returned-unit inspection condition';end if;
 select * into v_issue from public.hospital_blood_issues where hospital_id=p_hospital_id and id=p_issue_id for update;
 if not found or v_issue.return_status<>'issued' then raise exception 'Only an issued unit can be returned';end if;
 if exists(select 1 from public.hospital_transfusions where hospital_id=p_hospital_id and issue_id=p_issue_id) then raise exception 'A unit with a transfusion record cannot be returned to stock';end if;
 select * into v_unit from public.hospital_blood_units where hospital_id=p_hospital_id and id=v_issue.unit_id for update;
 if not found then raise exception 'Issued component unit was not found';end if;
 if p_condition='sealed_intact' and v_unit.expiry_at>now() then
  v_status:='available';
  update public.hospital_blood_issues set return_status='returned_unopened',returned_at=now(),return_reason=coalesce(nullif(trim(p_inspection_notes),''),'Returned sealed and intact after inspection') where hospital_id=p_hospital_id and id=p_issue_id;
 elsif v_unit.expiry_at<=now() then
  v_status:='expired';
  update public.hospital_blood_issues set return_status='discarded',returned_at=now(),return_reason=coalesce(nullif(trim(p_inspection_notes),''),'Returned unit expired before restocking') where hospital_id=p_hospital_id and id=p_issue_id;
 else
  v_status:='discarded';
  update public.hospital_blood_issues set return_status='discarded',returned_at=now(),return_reason=coalesce(nullif(trim(p_inspection_notes),''),'Unit opened or damaged; not returned to usable stock') where hospital_id=p_hospital_id and id=p_issue_id;
 end if;
 update public.hospital_blood_units set status=v_status where hospital_id=p_hospital_id and id=v_unit.id;
 return v_status;
end $$;
revoke all on function public.hospital_return_blood_unit(uuid,uuid,text,text) from public,anon;
grant execute on function public.hospital_return_blood_unit(uuid,uuid,text,text) to authenticated;
create index if not exists hospital_blood_donor_eligibility_history_lookup_idx on public.hospital_blood_donor_eligibility_history(hospital_id,donor_id,changed_at desc);
