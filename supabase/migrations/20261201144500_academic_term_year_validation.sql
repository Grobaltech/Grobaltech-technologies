-- Ensure terms and academic years always belong to the same school calendar.
create or replace function private.validate_school_term_year()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.term_id is not null and not exists(select 1 from public.terms t where t.id=new.term_id and t.school_id=new.school_id and t.academic_year_id=new.academic_year_id) then
  raise exception 'The selected term does not belong to the selected academic year and school' using errcode='23514';
 end if;
 return new;
end $$;
drop trigger if exists validate_school_student_enrolment_term on public.school_student_enrolments;
create trigger validate_school_student_enrolment_term before insert or update on public.school_student_enrolments for each row execute function private.validate_school_term_year();
drop trigger if exists validate_school_timetable_term on public.school_timetable_entries;
create trigger validate_school_timetable_term before insert or update on public.school_timetable_entries for each row execute function private.validate_school_term_year();
drop trigger if exists validate_school_assessment_term on public.school_assessments;
create trigger validate_school_assessment_term before insert or update on public.school_assessments for each row execute function private.validate_school_term_year();
