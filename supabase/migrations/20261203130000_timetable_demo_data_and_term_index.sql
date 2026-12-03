alter table public.school_timetable_entries
  add column if not exists is_demo_data boolean not null default false;

create index if not exists school_timetable_entries_school_term_day_idx
  on public.school_timetable_entries(school_id,term_id,day_of_week,starts_at);

comment on column public.school_timetable_entries.is_demo_data is
  'True only for clearly identified sample timetable rows created for product demonstration or testing.';
