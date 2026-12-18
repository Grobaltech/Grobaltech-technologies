-- Keep generated timetables as drafts until the DOS explicitly publishes them.
alter table public.school_timetable_entries
 add column if not exists status text not null default 'published'
 check(status in ('draft','published'));
create index if not exists school_timetable_entries_status_idx
 on public.school_timetable_entries(school_id,academic_year_id,term_id,status);
