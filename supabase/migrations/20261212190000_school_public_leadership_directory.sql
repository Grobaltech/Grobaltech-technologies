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


-- Public class pages expose only approved leadership profiles.
-- The class and academic-year scope is explicit; no learner register is exposed.
create or replace view public.school_public_class_pages
with (security_barrier = true)
as
select
  c.school_id,
  ay.id as academic_year_id,
  ay.name as academic_year,
  c.id as class_id,
  c.name as class_name,
  c.level_code,
  teacher.display_name as teacher_name,
  teacher.job_title as teacher_title,
  teacher.avatar_url as teacher_photo,
  teacher.biography as teacher_biography,
  monitor.display_name as monitor_name,
  monitor.title as monitor_title,
  monitor.avatar_url as monitor_photo
from public.classes c
join public.academic_years ay
  on ay.school_id = c.school_id
left join lateral (
  select
    p.display_name,
    a.job_title,
    p.avatar_url,
    p.biography
  from public.school_teacher_assignments ta
  join public.school_staff_appointments a
    on a.school_id = ta.school_id
   and a.staff_user_id = ta.teacher_user_id
   and a.public_visible is true
  join public.grobaltech_public_profiles p
    on p.user_id = ta.teacher_user_id
  where ta.school_id = c.school_id
    and ta.class_id = c.id
    and ta.academic_year_id = ay.id
    and ta.is_class_teacher is true
    and nullif(trim(p.display_name), '') is not null
  order by ta.created_at desc
  limit 1
) teacher on true
left join lateral (
  select
    concat_ws(' ', p.first_name, p.other_names, p.last_name) as display_name,
    a.title,
    coalesce(
      public_profile.avatar_url,
      case when s.passport_photo_path ~* '^https?://' then s.passport_photo_path else null end
    ) as avatar_url
  from public.school_prefect_appointments a
  join public.students s
    on s.id = a.student_id
   and s.school_id = a.school_id
  join public.persons p
    on p.id = s.person_id
   and p.school_id = s.school_id
  left join public.grobaltech_public_profiles public_profile
    on public_profile.user_id = s.auth_user_id
  where a.school_id = c.school_id
    and a.class_id = c.id
    and a.academic_year_id = ay.id
    and a.appointment_type = 'class_monitor'
    and a.public_visible is true
    and nullif(trim(p.first_name), '') is not null
  order by a.appointed_on desc nulls last, a.created_at desc
  limit 1
) monitor on true;

grant select on public.school_public_class_pages to anon, authenticated;
