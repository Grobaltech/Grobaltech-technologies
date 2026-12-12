-- Student 360: tenant-scoped, paginated global learner search.
-- Search covers current and former learners without loading the whole school register.
drop function if exists public.student360_search_students(uuid, text, integer, integer);

create function public.student360_search_students(
  p_school_id uuid,
  p_query text,
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  person_id uuid,
  admission_no text,
  learner_id text,
  status text,
  boarding boolean,
  passport_photo_path text,
  first_name text,
  last_name text,
  other_names text,
  date_of_birth date,
  sex text,
  phone text,
  email text,
  guardian_name text,
  guardian_phone text,
  guardian_email text,
  latest_academic_year text,
  latest_class text,
  latest_stream text,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with search_input as (
    select trim(coalesce(p_query, '')) as q
  ),
  matches as (
    select
      s.id,
      s.person_id,
      s.admission_no,
      s.learner_id,
      s.status::text as status,
      s.boarding,
      s.passport_photo_path,
      p.first_name,
      p.last_name,
      p.other_names,
      p.date_of_birth,
      p.sex,
      p.phone,
      p.email,
      guardian.guardian_name,
      guardian.guardian_phone,
      guardian.guardian_email,
      latest.year_name as latest_academic_year,
      latest.class_name as latest_class,
      latest.stream_name as latest_stream
    from public.students s
    join public.persons p
      on p.id = s.person_id and p.school_id = s.school_id
    cross join search_input q
    left join lateral (
      select ay.name as year_name, c.name as class_name, st.name as stream_name
      from public.school_student_enrolments e
      join public.academic_years ay
        on ay.id = e.academic_year_id and ay.school_id = e.school_id
      join public.classes c
        on c.id = e.class_id and c.school_id = e.school_id
      left join public.streams st
        on st.id = e.stream_id and st.school_id = e.school_id
      where e.school_id = s.school_id and e.student_id = s.id
      order by ay.starts_on desc, e.enrolled_on desc, e.created_at desc
      limit 1
    ) latest on true
    left join lateral (
      select
        concat_ws(' ', gp.first_name, gp.other_names, gp.last_name) as guardian_name,
        gp.phone as guardian_phone,
        gp.email as guardian_email
      from public.student_guardians sg
      join public.guardians g
        on g.id = sg.guardian_id and g.school_id = sg.school_id
      join public.persons gp
        on gp.id = g.person_id and gp.school_id = g.school_id
      where sg.school_id = s.school_id and sg.student_id = s.id
      order by sg.primary_sms desc, sg.pays_fees desc, gp.last_name, gp.first_name
      limit 1
    ) guardian on true
    where s.school_id = p_school_id
      and p.deleted_at is null
      and q.q <> ''
      and (
        p.first_name ilike q.q || '%'
        or p.last_name ilike q.q || '%'
        or coalesce(p.other_names, '') ilike q.q || '%'
        or concat_ws(' ', p.first_name, p.other_names, p.last_name) ilike q.q || '%'
        or coalesce(s.admission_no, '') ilike q.q || '%'
        or coalesce(s.learner_id, '') ilike q.q || '%'
        or coalesce(p.phone, '') ilike q.q || '%'
        or coalesce(p.email, '') ilike q.q || '%'
        or coalesce(guardian.guardian_name, '') ilike q.q || '%'
        or coalesce(guardian.guardian_phone, '') ilike q.q || '%'
        or coalesce(guardian.guardian_email, '') ilike q.q || '%'
        or coalesce(guardian.guardian_name, '') ilike q.q || '%'
        or coalesce(guardian.guardian_phone, '') ilike q.q || '%'
        or coalesce(guardian.guardian_email, '') ilike q.q || '%'
      )
  )
  select
    m.*,
    count(*) over() as total_count
  from matches m
  order by m.last_name, m.first_name, m.other_names, m.admission_no
  limit least(greatest(coalesce(p_limit, 25), 1), 50)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

comment on function public.student360_search_students(uuid, text, integer, integer)
  is 'Paginated school-scoped Student 360 search. Returns current and former learner identity plus latest known placement; profile history is loaded separately.';

revoke all on function public.student360_search_students(uuid, text, integer, integer) from public, anon;
grant execute on function public.student360_search_students(uuid, text, integer, integer) to authenticated;

create index if not exists students_school_status_idx
  on public.students(school_id, status, id);
create index if not exists persons_school_first_name_idx
  on public.persons(school_id, lower(first_name));
create index if not exists persons_school_last_name_idx
  on public.persons(school_id, lower(last_name));
create index if not exists students_school_admission_no_lower_idx
  on public.students(school_id, lower(admission_no));
create index if not exists students_school_learner_id_lower_idx
  on public.students(school_id, lower(learner_id));
