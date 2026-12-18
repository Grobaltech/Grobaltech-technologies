create table if not exists public.school_syllabuses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  class_id uuid not null references public.classes(id) on delete restrict,
  subject_id uuid not null references public.curriculum_subjects(id) on delete restrict,
  teacher_user_id uuid not null references auth.users(id) on delete restrict,
  title text not null check (length(btrim(title)) > 0),
  content text not null default '',
  status text not null default 'draft' check (status in ('draft','submitted','locked')),
  last_review_outcome text check (last_review_outcome in ('approved','rejected','failed')),
  review_comment text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_syllabuses_one_per_subject_class_year unique (school_id, academic_year_id, class_id, subject_id)
);

create index if not exists school_syllabuses_school_status_idx
  on public.school_syllabuses (school_id, status, updated_at desc);
create index if not exists school_syllabuses_teacher_idx
  on public.school_syllabuses (school_id, teacher_user_id, updated_at desc);

alter table public.school_syllabuses enable row level security;

grant select, insert, update on public.school_syllabuses to authenticated;

create policy "school syllabus members read own or review queue"
on public.school_syllabuses for select to authenticated
using (
  private.is_platform_admin()
  or (
    teacher_user_id = (select auth.uid())
    and private.has_school_role(school_id, array['class_teacher'::public.member_role,'subject_teacher'::public.member_role,'teacher'::public.member_role,'general_teacher'::public.member_role])
  )
  or private.has_school_role(school_id, array['director_of_studies'::public.member_role])
);

create policy "assigned teachers create syllabus drafts"
on public.school_syllabuses for insert to authenticated
with check (
  teacher_user_id = (select auth.uid())
  and status = 'draft'
  and private.has_school_role(school_id, array['class_teacher'::public.member_role,'subject_teacher'::public.member_role,'teacher'::public.member_role,'general_teacher'::public.member_role])
  and exists (
    select 1 from public.school_teacher_assignments a
    where a.school_id = school_syllabuses.school_id
      and a.academic_year_id = school_syllabuses.academic_year_id
      and a.class_id = school_syllabuses.class_id
      and a.subject_id = school_syllabuses.subject_id
      and a.teacher_user_id = (select auth.uid())
      and a.active = true
  )
);

create policy "teachers edit drafts and DOS reviews submissions"
on public.school_syllabuses for update to authenticated
using (
  (
    teacher_user_id = (select auth.uid())
    and status = 'draft'
    and private.has_school_role(school_id, array['class_teacher'::public.member_role,'subject_teacher'::public.member_role,'teacher'::public.member_role,'general_teacher'::public.member_role])
  )
  or (
    status = 'submitted'
    and private.has_school_role(school_id, array['director_of_studies'::public.member_role])
  )
)
with check (
  (
    teacher_user_id = (select auth.uid())
    and private.has_school_role(school_id, array['class_teacher'::public.member_role,'subject_teacher'::public.member_role,'teacher'::public.member_role,'general_teacher'::public.member_role])
  )
  or private.has_school_role(school_id, array['director_of_studies'::public.member_role])
);

create or replace function private.guard_school_syllabus_workflow()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_teacher_roles public.member_role[] := array[
    'class_teacher'::public.member_role,
    'subject_teacher'::public.member_role,
    'teacher'::public.member_role,
    'general_teacher'::public.member_role
  ];
  v_is_teacher boolean;
  v_is_dos boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication required to manage a school syllabus';
  end if;

  v_is_teacher := private.has_school_role(coalesce(new.school_id, old.school_id), v_teacher_roles);
  v_is_dos := private.has_school_role(coalesce(new.school_id, old.school_id), array['director_of_studies'::public.member_role]);

  if tg_op = 'INSERT' then
    if not v_is_teacher or new.teacher_user_id <> auth.uid() then
      raise exception 'Only the assigned subject teacher can prepare this syllabus';
    end if;
    if new.status <> 'draft' or new.last_review_outcome is not null or new.reviewed_at is not null or new.reviewed_by is not null then
      raise exception 'A new syllabus must begin as a draft';
    end if;
    if not exists (
      select 1 from public.academic_years y
      join public.classes c on c.id = new.class_id and c.school_id = new.school_id
      join public.school_teacher_assignments a
        on a.school_id = new.school_id
       and a.academic_year_id = new.academic_year_id
       and a.class_id = new.class_id
       and a.subject_id = new.subject_id
       and a.teacher_user_id = new.teacher_user_id
       and a.active = true
      where y.id = new.academic_year_id and y.school_id = new.school_id
    ) then
      raise exception 'You can only prepare a syllabus for a subject, class and academic year assigned to you';
    end if;
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.id <> old.id
      or new.school_id <> old.school_id
      or new.academic_year_id <> old.academic_year_id
      or new.class_id <> old.class_id
      or new.subject_id <> old.subject_id
      or new.teacher_user_id <> old.teacher_user_id
      or new.created_at <> old.created_at then
      raise exception 'The school, academic year, class, subject and author of a syllabus cannot be changed';
    end if;

    if v_is_teacher and old.teacher_user_id = auth.uid() then
      if old.status <> 'draft' then
        raise exception 'A submitted or locked syllabus cannot be edited by a teacher';
      end if;
      if new.status not in ('draft','submitted') then
        raise exception 'Teachers can only save or submit a syllabus';
      end if;
      if new.last_review_outcome is distinct from old.last_review_outcome
        or new.review_comment is distinct from old.review_comment
        or new.reviewed_at is distinct from old.reviewed_at
        or new.reviewed_by is distinct from old.reviewed_by then
        raise exception 'Only the Director of Studies can record a syllabus review decision';
      end if;
      if new.status = 'submitted' and (length(btrim(new.title)) = 0 or length(btrim(new.content)) = 0) then
        raise exception 'Add the syllabus title and content before submitting it';
      end if;
      if old.status = 'draft' and new.status = 'submitted' then
        new.submitted_at := now();
      else
        new.submitted_at := old.submitted_at;
      end if;
      new.updated_at := now();
      return new;
    end if;

    if v_is_dos and old.status = 'submitted' then
      if (to_jsonb(new) - array['status','last_review_outcome','review_comment','reviewed_at','reviewed_by','updated_at'])
         <> (to_jsonb(old) - array['status','last_review_outcome','review_comment','reviewed_at','reviewed_by','updated_at']) then
        raise exception 'The Director of Studies can review a submission but cannot rewrite the teacher syllabus';
      end if;
      if new.status = 'locked' then
        new.last_review_outcome := 'approved';
        new.review_comment := nullif(btrim(new.review_comment), '');
      elsif new.status = 'draft' then
        if new.last_review_outcome not in ('rejected','failed') then
          raise exception 'A returned syllabus must be marked rejected or failed';
        end if;
        if length(btrim(coalesce(new.review_comment,''))) = 0 then
          raise exception 'Add review comments before returning a syllabus to the teacher';
        end if;
      else
        raise exception 'The DOS can approve, reject or mark a submitted syllabus as failed';
      end if;
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
      new.updated_at := now();
      return new;
    end if;

    raise exception 'You do not have permission to change this syllabus in its current status';
  end if;

  raise exception 'Unsupported syllabus operation';
end;
$function$;

drop trigger if exists guard_school_syllabus_workflow on public.school_syllabuses;
create trigger guard_school_syllabus_workflow
before insert or update on public.school_syllabuses
for each row execute function private.guard_school_syllabus_workflow();

revoke all on function private.guard_school_syllabus_workflow() from public, anon, authenticated;
