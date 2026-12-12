alter table public.student_attendance_records
  add constraint student_attendance_academic_year_fk foreign key (academic_year_id) references public.academic_years(id) on delete restrict,
  add constraint student_attendance_term_fk foreign key (term_id) references public.terms(id) on delete restrict,
  add constraint student_attendance_class_fk foreign key (class_id) references public.classes(id) on delete restrict,
  add constraint student_attendance_stream_fk foreign key (stream_id) references public.streams(id) on delete restrict;

create index if not exists student_attendance_scope_date_idx
  on public.student_attendance_records (school_id, academic_year_id, term_id, class_id, stream_id, attendance_date, session_type);
create index if not exists student_attendance_student_scope_date_idx
  on public.student_attendance_records (school_id, student_id, academic_year_id, term_id, class_id, stream_id, attendance_date desc);

create or replace function public.validate_student_attendance_scope()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if TG_OP = 'UPDATE'
     and OLD.academic_year_id is null and OLD.term_id is null and OLD.class_id is null
     and NEW.academic_year_id is null and NEW.term_id is null and NEW.class_id is null then
    if row(NEW.attendance_date,NEW.session_type,NEW.status,NEW.arrival_time,NEW.remarks,NEW.recorded_by)
       is distinct from
       row(OLD.attendance_date,OLD.session_type,OLD.status,OLD.arrival_time,OLD.remarks,OLD.recorded_by) then
      raise exception 'Attendance updates must include the learner academic year, term, class and stream scope';
    end if;
    return NEW;
  end if;

  if NEW.academic_year_id is null or NEW.term_id is null or NEW.class_id is null then
    raise exception 'Attendance writes require academic year, term and class scope';
  end if;

  if not exists (
    select 1
    from public.school_student_enrolments e
    join public.terms t
      on t.id = e.term_id and t.school_id = e.school_id
     and t.academic_year_id = e.academic_year_id
    where e.school_id = NEW.school_id
      and e.student_id = NEW.student_id
      and e.academic_year_id = NEW.academic_year_id
      and e.term_id = NEW.term_id
      and e.class_id = NEW.class_id
      and e.stream_id is not distinct from NEW.stream_id
      and NEW.attendance_date between t.starts_on and t.ends_on
  ) then
    raise exception 'Attendance scope must match the learner enrolment and selected term date';
  end if;
  return NEW;
end;
$$;

drop trigger if exists student_attendance_scope_guard on public.student_attendance_records;
create trigger student_attendance_scope_guard
before insert or update of school_id, student_id, academic_year_id, term_id, class_id, stream_id,
  attendance_date, session_type, status, arrival_time, remarks, recorded_by
on public.student_attendance_records
for each row execute function public.validate_student_attendance_scope();
