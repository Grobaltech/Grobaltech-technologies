create or replace function public.sync_grobaltech_feature_application()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  payload jsonb := to_jsonb(new);
  applicant uuid;
  record_id text;
  display_name text;
  raw_status text;
  application_status text;
  feature text;
begin
  applicant := coalesce(
    nullif(payload->>'applicant_user_id','')::uuid,
    nullif(payload->>'submitted_by','')::uuid,
    nullif(payload->>'user_id','')::uuid,
    nullif(payload->>'created_by','')::uuid
  );
  if applicant is null then return new; end if;
  record_id := coalesce(payload->>'id', gen_random_uuid()::text);
  display_name := coalesce(
    nullif(payload->>'institution_name',''),
    nullif(payload->>'school_name',''),
    nullif(payload->>'organisation_name',''),
    nullif(payload->>'name',''),
    nullif(payload->>'title',''),
    initcap(replace(tg_table_name, '_', ' ')) || ' application'
  );
  raw_status := lower(coalesce(nullif(payload->>'status',''), 'pending'));
  application_status := case raw_status
    when 'reviewing' then 'under_review'
    when 'more_info' then 'needs_information'
    when 'active' then 'approved'
    else raw_status
  end;
  if application_status not in ('draft','pending','under_review','approved','rejected','needs_information','suspended','cancelled') then
    application_status := 'pending';
  end if;
  feature := case
    when tg_table_name like '%school%' then 'school_management'
    when tg_table_name like '%hospital%' then 'hospital_management'
    when tg_table_name like '%lending%' then 'money_lending'
    when tg_table_name like '%social%' then 'social_publisher'
    else tg_table_name
  end;
  insert into public.grobaltech_applications
    (user_id, feature_key, application_name, status, details, source_record_id, source_table)
  values
    (applicant, feature, display_name, application_status, payload, record_id, tg_table_name)
  on conflict (source_table, source_record_id)
    where source_table is not null and source_record_id is not null
  do update set application_name = excluded.application_name,
                status = excluded.status,
                details = excluded.details,
                updated_at = now();
  return new;
end;
$$;
revoke all on function public.sync_grobaltech_feature_application() from public;
grant execute on function public.sync_grobaltech_feature_application() to authenticated;
