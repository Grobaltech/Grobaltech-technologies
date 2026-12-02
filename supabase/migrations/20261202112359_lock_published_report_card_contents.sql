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
