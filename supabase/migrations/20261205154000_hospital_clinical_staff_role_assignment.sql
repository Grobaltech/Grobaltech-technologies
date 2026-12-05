create or replace function public.add_hospital_member_by_email(p_hospital_id uuid,p_email text,p_role text)
returns uuid language plpgsql security definer set search_path to 'pg_catalog','public','auth','pg_temp'
as $function$
declare v_actor uuid:=auth.uid(); v_actor_role text; v_target uuid; v_membership_id uuid;
begin
 if v_actor is null then raise exception 'Authentication required'; end if;
 select hm.role into v_actor_role from public.hospital_memberships hm where hm.hospital_id=p_hospital_id and hm.user_id=v_actor and hm.active=true and hm.role in('hospital_owner','hospital_admin') limit 1;
 if v_actor_role is null then raise exception 'Hospital owner or administrator access required'; end if;
 if p_role not in('hospital_admin','doctor','nurse','midwife','surgeon','anaesthetist','theatre_nurse','cssd_technician','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor') then raise exception 'Unsupported staff role'; end if;
 if v_actor_role<>'hospital_owner' and p_role='hospital_admin' then raise exception 'Only the hospital owner can appoint another hospital administrator'; end if;
 if not exists(select 1 from public.hospitals h where h.id=p_hospital_id and h.status='active') then raise exception 'Active hospital workspace not found'; end if;
 select u.id into v_target from auth.users u where lower(u.email)=lower(trim(p_email)) limit 1;
 if v_target is null then raise exception 'No Grobaltech account found for this email. Ask the staff member to sign in to Grobaltech first, then retry.'; end if;
 insert into public.hospital_memberships(hospital_id,user_id,role,active) values(p_hospital_id,v_target,p_role,true)
 on conflict(hospital_id,user_id,role) do update set active=true returning id into v_membership_id;
 return v_membership_id;
end;
$function$;