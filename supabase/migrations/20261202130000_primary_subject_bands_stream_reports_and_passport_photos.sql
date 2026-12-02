-- Primary class-band curriculum, class streams, and secure learner passport photos.
alter table public.students
  add column if not exists passport_photo_path text;

alter table public.school_student_enrolments
  add column if not exists stream_id uuid references public.streams(id) on delete set null;

alter table public.school_term_reports
  add column if not exists stream_id uuid references public.streams(id) on delete set null;

alter table public.school_academic_settings
  add column if not exists primary_subject_policy jsonb not null default '{}'::jsonb;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('learner-passport-photos','learner-passport-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "School members view learner passport photos" on storage.objects;
create policy "School members view learner passport photos" on storage.objects
for select to authenticated
using (
  bucket_id='learner-passport-photos'
  and private.has_school_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','admin','registrar','teacher','school_director','headteacher','deputy_headteacher','class_teacher','subject_teacher','general_teacher','director_of_studies','assistant_director_of_studies']::public.member_role[]
  )
);

drop policy if exists "School staff upload learner passport photos" on storage.objects;
create policy "School staff upload learner passport photos" on storage.objects
for insert to authenticated
with check (
  bucket_id='learner-passport-photos'
  and private.has_school_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','admin','registrar','school_director','headteacher']::public.member_role[]
  )
);

drop policy if exists "School staff update learner passport photos" on storage.objects;
create policy "School staff update learner passport photos" on storage.objects
for update to authenticated
using (
  bucket_id='learner-passport-photos'
  and private.has_school_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','admin','registrar','school_director','headteacher']::public.member_role[]
  )
)
with check (
  bucket_id='learner-passport-photos'
  and private.has_school_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','admin','registrar','school_director','headteacher']::public.member_role[]
  )
);

drop policy if exists "School staff delete learner passport photos" on storage.objects;
create policy "School staff delete learner passport photos" on storage.objects
for delete to authenticated
using (
  bucket_id='learner-passport-photos'
  and private.has_school_role(
    ((storage.foldername(name))[1])::uuid,
    array['owner','admin','registrar','school_director','headteacher']::public.member_role[]
  )
);

insert into public.curriculum_subjects(code,name,category,is_active)
values ('PENG','English','primary',true),('RE','Religious Education','primary',true)
on conflict (code) do update
set name=excluded.name,category=excluded.category,is_active=true;

update public.curriculum_subjects set name='Literacy 1' where code='LIT1';
update public.curriculum_subjects set name='Literacy 2' where code='LIT2';
update public.curriculum_subjects set name='Religious Education (R.E.)' where code='RE';
update public.curriculum_subjects set name='Social Studies (SST)' where code='SST';

-- These defaults are stored per tenant; schools can edit their own policy.
insert into public.school_academic_settings(school_id,primary_subject_policy,updated_at)
values (
  '119f38fc-0653-43a9-a38e-5c487a67e35c',
  '{"p1_p3":["PENG","MATH","LIT1","LIT2","RE"],"p4_p7":["PENG","MATH","SCI","SST"]}'::jsonb,
  now()
)
on conflict (school_id) do update
set primary_subject_policy=excluded.primary_subject_policy,updated_at=now();

insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
select
  '119f38fc-0653-43a9-a38e-5c487a67e35c'::uuid,
  s.id,'primary',true
from public.curriculum_subjects s
where s.code in ('PENG','MATH','LIT1','LIT2','RE','SCI','SST')
on conflict (school_id,subject_id,cycle_code) do update
set enabled=true;

-- Existing demo enrolments belong to the only currently configured stream per class.
update public.school_student_enrolments e
set stream_id=s.id
from public.streams s
where e.school_id=s.school_id
  and e.class_id=s.class_id
  and e.stream_id is null
  and s.name='A'
  and e.school_id='119f38fc-0653-43a9-a38e-5c487a67e35c';

update public.school_term_reports r
set stream_id=e.stream_id
from public.school_student_enrolments e
where r.school_id=e.school_id
  and r.student_id=e.student_id
  and r.academic_year_id=e.academic_year_id
  and r.term_id=e.term_id
  and r.stream_id is null
  and e.stream_id is not null;
