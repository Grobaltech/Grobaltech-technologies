-- Public school leadership directory.
-- Personal profiles and learner prefect identities are opt-in only.
alter table public.school_staff_appointments
  add column if not exists public_visible boolean not null default false;

alter table public.school_prefect_appointments
  add column if not exists public_visible boolean not null default false;

create or replace view public.school_public_leadership
with (security_barrier = true)
as
select
  a.school_id,
  'staff'::text as profile_type,
  a.id as appointment_id,
  a.job_title as title,
  p.display_name as display_name,
  p.professional_title as professional_title,
  p.biography as biography,
  p.avatar_url as avatar_url
from public.school_staff_appointments a
join public.grobaltech_public_profiles p on p.user_id = a.staff_user_id
where a.public_visible is true
  and a.status = 'active'
  and (a.end_date is null or a.end_date >= current_date)
  and nullif(trim(p.display_name), '') is not null

union all

select
  a.school_id,
  'prefect'::text as profile_type,
  a.id as appointment_id,
  a.title as title,
  concat_ws(' ', p.first_name, p.other_names, p.last_name) as display_name,
  null::text as professional_title,
  null::text as biography,
  null::text as avatar_url
from public.school_prefect_appointments a
join public.students s on s.id = a.student_id and s.school_id = a.school_id
join public.persons p on p.id = s.person_id and p.school_id = a.school_id
where a.public_visible is true
  and a.active is true
  and nullif(trim(p.first_name), '') is not null;

grant select on public.school_public_leadership to anon, authenticated;
