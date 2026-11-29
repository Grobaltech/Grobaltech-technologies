-- Central school staff directory and safe role assignment for platform and school leaders.
create or replace function public.platform_list_school_members(p_school_id uuid)
returns table (user_id uuid,email text,full_name text,role text,active boolean,created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare current_role text;
begin
  if not private.is_super_admin() then
    select sm.role::text into current_role from public.school_members sm
    where sm.school_id=p_school_id and sm.user_id=(select auth.uid()) and sm.active=true limit 1;
    if current_role not in ('owner','school_director','admin','headteacher') then
      raise exception 'You do not have permission to manage this school directory';
    end if;
  end if;
  return query select sm.user_id,u.email::text,
    coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name','')::text,
    sm.role::text,sm.active,sm.created_at
  from public.school_members sm join auth.users u on u.id=sm.user_id
  where sm.school_id=p_school_id order by sm.active desc,sm.created_at asc;
end;
$$;

create or replace function public.platform_assign_school_role(p_school_id uuid,p_email text,p_role text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare actor_role text; target_user_id uuid; normalized_email text:=lower(trim(p_email));
allowed_roles text[]:=array['school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','bursar','assistant_bursar','secretary','assistant_secretary','class_teacher','subject_teacher','general_teacher','registrar','teacher','catering','sports','staff'];
begin
  if p_role is null or not (p_role=any(allowed_roles)) then raise exception 'Choose a valid school staff role'; end if;
  if normalized_email is null or normalized_email='' then raise exception 'Enter the staff member email address'; end if;
  if not private.is_super_admin() then
    select sm.role::text into actor_role from public.school_members sm
    where sm.school_id=p_school_id and sm.user_id=(select auth.uid()) and sm.active=true limit 1;
    if actor_role is null or actor_role not in ('owner','school_director','admin','headteacher') then
      raise exception 'Only the School Director or Headteacher can manage staff';
    end if;
    if p_role='school_director' then raise exception 'Only Grobaltech Super Administrator can appoint a School Director'; end if;
    if actor_role in ('admin','headteacher') and p_role=any(array['owner','admin','headteacher','deputy_headteacher']) then
      raise exception 'Only the School Director or Grobaltech Super Administrator can assign senior leadership roles';
    end if;
    if actor_role in ('owner','school_director') and p_role=any(array['owner','admin']) then
      raise exception 'Use the designated School Director and Headteacher titles';
    end if;
  end if;
  select u.id into target_user_id from auth.users u where lower(u.email)=normalized_email limit 1;
  if target_user_id is null then raise exception 'No account exists for this email yet. Invite the person using the secure staff invitation workflow.'; end if;
  if target_user_id=(select auth.uid()) then raise exception 'You cannot change your own school role here'; end if;
  insert into public.school_members(school_id,user_id,role,active) values(p_school_id,target_user_id,p_role::public.member_role,true)
  on conflict(school_id,user_id) do update set role=excluded.role,active=true;
  return target_user_id;
end;
$$;

create or replace function public.platform_set_school_member_active(p_school_id uuid,p_user_id uuid,p_active boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare actor_role text; target_role text;
begin
  if not private.is_super_admin() then
    select sm.role::text into actor_role from public.school_members sm
    where sm.school_id=p_school_id and sm.user_id=(select auth.uid()) and sm.active=true limit 1;
    if actor_role is null or actor_role not in ('owner','school_director','admin','headteacher') then
      raise exception 'Only the School Director or Headteacher can manage staff';
    end if;
  end if;
  select sm.role::text into target_role from public.school_members sm
  where sm.school_id=p_school_id and sm.user_id=p_user_id for update;
  if target_role is null then raise exception 'Staff membership not found'; end if;
  if p_user_id=(select auth.uid()) then raise exception 'You cannot suspend your own access'; end if;
  if target_role in ('owner','school_director') and not private.is_super_admin() then
    raise exception 'Only Grobaltech Super Administrator can suspend a School Director';
  end if;
  if actor_role in ('admin','headteacher') and target_role in ('owner','school_director','admin','headteacher','deputy_headteacher') then
    raise exception 'You cannot change the access of a senior school leader';
  end if;
  update public.school_members set active=p_active where school_id=p_school_id and user_id=p_user_id;
end;
$$;

revoke all on function public.platform_list_school_members(uuid) from public,anon;
revoke all on function public.platform_assign_school_role(uuid,text,text) from public,anon;
revoke all on function public.platform_set_school_member_active(uuid,uuid,boolean) from public,anon;
grant execute on function public.platform_list_school_members(uuid) to authenticated;
grant execute on function public.platform_assign_school_role(uuid,text,text) to authenticated;
grant execute on function public.platform_set_school_member_active(uuid,uuid,boolean) to authenticated;
