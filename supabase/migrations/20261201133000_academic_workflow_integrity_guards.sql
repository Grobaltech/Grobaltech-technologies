-- Validate teaching assignments, timetable clashes and marks at database level.
create or replace function private.validate_school_teacher_assignment()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_cycle text;
begin
 if not exists(select 1 from public.school_members sm where sm.school_id=new.school_id and sm.user_id=new.teacher_user_id and sm.active=true and sm.role in ('teacher','subject_teacher','class_teacher','general_teacher','director_of_studies','assistant_director_of_studies')) then
  raise exception 'The selected teacher must have an active teaching role in this school' using errcode='23514';
 end if;
 select l.cycle_code into v_cycle from public.classes c join public.levels l on l.code=c.level_code where c.id=new.class_id and c.school_id=new.school_id;
 if not exists(select 1 from public.school_subject_offerings so where so.school_id=new.school_id and so.subject_id=new.subject_id and so.cycle_code=v_cycle and so.enabled=true) then
  raise exception 'This subject is not enabled for the selected class level' using errcode='23514';
 end if;
 return new;
end $$;
drop trigger if exists validate_school_teacher_assignment on public.school_teacher_assignments;
create trigger validate_school_teacher_assignment before insert or update on public.school_teacher_assignments for each row execute function private.validate_school_teacher_assignment();

create or replace function private.validate_school_timetable_entry()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.school_teacher_assignments a where a.school_id=new.school_id and a.teacher_user_id=new.teacher_user_id and a.class_id=new.class_id and a.subject_id=new.subject_id and a.academic_year_id=new.academic_year_id and a.active=true) then
  raise exception 'A timetable lesson requires an active matching teacher allocation' using errcode='23514';
 end if;
 if exists(select 1 from public.school_timetable_entries t where t.school_id=new.school_id and t.term_id=new.term_id and t.day_of_week=new.day_of_week and t.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
  and new.starts_at<t.ends_at and new.ends_at>t.starts_at and (t.class_id=new.class_id or t.teacher_user_id=new.teacher_user_id)) then
  raise exception 'This lesson overlaps another lesson for the same class or teacher' using errcode='23P01';
 end if;
 return new;
end $$;
drop trigger if exists validate_school_timetable_entry on public.school_timetable_entries;
create trigger validate_school_timetable_entry before insert or update on public.school_timetable_entries for each row execute function private.validate_school_timetable_entry();

create or replace function private.validate_school_assessment_mark()
returns trigger language plpgsql security definer set search_path=''
as $$
declare a public.school_assessments%rowtype;
begin
 select * into a from public.school_assessments where id=new.assessment_id and school_id=new.school_id;
 if not found then raise exception 'Assessment not found in this school' using errcode='23503'; end if;
 if new.score>a.max_score then raise exception 'The mark cannot exceed the assessment maximum score' using errcode='23514'; end if;
 if not exists(select 1 from public.school_student_enrolments e where e.school_id=new.school_id and e.student_id=new.student_id and e.class_id=a.class_id and e.academic_year_id=a.academic_year_id and e.term_id=a.term_id and e.status='active') then
  raise exception 'The learner is not actively enrolled in this assessment class and term' using errcode='23514';
 end if;
 return new;
end $$;
drop trigger if exists validate_school_assessment_mark on public.school_assessment_marks;
create trigger validate_school_assessment_mark before insert or update on public.school_assessment_marks for each row execute function private.validate_school_assessment_mark();
