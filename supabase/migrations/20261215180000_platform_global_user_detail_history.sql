CREATE OR REPLACE FUNCTION private.platform_get_user_detail(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_account jsonb;
  v_memberships jsonb;
  v_applications jsonb;
  v_activity jsonb;
begin
  if (select auth.uid()) is null or not private.is_super_admin() then
    raise exception 'Super administrator access required'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'user_id', u.id,
    'email', u.email,
    'phone', coalesce(p.phone, u.phone),
    'display_name', coalesce(
      nullif(trim(p.display_name), ''),
      nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Grobaltech User'
    ),
    'created_at', u.created_at,
    'updated_at', u.updated_at,
    'email_confirmed_at', u.email_confirmed_at,
    'phone_confirmed_at', u.phone_confirmed_at,
    'last_sign_in_at', u.last_sign_in_at,
    'banned_until', u.banned_until,
    'deleted_at', u.deleted_at,
    'is_anonymous', u.is_anonymous,
    'is_sso_user', u.is_sso_user,
    'account_status', case
      when u.deleted_at is not null then 'deleted'
      when u.banned_until is not null and u.banned_until > now() then 'banned'
      else 'active'
    end,
    'professional_title', p.professional_title,
    'occupation', p.occupation,
    'biography', p.biography,
    'avatar_url', p.avatar_url,
    'country', p.country,
    'district', p.district,
    'city', p.city,
    'website_url', p.website_url,
    'profile_visibility', p.profile_visibility,
    'onboarding_completed_at', p.onboarding_completed_at,
    'profile_created_at', p.created_at,
    'profile_updated_at', p.updated_at,
    'auth_providers', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'provider', i.provider,
          'created_at', i.created_at,
          'last_sign_in_at', i.last_sign_in_at
        ) order by i.provider
      )
      from auth.identities i
      where i.user_id = u.id
    ), '[]'::jsonb)
  )
  into v_account
  from auth.users u
  left join public.grobaltech_user_profiles p on p.user_id = u.id
  where u.id = p_user_id;

  if v_account is null then
    return null;
  end if;

  select jsonb_build_object(
    'platforms', pu.platforms,
    'memberships', pu.memberships
  )
  into v_memberships
  from public.platform_list_all_users(null) pu
  where pu.user_id = p_user_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', ga.id,
      'feature_key', ga.feature_key,
      'application_name', ga.application_name,
      'status', ga.status,
      'created_at', ga.created_at,
      'updated_at', ga.updated_at,
      'approved_at', ga.approved_at,
      'provisioning_status', ga.provisioning_status
    ) order by ga.created_at desc
  ), '[]'::jsonb)
  into v_applications
  from public.grobaltech_applications ga
  where ga.user_id = p_user_id;

  with events as (
    select
      'platform-' || pal.id::text as event_id,
      'Grobaltech Administration'::text as platform,
      'Grobaltech'::text as organisation,
      pal.action::text as action,
      pal.entity_type::text as entity_type,
      pal.entity_id::text as entity_id,
      pal.actor_user_id,
      pal.created_at as occurred_at,
      case when pal.actor_user_id = p_user_id
        then 'User performed a Grobaltech administration action'
        else 'A Grobaltech administrator action affected this account'
      end::text as summary
    from public.platform_audit_logs pal
    where pal.actor_user_id = p_user_id or pal.entity_id = p_user_id::text

    union all

    select
      'lending-' || lal.id::text,
      'Money Lending',
      li.name::text,
      lal.action::text,
      lal.entity_type::text,
      null::text,
      lal.actor_user_id,
      lal.created_at,
      concat_ws(' ', replace(lal.action, '_', ' '), replace(lal.entity_type, '_', ' '))
    from public.lending_audit_logs lal
    join public.lending_institutions li on li.id = lal.institution_id
    where lal.actor_user_id = p_user_id

    union all

    select
      'social-' || sal.id::text,
      'Social Publisher',
      sw.name::text,
      sal.action::text,
      sal.entity_type::text,
      null::text,
      sal.actor_user_id,
      sal.created_at,
      concat_ws(' ', replace(sal.action, '_', ' '), replace(sal.entity_type, '_', ' '))
    from public.social_audit_logs sal
    join public.social_workspaces sw on sw.id = sal.workspace_id
    where sal.actor_user_id = p_user_id

    union all

    select
      'hospital-audit-' || hal.id::text,
      'Hospital EMR',
      h.name::text,
      hal.action::text,
      'hospital record event'::text,
      null::text,
      hal.actor_user_id,
      hal.created_at,
      'Hospital system record activity; clinical record contents are not shown'
    from public.hospital_audit_logs hal
    join public.hospitals h on h.id = hal.hospital_id
    where hal.actor_user_id = p_user_id

    union all

    select
      'hospital-helpdesk-' || he.id::text,
      'Hospital EMR',
      h.name::text,
      he.event_type::text,
      'helpdesk event'::text,
      null::text,
      he.actor_user_id,
      he.created_at,
      'Hospital helpdesk workflow event'
    from public.hospital_helpdesk_events he
    join public.hospitals h on h.id = he.hospital_id
    where he.actor_user_id = p_user_id

    union all

    select
      'hospital-queue-' || qe.id::text,
      'Hospital EMR',
      h.name::text,
      qe.event_type::text,
      'queue event'::text,
      null::text,
      qe.actor_user_id,
      qe.created_at,
      'Hospital queue workflow event'
    from public.hospital_queue_events qe
    join public.hospitals h on h.id = qe.hospital_id
    where qe.actor_user_id = p_user_id

    union all

    select
      'hospital-claim-' || ice.id::text,
      'Hospital EMR',
      h.name::text,
      ice.event_type::text,
      'insurance claim event'::text,
      null::text,
      ice.actor_id,
      ice.created_at,
      'Hospital insurance claim workflow event'
    from public.hospital_insurance_claim_events ice
    join public.hospitals h on h.id = ice.hospital_id
    where ice.actor_id = p_user_id

    union all

    select
      'school-assessment-' || sae.id::text,
      'School Management',
      s.name::text,
      'assessment workflow'::text,
      'assessment workflow event'::text,
      null::text,
      sae.actor_user_id,
      sae.created_at,
      'School assessment workflow status event'
    from public.school_assessment_workflow_events sae
    join public.schools s on s.id = sae.school_id
    where sae.actor_user_id = p_user_id

    union all

    select
      'school-membership-' || sm.school_id::text || '-' || sm.user_id::text,
      'School Management',
      s.name::text,
      'membership assigned'::text,
      'membership'::text,
      null::text,
      sm.user_id,
      sm.created_at,
      'Current school membership: ' || sm.role::text
    from public.school_members sm
    join public.schools s on s.id = sm.school_id
    where sm.user_id = p_user_id

    union all

    select
      'lending-membership-' || lm.institution_id::text || '-' || lm.user_id::text,
      'Money Lending',
      li.name::text,
      'membership assigned'::text,
      'membership'::text,
      null::text,
      lm.user_id,
      lm.created_at,
      'Current lending membership: ' || lm.role::text
    from public.lending_members lm
    join public.lending_institutions li on li.id = lm.institution_id
    where lm.user_id = p_user_id

    union all

    select
      'hospital-membership-' || hm.hospital_id::text || '-' || hm.user_id::text,
      'Hospital EMR',
      h.name::text,
      'membership assigned'::text,
      'membership'::text,
      null::text,
      hm.user_id,
      hm.created_at,
      'Current hospital membership: ' || hm.role::text
    from public.hospital_memberships hm
    join public.hospitals h on h.id = hm.hospital_id
    where hm.user_id = p_user_id

    union all

    select
      'social-membership-' || swm.workspace_id::text || '-' || swm.user_id::text,
      'Social Publisher',
      sw.name::text,
      'membership assigned'::text,
      'membership'::text,
      null::text,
      swm.user_id,
      swm.created_at,
      'Current Social Publisher membership: ' || swm.role::text
    from public.social_workspace_members swm
    join public.social_workspaces sw on sw.id = swm.workspace_id
    where swm.user_id = p_user_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'event_id', e.event_id,
      'platform', e.platform,
      'organisation', e.organisation,
      'action', e.action,
      'entity_type', e.entity_type,
      'entity_id', e.entity_id,
      'actor_user_id', e.actor_user_id,
      'actor_name', coalesce(
        nullif(trim(actor_profile.display_name), ''),
        nullif(trim(actor_user.raw_user_meta_data ->> 'full_name'), ''),
        actor_user.email,
        'System'
      ),
      'actor_email', actor_user.email,
      'occurred_at', e.occurred_at,
      'summary', e.summary
    ) order by e.occurred_at desc
  ), '[]'::jsonb)
  into v_activity
  from (
    select * from events
    order by occurred_at desc
    limit 300
  ) e
  left join auth.users actor_user on actor_user.id = e.actor_user_id
  left join public.grobaltech_user_profiles actor_profile on actor_profile.user_id = e.actor_user_id;

  return jsonb_build_object(
    'account', v_account,
    'platforms', coalesce(v_memberships -> 'platforms', '[]'::jsonb),
    'memberships', coalesce(v_memberships -> 'memberships', '[]'::jsonb),
    'applications', v_applications,
    'activity', v_activity,
    'activity_limit', 300
  );
end;
$function$


revoke all on function private.platform_get_user_detail(uuid) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.platform_get_user_detail(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.platform_get_user_detail(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select private.platform_get_user_detail(p_user_id);
$function$


revoke all on function public.platform_get_user_detail(uuid) from public, anon;
grant execute on function public.platform_get_user_detail(uuid) to authenticated;

CREATE OR REPLACE FUNCTION private.platform_get_user_activity_extra(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_activity jsonb;
begin
  if (select auth.uid()) is null or not private.is_super_admin() then
    raise exception 'Super administrator access required'
      using errcode = '42501';
  end if;

  with events as (
    select
      'hospital-record-access-' || hral.id::text as event_id,
      'Hospital EMR'::text as platform,
      h.name::text as organisation,
      hral.access_action::text as action,
      'medical record access'::text as entity_type,
      null::text as entity_id,
      hral.actor_user_id,
      hral.accessed_at as occurred_at,
      'Medical record access event; patient and clinical details are not shown'::text as summary
    from public.hospital_medical_record_access_logs hral
    join public.hospitals h on h.id = hral.hospital_id
    where hral.actor_user_id = p_user_id

    union all

    select
      'hospital-crossmatch-' || hbc.id::text,
      'Hospital EMR',
      h.name::text,
      'blood crossmatch workflow event',
      'blood bank workflow',
      null::text,
      hbc.performed_by,
      hbc.performed_at,
      'Blood bank workflow event; patient and clinical details are not shown'
    from public.hospital_blood_crossmatches hbc
    join public.hospitals h on h.id = hbc.hospital_id
    where hbc.performed_by = p_user_id

    union all

    select
      'hospital-cssd-' || hcm.id::text,
      'Hospital EMR',
      h.name::text,
      'sterilisation movement',
      'CSSD workflow',
      null::text,
      hcm.performed_by,
      hcm.performed_at,
      'Sterilisation department workflow event'
    from public.hospital_cssd_movements hcm
    join public.hospitals h on h.id = hcm.hospital_id
    where hcm.performed_by = p_user_id

    union all

    select
      'hospital-emergency-' || hei.id::text,
      'Hospital EMR',
      h.name::text,
      'emergency intervention',
      'emergency workflow',
      null::text,
      hei.performed_by,
      hei.performed_at,
      'Emergency department workflow event; patient and clinical details are not shown'
    from public.hospital_emergency_interventions hei
    join public.hospitals h on h.id = hei.hospital_id
    where hei.performed_by = p_user_id

    union all

    select
      'hospital-inventory-' || him.id::text,
      'Hospital EMR',
      h.name::text,
      'inventory movement',
      'inventory workflow',
      null::text,
      him.actor_id,
      him.created_at,
      'Hospital inventory stock movement'
    from public.hospital_inventory_movements him
    join public.hospitals h on h.id = him.hospital_id
    where him.actor_id = p_user_id

    union all

    select
      'hospital-pharmacy-stock-' || hpsm.id::text,
      'Hospital EMR',
      h.name::text,
      'pharmacy stock movement',
      'pharmacy workflow',
      null::text,
      hpsm.actor_id,
      hpsm.created_at,
      'Hospital pharmacy stock movement'
    from public.hospital_pharmacy_stock_movements hpsm
    join public.hospitals h on h.id = hpsm.hospital_id
    where hpsm.actor_id = p_user_id

    union all

    select
      'hospital-vaccine-stock-' || hvsm.id::text,
      'Hospital EMR',
      h.name::text,
      'vaccine stock movement',
      'vaccine inventory workflow',
      null::text,
      hvsm.performed_by,
      hvsm.performed_at,
      'Hospital vaccine inventory movement'
    from public.hospital_vaccine_stock_movements hvsm
    join public.hospitals h on h.id = hvsm.hospital_id
    where hvsm.performed_by = p_user_id

    union all

    select
      'school-admission-history-' || sah.id::text,
      'School Management',
      s.name::text,
      'admission status changed',
      'admission workflow',
      null::text,
      sah.actor_user_id,
      sah.created_at,
      'School admission application status workflow event'
    from public.school_admission_status_history sah
    join public.schools s on s.id = sah.school_id
    where sah.actor_user_id = p_user_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'event_id', e.event_id,
      'platform', e.platform,
      'organisation', e.organisation,
      'action', e.action,
      'entity_type', e.entity_type,
      'entity_id', e.entity_id,
      'actor_user_id', e.actor_user_id,
      'actor_name', coalesce(
        nullif(trim(actor_profile.display_name), ''),
        nullif(trim(actor_user.raw_user_meta_data ->> 'full_name'), ''),
        actor_user.email,
        'System'
      ),
      'actor_email', actor_user.email,
      'occurred_at', e.occurred_at,
      'summary', e.summary
    ) order by e.occurred_at desc
  ), '[]'::jsonb)
  into v_activity
  from (
    select * from events
    order by occurred_at desc
    limit 300
  ) e
  left join auth.users actor_user on actor_user.id = e.actor_user_id
  left join public.grobaltech_user_profiles actor_profile on actor_profile.user_id = e.actor_user_id;

  return v_activity;
end;
$function$


revoke all on function private.platform_get_user_activity_extra(uuid) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.platform_get_user_activity_extra(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.platform_get_user_activity_extra(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select private.platform_get_user_activity_extra(p_user_id);
$function$


revoke all on function public.platform_get_user_activity_extra(uuid) from public, anon;
grant execute on function public.platform_get_user_activity_extra(uuid) to authenticated;