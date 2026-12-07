-- Complete public professional profile pages and safely expose only public profile sections.
alter table public.grobaltech_user_profiles
  add column if not exists public_slug text;

create unique index if not exists grobaltech_user_profiles_public_slug_uidx
  on public.grobaltech_user_profiles (lower(public_slug))
  where public_slug is not null;

drop view if exists public.grobaltech_public_profiles;
create view public.grobaltech_public_profiles
with (security_barrier = true)
as
select user_id, public_slug, display_name, professional_title, occupation, biography,
       avatar_url, country, district, city, website_url, created_at, updated_at
from public.grobaltech_user_profiles
where profile_visibility = 'public'
  and public_slug is not null;

create or replace view public.grobaltech_public_profile_experience
with (security_barrier = true)
as
select e.id, e.user_id, e.organization_name, e.job_title, e.employment_type,
       e.location, e.description, e.start_date, e.end_date, e.is_current, e.display_order
from public.grobaltech_profile_experience e
join public.grobaltech_user_profiles p on p.user_id = e.user_id
where p.profile_visibility = 'public' and p.public_slug is not null;

create or replace view public.grobaltech_public_profile_education
with (security_barrier = true)
as
select e.id, e.user_id, e.institution_name, e.qualification, e.field_of_study,
       e.location, e.description, e.start_date, e.end_date, e.display_order
from public.grobaltech_profile_education e
join public.grobaltech_user_profiles p on p.user_id = e.user_id
where p.profile_visibility = 'public' and p.public_slug is not null;

create or replace view public.grobaltech_public_profile_skills
with (security_barrier = true)
as
select s.id, s.user_id, s.skill_name, s.proficiency, s.display_order
from public.grobaltech_profile_skills s
join public.grobaltech_user_profiles p on p.user_id = s.user_id
where p.profile_visibility = 'public' and p.public_slug is not null;

create or replace view public.grobaltech_public_profile_links
with (security_barrier = true)
as
select l.id, l.user_id, l.link_type, l.label, l.url, l.display_order
from public.grobaltech_profile_links l
join public.grobaltech_user_profiles p on p.user_id = l.user_id
where p.profile_visibility = 'public' and p.public_slug is not null;

revoke all on public.grobaltech_public_profiles,
  public.grobaltech_public_profile_experience,
  public.grobaltech_public_profile_education,
  public.grobaltech_public_profile_skills,
  public.grobaltech_public_profile_links from public, anon, authenticated;

grant select on public.grobaltech_public_profiles,
  public.grobaltech_public_profile_experience,
  public.grobaltech_public_profile_education,
  public.grobaltech_public_profile_skills,
  public.grobaltech_public_profile_links to anon, authenticated;
