create or replace function public.verify_school_report(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select jsonb_build_object(
    'verified', true,
    'school', sc.name,
    'report_number', r.report_number,
    'learner', concat_ws(' ',p.first_name,p.other_names,p.last_name),
    'class', cl.name,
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
