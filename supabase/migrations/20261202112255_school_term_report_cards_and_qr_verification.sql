alter table public.school_academic_settings
  add column if not exists report_grade_scale jsonb not null default '[]'::jsonb,
  add column if not exists report_show_attendance boolean not null default true,
  add column if not exists report_show_competencies boolean not null default true;

create table if not exists public.school_term_reports (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  class_id uuid not null,
  academic_year_id uuid not null,
  term_id uuid not null,
  report_number text not null default ('GTS-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  qr_token uuid not null default gen_random_uuid(),
  status text not null default 'draft' check (status in ('draft','published','withdrawn')),
  class_teacher_remarks text,
  headteacher_remarks text,
  next_term_starts_on date,
  next_term_ends_on date,
  results_snapshot jsonb not null default '[]'::jsonb,
  overall_percentage numeric(6,2),
  overall_grade text,
  published_by uuid references auth.users(id),
  published_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_term_reports_student_school_fk
    foreign key (student_id,school_id) references public.students(id,school_id) on delete cascade,
  constraint school_term_reports_class_school_fk
    foreign key (class_id,school_id) references public.classes(id,school_id) on delete cascade,
  constraint school_term_reports_year_school_fk
    foreign key (academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade,
  constraint school_term_reports_term_school_fk
    foreign key (term_id,school_id) references public.terms(id,school_id) on delete cascade,
  constraint school_term_reports_student_term_unique unique (school_id,student_id,term_id),
  constraint school_term_reports_report_number_unique unique (school_id,report_number),
  constraint school_term_reports_qr_token_unique unique (qr_token),
  constraint school_term_reports_dates_check check (next_term_ends_on is null or next_term_starts_on is null or next_term_ends_on >= next_term_starts_on),
  constraint school_term_reports_published_fields_check check (
    (status <> 'published') or (published_at is not null and published_by is not null and jsonb_typeof(results_snapshot)='array')
  )
);

create index if not exists school_term_reports_school_term_idx
  on public.school_term_reports(school_id,academic_year_id,term_id,status);
create index if not exists school_term_reports_student_idx
  on public.school_term_reports(school_id,student_id,academic_year_id);

alter table public.school_term_reports enable row level security;

drop policy if exists "school members read term reports" on public.school_term_reports;
create policy "school members read term reports"
on public.school_term_reports for select to authenticated
using (
  private.has_school_role(school_id, ARRAY[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role,
    'registrar'::member_role,'class_teacher'::member_role,'subject_teacher'::member_role,
    'teacher'::member_role,'general_teacher'::member_role
  ])
  or private.can_access_student(student_id)
  or private.is_platform_admin()
);

drop policy if exists "school leaders create term reports" on public.school_term_reports;
create policy "school leaders create term reports"
on public.school_term_reports for insert to authenticated
with check (
  private.has_school_role(school_id, ARRAY[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role
  ]) or private.is_platform_admin()
);

drop policy if exists "school leaders update term reports" on public.school_term_reports;
create policy "school leaders update term reports"
on public.school_term_reports for update to authenticated
using (
  private.has_school_role(school_id, ARRAY[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role
  ]) or private.is_platform_admin()
)
with check (
  private.has_school_role(school_id, ARRAY[
    'owner'::member_role,'admin'::member_role,'school_director'::member_role,
    'headteacher'::member_role,'deputy_headteacher'::member_role,
    'director_of_studies'::member_role,'assistant_director_of_studies'::member_role
  ]) or private.is_platform_admin()
);

create or replace function private.guard_published_school_term_report()
returns trigger
language plpgsql
set search_path = public, private, pg_temp
as $$
begin
  if old.status = 'published' and (
    new.school_id is distinct from old.school_id or
    new.student_id is distinct from old.student_id or
    new.class_id is distinct from old.class_id or
    new.academic_year_id is distinct from old.academic_year_id or
    new.term_id is distinct from old.term_id or
    new.report_number is distinct from old.report_number or
    new.qr_token is distinct from old.qr_token or
    new.results_snapshot is distinct from old.results_snapshot or
    new.overall_percentage is distinct from old.overall_percentage or
    new.overall_grade is distinct from old.overall_grade or
    new.published_by is distinct from old.published_by or
    new.published_at is distinct from old.published_at
  ) then
    raise exception 'Published report results are immutable. Withdraw and issue a corrected report instead.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists guard_published_school_term_report on public.school_term_reports;
create trigger guard_published_school_term_report
before update on public.school_term_reports
for each row execute function private.guard_published_school_term_report();

create or replace function public.verify_school_report(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select jsonb_build_object(
    'verified', true,
    'school', sc.name,
    'report_number', r.report_number,
    'learner', concat_ws(' ',p.first_name,p.other_names,p.last_name),
    'admission_number', st.admission_no,
    'class', cl.name,
    'academic_year', ay.name,
    'term', t.number,
    'overall_percentage', r.overall_percentage,
    'overall_grade', r.overall_grade,
    'published_at', r.published_at
  )
  from public.school_term_reports r
  join public.schools sc on sc.id=r.school_id
  join public.students st on st.id=r.student_id and st.school_id=r.school_id
  join public.persons p on p.id=st.person_id and p.school_id=st.school_id
  join public.classes cl on cl.id=r.class_id and cl.school_id=r.school_id
  join public.academic_years ay on ay.id=r.academic_year_id and ay.school_id=r.school_id
  join public.terms t on t.id=r.term_id and t.school_id=r.school_id
  where r.qr_token=p_token and r.status='published'
  limit 1;
$$;

revoke all on function public.verify_school_report(uuid) from public;
grant execute on function public.verify_school_report(uuid) to anon, authenticated;
