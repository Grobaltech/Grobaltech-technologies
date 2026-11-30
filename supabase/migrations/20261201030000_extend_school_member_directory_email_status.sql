drop function if exists public.platform_list_school_members(uuid);
create function public.platform_list_school_members(p_school_id uuid)
returns table(
  user_id uuid,
  email text,
  full_name text,
  role text,
  active boolean,
  created_at timestamptz,
  email_confirmed_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare current_role text;
begin
  if not private.is_super_admin() then
    select sm.role::text into current_role
    from public.school_members sm
    where sm.school_id = p_school_id
      and sm.user_id = (select auth.uid())
      and sm.active = true
    limit 1;

    if coalesce(current_role, '') not in ('owner','school_director','admin','headteacher') then
      raise exception 'You do not have permission to manage this school directory';
    end if;
  end if;

  return query
  select sm.user_id, u.email::text,
    coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', '')::text,
    sm.role::text, sm.active, sm.created_at, u.email_confirmed_at
  from public.school_members sm
  join auth.users u on u.id = sm.user_id
  where sm.school_id = p_school_id
  order by sm.active desc, sm.created_at asc;
end;
$function$;

revoke all on function public.platform_list_school_members(uuid) from public;
grant execute on function public.platform_list_school_members(uuid) to authenticated;
