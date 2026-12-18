-- Automatically attach academic context to new attendance records.
-- Historical attendance was backfilled separately using verified school date ranges.
create or replace function public.assign_attendance_academic_context()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_year_count integer;
  v_term_count integer;
  v_class_count integer;
  v_stream_count integer;
begin
  if new.academic_year_id is null then
    select count(*), (array_agg(y.id))[1]
      into v_year_count, new.academic_year_id
    from public.academic_years y
    where y.school_id = new.school_id
      and new.attendance_date between y.starts_on and y.ends_on;
    if v_year_count <> 1 then
      raise exception 'Attendance date must match exactly one academic year for this school.';
    end if;
  end if;

  if new.term_id is null then
    select count(*), (array_agg(t.id))[1]
      into v_term_count, new.term_id
    from public.terms t
    where t.school_id = new.school_id
      and t.academic_year_id = new.academic_year_id
      and new.attendance_date between t.starts_on and t.ends_on;
    if v_term_count <> 1 then
      raise exception 'Attendance date must match exactly one term in the selected academic year.';
    end if;
  end if;

  if new.class_id is null then
    select count(distinct e.class_id), (array_agg(distinct e.class_id))[1]
      into v_class_count, new.class_id
    from public.school_student_enrolments e
    where e.student_id = new.student_id
      and e.academic_year_id = new.academic_year_id;
    if v_class_count <> 1 then
      new.class_id := null;
    end if;
  end if;

  if new.stream_id is null and new.class_id is not null then
    select count(distinct e.stream_id), (array_agg(distinct e.stream_id))[1]
      into v_stream_count, new.stream_id
    from public.school_student_enrolments e
    where e.student_id = new.student_id
      and e.academic_year_id = new.academic_year_id
      and e.class_id = new.class_id
      and e.stream_id is not null;
    if v_stream_count <> 1 then
      new.stream_id := null;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_assign_attendance_academic_context on public.student_attendance_records;
create trigger trg_assign_attendance_academic_context
before insert or update of student_id, school_id, attendance_date, academic_year_id, term_id, class_id, stream_id
on public.student_attendance_records
for each row execute function public.assign_attendance_academic_context();
