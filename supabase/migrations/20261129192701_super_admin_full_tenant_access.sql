-- Only an active Super Administrator receives unrestricted cross-school access.
create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins pa
    where pa.user_id = (select auth.uid())
      and pa.active = true
      and pa.role::text = 'super_admin'
  )
$$;

revoke all on function private.is_super_admin() from public, anon;
grant execute on function private.is_super_admin() to authenticated;

drop policy if exists "super administrators manage platform admins" on public.platform_admins;
create policy "super administrators manage platform admins"
  on public.platform_admins for all to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

do $$
declare t text;
begin
  foreach t in array array[
    'schools','school_applications','school_domains','school_members',
    'school_levels','academic_years','terms','classes','streams','persons',
    'students','guardians','student_guardians','enrollments','completions',
    'school_branding','school_website_pages','school_website_settings'
  ] loop
    execute format('drop policy if exists "super administrator full access" on public.%I', t);
    execute format(
      'create policy "super administrator full access" on public.%I for all to authenticated using (private.is_super_admin()) with check (private.is_super_admin())',
      t
    );
  end loop;
end
$$;
