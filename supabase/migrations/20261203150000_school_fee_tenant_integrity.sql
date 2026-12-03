-- Enforce same-school links and correct boarder/day billing at the database boundary.
create unique index if not exists students_school_id_id_uidx on public.students(school_id,id);
create unique index if not exists classes_school_id_id_uidx on public.classes(school_id,id);
create unique index if not exists academic_years_school_id_id_uidx on public.academic_years(school_id,id);
create unique index if not exists terms_school_id_id_uidx on public.terms(school_id,id);
create unique index if not exists school_fee_items_school_id_id_uidx on public.school_fee_items(school_id,id);

do $constraints$
begin
  if not exists(select 1 from pg_constraint where conrelid='public.school_fee_items'::regclass and conname='school_fee_items_school_year_fkey') then
    alter table public.school_fee_items add constraint school_fee_items_school_year_fkey
      foreign key(school_id,academic_year_id) references public.academic_years(school_id,id) on delete restrict;
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.school_fee_items'::regclass and conname='school_fee_items_school_class_fkey') then
    alter table public.school_fee_items add constraint school_fee_items_school_class_fkey
      foreign key(school_id,class_id) references public.classes(school_id,id) on delete restrict;
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.school_fee_assessments'::regclass and conname='school_fee_assessments_school_student_fkey') then
    alter table public.school_fee_assessments add constraint school_fee_assessments_school_student_fkey
      foreign key(school_id,student_id) references public.students(school_id,id) on delete cascade;
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.school_fee_assessments'::regclass and conname='school_fee_assessments_school_item_fkey') then
    alter table public.school_fee_assessments add constraint school_fee_assessments_school_item_fkey
      foreign key(school_id,fee_item_id) references public.school_fee_items(school_id,id) on delete restrict;
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.school_fee_assessments'::regclass and conname='school_fee_assessments_school_year_fkey') then
    alter table public.school_fee_assessments add constraint school_fee_assessments_school_year_fkey
      foreign key(school_id,academic_year_id) references public.academic_years(school_id,id) on delete restrict;
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.school_fee_assessments'::regclass and conname='school_fee_assessments_school_term_fkey') then
    alter table public.school_fee_assessments add constraint school_fee_assessments_school_term_fkey
      foreign key(school_id,term_id) references public.terms(school_id,id) on delete restrict;
  end if;
end;
$constraints$;

create or replace function private.validate_school_fee_assessment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_item_year uuid;
  v_item_class uuid;
  v_category text;
  v_term_year uuid;
  v_boarding boolean;
begin
  select item.academic_year_id,item.class_id,item.student_category
    into v_item_year,v_item_class,v_category
  from public.school_fee_items item
  where item.id=new.fee_item_id and item.school_id=new.school_id;
  if not found then raise exception 'Fee item must belong to the same school as the assessment'; end if;

  select term.academic_year_id into v_term_year
  from public.terms term
  where term.id=new.term_id and term.school_id=new.school_id;
  if not found or v_term_year is distinct from new.academic_year_id then
    raise exception 'Assessment term and academic year must belong to the same school and academic year';
  end if;

  select student.boarding into v_boarding
  from public.students student
  where student.id=new.student_id and student.school_id=new.school_id and student.status='enrolled';
  if not found then raise exception 'Only an enrolled learner in this school can receive a fee assessment'; end if;

  if v_item_year is not null and v_item_year is distinct from new.academic_year_id then
    raise exception 'Fee item is configured for a different academic year';
  end if;
  if v_item_class is not null and not exists (
    select 1 from public.school_student_enrolments enrolment
    where enrolment.school_id=new.school_id
      and enrolment.student_id=new.student_id
      and enrolment.class_id=v_item_class
      and enrolment.academic_year_id=new.academic_year_id
      and enrolment.term_id=new.term_id
      and enrolment.status='active'
  ) then
    raise exception 'Learner is not actively enrolled in the fee item class for this term';
  end if;
  if v_category='boarder' and not v_boarding then
    raise exception 'A day scholar cannot be assessed a boarder-only fee';
  end if;
  if v_category='day' and v_boarding then
    raise exception 'A boarder cannot be assessed a day-scholar-only fee';
  end if;
  return new;
end;
$function$;
revoke all on function private.validate_school_fee_assessment() from public;

drop trigger if exists validate_school_fee_assessment_before_write on public.school_fee_assessments;
create trigger validate_school_fee_assessment_before_write
before insert or update of school_id,student_id,fee_item_id,academic_year_id,term_id
on public.school_fee_assessments
for each row execute function private.validate_school_fee_assessment();
