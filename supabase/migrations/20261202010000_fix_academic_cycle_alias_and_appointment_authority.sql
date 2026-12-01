-- Correct the requested_cycle alias used when inserting subject offerings.
CREATE OR REPLACE FUNCTION public.configure_school_academics(p_school_id uuid, p_cycles text[], p_subject_codes text[] DEFAULT '{}'::text[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare actor uuid := (select auth.uid()); c text; lv record; made integer := 0;
begin
  if actor is null or not (
    private.has_school_role(p_school_id,array['owner','admin','school_director']::public.member_role[])
    or exists(select 1 from public.platform_admins pa where pa.user_id=actor and pa.active=true)
  ) then raise exception 'Not authorised to configure this school''s academics' using errcode='42501'; end if;
  if coalesce(cardinality(p_cycles),0)=0 then raise exception 'Select at least one education section' using errcode='22023'; end if;
  if exists(select 1 from unnest(p_cycles) requested(cycle_code) where requested.cycle_code not in ('nursery','primary','o_level','a_level')) then
    raise exception 'Unsupported education cycle' using errcode='22023';
  end if;
  foreach c in array p_cycles loop
    insert into public.school_levels(school_id,level_code) select p_school_id,l.code from public.levels l where l.cycle_code=c on conflict do nothing;
    for lv in select code,name from public.levels where cycle_code=c order by ordinal loop
      insert into public.classes(school_id,level_code,name) values(p_school_id,lv.code,lv.name)
      on conflict(school_id,level_code,name) do nothing;
      if found then made := made + 1; end if;
    end loop;
  end loop;
  insert into public.school_curriculum_frameworks(school_id,framework_id)
    select p_school_id,f.id from public.curriculum_frameworks f
    where (f.code='ug-ecce' and 'nursery'=any(p_cycles)) or (f.code='ug-primary' and 'primary'=any(p_cycles))
       or (f.code='ug-secondary' and ('o_level'=any(p_cycles) or 'a_level'=any(p_cycles))) on conflict do nothing;
  update public.school_subject_offerings so set enabled=false
    where so.school_id=p_school_id and so.cycle_code=any(p_cycles)
      and not (so.cycle_code='o_level' and exists(select 1 from public.curriculum_subjects core where core.id=so.subject_id and core.code in ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')))
      and not exists(select 1 from public.curriculum_subjects chosen where chosen.id=so.subject_id and chosen.code=any(p_subject_codes));
  if 'o_level'=any(p_cycles) then
    if ('CRE'=any(p_subject_codes)) = ('IRE'=any(p_subject_codes)) then raise exception 'For O-Level, select either CRE or IRE as the religious education option' using errcode='22023'; end if;
    insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
      select p_school_id,s.id,'o_level',true from public.curriculum_subjects s
      where s.code in ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')
         or (s.code=any(p_subject_codes) and exists(select 1 from public.curriculum_level_items cli join public.levels l on l.code=cli.level_code where cli.subject_id=s.id and l.cycle_code='o_level'))
      on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
  end if;
  if 'a_level'=any(p_cycles) then
    insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
      select p_school_id,s.id,'a_level',true from public.curriculum_subjects s where s.code='GP'
      on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
  end if;
  if coalesce(cardinality(p_subject_codes),0)>0 then
    insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
      select p_school_id,s.id,requested_cycle.cycle_code,true
      from unnest(p_subject_codes) requested(code)
      join public.curriculum_subjects s on s.code=requested.code
      cross join unnest(p_cycles) requested_cycle(cycle_code)
      where requested_cycle.cycle_code in ('o_level','a_level')
        and exists(select 1 from public.curriculum_level_items cli join public.levels l on l.code=cli.level_code where cli.subject_id=s.id and l.cycle_code=requested_cycle.cycle_code)
      on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
  end if;
  if 'o_level'=any(p_cycles) and (select count(*) from public.school_subject_offerings so where so.school_id=p_school_id and so.cycle_code='o_level' and so.enabled)>15 then
    raise exception 'The O-Level school subject menu cannot exceed 15 subjects' using errcode='22023';
  end if;
  insert into public.school_learning_area_offerings(school_id,learning_area_id,enabled)
    select p_school_id,a.id,true from public.curriculum_learning_areas a join public.curriculum_frameworks f on f.id=a.framework_id
    where (f.code='ug-ecce' and 'nursery'=any(p_cycles)) or (f.code='ug-primary' and 'primary'=any(p_cycles))
    on conflict(school_id,learning_area_id) do update set enabled=true;
  return jsonb_build_object('school_id',p_school_id,'cycles_configured',p_cycles,'classes_created',made);
end;
$function$;

-- Only Super Admin, School Director and Headteacher may appoint staff.
-- A Headteacher cannot appoint another Headteacher or a School Director.
CREATE OR REPLACE FUNCTION public.platform_assign_school_role(p_school_id uuid, p_email text, p_role text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare actor_role text; target_user_id uuid; normalized_email text := lower(trim(p_email));
allowed_roles text[] := array['school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','bursar','assistant_bursar','secretary','assistant_secretary','class_teacher','subject_teacher','general_teacher','registrar','teacher','catering','sports','staff'];
begin
  if p_role is null or not (p_role = any(allowed_roles)) then raise exception 'Choose a valid school staff role'; end if;
  if normalized_email is null or normalized_email = '' then raise exception 'Enter the staff member email address'; end if;
  if not private.is_super_admin() then
    select sm.role::text into actor_role from public.school_members sm
    where sm.school_id=p_school_id and sm.user_id=(select auth.uid()) and sm.active=true limit 1;
    if actor_role is null or actor_role not in ('school_director','headteacher') then
      raise exception 'Only the School Director or Headteacher can appoint school staff';
    end if;
    if p_role='school_director' then raise exception 'Only Grobaltech Super Administrator can appoint a School Director'; end if;
    if actor_role='headteacher' and p_role in ('school_director','headteacher') then
      raise exception 'A Headteacher cannot appoint a person at the same or higher leadership level';
    end if;
  end if;
  select u.id into target_user_id from auth.users u where lower(u.email)=normalized_email limit 1;
  if target_user_id is null then raise exception 'No account exists for this email yet. Invite the person using the secure staff invitation workflow.'; end if;
  if target_user_id=(select auth.uid()) then raise exception 'You cannot change your own school role here'; end if;
  insert into public.school_members(school_id,user_id,role,active) values(p_school_id,target_user_id,p_role::public.member_role,true)
  on conflict(school_id,user_id) do update set role=excluded.role,active=true;
  return target_user_id;
end;
$function$;