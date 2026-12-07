drop policy if exists grobaltech_experience_public_anon_select on public.grobaltech_profile_experience;
create policy grobaltech_experience_public_anon_select on public.grobaltech_profile_experience for select to anon
using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = grobaltech_profile_experience.user_id and p.profile_visibility = 'public' and p.public_slug is not null));
drop policy if exists grobaltech_education_public_anon_select on public.grobaltech_profile_education;
create policy grobaltech_education_public_anon_select on public.grobaltech_profile_education for select to anon
using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = grobaltech_profile_education.user_id and p.profile_visibility = 'public' and p.public_slug is not null));
drop policy if exists grobaltech_skills_public_anon_select on public.grobaltech_profile_skills;
create policy grobaltech_skills_public_anon_select on public.grobaltech_profile_skills for select to anon
using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = grobaltech_profile_skills.user_id and p.profile_visibility = 'public' and p.public_slug is not null));
drop policy if exists grobaltech_links_public_anon_select on public.grobaltech_profile_links;
create policy grobaltech_links_public_anon_select on public.grobaltech_profile_links for select to anon
using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = grobaltech_profile_links.user_id and p.profile_visibility = 'public' and p.public_slug is not null));