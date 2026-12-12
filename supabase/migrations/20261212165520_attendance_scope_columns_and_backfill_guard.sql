alter table public.student_attendance_records
  add column academic_year_id uuid,
  add column term_id uuid,
  add column class_id uuid,
  add column stream_id uuid;

-- Allow metadata-only historical backfills while retaining the closed-term
-- lock for every attendance-content change and every delete.
create or replace function private.guard_attendance_for_closed_terms()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if TG_OP = 'DELETE' then
    if exists (
      select 1 from public.terms t
      where t.school_id = OLD.school_id and t.status = 'closed'
        and OLD.attendance_date between t.starts_on and t.ends_on
    ) then
      raise exception 'Attendance history for a closed term is locked';
    end if;
    return OLD;
  end if;

  if TG_OP = 'UPDATE' then
    if row(NEW.school_id, NEW.student_id, NEW.attendance_date, NEW.session_type,
           NEW.status, NEW.arrival_time, NEW.remarks, NEW.is_demo_data, NEW.recorded_by)
       is distinct from
       row(OLD.school_id, OLD.student_id, OLD.attendance_date, OLD.session_type,
           OLD.status, OLD.arrival_time, OLD.remarks, OLD.is_demo_data, OLD.recorded_by) then
      if exists (
        select 1 from public.terms t
        where t.school_id = OLD.school_id and t.status = 'closed'
          and OLD.attendance_date between t.starts_on and t.ends_on
      ) or exists (
        select 1 from public.terms t
        where t.school_id = NEW.school_id and t.status = 'closed'
          and NEW.attendance_date between t.starts_on and t.ends_on
      ) then
        raise exception 'Attendance history for a closed term is locked';
      end if;
    end if;
    return NEW;
  end if;

  if TG_OP = 'INSERT' then
    if exists (
      select 1 from public.terms t
      where t.school_id = NEW.school_id and t.status = 'closed'
        and NEW.attendance_date between t.starts_on and t.ends_on
    ) then
      raise exception 'Attendance history for a closed term is locked';
    end if;
    return NEW;
  end if;
  return NEW;
end;
$function$;
