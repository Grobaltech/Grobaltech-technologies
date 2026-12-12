create index if not exists school_student_enrolments_attendance_lookup_idx
  on public.school_student_enrolments (school_id, student_id, term_id);

create index if not exists student_attendance_scope_backfill_idx
  on public.student_attendance_records (created_at, id)
  where academic_year_id is null;
