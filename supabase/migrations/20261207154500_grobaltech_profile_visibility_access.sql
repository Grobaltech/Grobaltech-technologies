-- Members-only profiles are visible to authenticated Grobaltech accounts.
drop policy if exists grobaltech_profiles_select on public.grobaltech_user_profiles;
create policy grobaltech_profiles_select on public.grobaltech_user_profiles
for select to authenticated
using (user_id = (select auth.uid()) or profile_visibility in ('grobaltech_members','public'));

-- Public profile view deliberately excludes private contact details.
create or replace view public.grobaltech_public_profiles
with (security_barrier = true)
as
select user_id, display_name, professional_title, occupation, biography,
       avatar_url, country, district, city, website_url, created_at, updated_at
from public.grobaltech_user_profiles
where profile_visibility = 'public';

revoke all on public.grobaltech_public_profiles from public, anon, authenticated;
grant select on public.grobaltech_public_profiles to anon, authenticated;
