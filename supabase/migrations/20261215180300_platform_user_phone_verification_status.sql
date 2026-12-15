create or replace function private.platform_list_user_verification_status()
returns table (user_id uuid, phone_confirmed_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if (select auth.uid()) is null or not private.is_super_admin() then
    raise exception 'Super administrator access required' using errcode = '42501';
  end if;
  return query select u.id, u.phone_confirmed_at from auth.users u order by u.created_at desc;
end;
$function$;

create or replace function public.platform_list_user_verification_status()
returns table (user_id uuid, phone_confirmed_at timestamptz)
language sql stable security invoker set search_path = ''
as $function$
  select * from private.platform_list_user_verification_status();
$function$;

revoke all on function private.platform_list_user_verification_status() from public;
revoke all on function private.platform_list_user_verification_status() from anon;
grant execute on function private.platform_list_user_verification_status() to authenticated;
revoke all on function public.platform_list_user_verification_status() from public;
revoke all on function public.platform_list_user_verification_status() from anon;
grant execute on function public.platform_list_user_verification_status() to authenticated;
