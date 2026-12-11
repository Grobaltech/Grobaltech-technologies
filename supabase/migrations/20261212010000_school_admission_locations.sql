-- Store applicant contact location and learner residence separately on each admission.
alter table public.school_admission_applications
  add column if not exists applicant_location jsonb not null default '{}'::jsonb,
  add column if not exists learner_location jsonb not null default '{}'::jsonb;

alter table public.school_admission_applications
  drop constraint if exists school_admission_applications_applicant_location_object_check,
  add constraint school_admission_applications_applicant_location_object_check
    check (jsonb_typeof(applicant_location) = 'object'),
  drop constraint if exists school_admission_applications_learner_location_object_check,
  add constraint school_admission_applications_learner_location_object_check
    check (jsonb_typeof(learner_location) = 'object');

-- Keep the original validated submission/capture functions as the source of
-- admission policy, identity checks, audit history and tenant validation.
-- These wrappers persist the two location objects immediately after creation.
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
declare
  v_reference text;
begin
  v_reference := public.submit_school_admission_application(
    p_school_id,p_applicant_type,p_learner,p_guardians,
    p_requested_class_id,p_requested_academic_year_id,p_boarding,p_note
  );
  update public.school_admission_applications
  set applicant_location=coalesce(p_learner->'applicant_location','{}'::jsonb),
      learner_location=coalesce(p_learner->'learner_location','{}'::jsonb),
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
declare
  v_reference text;
begin
  v_reference := public.capture_school_admission_application(
    p_school_id,p_applicant_type,p_learner,p_guardians,
    p_requested_class_id,p_requested_academic_year_id,p_boarding,p_note
  );
  update public.school_admission_applications
  set applicant_location=coalesce(p_learner->'applicant_location','{}'::jsonb),
      learner_location=coalesce(p_learner->'learner_location','{}'::jsonb),
      updated_at=now()
  where school_id=p_school_id and application_reference=v_reference;
  return v_reference;
end;
$$;

revoke all on function public.submit_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) from public,anon;
revoke all on function public.capture_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) from public,anon;
grant execute on function public.submit_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) to authenticated;
grant execute on function public.capture_school_admission_application_with_location(uuid,text,jsonb,jsonb,uuid,uuid,boolean,text) to authenticated;
