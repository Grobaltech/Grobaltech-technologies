-- Tenant-scoped academic operations: enrolment, teacher allocation, timetables, assessments and marks.
create unique index if not exists classes_id_school_id_uidx on public.classes(id,school_id);
create unique index if not exists students_id_school_id_uidx on public.students(id,school_id);
create unique index if not exists academic_years_id_school_id_uidx on public.academic_years(id,school_id);
create unique index if not exists terms_id_school_id_uidx on public.terms(id,school_id);

create table if not exists public.school_student_enrolments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 student_id uuid not null, class_id uuid not null, academic_year_id uuid not null, term_id uuid,
 roll_number text, status text not null default 'active' check(status in ('active','completed','transferred','withdrawn')),
 enrolled_on date not null default current_date, created_at timestamptz not null default now(),
 unique(school_id,student_id,academic_year_id,term_id),
 foreign key(student_id,school_id) references public.students(id,school_id) on delete cascade,
 foreign key(class_id,school_id) references public.classes(id,school_id) on delete cascade,
 foreign key(academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade,
 foreign key(term_id,school_id) references public.terms(id,school_id) on delete cascade
);
create index if not exists school_student_enrolments_class_idx on public.school_student_enrolments(school_id,class_id,academic_year_id,term_id);

create table if not exists public.school_teacher_assignments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 teacher_user_id uuid not null references auth.users(id) on delete cascade, class_id uuid not null,
 subject_id uuid not null references public.curriculum_subjects(id), academic_year_id uuid not null,
 is_class_teacher boolean not null default false, active boolean not null default true, created_at timestamptz not null default now(),
 unique(school_id,teacher_user_id,class_id,subject_id,academic_year_id),
 foreign key(class_id,school_id) references public.classes(id,school_id) on delete cascade,
 foreign key(academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade
);
create index if not exists school_teacher_assignments_class_idx on public.school_teacher_assignments(school_id,class_id,academic_year_id);
create index if not exists school_teacher_assignments_teacher_idx on public.school_teacher_assignments(school_id,teacher_user_id,academic_year_id);

create table if not exists public.school_timetable_entries (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 class_id uuid not null, subject_id uuid not null references public.curriculum_subjects(id),
 teacher_user_id uuid not null references auth.users(id), academic_year_id uuid not null, term_id uuid not null,
 day_of_week smallint not null check(day_of_week between 1 and 6), starts_at time not null, ends_at time not null,
 room text, created_at timestamptz not null default now(), check(ends_at > starts_at),
 foreign key(class_id,school_id) references public.classes(id,school_id) on delete cascade,
 foreign key(academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade,
 foreign key(term_id,school_id) references public.terms(id,school_id) on delete cascade
);
create index if not exists school_timetable_entries_class_idx on public.school_timetable_entries(school_id,class_id,term_id,day_of_week,starts_at);

create table if not exists public.school_assessments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 class_id uuid not null, subject_id uuid not null references public.curriculum_subjects(id),
 academic_year_id uuid not null, term_id uuid not null, title text not null,
 assessment_type text not null default 'test' check(assessment_type in ('test','coursework','project','practical','mid_term','end_of_term','mock','examination')),
 max_score numeric(8,2) not null default 100 check(max_score > 0), weight numeric(6,2) not null default 100 check(weight > 0 and weight <= 100),
 scheduled_on date, status text not null default 'draft' check(status in ('draft','open','marked','published')),
 created_by uuid references auth.users(id), created_at timestamptz not null default now(),
 foreign key(class_id,school_id) references public.classes(id,school_id) on delete cascade,
 foreign key(academic_year_id,school_id) references public.academic_years(id,school_id) on delete cascade,
 foreign key(term_id,school_id) references public.terms(id,school_id) on delete cascade
);
create index if not exists school_assessments_class_idx on public.school_assessments(school_id,class_id,term_id,subject_id);

create table if not exists public.school_assessment_marks (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete cascade,
 assessment_id uuid not null, student_id uuid not null, score numeric(8,2) not null check(score >= 0),
 remarks text, entered_by uuid references auth.users(id), updated_at timestamptz not null default now(),
 unique(school_id,assessment_id,student_id),
 foreign key(assessment_id) references public.school_assessments(id) on delete cascade,
 foreign key(student_id,school_id) references public.students(id,school_id) on delete cascade
);
create index if not exists school_assessment_marks_student_idx on public.school_assessment_marks(school_id,student_id);

alter table public.school_student_enrolments enable row level security;
alter table public.school_teacher_assignments enable row level security;
alter table public.school_timetable_entries enable row level security;
alter table public.school_assessments enable row level security;
alter table public.school_assessment_marks enable row level security;

create policy "school members read student enrolments" on public.school_student_enrolments for select to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','secretary','class_teacher','subject_teacher','teacher','general_teacher']::public.member_role[]));
create policy "school academic leaders manage student enrolments" on public.school_student_enrolments for all to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','class_teacher']::public.member_role[]) or private.is_platform_admin())
with check(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','class_teacher']::public.member_role[]) or private.is_platform_admin());

create policy "school members read teacher assignments" on public.school_teacher_assignments for select to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','class_teacher','subject_teacher','teacher','general_teacher']::public.member_role[]));
create policy "school leaders manage teacher assignments" on public.school_teacher_assignments for all to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or private.is_platform_admin())
with check(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or private.is_platform_admin());

create policy "school members read timetables" on public.school_timetable_entries for select to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','class_teacher','subject_teacher','teacher','general_teacher']::public.member_role[]));
create policy "school leaders manage timetables" on public.school_timetable_entries for all to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or private.is_platform_admin())
with check(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or private.is_platform_admin());

create policy "school members read assessments" on public.school_assessments for select to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','class_teacher','subject_teacher','teacher','general_teacher']::public.member_role[]));
create policy "school leaders manage assessments" on public.school_assessments for all to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or private.is_platform_admin())
with check(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or private.is_platform_admin());

create policy "school members read marks" on public.school_assessment_marks for select to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','class_teacher','subject_teacher','teacher','general_teacher']::public.member_role[]));
create policy "assigned teachers enter marks" on public.school_assessment_marks for insert to authenticated
with check(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or exists(
 select 1 from public.school_assessments a join public.school_teacher_assignments ta on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.subject_id=a.subject_id and ta.academic_year_id=a.academic_year_id
 where a.id=assessment_id and a.school_id=school_assessment_marks.school_id and ta.teacher_user_id=auth.uid() and ta.active=true));
create policy "assigned teachers update marks" on public.school_assessment_marks for update to authenticated
using(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or exists(
 select 1 from public.school_assessments a join public.school_teacher_assignments ta on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.subject_id=a.subject_id and ta.academic_year_id=a.academic_year_id
 where a.id=assessment_id and a.school_id=school_assessment_marks.school_id and ta.teacher_user_id=auth.uid() and ta.active=true))
with check(private.has_school_role(school_id,array['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']::public.member_role[]) or exists(
 select 1 from public.school_assessments a join public.school_teacher_assignments ta on ta.school_id=a.school_id and ta.class_id=a.class_id and ta.subject_id=a.subject_id and ta.academic_year_id=a.academic_year_id
 where a.id=assessment_id and a.school_id=school_assessment_marks.school_id and ta.teacher_user_id=auth.uid() and ta.active=true));
grant select,insert,update,delete on public.school_student_enrolments,public.school_teacher_assignments,public.school_timetable_entries,public.school_assessments,public.school_assessment_marks to authenticated;
