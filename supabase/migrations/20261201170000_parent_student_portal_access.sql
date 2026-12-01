-- Parent and student portal identity links with strict self/guardian-scoped access.
alter table public.students
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
alter table public.guardians
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null;

create unique index if not exists students_auth_user_id_unique
  on public.students(auth_user_id) where auth_user_id is not null;
create index if not exists guardians_auth_user_id_idx
  on public.guardians(auth_user_id) where auth_user_id is not null;

create or replace function private.can_access_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id and s.auth_user_id = (select auth.uid())
  ) or exists (
    select 1
    from public.student_guardians sg
    join public.guardians g on g.id = sg.guardian_id
    where sg.student_id = p_student_id
      and g.auth_user_id = (select auth.uid())
  );
$$;

create or replace function private.can_access_person(p_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.person_id = p_person_id and s.auth_user_id = (select auth.uid())
  ) or exists (
    select 1 from public.guardians g
    where g.person_id = p_person_id and g.auth_user_id = (select auth.uid())
  ) or exists (
    select 1
    from public.student_guardians sg
    join public.guardians g on g.id = sg.guardian_id
    join public.students s on s.id = sg.student_id
    where s.person_id = p_person_id and g.auth_user_id = (select auth.uid())
  );
$$;

create or replace function private.can_access_assessment(p_assessment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.school_assessment_marks m
    where m.assessment_id = p_assessment_id
      and private.can_access_student(m.student_id)
  );
$$;

drop policy if exists "portal students read own" on public.students;
create policy "portal students read own" on public.students
for select to authenticated
using (private.can_access_student(id));

drop policy if exists "portal guardians read own" on public.guardians;
create policy "portal guardians read own" on public.guardians
for select to authenticated
using (auth_user_id = (select auth.uid()));

drop policy if exists "portal persons read linked" on public.persons;
create policy "portal persons read linked" on public.persons
for select to authenticated
using (private.can_access_person(id));

drop policy if exists "portal student guardian links read" on public.student_guardians;
create policy "portal student guardian links read" on public.student_guardians
for select to authenticated
using (private.can_access_student(student_id));

drop policy if exists "portal enrolments read linked" on public.school_student_enrolments;
create policy "portal enrolments read linked" on public.school_student_enrolments
for select to authenticated
using (private.can_access_student(student_id));

drop policy if exists "portal marks read linked" on public.school_assessment_marks;
create policy "portal marks read linked" on public.school_assessment_marks
for select to authenticated
using (private.can_access_student(student_id));

drop policy if exists "portal assessments read linked" on public.school_assessments;
create policy "portal assessments read linked" on public.school_assessments
for select to authenticated
using (private.can_access_assessment(id));

drop policy if exists "portal competency read linked" on public.student_competency_observations;
create policy "portal competency read linked" on public.student_competency_observations
for select to authenticated
using (private.can_access_student(student_id));

grant execute on function private.can_access_student(uuid) to authenticated;
grant execute on function private.can_access_person(uuid) to authenticated;
grant execute on function private.can_access_assessment(uuid) to authenticated;
