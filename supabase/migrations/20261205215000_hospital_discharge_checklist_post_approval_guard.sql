create or replace function private.guard_hospital_discharge_checklist()
returns trigger language plpgsql set search_path='' as $$
declare v_allowed boolean:=false; v_plan_status text;
begin
 if tg_op='UPDATE' then
  if new.hospital_id<>old.hospital_id or new.plan_id<>old.plan_id or new.category<>old.category or new.task_key<>old.task_key or new.label<>old.label or new.required<>old.required then raise exception 'Checklist task identity is immutable'; end if;
  if old.status<>'pending' then raise exception 'Completed checklist items cannot be changed'; end if;
  select status into v_plan_status from public.hospital_discharge_plans where id=new.plan_id and hospital_id=new.hospital_id;
  if v_plan_status in ('completed','cancelled') then raise exception 'Checklist is locked after discharge completion'; end if;
  if v_plan_status='approved' and new.category<>'records' then raise exception 'Only the medical-record filing clearance may be completed after clinical approval'; end if;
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