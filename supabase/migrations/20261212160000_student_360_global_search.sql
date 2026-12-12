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
        lower(p.first_name) like lower(q.q) || '%'
        or lower(p.last_name) like lower(q.q) || '%'
        or (p.other_names is not null and lower(p.other_names) like lower(q.q) || '%')
        or lower(concat_ws(' ', p.first_name, p.other_names, p.last_name)) like lower(q.q) || '%'
        or (s.admission_no is not null and lower(s.admission_no) like lower(q.q) || '%')
        or (s.learner_id is not null and lower(s.learner_id) like lower(q.q) || '%')
        or (p.phone is not null and lower(p.phone) like lower(q.q) || '%')
        or (p.email is not null and lower(p.email) like lower(q.q) || '%')
        or exists (
          select 1
          from public.student_guardians sg_search
          join public.guardians g_search
            on g_search.id = sg_search.guardian_id and g_search.school_id = sg_search.school_id
          join public.persons gp_search
            on gp_search.id = g_search.person_id and gp_search.school_id = g_search.school_id
          where sg_search.school_id = s.school_id
            and sg_search.student_id = s.id
            and gp_search.deleted_at is null
            and (
              lower(concat_ws(' ', gp_search.first_name, gp_search.other_names, gp_search.last_name)) like lower(q.q) || '%'
              or (gp_search.phone is not null and lower(gp_search.phone) like lower(q.q) || '%')
              or (gp_search.email is not null and lower(gp_search.email) like lower(q.q) || '%')
            )
        )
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
  on public.persons(school_id, lower(first_name) text_pattern_ops);
create index if not exists persons_school_last_name_idx
  on public.persons(school_id, lower(last_name) text_pattern_ops);
create index if not exists persons_school_other_names_idx
  on public.persons(school_id, lower(other_names) text_pattern_ops);
create index if not exists persons_school_phone_idx
  on public.persons(school_id, lower(phone) text_pattern_ops);
create index if not exists persons_school_email_idx
  on public.persons(school_id, lower(email) text_pattern_ops);
create index if not exists students_school_admission_no_lower_idx
  on public.students(school_id, lower(admission_no) text_pattern_ops);
create index if not exists students_school_learner_id_lower_idx
  on public.students(school_id, lower(learner_id) text_pattern_ops);

-- Learner profile sections use narrow tenant + student + academic scope filters.
create index if not exists student360_enrolments_student_year_class_stream_idx
  on public.school_student_enrolments(school_id, student_id, academic_year_id, class_id, stream_id);
create index if not exists student360_attendance_student_date_idx
  on public.student_attendance_records(school_id, student_id, attendance_date desc);
create index if not exists student360_marks_student_assessment_idx
  on public.school_assessment_marks(school_id, student_id, assessment_id);
create index if not exists student360_reports_student_year_class_stream_idx
  on public.school_term_reports(school_id, student_id, academic_year_id, class_id, stream_id);
create index if not exists student360_fee_assessments_student_year_idx
  on public.school_fee_assessments(school_id, student_id, academic_year_id);
create index if not exists student360_fee_payments_student_paid_date_idx
  on public.school_fee_payments(school_id, student_id, paid_on desc);
create index if not exists student360_promotions_student_year_idx
  on public.school_learner_promotion_decisions(school_id, student_id, from_academic_year_id);
create index if not exists student360_admissions_student_person_idx
  on public.school_admission_applications(school_id, student_id, person_id);
create index if not exists student360_competencies_student_date_idx
  on public.student_competency_observations(school_id, student_id, observed_on desc);
create index if not exists student360_prefects_student_year_class_idx
  on public.school_prefect_appointments(school_id, student_id, academic_year_id, class_id);
create index if not exists student360_boarding_student_start_idx
  on public.school_boarding_allocations(school_id, student_id, allocated_from desc);
create index if not exists student360_library_loans_student_date_idx
  on public.school_library_loans(school_id, student_id, issued_at desc);
create index if not exists student360_transport_student_year_idx
  on public.school_transport_learner_allocations(school_id, student_id, academic_year_id);
