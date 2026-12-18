-- Stream-aware timetable entries and stricter cross-stream teacher clash protection.
alter table public.school_timetable_entries add column if not exists stream_id uuid;

create index if not exists school_timetable_entries_stream_idx
 on public.school_timetable_entries(school_id,term_id,class_id,stream_id,day_of_week,starts_at);

create or replace function private.validate_school_timetable_entry()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if not exists(
  select 1 from public.school_teacher_assignments a
  where a.school_id=new.school_id and a.teacher_user_id=new.teacher_user_id
   and a.class_id=new.class_id and a.subject_id=new.subject_id
   and a.academic_year_id=new.academic_year_id and a.active=true
 ) then
  raise exception 'A timetable lesson requires an active matching teacher allocation' using errcode='23514';
 end if;
 if new.stream_id is not null and not exists(
  select 1 from public.streams s where s.id=new.stream_id and s.school_id=new.school_id
   and s.class_id=new.class_id and (s.academic_year_id is null or s.academic_year_id=new.academic_year_id)
   and s.active=true
 ) then
  raise exception 'The selected stream does not belong to this class and academic year' using errcode='23514';
 end if;
 if exists(
  select 1 from public.school_timetable_entries t
  where t.school_id=new.school_id and t.term_id=new.term_id
   and t.day_of_week=new.day_of_week
   and t.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
   and new.starts_at<t.ends_at and new.ends_at>t.starts_at
   and (
    t.teacher_user_id=new.teacher_user_id
    or (t.class_id=new.class_id and (t.stream_id is null or new.stream_id is null or t.stream_id=new.stream_id))
   )
 ) then
  raise exception 'This lesson overlaps another lesson for the same teacher, class or stream' using errcode='23P01';
 end if;
 return new;
end $$;

comment on column public.school_timetable_entries.stream_id is
 'Null means a lesson shared by the whole class; a value means the lesson belongs to one stream.';
