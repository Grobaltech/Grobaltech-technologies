create or replace function public.link_school_portal_account(p_school_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text;
  v_confirmed_at timestamptz;
  v_guardians integer := 0;
  v_students integer := 0;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to link a school portal account';
  end if;

  select lower(u.email), u.email_confirmed_at
    into v_email, v_confirmed_at
  from auth.users u
  where u.id = v_user_id;

  if v_email is null or v_confirmed_at is null then
    raise exception 'Please verify your email address before linking a school portal account';
  end if;

  update public.guardians g
  set auth_user_id = v_user_id
  from public.persons p
  where p.id = g.person_id
    and g.school_id = p_school_id
    and lower(p.email) = v_email
    and (g.auth_user_id is null or g.auth_user_id = v_user_id);
  get diagnostics v_guardians = row_count;

  update public.students s
  set auth_user_id = v_user_id
  from public.persons p
  where p.id = s.person_id
    and s.school_id = p_school_id
    and lower(p.email) = v_email
    and (s.auth_user_id is null or s.auth_user_id = v_user_id);
  get diagnostics v_students = row_count;

  if v_guardians > 0 then return 'guardian'; end if;
  if v_students > 0 then return 'student'; end if;
  return 'unlinked';
end;
$$;
grant execute on function public.link_school_portal_account(uuid) to authenticated;