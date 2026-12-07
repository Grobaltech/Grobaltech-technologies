-- Public pages use invoker views and column-limited anonymous grants.
drop view if exists public.grobaltech_public_profile_experience;
drop view if exists public.grobaltech_public_profile_education;
drop view if exists public.grobaltech_public_profile_skills;
drop view if exists public.grobaltech_public_profile_links;
drop view if exists public.grobaltech_public_profiles;

drop policy if exists grobaltech_profiles_public_anon_select on public.grobaltech_user_profiles;
create policy grobaltech_profiles_public_anon_select on public.grobaltech_user_profiles
for select to anon using (profile_visibility = 'public' and public_slug is not null);

grant select (user_id, public_slug, display_name, professional_title, occupation, biography, avatar_url, country, district, city, website_url, created_at, updated_at)
on public.grobaltech_user_profiles to anon;

drop policy if exists grobaltech_experience_public_anon_select on public.grobaltech_profile_experience;
create policy grobaltech_experience_public_anon_select on public.grobaltech_profile_experience
for select to anon using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = user_id and p.profile_visibility = 'public' and p.public_slug is not null));
drop policy if exists grobaltech_education_public_anon_select on public.grobaltech_profile_education;
create policy grobaltech_education_public_anon_select on public.grobaltech_profile_education
for select to anon using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = user_id and p.profile_visibility = 'public' and p.public_slug is not null));
drop policy if exists grobaltech_skills_public_anon_select on public.grobaltech_profile_skills;
create policy grobaltech_skills_public_anon_select on public.grobaltech_profile_skills
for select to anon using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = user_id and p.profile_visibility = 'public' and p.public_slug is not null));
drop policy if exists grobaltech_links_public_anon_select on public.grobaltech_profile_links;
create policy grobaltech_links_public_anon_select on public.grobaltech_profile_links
for select to anon using (exists (select 1 from public.grobaltech_user_profiles p where p.user_id = user_id and p.profile_visibility = 'public' and p.public_slug is not null));

grant select (id,user_id,organization_name,job_title,employment_type,location,description,start_date,end_date,is_current,display_order) on public.grobaltech_profile_experience to anon;
grant select (id,user_id,institution_name,qualification,field_of_study,location,description,start_date,end_date,display_order) on public.grobaltech_profile_education to anon;
grant select (id,user_id,skill_name,proficiency,display_order) on public.grobaltech_profile_skills to anon;
grant select (id,user_id,link_type,label,url,display_order) on public.grobaltech_profile_links to anon;

create view public.grobaltech_public_profiles with (security_invoker = true, security_barrier = true) as
select user_id, public_slug, display_name, professional_title, occupation, biography, avatar_url, country, district, city, website_url, created_at, updated_at
from public.grobaltech_user_profiles where profile_visibility = 'public' and public_slug is not null;
create view public.grobaltech_public_profile_experience with (security_invoker = true, security_barrier = true) as
select e.id,e.user_id,e.organization_name,e.job_title,e.employment_type,e.location,e.description,e.start_date,e.end_date,e.is_current,e.display_order
from public.grobaltech_profile_experience e join public.grobaltech_user_profiles p on p.user_id=e.user_id where p.profile_visibility='public' and p.public_slug is not null;
create view public.grobaltech_public_profile_education with (security_invoker = true, security_barrier = true) as
select e.id,e.user_id,e.institution_name,e.qualification,e.field_of_study,e.location,e.description,e.start_date,e.end_date,e.display_order
from public.grobaltech_profile_education e join public.grobaltech_user_profiles p on p.user_id=e.user_id where p.profile_visibility='public' and p.public_slug is not null;
create view public.grobaltech_public_profile_skills with (security_invoker = true, security_barrier = true) as
select s.id,s.user_id,s.skill_name,s.proficiency,s.display_order from public.grobaltech_profile_skills s join public.grobaltech_user_profiles p on p.user_id=s.user_id where p.profile_visibility='public' and p.public_slug is not null;
create view public.grobaltech_public_profile_links with (security_invoker = true, security_barrier = true) as
select l.id,l.user_id,l.link_type,l.label,l.url,l.display_order from public.grobaltech_profile_links l join public.grobaltech_user_profiles p on p.user_id=l.user_id where p.profile_visibility='public' and p.public_slug is not null;

revoke all on public.grobaltech_public_profiles,public.grobaltech_public_profile_experience,public.grobaltech_public_profile_education,public.grobaltech_public_profile_skills,public.grobaltech_public_profile_links from public,anon,authenticated;
grant select on public.grobaltech_public_profiles,public.grobaltech_public_profile_experience,public.grobaltech_public_profile_education,public.grobaltech_public_profile_skills,public.grobaltech_public_profile_links to anon,authenticated;