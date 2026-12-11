-- Learner admissions: one school register for online and school-captured applications.
-- Kept separate from Grobaltech's school-tenant onboarding applications.

create table if not exists public.school_admission_applications (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  application_reference text not null,
  capture_source text not null check (capture_source in ('online','school_based')),
  applicant_type text not null check (applicant_type in ('parent','guardian','student')),
  applicant_user_id uuid references auth.users(id) on delete set null,
  captured_by uuid references auth.users(id) on delete set null,
  learner_first_name text not null,
  learner_last_name text not null,
  learner_other_names text,
  learner_phone text,
  learner_email text,
  learner_date_of_birth date,
  learner_sex text check (learner_sex in ('female','male')),
  requested_class_id uuid,
  requested_academic_year_id uuid,
  boarding boolean not null default false,
  guardian_details jsonb not null default '[]'::jsonb,
  documents jsonb not null default '[]'::jsonb,
  application_note text,
  status text not null default 'submitted'
    check (status in ('submitted','under_review','assessment','offered','waitlisted','rejected','accepted','enrolled','withdrawn')),
  decision_note text,
  person_id uuid,
  student_id uuid,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, application_reference),
  foreign key (requested_class_id, school_id) references public.classes(id, school_id),
  foreign key (requested_academic_year_id, school_id) references public.academic_years(id, school_id),
  foreign key (person_id, school_id) references public.persons(id, school_id),
  foreign key (student_id, school_id) references public.students(id, school_id),
  check (jsonb_typeof(guardian_details) = 'array'),
  check (jsonb_typeof(documents) = 'array'),
  check (
    (capture_source = 'online' and applicant_user_id is not null and captured_by is null and applicant_type in ('parent','guardian','student'))
    or
    (capture_source = 'school_based' and captured_by is not null and applicant_type in ('parent','guardian','student'))
  )
);

create index if not exists school_admission_applications_school_status_idx
  on public.school_admission_applications(school_id,status,submitted_at desc);
create index if not exists school_admission_applications_applicant_idx
  on public.school_admission_applications(applicant_user_id,submitted_at desc)
  where applicant_user_id is not null;
drop index if exists public.school_admission_applications_student_once_idx;

create table if not exists public.school_admission_status_history (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  application_id uuid not null references public.school_admission_applications(id) on delete cascade,
  from_status text,
  to_status text not null,
  note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_role text not null,
  created_at timestamptz not null default now()
);
create index if not exists school_admission_status_history_app_idx
  on public.school_admission_status_history(school_id,application_id,created_at);

create unique index if not exists school_student_enrolments_id_school_uidx
  on public.school_student_enrolments(id,school_id);

create table if not exists public.school_admission_enrolment_confirmations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  application_id uuid not null unique references public.school_admission_applications(id) on delete cascade,
  student_id uuid not null,
  enrolment_id uuid not null,
  confirmed_by uuid not null references auth.users(id),
  confirmed_role text not null check (confirmed_role in ('headteacher','director_of_studies')),
  confirmed_at timestamptz not null default now(),
  foreign key (student_id,school_id) references public.students(id,school_id),
  foreign key (enrolment_id,school_id) references public.school_student_enrolments(id,school_id)
);

alter table public.school_admission_applications enable row level security;
alter table public.school_admission_status_history enable row level security;
alter table public.school_admission_enrolment_confirmations enable row level security;

drop policy if exists "school admission applicants read own" on public.school_admission_applications;
create policy "school admission applicants read own"
on public.school_admission_applications for select to authenticated
using (applicant_user_id = (select auth.uid()));

drop policy if exists "school members read admission register" on public.school_admission_applications;
create policy "school members read admission register"
on public.school_admission_applications for select to authenticated
using (exists(select 1 from public.school_members sm where sm.school_id=school_admission_applications.school_id and sm.user_id=(select auth.uid()) and sm.active=true and sm.role::text in ('school_director','owner','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','bursar','assistant_bursar','secretary','assistant_secretary','registrar','class_teacher','subject_teacher','general_teacher','teacher')));

drop policy if exists "school members read admission history" on public.school_admission_status_history;
create policy "school members read admission history"
on public.school_admission_status_history for select to authenticated
using (exists(select 1 from public.school_members sm where sm.school_id=school_admission_status_history.school_id and sm.user_id=(select auth.uid()) and sm.active=true and sm.role::text in ('school_director','owner','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','bursar','assistant_bursar','secretary','assistant_secretary','registrar','class_teacher','subject_teacher','general_teacher','teacher')));

drop policy if exists "applicants read own admission history" on public.school_admission_status_history;
create policy "applicants read own admission history"
on public.school_admission_status_history for select to authenticated
using (exists (
  select 1 from public.school_admission_applications a
  where a.id = application_id and a.applicant_user_id = (select auth.uid())
));

drop policy if exists "school members read admission confirmations" on public.school_admission_enrolment_confirmations;
create policy "school members read admission confirmations"
on public.school_admission_enrolment_confirmations for select to authenticated
using (exists(select 1 from public.school_members sm where sm.school_id=school_admission_enrolment_confirmations.school_id and sm.user_id=(select auth.uid()) and sm.active=true and sm.role::text in ('school_director','owner','admin','headteacher','director_of_studies')));

create or replace function public.submit_school_admission_application(
  p_school_id uuid,
  p_applicant_type text,
  p_learner jsonb,
  p_guardians jsonb default '[]'::jsonb,
  p_requested_class_id uuid default null,
  p_requested_academic_year_id uuid default null,
  p_boarding boolean default false,
  p_note text default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
  v_ref text;
  v_first text := nullif(trim(p_learner->>'first_name'),'');
  v_last text := nullif(trim(p_learner->>'last_name'),'');
begin
  if v_user is null then raise exception 'Sign in before submitting an admission application'; end if;
  if p_applicant_type not in ('parent','guardian','student') then raise exception 'Choose parent, guardian or student'; end if;
  if v_first is null or v_last is null then raise exception 'Learner first and last names are required'; end if;
  if jsonb_typeof(coalesce(p_guardians,'[]'::jsonb)) <> 'array' then raise exception 'Guardian details must be a list'; end if;
  if p_applicant_type in ('parent','guardian') and jsonb_array_length(coalesce(p_guardians,'[]'::jsonb))=0 then raise exception 'Add at least one parent or guardian contact'; end if;
  if not exists(select 1 from auth.users u where u.id=v_user and u.email_confirmed_at is not null) then raise exception 'Verify your email address before applying'; end if;
  if p_applicant_type in ('parent','guardian') and not exists(
    select 1 from jsonb_array_elements(coalesce(p_guardians,'[]'::jsonb)) as gd(value)
    where coalesce(nullif(lower(trim(gd.value->>'email')),''),(select lower(email) from auth.users where id=v_user))=(select lower(email) from auth.users where id=v_user)
  ) then raise exception 'Add your own verified email to the parent or guardian contact details'; end if;
  if not exists(select 1 from public.schools s where s.id=p_school_id and s.status='active' and s.deleted_at is null) then
    raise exception 'This school is not currently accepting applications';
  end if;
  v_ref := 'ADM-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  insert into public.school_admission_applications(
    school_id,application_reference,capture_source,applicant_type,applicant_user_id,
    learner_first_name,learner_last_name,learner_other_names,learner_phone,learner_email,learner_date_of_birth,learner_sex,
    requested_class_id,requested_academic_year_id,boarding,guardian_details,application_note
  ) values (
    p_school_id,v_ref,'online',p_applicant_type,v_user,
    v_first,v_last,nullif(trim(p_learner->>'other_names'),''),nullif(trim(p_learner->>'phone'),''),nullif(lower(trim(p_learner->>'email')),''),
    nullif(p_learner->>'date_of_birth','')::date,nullif(p_learner->>'sex',''),
    p_requested_class_id,p_requested_academic_year_id,coalesce(p_boarding,false),
    coalesce(p_guardians,'[]'::jsonb),nullif(trim(p_note),'')
  ) returning id into v_id;
  insert into public.school_admission_status_history(school_id,application_id,to_status,actor_user_id,actor_role,note)
  values(p_school_id,v_id,'submitted',v_user,p_applicant_type,'Online application submitted');
  return v_ref;
end;
$$;

create or replace function public.capture_school_admission_application(
  p_school_id uuid,
  p_applicant_type text,
  p_learner jsonb,
  p_guardians jsonb default '[]'::jsonb,
  p_requested_class_id uuid default null,
  p_requested_academic_year_id uuid default null,
  p_boarding boolean default false,
  p_note text default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
  v_ref text;
  v_role text;
  v_applicant_user uuid;
  v_first text := nullif(trim(p_learner->>'first_name'),'');
  v_last text := nullif(trim(p_learner->>'last_name'),'');
begin
  select sm.role::text into v_role from public.school_members sm
  where sm.school_id=p_school_id and sm.user_id=v_user and sm.active=true
    and sm.role::text in ('bursar','assistant_bursar','secretary','assistant_secretary','director_of_studies','assistant_director_of_studies','headteacher','deputy_headteacher','class_teacher','subject_teacher','general_teacher','teacher','registrar','school_director','owner','admin')
  limit 1;
  if v_role is null then raise exception 'Your active school role cannot capture admission applications'; end if;
  if p_applicant_type not in ('parent','guardian','student') then raise exception 'Choose whether the application is from a parent, guardian or student'; end if;
  if v_first is null or v_last is null then raise exception 'Learner first and last names are required'; end if;
  if jsonb_typeof(coalesce(p_guardians,'[]'::jsonb)) <> 'array' then raise exception 'Guardian details must be a list'; end if;
  if p_applicant_type in ('parent','guardian') and not exists(select 1 from jsonb_array_elements(coalesce(p_guardians,'[]'::jsonb)) as gd(value) where nullif(trim(gd.value->>'first_name'),'') is not null and nullif(trim(gd.value->>'last_name'),'') is not null and nullif(trim(gd.value->>'email'),'') is not null) then raise exception 'Enter a parent or guardian name and email so the family can access the application'; end if;
  if p_applicant_type='student' and nullif(trim(p_learner->>'email'),'') is null then raise exception 'Enter the student email address so the learner can access the application'; end if;
  if not exists(select 1 from public.schools s where s.id=p_school_id and s.status='active' and s.deleted_at is null) then
    raise exception 'This school is not currently accepting applications';
  end if;
  select u.id into v_applicant_user
  from auth.users u
  where u.email_confirmed_at is not null
    and (
      (p_applicant_type='student' and lower(u.email)=lower(nullif(trim(p_learner->>'email'),'')))
      or
      (p_applicant_type in ('parent','guardian') and exists(
        select 1 from jsonb_array_elements(coalesce(p_guardians,'[]'::jsonb)) as gd(value)
        where lower(u.email)=lower(nullif(trim(gd.value->>'email'),''))
      ))
    )
  limit 1;
  v_ref := 'ADM-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  insert into public.school_admission_applications(
    school_id,application_reference,capture_source,applicant_type,captured_by,applicant_user_id,
    learner_first_name,learner_last_name,learner_other_names,learner_phone,learner_email,learner_date_of_birth,learner_sex,
    requested_class_id,requested_academic_year_id,boarding,guardian_details,application_note
  ) values (
    p_school_id,v_ref,'school_based',p_applicant_type,v_user,v_applicant_user,
    v_first,v_last,nullif(trim(p_learner->>'other_names'),''),nullif(trim(p_learner->>'phone'),''),nullif(lower(trim(p_learner->>'email')),''),
    nullif(p_learner->>'date_of_birth','')::date,nullif(p_learner->>'sex',''),
    p_requested_class_id,p_requested_academic_year_id,coalesce(p_boarding,false),
    coalesce(p_guardians,'[]'::jsonb),nullif(trim(p_note),'')
  ) returning id into v_id;
  insert into public.school_admission_status_history(school_id,application_id,to_status,actor_user_id,actor_role,note)
  values(p_school_id,v_id,'submitted',v_user,v_role,'Application captured at school');
  return v_ref;
end;
$$;

create or replace function public.update_school_admission_status(
  p_application_id uuid,p_status text,p_note text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  a public.school_admission_applications%rowtype;
  v_role text;
begin
  select * into a from public.school_admission_applications where id=p_application_id for update;
  if not found then raise exception 'Admission application not found'; end if;
  if a.applicant_user_id=(select auth.uid()) then
    if p_status not in ('accepted','withdrawn') then
      raise exception 'Applicants may only accept or withdraw their own offer';
    end if;
    v_role := case when a.capture_source='online' then a.applicant_type else 'applicant' end;
  else
    select sm.role::text into v_role from public.school_members sm
    where sm.school_id=a.school_id and sm.user_id=(select auth.uid()) and sm.active=true
    limit 1;
    if v_role is null then raise exception 'Active school membership required'; end if;
    if v_role not in ('school_director','owner','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','registrar','secretary','assistant_secretary','bursar','assistant_bursar','class_teacher','subject_teacher','general_teacher','teacher') then
      raise exception 'Your role cannot review admission applications';
    end if;
  end if;
  if p_status not in ('under_review','assessment','offered','waitlisted','rejected','accepted','withdrawn') then
    raise exception 'Invalid admission status transition';
  end if;
  if a.status in ('enrolled','rejected','withdrawn') then raise exception 'This application is closed'; end if;
  if not (p_status='withdrawn' and a.applicant_user_id=(select auth.uid())) then
  if a.status='submitted' and p_status not in ('under_review','rejected','waitlisted') then raise exception 'Move the application under review first'; end if;
  if a.status='under_review' and p_status not in ('assessment','offered','waitlisted','rejected') then raise exception 'Invalid review transition'; end if;
  if a.status='assessment' and p_status not in ('offered','waitlisted','rejected') then raise exception 'Invalid assessment transition'; end if;
  if a.status='offered' and p_status not in ('accepted','withdrawn') then raise exception 'Only an offered place can be accepted or withdrawn'; end if;
  if a.status='waitlisted' and p_status not in ('under_review','offered','rejected','withdrawn') then raise exception 'Invalid waitlist transition'; end if;
  if a.status='accepted' and p_status <> 'withdrawn' then raise exception 'Accepted applications await enrolment confirmation'; end if;
  end if;
  if p_status='accepted' and a.status<>'offered' then raise exception 'Only an offered application can be accepted'; end if;
  update public.school_admission_applications set status=p_status,decision_note=coalesce(nullif(trim(p_note),''),decision_note),updated_at=now() where id=p_application_id;
  insert into public.school_admission_status_history(school_id,application_id,from_status,to_status,note,actor_user_id,actor_role)
  values(a.school_id,p_application_id,a.status,p_status,nullif(trim(p_note),''),(select auth.uid()),coalesce(v_role,a.applicant_type));
end;
$$;

create or replace function public.confirm_school_admission_enrolment(
  p_application_id uuid,
  p_class_id uuid,
  p_academic_year_id uuid,
  p_term_id uuid,
  p_stream_id uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  a public.school_admission_applications%rowtype;
  v_role text;
  v_person uuid;
  v_student uuid;
  v_guardian uuid;
  v_guardian_person uuid;
  v_enrolment uuid;
  v_existing_class uuid;
  v_admission_no text;
  g jsonb;
begin
  select * into a from public.school_admission_applications where id=p_application_id for update;
  if not found then raise exception 'Admission application not found'; end if;
  select sm.role::text into v_role from public.school_members sm
  where sm.school_id=a.school_id and sm.user_id=(select auth.uid()) and sm.active=true
    and sm.role::text in ('headteacher','director_of_studies')
  limit 1;
  if v_role is null then raise exception 'Only an active Headteacher or Director of Studies can confirm enrolment'; end if;
  if a.status<>'accepted' then raise exception 'The applicant must accept the admission offer before enrolment confirmation'; end if;
  if exists(select 1 from public.school_admission_enrolment_confirmations c where c.application_id=p_application_id) then
    raise exception 'This application has already been enrolled';
  end if;
  if not exists(select 1 from public.classes c where c.id=p_class_id and c.school_id=a.school_id) then raise exception 'Choose a valid class'; end if;
  if not exists(select 1 from public.academic_years y where y.id=p_academic_year_id and y.school_id=a.school_id) then raise exception 'Choose a valid academic year'; end if;
  if not exists(select 1 from public.terms t where t.id=p_term_id and t.school_id=a.school_id and t.academic_year_id=p_academic_year_id) then raise exception 'Choose a term belonging to the selected academic year'; end if;
  if p_stream_id is not null and not exists(select 1 from public.streams st where st.id=p_stream_id and st.school_id=a.school_id and st.class_id=p_class_id) then raise exception 'Choose a stream belonging to the selected class'; end if;

  if a.student_id is not null then
    v_student:=a.student_id;
  elsif a.applicant_type='student' and a.applicant_user_id is not null then
    select s.id,s.person_id into v_student,v_person
    from public.students s
    where s.school_id=a.school_id and s.auth_user_id=a.applicant_user_id
    order by s.id limit 1;
  end if;

  if a.person_id is not null then
    v_person:=a.person_id;
  elsif v_person is null then
    select p.id into v_person from public.persons p
    where p.school_id=a.school_id
      and lower(p.first_name)=lower(a.learner_first_name)
      and lower(p.last_name)=lower(a.learner_last_name)
      and lower(coalesce(p.other_names,''))=lower(coalesce(a.learner_other_names,''))
      and p.date_of_birth is not distinct from a.learner_date_of_birth
      and (select count(*) from public.persons px
        where px.school_id=a.school_id
          and lower(px.first_name)=lower(a.learner_first_name)
          and lower(px.last_name)=lower(a.learner_last_name)
          and lower(coalesce(px.other_names,''))=lower(coalesce(a.learner_other_names,''))
          and px.date_of_birth is not distinct from a.learner_date_of_birth)=1
    limit 1;
    if v_person is null then
      insert into public.persons(school_id,first_name,last_name,other_names,date_of_birth,sex,phone,email)
      values(a.school_id,a.learner_first_name,a.learner_last_name,a.learner_other_names,a.learner_date_of_birth,a.learner_sex,a.learner_phone,a.learner_email)
      returning id into v_person;
    end if;
  end if;

  if v_student is null then
    select st.id into v_student from public.students st
    where st.school_id=a.school_id and st.person_id=v_person
    order by st.id limit 1;
  end if;
  update public.persons set phone=coalesce(phone,a.learner_phone),email=coalesce(email,a.learner_email)
  where id=v_person and school_id=a.school_id;

  if v_student is null then
    v_admission_no := 'ADM-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
    insert into public.students(school_id,person_id,admission_no,status,boarding,auth_user_id)
    values(a.school_id,v_person,v_admission_no,'enrolled',a.boarding,
      case when a.applicant_type='student' or (a.capture_source='school_based' and lower(coalesce(a.learner_email,''))=(select lower(email) from auth.users where id=a.applicant_user_id and email_confirmed_at is not null)) then a.applicant_user_id else null end)
    returning id into v_student;
  end if;

  if a.applicant_user_id is not null and (
    a.applicant_type='student'
    or (a.capture_source='school_based' and lower(coalesce(a.learner_email,''))=(select lower(email) from auth.users where id=a.applicant_user_id and email_confirmed_at is not null))
  ) then
    update public.students set auth_user_id=coalesce(auth_user_id,a.applicant_user_id)
    where id=v_student and school_id=a.school_id;
  end if;

  for g in select value from jsonb_array_elements(coalesce(a.guardian_details,'[]'::jsonb)) loop
    if nullif(trim(g->>'first_name'),'') is null or nullif(trim(g->>'last_name'),'') is null then continue; end if;
    select p.id into v_guardian_person from public.persons p
    where p.school_id=a.school_id
      and lower(coalesce(p.email,''))=coalesce(nullif(lower(trim(g->>'email')),''),(select lower(email) from auth.users where id=a.applicant_user_id and a.capture_source='online' and a.applicant_type in ('parent','guardian')))
    order by p.created_at limit 1;
    if v_guardian_person is null then
      insert into public.persons(school_id,first_name,last_name,other_names,phone,email)
      values(a.school_id,trim(g->>'first_name'),trim(g->>'last_name'),nullif(trim(g->>'other_names'),''),nullif(trim(g->>'phone'),''),coalesce(nullif(lower(trim(g->>'email')),''),(select lower(email) from auth.users where id=a.applicant_user_id and a.applicant_type in ('parent','guardian'))))
      returning id into v_guardian_person;
    end if;
    select gd.id into v_guardian from public.guardians gd
    where gd.school_id=a.school_id and gd.person_id=v_guardian_person
    order by gd.id limit 1;
    if v_guardian is null then
      insert into public.guardians(school_id,person_id,auth_user_id)
      values(a.school_id,v_guardian_person,case when a.applicant_user_id is not null and (select email_confirmed_at from auth.users where id=a.applicant_user_id) is not null and coalesce(nullif(lower(trim(g->>'email')),''),(select lower(email) from auth.users where id=a.applicant_user_id))=(select lower(email) from auth.users where id=a.applicant_user_id) then a.applicant_user_id else null end)
      returning id into v_guardian;
    elsif a.applicant_user_id is not null then
      update public.guardians set auth_user_id=coalesce(auth_user_id,a.applicant_user_id)
      where id=v_guardian and (select email_confirmed_at from auth.users where id=a.applicant_user_id) is not null and coalesce(nullif(lower(trim(g->>'email')),''),(select lower(email) from auth.users where id=a.applicant_user_id and a.capture_source='online' and a.applicant_type in ('parent','guardian')) )=(select lower(email) from auth.users where id=a.applicant_user_id);
    end if;
    insert into public.student_guardians(school_id,student_id,guardian_id,relationship,pays_fees,primary_sms)
    values(a.school_id,v_student,v_guardian,coalesce(nullif(trim(g->>'relationship'),''),'Guardian'),coalesce((g->>'pays_fees')::boolean,false),coalesce((g->>'primary_sms')::boolean,false))
    on conflict(student_id,guardian_id) do nothing;
  end loop;

  update public.students set status='enrolled',boarding=a.boarding where id=v_student and school_id=a.school_id;
  insert into public.school_student_enrolments(school_id,student_id,class_id,academic_year_id,term_id,roll_number,status,enrolled_on,stream_id)
  values(a.school_id,v_student,p_class_id,p_academic_year_id,p_term_id,null,'active',current_date,p_stream_id)
  on conflict(school_id,student_id,academic_year_id,term_id) do nothing
  returning id into v_enrolment;
  if v_enrolment is null then
    select e.id,e.class_id into v_enrolment,v_existing_class
    from public.school_student_enrolments e
    where e.school_id=a.school_id and e.student_id=v_student
      and e.academic_year_id=p_academic_year_id and e.term_id=p_term_id
    for update;
    if v_existing_class is distinct from p_class_id then
      raise exception 'This learner already has an enrolment in a different class for the selected term';
    end if;
    update public.school_student_enrolments set status='active'
    where id=v_enrolment and school_id=a.school_id;
  end if;

  insert into public.school_admission_enrolment_confirmations(school_id,application_id,student_id,enrolment_id,confirmed_by,confirmed_role)
  values(a.school_id,p_application_id,v_student,v_enrolment,(select auth.uid()),v_role);

  update public.school_admission_applications
  set status='enrolled',person_id=v_person,student_id=v_student,updated_at=now()
  where id=p_application_id;
  insert into public.school_admission_status_history(school_id,application_id,from_status,to_status,note,actor_user_id,actor_role)
  values(a.school_id,p_application_id,'accepted','enrolled','Enrolment confirmed and learner registered',(select auth.uid()),v_role);
  return v_student;
end;
$$;

create or replace function public.link_school_admission_applications()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_email text;
  v_count integer := 0;
begin
  if v_user is null then raise exception 'Sign in to link your admission applications'; end if;
  select lower(u.email) into v_email from auth.users u
  where u.id=v_user and u.email_confirmed_at is not null;
  if v_email is null then raise exception 'Verify your email address before linking applications'; end if;

  update public.school_admission_applications a
  set applicant_user_id=v_user,updated_at=now()
  where a.applicant_user_id is null
    and a.capture_source='school_based'
    and exists(select 1 from public.schools s where s.id=a.school_id and s.status='active' and s.deleted_at is null)
    and (
      lower(coalesce(a.learner_email,''))=v_email
      or exists(
        select 1 from jsonb_array_elements(coalesce(a.guardian_details,'[]'::jsonb)) as gd(value)
        where lower(coalesce(gd.value->>'email',''))=v_email
      )
    );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.submit_school_admission_application(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) from public,anon;
revoke all on function public.capture_school_admission_application(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) from public,anon;
revoke all on function public.update_school_admission_status(uuid,text,text) from public,anon;
revoke all on function public.confirm_school_admission_enrolment(uuid,uuid,uuid,uuid,uuid) from public,anon;
revoke all on function public.link_school_admission_applications() from public,anon;
grant execute on function public.submit_school_admission_application(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) to authenticated;
grant execute on function public.capture_school_admission_application(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) to authenticated;
grant execute on function public.update_school_admission_status(uuid,text,text) to authenticated;
grant execute on function public.confirm_school_admission_enrolment(uuid,uuid,uuid,uuid,uuid) to authenticated;
grant execute on function public.link_school_admission_applications() to authenticated;

-- Explicit Data API grants: RLS remains the row-level authority.
revoke all on public.school_admission_applications,public.school_admission_status_history,public.school_admission_enrolment_confirmations from public,anon,authenticated;
grant select on public.school_admission_applications,public.school_admission_status_history,public.school_admission_enrolment_confirmations to authenticated;
grant select on public.schools,public.classes,public.academic_years,public.terms,public.streams to anon,authenticated;

-- Public school structure is safe to display on the admission form; private learner data remains protected.
drop policy if exists "public active schools for admissions" on public.schools;
create policy "public active schools for admissions" on public.schools
for select to anon, authenticated using (status='active' and deleted_at is null);

drop policy if exists "public active school classes for admissions" on public.classes;
create policy "public active school classes for admissions" on public.classes
for select to anon, authenticated using (
  exists(select 1 from public.schools s where s.id=school_id and s.status='active' and s.deleted_at is null)
);

drop policy if exists "public active school years for admissions" on public.academic_years;
create policy "public active school years for admissions" on public.academic_years
for select to anon, authenticated using (
  exists(select 1 from public.schools s where s.id=school_id and s.status='active' and s.deleted_at is null)
);

drop policy if exists "public active school streams for admissions" on public.streams;
create policy "public active school streams for admissions" on public.streams
for select to anon, authenticated using (
  exists(select 1 from public.schools s where s.id=school_id and s.status='active' and s.deleted_at is null)
);

drop policy if exists "public active school terms for admissions" on public.terms;
create policy "public active school terms for admissions" on public.terms
for select to anon, authenticated using (
  exists(select 1 from public.schools s where s.id=school_id and s.status='active' and s.deleted_at is null)
);
