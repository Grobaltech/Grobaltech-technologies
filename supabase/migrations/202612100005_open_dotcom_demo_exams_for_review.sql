-- Keep Dotcom's generated 2026 beginning/midterm demo exams editable
-- so staff can exercise the teacher -> DOS -> headteacher workflow.
-- Existing end-of-term exams and all issued report cards remain unchanged.
begin;

alter table public.school_assessments disable trigger guard_school_assessment_workflow;
alter table public.school_assessments disable trigger audit_school_assessment_workflow_event;

update public.school_assessments
set status='marked',updated_at=now()
where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
  and academic_year_id=(
    select id from public.academic_years
    where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid and name='2026'
  )
  and assessment_type in ('beginning_of_term','midterm')
  and status='published';

alter table public.school_assessments enable trigger guard_school_assessment_workflow;
alter table public.school_assessments enable trigger audit_school_assessment_workflow_event;

do $$
declare open_assessments integer;
begin
  select count(*) into open_assessments
  from public.school_assessments
  where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid
    and academic_year_id=(
      select id from public.academic_years
      where school_id='241df673-7926-4229-863b-a2b0d7171860'::uuid and name='2026'
    )
    and assessment_type in ('beginning_of_term','midterm')
    and status='marked';
  if open_assessments <> 186 then
    raise exception 'Expected 186 2026 demo examinations ready for staff review, found %.',open_assessments;
  end if;
end $$;

commit;
