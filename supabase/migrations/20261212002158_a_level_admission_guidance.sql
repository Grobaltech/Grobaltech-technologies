-- Persist A-Level UCE performance, AI guidance and the learner's three manual preferences.
-- The payload remains tenant-scoped on the existing admission application row.
alter table public.school_admission_applications
  add column if not exists academic_profile jsonb not null default '{}'::jsonb;

alter table public.school_admission_applications
  drop constraint if exists school_admission_applications_academic_profile_object_check,
  add constraint school_admission_applications_academic_profile_object_check
    check (jsonb_typeof(academic_profile) = 'object');

create or replace function public.submit_school_admission_application_with_location(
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
declare v_reference text;
begin
  if jsonb_typeof(coalesce(p_learner->'academic_profile','{}'::jsonb)) <> 'object' then
    raise exception 'Academic profile must be an object';
  end if;
  v_reference := public.submit_school_admission_application(
    p_school_id,p_applicant_type,p_learner,p_guardians,
    p_requested_class_id,p_requested_academic_year_id,p_boarding,p_note
  );
  update public.school_admission_applications
  set applicant_location=coalesce(p_learner->'applicant_location','{}'::jsonb),
      learner_location=coalesce(p_learner->'learner_location','{}'::jsonb),
      academic_profile=coalesce(p_learner->'academic_profile','{}'::jsonb),
      updated_at=now()
  where school_id=p_school_id and application_reference=v_reference;
  return v_reference;
end;
$$;

create or replace function public.capture_school_admission_application_with_location(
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
declare v_reference text;
begin
  if jsonb_typeof(coalesce(p_learner->'academic_profile','{}'::jsonb)) <> 'object' then
    raise exception 'Academic profile must be an object';
  end if;
  v_reference := public.capture_school_admission_application(
    p_school_id,p_applicant_type,p_learner,p_guardians,
    p_requested_class_id,p_requested_academic_year_id,p_boarding,p_note
  );
  update public.school_admission_applications
  set applicant_location=coalesce(p_learner->'applicant_location','{}'::jsonb),
      learner_location=coalesce(p_learner->'learner_location','{}'::jsonb),
      academic_profile=coalesce(p_learner->'academic_profile','{}'::jsonb),
      updated_at=now()
  where school_id=p_school_id and application_reference=v_reference;
  return v_reference;
end;
$$;

revoke all on function public.submit_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) from public,anon;
revoke all on function public.capture_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) from public,anon;
grant execute on function public.submit_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) to authenticated;
grant execute on function public.capture_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) to authenticated;
