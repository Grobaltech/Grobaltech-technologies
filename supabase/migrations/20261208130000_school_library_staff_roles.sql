-- Add dedicated library staff memberships and allow the existing school appointment workflow to assign them.
alter type public.member_role add value if not exists 'librarian';
alter type public.member_role add value if not exists 'assistant_librarian';

create or replace function public.platform_assign_school_role(
  p_school_id uuid,
  p_email text,
  p_role text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_role text;
  target_user_id uuid;
  normalized_email text := lower(trim(p_email));
  allowed_roles text[] := array[
    'school_director','headteacher','deputy_headteacher',
    'director_of_studies','assistant_director_of_studies',
    'bursar','assistant_bursar','secretary','assistant_secretary',
    'class_teacher','subject_teacher','general_teacher',
    'registrar','teacher','catering','sports','staff',
    'librarian','assistant_librarian'
  ];
begin
  if p_role is null or not (p_role = any(allowed_roles)) then
    raise exception 'Choose a valid school staff role';
  end if;
  if normalized_email is null or normalized_email = '' then
    raise exception 'Enter the staff member email address';
  end if;

  if not private.is_super_admin() then
    select sm.role::text into actor_role
    from public.school_members sm
    where sm.school_id = p_school_id
      and sm.user_id = (select auth.uid())
      and sm.active = true
    limit 1;

    if actor_role is null or actor_role not in ('school_director','headteacher') then
      raise exception 'Only the School Director or Headteacher can appoint school staff';
    end if;
    if p_role = 'school_director' then
      raise exception 'Only Grobaltech Super Administrator can appoint a School Director';
    end if;
    if actor_role = 'headteacher' and p_role in ('school_director','headteacher') then
      raise exception 'A Headteacher cannot appoint a person at the same or higher leadership level';
    end if;
  end if;

  select u.id into target_user_id
  from auth.users u
  where lower(u.email) = normalized_email
  limit 1;

  if target_user_id is null then
    raise exception 'No account exists for this email yet. Invite the person using the secure staff invitation workflow.';
  end if;
  if target_user_id = (select auth.uid()) then
    raise exception 'You cannot change your own school role here';
  end if;

  insert into public.school_members(school_id,user_id,role,active)
  values(p_school_id,target_user_id,p_role::public.member_role,true)
  on conflict(school_id,user_id)
  do update set role=excluded.role,active=true;

  return target_user_id;
end;
$$;
