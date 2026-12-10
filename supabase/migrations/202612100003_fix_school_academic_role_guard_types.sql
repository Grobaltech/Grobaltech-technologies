-- The academic workflow and report guards use an empty search_path.
-- Qualify public.member_role explicitly so role checks work at runtime.
create or replace function private.guard_school_assessment_workflow()
returns trigger
language plpgsql
set search_path to ''
as $function$
declare
  is_assigned_teacher boolean;
  is_school_leader boolean;
begin
  is_school_leader := private.has_school_role(old.school_id,array[
    'owner'::public.member_role,'admin'::public.member_role,'school_director'::public.member_role,
    'headteacher'::public.member_role,'deputy_headteacher'::public.member_role,
    'director_of_studies'::public.member_role,'assistant_director_of_studies'::public.member_role
  ]) or private.is_platform_admin();

  select exists(
    select 1 from public.school_teacher_assignments ta
    where ta.school_id=old.school_id
      and ta.class_id=old.class_id
      and ta.subject_id=old.subject_id
      and ta.academic_year_id=old.academic_year_id
      and ta.teacher_user_id=(select auth.uid())
      and ta.active=true
  ) into is_assigned_teacher;

  if new.status is not distinct from old.status then
    if not is_school_leader and
      (to_jsonb(new) - array['updated_at']) is distinct from (to_jsonb(old) - array['updated_at']) then
      raise exception 'Teachers may only submit their assigned examination results.';
    end if;
    return new;
  end if;

  if old.status in ('draft','open') and new.status='marked' and (is_assigned_teacher or is_school_leader)
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status='marked' and new.status='marked' and is_assigned_teacher
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status in ('draft','open','marked') and new.status='submitted' and is_assigned_teacher
     and (to_jsonb(new) - array['status','submitted_by','submitted_at','updated_at']) =
         (to_jsonb(old) - array['status','submitted_by','submitted_at','updated_at']) then
    new.submitted_by := (select auth.uid());
    new.submitted_at := now();
    return new;
  end if;

  if old.status='submitted' and new.status in ('dos_reviewed','marked')
     and private.has_school_role(old.school_id,array['director_of_studies'::public.member_role])
     and (to_jsonb(new) - array['status','dos_reviewed_by','dos_reviewed_at','updated_at']) =
         (to_jsonb(old) - array['status','dos_reviewed_by','dos_reviewed_at','updated_at']) then
    if new.status='dos_reviewed' then
      new.dos_reviewed_by := (select auth.uid());
      new.dos_reviewed_at := now();
    end if;
    return new;
  end if;

  if old.status='dos_reviewed' and new.status='marked'
     and private.has_school_role(old.school_id,array['director_of_studies'::public.member_role])
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status='approved' and new.status='marked'
     and private.has_school_role(old.school_id,array['headteacher'::public.member_role])
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status in ('submitted','dos_reviewed') and new.status='marked'
     and private.has_school_role(old.school_id,array['headteacher'::public.member_role])
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  if old.status='dos_reviewed' and new.status='approved'
     and private.has_school_role(old.school_id,array['headteacher'::public.member_role])
     and (to_jsonb(new) - array['status','approved_by','approved_at','updated_at']) =
         (to_jsonb(old) - array['status','approved_by','approved_at','updated_at']) then
    new.approved_by := (select auth.uid());
    new.approved_at := now();
    return new;
  end if;

  if old.status='approved' and new.status='published'
     and private.has_school_role(old.school_id,array['headteacher'::public.member_role])
     and (to_jsonb(new) - array['status','published_by','published_at','updated_at']) =
         (to_jsonb(old) - array['status','published_by','published_at','updated_at']) then
    new.published_by := (select auth.uid());
    new.published_at := now();
    return new;
  end if;

  if is_school_leader and new.status is not distinct from old.status then
    return new;
  end if;

  raise exception 'This examination cannot move from % to % under your school role.',old.status,new.status;
end;
$function$;

create or replace function private.guard_school_term_report_role_updates()
returns trigger
language plpgsql
set search_path to ''
as $function$
declare
  unchanged_except_class_remark boolean;
  unchanged_except_dos_remark boolean;
begin
  if private.is_platform_admin() or private.has_school_role(old.school_id,array[
    'owner'::public.member_role,'admin'::public.member_role,
    'school_director'::public.member_role,'headteacher'::public.member_role
  ]) then
    return new;
  end if;

  unchanged_except_class_remark :=
    (to_jsonb(new) - array['class_teacher_remarks','updated_at']) =
    (to_jsonb(old) - array['class_teacher_remarks','updated_at']);
  unchanged_except_dos_remark :=
    (to_jsonb(new) - array['director_of_studies_remarks','updated_at']) =
    (to_jsonb(old) - array['director_of_studies_remarks','updated_at']);

  if private.has_school_role(old.school_id,array['class_teacher'::public.member_role])
     and unchanged_except_class_remark
     and exists(
       select 1 from public.school_teacher_assignments ta
       where ta.school_id=old.school_id and ta.class_id=old.class_id
         and ta.academic_year_id=old.academic_year_id
         and ta.teacher_user_id=(select auth.uid())
         and ta.is_class_teacher=true and ta.active=true
     ) then
    return new;
  end if;

  if private.has_school_role(old.school_id,array['director_of_studies'::public.member_role])
     and unchanged_except_dos_remark then
    return new;
  end if;

  raise exception 'Your school role cannot change these report-card fields.';
end;
$function$;
