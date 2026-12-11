-- Allow authorised school leaders to refresh an issued report after marks or
-- learner information are corrected. Keep the report's identity and verification
-- credentials stable; the role-update trigger still restricts content edits.
create or replace function private.guard_published_school_term_report()
returns trigger
language plpgsql
set search_path to 'public','private','pg_temp'
as $function$
begin
  if old.status='published' and (
    new.id is distinct from old.id or
    new.school_id is distinct from old.school_id or
    new.student_id is distinct from old.student_id or
    new.class_id is distinct from old.class_id or
    new.academic_year_id is distinct from old.academic_year_id or
    new.term_id is distinct from old.term_id or
    new.report_number is distinct from old.report_number or
    new.qr_token is distinct from old.qr_token or
    new.status is distinct from old.status or
    new.published_by is distinct from old.published_by or
    new.published_at is distinct from old.published_at
  ) then
    raise exception 'The issued report identity and verification details cannot be changed.';
  end if;
  new.updated_at := now();
  return new;
end;
$function$;
