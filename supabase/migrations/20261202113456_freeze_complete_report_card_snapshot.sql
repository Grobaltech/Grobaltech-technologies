alter table public.school_term_reports
  add column if not exists learner_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists school_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists attendance_snapshot jsonb not null default '[]'::jsonb,
  add column if not exists competency_snapshot jsonb not null default '[]'::jsonb;

create or replace function private.guard_published_school_term_report()
returns trigger
language plpgsql
set search_path = public, private, pg_temp
as $$
begin
  if old.status = 'published' and (
    new.school_id is distinct from old.school_id or
    new.student_id is distinct from old.student_id or
    new.class_id is distinct from old.class_id or
    new.academic_year_id is distinct from old.academic_year_id or
    new.term_id is distinct from old.term_id or
    new.report_number is distinct from old.report_number or
    new.qr_token is distinct from old.qr_token or
    new.results_snapshot is distinct from old.results_snapshot or
    new.learner_snapshot is distinct from old.learner_snapshot or
    new.school_snapshot is distinct from old.school_snapshot or
    new.attendance_snapshot is distinct from old.attendance_snapshot or
    new.competency_snapshot is distinct from old.competency_snapshot or
    new.overall_percentage is distinct from old.overall_percentage or
    new.overall_grade is distinct from old.overall_grade or
    new.class_teacher_remarks is distinct from old.class_teacher_remarks or
    new.headteacher_remarks is distinct from old.headteacher_remarks or
    new.next_term_starts_on is distinct from old.next_term_starts_on or
    new.next_term_ends_on is distinct from old.next_term_ends_on or
    new.published_by is distinct from old.published_by or
    new.published_at is distinct from old.published_at
  ) then
    raise exception 'Published report cards are immutable. Withdraw and issue a corrected report instead.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.verify_school_report(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select jsonb_build_object(
    'verified', true,
    'school', coalesce(r.school_snapshot->>'name',sc.name),
    'report_number', r.report_number,
    'learner', coalesce(r.learner_snapshot->>'name',concat_ws(' ',p.first_name,p.other_names,p.last_name)),
    'class', coalesce(r.learner_snapshot->>'class_name',cl.name),
    'academic_year', ay.name,
    'term', t.number,
    'overall_percentage', r.overall_percentage,
    'overall_grade', r.overall_grade,
    'published_at', r.published_at
  )
  from public.school_term_reports r
  join public.schools sc on sc.id=r.school_id
  join public.students st on st.id=r.student_id and st.school_id=r.school_id
  join public.persons p on p.id=st.person_id and p.school_id=st.school_id
  join public.classes cl on cl.id=r.class_id and cl.school_id=r.school_id
  join public.academic_years ay on ay.id=r.academic_year_id and ay.school_id=r.school_id
  join public.terms t on t.id=r.term_id and t.school_id=r.school_id
  where r.qr_token=p_token and r.status='published'
  limit 1;
$$;
revoke all on function public.verify_school_report(uuid) from public;
grant execute on function public.verify_school_report(uuid) to anon, authenticated;
