-- School category selection and automatic curriculum provisioning on approval.
alter table public.schools
  add column if not exists school_category text not null default 'nursery_primary';
alter table public.school_applications
  add column if not exists school_category text not null default 'nursery_primary';

alter table public.schools drop constraint if exists schools_school_category_check;
alter table public.schools add constraint schools_school_category_check
  check (school_category in ('nursery_primary','secondary','combined'));
alter table public.school_applications drop constraint if exists school_applications_school_category_check;
alter table public.school_applications add constraint school_applications_school_category_check
  check (school_category in ('nursery_primary','secondary','combined'));

update public.schools
set school_category = case
  when lower(name) like '%high-school%' or lower(name) like '%secondary%' then 'secondary'
  else school_category
end
where deleted_at is null;

-- Directors can manage their own academic configuration.
create or replace function public.configure_school_academics(p_school_id uuid,p_cycles text[],p_subject_codes text[] default '{}')
returns jsonb language plpgsql security definer set search_path=''
as $$
declare actor uuid := (select auth.uid()); c text; lv record; made integer:=0;
begin
 if actor is null or not (
   private.has_school_role(p_school_id,array['owner','admin','school_director']::public.member_role[])
   or exists(select 1 from public.platform_admins pa where pa.user_id=actor and pa.active=true)
 ) then raise exception 'Not authorised to configure this school''s academics' using errcode='42501'; end if;
 if coalesce(cardinality(p_cycles),0)=0 then raise exception 'Select at least one education section' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_cycles) requested(cycle_code) where requested.cycle_code not in ('nursery','primary','o_level','a_level')) then raise exception 'Unsupported education cycle' using errcode='22023'; end if;
 foreach c in array p_cycles loop
  insert into public.school_levels(school_id,level_code) select p_school_id,l.code from public.levels l where l.cycle_code=c on conflict do nothing;
  for lv in select code,name from public.levels where cycle_code=c order by ordinal loop
   insert into public.classes(school_id,level_code,name) values(p_school_id,lv.code,lv.name) on conflict(school_id,level_code,name) do nothing;
   if found then made:=made+1; end if;
  end loop;
 end loop;
 insert into public.school_curriculum_frameworks(school_id,framework_id)
 select p_school_id,f.id from public.curriculum_frameworks f
 where (f.code='ug-ecce' and 'nursery'=any(p_cycles)) or (f.code='ug-primary' and 'primary'=any(p_cycles))
    or (f.code='ug-secondary' and ('o_level'=any(p_cycles) or 'a_level'=any(p_cycles)))
 on conflict do nothing;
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
end $$;

create or replace function public.save_school_subject_combination(
 p_school_id uuid,p_code text,p_name text,p_principal_codes text[],p_subsidiary_codes text[] default '{}'
) returns uuid language plpgsql security definer set search_path=''
as $$
declare actor uuid := (select auth.uid()); v_combination_id uuid;
begin
 if actor is null or not (
  private.has_school_role(p_school_id,array['owner','admin','school_director']::public.member_role[])
  or exists(select 1 from public.platform_admins pa where pa.user_id=actor and pa.active=true)
 ) then raise exception 'Not authorised to manage this school''s combinations' using errcode='42501'; end if;
 if coalesce(cardinality(p_principal_codes),0)<>3 then raise exception 'An A-Level combination must contain exactly three principal subjects' using errcode='22023'; end if;
 if nullif(trim(p_code),'') is null or nullif(trim(p_name),'') is null then raise exception 'Combination code and name are required' using errcode='22023'; end if;
 if cardinality(p_principal_codes || coalesce(p_subsidiary_codes,'{}')) <>
  (select count(distinct code) from unnest(p_principal_codes || coalesce(p_subsidiary_codes,'{}')) requested(code)) then
  raise exception 'A subject can only appear once in a combination' using errcode='22023';
 end if;
 if exists(select 1 from unnest(p_principal_codes || coalesce(p_subsidiary_codes,'{}')) requested(code)
  where not exists(select 1 from public.school_subject_offerings so join public.curriculum_subjects s on s.id=so.subject_id
   where so.school_id=p_school_id and so.cycle_code='a_level' and so.enabled and s.code=requested.code)) then
  raise exception 'Every combination subject must be enabled in this school''s A-Level subject offerings' using errcode='22023';
 end if;
 insert into public.school_subject_combinations(school_id,code,name,active)
 values(p_school_id,upper(trim(p_code)),trim(p_name),true)
 on conflict(school_id,code) do update set name=excluded.name,active=true returning id into v_combination_id;
 delete from public.school_subject_combination_items items where items.school_id=p_school_id and items.combination_id=v_combination_id;
 insert into public.school_subject_combination_items(school_id,combination_id,subject_id,subject_role)
 select p_school_id,v_combination_id,s.id,'principal' from unnest(p_principal_codes) requested(code) join public.curriculum_subjects s on s.code=requested.code;
 insert into public.school_subject_combination_items(school_id,combination_id,subject_id,subject_role)
 select p_school_id,v_combination_id,s.id,'subsidiary' from unnest(array['GP']::text[] || coalesce(p_subsidiary_codes,'{}')) requested(code) join public.curriculum_subjects s on s.code=requested.code;
 return v_combination_id;
end $$;

-- Apply tenant-scoped curriculum policies to School Directors as well as owners/admins.
drop policy if exists "school admins manage curriculum selection" on public.school_curriculum_frameworks;
drop policy if exists "school admins manage curriculum selection" on public.school_subject_offerings;
drop policy if exists "school admins manage curriculum selection" on public.school_learning_area_offerings;
create policy "school admins manage curriculum selection" on public.school_curriculum_frameworks for all to authenticated
 using(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin())
 with check(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin());
create policy "school admins manage curriculum selection" on public.school_subject_offerings for all to authenticated
 using(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin())
 with check(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin());
create policy "school admins manage curriculum selection" on public.school_learning_area_offerings for all to authenticated
 using(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin())
 with check(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin());

drop policy if exists "school admins manage academic settings" on public.school_academic_settings;
drop policy if exists "school admins manage academic settings" on public.school_subject_combinations;
drop policy if exists "school admins manage academic settings" on public.school_subject_combination_items;
create policy "school admins manage academic settings" on public.school_academic_settings for all to authenticated
 using(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin())
 with check(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin());
create policy "school admins manage academic settings" on public.school_subject_combinations for all to authenticated
 using(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin())
 with check(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin());
create policy "school admins manage academic settings" on public.school_subject_combination_items for all to authenticated
 using(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin())
 with check(private.has_school_role(school_id,array['owner','admin','school_director']::public.member_role[]) or private.is_platform_admin());

drop policy if exists "teachers record competency observations" on public.student_competency_observations;
create policy "teachers record competency observations" on public.student_competency_observations for insert to authenticated
 with check(private.has_school_role(school_id,array['owner','admin','school_director','teacher','registrar']::public.member_role[]));

revoke all on function public.configure_school_academics(uuid,text[],text[]) from public,anon;
grant execute on function public.configure_school_academics(uuid,text[],text[]) to authenticated;
revoke all on function public.save_school_subject_combination(uuid,text,text,text[],text[]) from public,anon;
grant execute on function public.save_school_subject_combination(uuid,text,text,text[],text[]) to authenticated;

-- Approval provisions the matching academic levels, curriculum framework and initial core subject.
create or replace function private.approve_school_application(p_application_id uuid)
returns uuid language plpgsql security definer set search_path=''
as $$
declare app public.school_applications%rowtype; new_school_id uuid; initial_cycles text[]; initial_subjects text[];
begin
 if not private.is_platform_admin() then raise exception 'Only Grobaltech platform administrators can approve school applications'; end if;
 select * into app from public.school_applications where id=p_application_id for update;
 if not found then raise exception 'Application not found'; end if;
 if app.status<>'pending' then raise exception 'Only pending applications can be approved'; end if;
 initial_cycles:=case app.school_category
  when 'secondary' then array['o_level','a_level']::text[]
  when 'combined' then array['nursery','primary','o_level','a_level']::text[]
  else array['nursery','primary']::text[] end;
 initial_subjects:=case when app.school_category in ('secondary','combined') then array['CRE']::text[] else array[]::text[] end;
 insert into public.schools(name,slug,country,district,address,contact_phone,contact_email,status,school_category)
 values(app.school_name,app.school_slug,app.country,app.district,app.address,app.contact_phone,app.contact_email,'pending_setup',app.school_category)
 returning id into new_school_id;
 insert into public.school_members(school_id,user_id,role,active) values(new_school_id,app.applicant_user_id,'school_director',true);
 if app.domain_type='subdomain' then
  insert into public.school_domains(school_id,domain_type,subdomain_label,status) values(new_school_id,'subdomain',app.desired_subdomain,'pending_configuration');
 else
  insert into public.school_domains(school_id,domain_type,hostname,status) values(new_school_id,'custom',lower(app.custom_domain),'awaiting_dns');
 end if;
 update public.school_applications set status='approved',reviewed_by=(select auth.uid()),reviewed_at=now(),school_id=new_school_id where id=p_application_id;
 perform public.configure_school_academics(new_school_id,initial_cycles,initial_subjects);
 return new_school_id;
end $$;
