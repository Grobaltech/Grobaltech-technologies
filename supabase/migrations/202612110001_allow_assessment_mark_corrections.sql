-- Keep mark entry editable at every examination workflow stage.
-- School/teacher assignment permissions, learner enrolment checks, score bounds,
-- tenant isolation and immutable mark-change history remain enforced.
create or replace function private.validate_school_assessment_mark()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  a public.school_assessments%rowtype;
begin
  select * into a
  from public.school_assessments
  where id = new.assessment_id
    and school_id = new.school_id;

  if not found then
    raise exception 'Assessment not found in this school' using errcode = '23503';
  end if;

  if new.score < 0 or new.score > a.max_score then
    raise exception 'The mark must be between zero and the assessment maximum score' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.school_student_enrolments e
    where e.school_id = new.school_id
      and e.student_id = new.student_id
      and e.class_id = a.class_id
      and e.academic_year_id = a.academic_year_id
      and e.term_id = a.term_id
      and e.status = 'active'
  ) then
    raise exception 'The learner is not actively enrolled in this assessment class and term' using errcode = '23514';
  end if;

  return new;
end;
$function$;
