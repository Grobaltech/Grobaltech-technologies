create table public.school_prefect_appointments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  class_id uuid not null,
  academic_year_id uuid not null,
  title text not null check (length(trim(title)) between 2 and 80),
  appointment_type text not null default 'class_prefect' check (appointment_type in ('head_prefect','deputy_head_prefect','school_prefect','class_prefect','games_prefect','dining_prefect','library_prefect','health_prefect','other')),
  appointed_on date not null default current_date,
  ends_on date,
  active boolean not null default true,
  notes text,
  appointed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  constraint school_prefect_student_school_fk foreign key (student_id,school_id) references public.students(id,school_id) on delete cascade,
  constraint school_prefect_class_school_fk foreign key (class_id,school_id) references public.classes(id,school_id) on delete cascade,
  constraint school_prefect_year_school_fk foreign key (academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade,
  constraint school_prefect_dates_check check (ends_on is null or ends_on >= appointed_on)
);
create index school_prefect_appointments_school_active_idx on public.school_prefect_appointments(school_id,active,academic_year_id,class_id);
create unique index school_prefect_appointments_active_unique on public.school_prefect_appointments(school_id,student_id,class_id,academic_year_id,appointment_type) where active;
alter table public.school_prefect_appointments enable row level security;
grant select, insert, update, delete on public.school_prefect_appointments to authenticated;
create policy "School academic staff can view prefect appointments" on public.school_prefect_appointments for select to authenticated using (private.has_school_role(school_id, array['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','class_teacher','teacher','subject_teacher','general_teacher']::public.member_role[]));
create policy "School leaders can appoint prefects" on public.school_prefect_appointments for insert to authenticated with check (private.has_school_role(school_id, array['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies']::public.member_role[]));
create policy "School leaders can update prefect appointments" on public.school_prefect_appointments for update to authenticated using (private.has_school_role(school_id, array['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies']::public.member_role[])) with check (private.has_school_role(school_id, array['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies']::public.member_role[]));
create policy "School leaders can remove prefect appointments" on public.school_prefect_appointments for delete to authenticated using (private.has_school_role(school_id, array['owner','school_director','admin','headteacher']::public.member_role[]));
