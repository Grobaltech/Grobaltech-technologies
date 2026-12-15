create or replace function public.platform_list_all_users(p_search text default null)
returns table (
  user_id uuid,
  email text,
  display_name text,
  phone text,
  created_at timestamptz,
  email_confirmed_at timestamptz,
  last_sign_in_at timestamptz,
  platforms text[],
  memberships jsonb
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    u.id as user_id,
    u.email::text,
    coalesce(
      nullif(trim(p.display_name), ''),
      nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Grobaltech User'
    ) as display_name,
    p.phone,
    u.created_at,
    u.email_confirmed_at,
    u.last_sign_in_at,
    coalesce((
      select array_agg(distinct m.platform order by m.platform)
      from (
        select 'School Management'::text as platform from public.school_members sm where sm.user_id = u.id
        union all
        select 'Money Lending'::text from public.lending_members lm where lm.user_id = u.id
        union all
        select 'Hospital EMR'::text from public.hospital_memberships hm where hm.user_id = u.id
        union all
        select 'Social Publisher'::text from public.social_workspace_members swm where swm.user_id = u.id
        union all
        select 'Money Lending Borrower'::text from public.lending_borrowers lb where lb.user_id = u.id
        union all
        select 'Feature Applications'::text from public.grobaltech_applications ga where ga.user_id = u.id
        union all
        select 'Platform Administration'::text from public.platform_admins pa where pa.user_id = u.id and pa.active
        union all
        select 'Platform Staff'::text from public.platform_staff ps where ps.user_id = u.id and ps.active
      ) m
    ), array[]::text[]) as platforms,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'platform', m.platform,
          'organisation', m.organisation,
          'role', m.role,
          'active', m.active
        )
        order by m.platform, m.organisation, m.role
      )
      from (
        select 'School Management'::text as platform, s.name::text as organisation, sm.role::text as role, sm.active
        from public.school_members sm
        join public.schools s on s.id = sm.school_id
        where sm.user_id = u.id
        union all
        select 'Money Lending', li.name::text, lm.role::text, lm.active
        from public.lending_members lm
        join public.lending_institutions li on li.id = lm.institution_id
        where lm.user_id = u.id
        union all
        select 'Hospital EMR', h.name::text, hm.role::text, hm.active
        from public.hospital_memberships hm
        join public.hospitals h on h.id = hm.hospital_id
        where hm.user_id = u.id
        union all
        select 'Social Publisher', sw.name::text, swm.role::text, swm.active
        from public.social_workspace_members swm
        join public.social_workspaces sw on sw.id = swm.workspace_id
        where swm.user_id = u.id
        union all
        select 'Money Lending', li.name::text, 'Borrower'::text, true
        from public.lending_borrowers lb
        join public.lending_institutions li on li.id = lb.institution_id
        where lb.user_id = u.id
        union all
        select 'Feature Application', coalesce(ga.application_name, ga.feature_key)::text, 'Applicant'::text,
          lower(coalesce(ga.status::text, 'pending')) not in ('rejected','declined','cancelled')
        from public.grobaltech_applications ga
        where ga.user_id = u.id
        union all
        select 'Platform Administration', 'Grobaltech'::text, pa.role::text, pa.active
        from public.platform_admins pa
        where pa.user_id = u.id
        union all
        select 'Platform Staff', 'Grobaltech'::text, ps.role::text, ps.active
        from public.platform_staff ps
        where ps.user_id = u.id
      ) m
    ), '[]'::jsonb) as memberships
  from auth.users u
  left join public.grobaltech_user_profiles p on p.user_id = u.id
  where private.is_super_admin()
    and (
      nullif(trim(coalesce(p_search, '')), '') is null
      or coalesce(u.email, '') ilike '%' || trim(p_search) || '%'
      or coalesce(p.display_name, '') ilike '%' || trim(p_search) || '%'
      or coalesce(u.raw_user_meta_data ->> 'full_name', '') ilike '%' || trim(p_search) || '%'
      or coalesce(p.phone, '') ilike '%' || trim(p_search) || '%'
    )
  order by u.created_at desc;
$function$;

revoke all on function public.platform_list_all_users(text) from public;
revoke all on function public.platform_list_all_users(text) from anon;
grant execute on function public.platform_list_all_users(text) to authenticated;
