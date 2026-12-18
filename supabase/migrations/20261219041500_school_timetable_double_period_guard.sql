-- Enforce the school's single/double-period limit at the database boundary.
create or replace function private.validate_school_timetable_double_period()
returns trigger language plpgsql security definer set search_path=''
as $$
declare
 v_period integer := 40;
 v_current integer;
 v_before integer := 0;
 v_after integer := 0;
begin
 select coalesce(nullif(s.settings #>> '{timetable,settings,period_minutes}','')::integer,40)
 into v_period
 from public.school_operational_settings s
 where s.school_id=new.school_id;
 if coalesce(v_period,0)<=0 then v_period:=40; end if;
 v_current:=extract(epoch from (new.ends_at-new.starts_at))/60;
 if v_current>v_period*2 then
  raise exception 'A timetable lesson cannot exceed a double period' using errcode='23514';
 end if;

 with recursive chain(boundary,total_minutes) as (
  select new.starts_at,0
  union all
  select t.starts_at,chain.total_minutes+(extract(epoch from (t.ends_at-t.starts_at))/60)::integer
  from chain
  join public.school_timetable_entries t
   on t.school_id=new.school_id and t.term_id=new.term_id
   and t.class_id=new.class_id and t.subject_id=new.subject_id
   and t.day_of_week=new.day_of_week and t.ends_at=chain.boundary
   and t.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
   and (t.stream_id is null or new.stream_id is null or t.stream_id=new.stream_id)
 )
 select coalesce(max(total_minutes),0) into v_before from chain;

 with recursive chain(boundary,total_minutes) as (
  select new.ends_at,0
  union all
  select t.ends_at,chain.total_minutes+(extract(epoch from (t.ends_at-t.starts_at))/60)::integer
  from chain
  join public.school_timetable_entries t
   on t.school_id=new.school_id and t.term_id=new.term_id
   and t.class_id=new.class_id and t.subject_id=new.subject_id
   and t.day_of_week=new.day_of_week and t.starts_at=chain.boundary
   and t.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
   and (t.stream_id is null or new.stream_id is null or t.stream_id=new.stream_id)
 )
 select coalesce(max(total_minutes),0) into v_after from chain;

 if v_before+v_current+v_after>v_period*2 then
  raise exception 'A subject cannot occupy more than a double period consecutively' using errcode='23514';
 end if;
 return new;
end $$;

drop trigger if exists validate_school_timetable_double_period on public.school_timetable_entries;
create trigger validate_school_timetable_double_period
before insert or update on public.school_timetable_entries
for each row execute function private.validate_school_timetable_double_period();
