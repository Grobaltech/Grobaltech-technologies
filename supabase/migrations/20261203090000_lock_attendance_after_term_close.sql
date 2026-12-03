-- Permanently freeze attendance and calendar boundaries when a school closes a term.
alter table public.terms
  add column if not exists closed_at timestamptz,
  add column if not exists closed_by uuid references auth.users(id) on delete set null;

create index if not exists terms_school_date_status_idx
  on public.terms(school_id, starts_on, ends_on, status);

create or replace function private.guard_school_term_closure()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if tg_op = 'DELETE' then
    if old.status = 'closed' then
      raise exception 'A closed academic term is permanent and cannot be deleted';
    end if;
    return old;
  end if;

  if old.status = 'closed' then
    if new.school_id is distinct from old.school_id
       or new.academic_year_id is distinct from old.academic_year_id
       or new.number is distinct from old.number
       or new.starts_on is distinct from old.starts_on
       or new.ends_on is distinct from old.ends_on
       or new.status is distinct from old.status then
      raise exception 'A closed academic term cannot be edited or reopened';
    end if;
    return new;
  end if;

  if old.status = 'open' and new.status = 'closed' then
    new.closed_at := coalesce(new.closed_at, now());
    new.closed_by := (select auth.uid());
  end if;

  return new;
end;
$function$;

revoke all on function private.guard_school_term_closure() from public;

drop trigger if exists guard_school_term_closure_before_write on public.terms;
create trigger guard_school_term_closure_before_write
before update or delete on public.terms
for each row execute function private.guard_school_term_closure();

create or replace function private.guard_attendance_for_closed_terms()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    if exists (
      select 1
      from public.terms t
      where t.school_id = old.school_id
        and t.status = 'closed'
        and old.attendance_date between t.starts_on and t.ends_on
    ) then
      raise exception 'Attendance history for a closed term is locked';
    end if;
  end if;

  if tg_op in ('INSERT', 'UPDATE') then
    if exists (
      select 1
      from public.terms t
      where t.school_id = new.school_id
        and t.status = 'closed'
        and new.attendance_date between t.starts_on and t.ends_on
    ) then
      raise exception 'Attendance history for a closed term is locked';
    end if;
    return new;
  end if;

  return old;
end;
$function$;

revoke all on function private.guard_attendance_for_closed_terms() from public;

drop trigger if exists guard_closed_term_attendance_before_write on public.student_attendance_records;
create trigger guard_closed_term_attendance_before_write
before insert or update or delete on public.student_attendance_records
for each row execute function private.guard_attendance_for_closed_terms();
