-- School category is a one-time choice made during registration.
ALTER TABLE public.schools DROP CONSTRAINT IF EXISTS schools_school_category_check;
ALTER TABLE public.school_applications DROP CONSTRAINT IF EXISTS school_applications_school_category_check;
ALTER TABLE public.schools
  ADD CONSTRAINT schools_school_category_allowed
  CHECK (school_category IN ('nursery_primary','secondary'));
ALTER TABLE public.school_applications
  ADD CONSTRAINT school_applications_school_category_allowed
  CHECK (school_category IN ('nursery_primary','secondary'));

CREATE OR REPLACE FUNCTION private.prevent_school_category_change()
RETURNS trigger LANGUAGE plpgsql SET search_path TO ''
AS $$
BEGIN
  IF NEW.school_category IS DISTINCT FROM OLD.school_category THEN
    RAISE EXCEPTION 'A school category is permanent and cannot be changed after registration' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS schools_school_category_immutable ON public.schools;
CREATE TRIGGER schools_school_category_immutable
BEFORE UPDATE OF school_category ON public.schools
FOR EACH ROW EXECUTE FUNCTION private.prevent_school_category_change();

DROP TRIGGER IF EXISTS school_applications_category_immutable ON public.school_applications;
CREATE TRIGGER school_applications_category_immutable
BEFORE UPDATE OF school_category ON public.school_applications
FOR EACH ROW EXECUTE FUNCTION private.prevent_school_category_change();

CREATE OR REPLACE FUNCTION public.configure_school_academics(p_school_id uuid, p_cycles text[], p_subject_codes text[] DEFAULT '{}'::text[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  actor uuid := (select auth.uid());
  category text;
  expected_cycles text[];
  c text;
  lv record;
  made integer := 0;
BEGIN
  IF actor IS NULL OR NOT (
    private.has_school_role(p_school_id,array['owner','admin','school_director']::public.member_role[])
    OR EXISTS(SELECT 1 FROM public.platform_admins pa WHERE pa.user_id=actor AND pa.active=true)
  ) THEN RAISE EXCEPTION 'Not authorised to configure this school''s academics' USING ERRCODE='42501'; END IF;
  SELECT s.school_category INTO category FROM public.schools s WHERE s.id=p_school_id;
  IF category IS NULL THEN RAISE EXCEPTION 'School not found or category is missing'; END IF;
  expected_cycles := CASE category
    WHEN 'nursery_primary' THEN ARRAY['nursery','primary']::text[]
    WHEN 'secondary' THEN ARRAY['o_level','a_level']::text[]
    ELSE NULL
  END;
  IF expected_cycles IS NULL OR p_cycles IS DISTINCT FROM expected_cycles THEN
    RAISE EXCEPTION 'Academic cycles are fixed by the school category selected during registration' USING ERRCODE='22023';
  END IF;
  IF EXISTS(SELECT 1 FROM unnest(p_cycles) requested(cycle_code) WHERE requested.cycle_code NOT IN ('nursery','primary','o_level','a_level')) THEN
    RAISE EXCEPTION 'Unsupported education cycle' USING ERRCODE='22023';
  END IF;
  FOREACH c IN ARRAY p_cycles LOOP
    INSERT INTO public.school_levels(school_id,level_code) SELECT p_school_id,l.code FROM public.levels l WHERE l.cycle_code=c ON CONFLICT DO NOTHING;
    FOR lv IN SELECT code,name FROM public.levels WHERE cycle_code=c ORDER BY ordinal LOOP
      INSERT INTO public.classes(school_id,level_code,name) VALUES(p_school_id,lv.code,lv.name)
      ON CONFLICT(school_id,level_code,name) DO NOTHING;
      IF FOUND THEN made := made + 1; END IF;
    END LOOP;
  END LOOP;
  INSERT INTO public.school_curriculum_frameworks(school_id,framework_id)
    SELECT p_school_id,f.id FROM public.curriculum_frameworks f
    WHERE (f.code='ug-ecce' AND 'nursery'=ANY(p_cycles)) OR (f.code='ug-primary' AND 'primary'=ANY(p_cycles))
       OR (f.code='ug-secondary' AND ('o_level'=ANY(p_cycles) OR 'a_level'=ANY(p_cycles))) ON CONFLICT DO NOTHING;
  UPDATE public.school_subject_offerings so SET enabled=false
    WHERE so.school_id=p_school_id AND so.cycle_code=ANY(p_cycles)
      AND NOT (so.cycle_code='o_level' AND EXISTS(SELECT 1 FROM public.curriculum_subjects core WHERE core.id=so.subject_id AND core.code IN ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')))
      AND NOT EXISTS(SELECT 1 FROM public.curriculum_subjects chosen WHERE chosen.id=so.subject_id AND chosen.code=ANY(p_subject_codes));
  IF 'o_level'=ANY(p_cycles) THEN
    IF ('CRE'=ANY(p_subject_codes)) = ('IRE'=ANY(p_subject_codes)) THEN RAISE EXCEPTION 'For O-Level, select either CRE or IRE as the religious education option' USING ERRCODE='22023'; END IF;
    INSERT INTO public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
      SELECT p_school_id,s.id,'o_level',true FROM public.curriculum_subjects s
      WHERE s.code IN ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')
         OR (s.code=ANY(p_subject_codes) AND EXISTS(SELECT 1 FROM public.curriculum_level_items cli JOIN public.levels l ON l.code=cli.level_code WHERE cli.subject_id=s.id AND l.cycle_code='o_level'))
      ON CONFLICT(school_id,subject_id,cycle_code) DO UPDATE SET enabled=true;
  END IF;
  IF 'a_level'=ANY(p_cycles) THEN
    INSERT INTO public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
      SELECT p_school_id,s.id,'a_level',true FROM public.curriculum_subjects s WHERE s.code='GP'
      ON CONFLICT(school_id,subject_id,cycle_code) DO UPDATE SET enabled=true;
  END IF;
  IF coalesce(cardinality(p_subject_codes),0)>0 THEN
    INSERT INTO public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
      SELECT p_school_id,s.id,requested_cycle.cycle_code,true
      FROM unnest(p_subject_codes) requested(code)
      JOIN public.curriculum_subjects s ON s.code=requested.code
      CROSS JOIN unnest(p_cycles) requested_cycle(cycle_code)
      WHERE requested_cycle.cycle_code IN ('o_level','a_level')
        AND EXISTS(SELECT 1 FROM public.curriculum_level_items cli JOIN public.levels l ON l.code=cli.level_code WHERE cli.subject_id=s.id AND l.cycle_code=requested_cycle.cycle_code)
      ON CONFLICT(school_id,subject_id,cycle_code) DO UPDATE SET enabled=true;
  END IF;
  IF 'o_level'=ANY(p_cycles) AND (SELECT count(*) FROM public.school_subject_offerings so WHERE so.school_id=p_school_id AND so.cycle_code='o_level' AND so.enabled)>15 THEN
    RAISE EXCEPTION 'The O-Level school subject menu cannot exceed 15 subjects' USING ERRCODE='22023';
  END IF;
  INSERT INTO public.school_learning_area_offerings(school_id,learning_area_id,enabled)
    SELECT p_school_id,a.id,true FROM public.curriculum_learning_areas a JOIN public.curriculum_frameworks f ON f.id=a.framework_id
    WHERE (f.code='ug-ecce' AND 'nursery'=ANY(p_cycles)) OR (f.code='ug-primary' AND 'primary'=ANY(p_cycles))
    ON CONFLICT(school_id,learning_area_id) DO UPDATE SET enabled=true;
  RETURN jsonb_build_object('school_id',p_school_id,'school_category',category,'cycles_configured',p_cycles,'classes_created',made);
END;
$function$;

CREATE OR REPLACE FUNCTION private.provision_school_for_registered_director()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE
  actor uuid := (select auth.uid());
  clean_slug text;
  base_slug text;
  suffix integer := 1;
  new_school_id uuid;
  initial_cycles text[];
  initial_subjects text[];
BEGIN
  IF actor IS NULL OR actor IS DISTINCT FROM NEW.applicant_user_id THEN
    RAISE EXCEPTION 'School registration must be completed by the signed-in director';
  END IF;
  IF NEW.school_category NOT IN ('nursery_primary','secondary') THEN
    RAISE EXCEPTION 'Choose one school category: Nursery & Primary or O-Level & A-Level';
  END IF;
  base_slug := trim(both '-' from regexp_replace(lower(NEW.school_slug),'[^a-z0-9]+','-','g'));
  IF base_slug='' THEN base_slug:='school'; END IF;
  clean_slug:=base_slug;
  WHILE EXISTS(SELECT 1 FROM public.schools s WHERE s.slug=clean_slug)
     OR EXISTS(SELECT 1 FROM public.school_domains d WHERE lower(d.subdomain_label)=clean_slug) LOOP
    suffix:=suffix+1; clean_slug:=base_slug||'-'||suffix::text;
  END LOOP;
  initial_cycles:=CASE NEW.school_category WHEN 'secondary' THEN ARRAY['o_level','a_level']::text[] ELSE ARRAY['nursery','primary']::text[] END;
  initial_subjects:=CASE WHEN NEW.school_category='secondary' THEN ARRAY['CRE']::text[] ELSE ARRAY[]::text[] END;

  INSERT INTO public.schools(name,slug,country,district,address,contact_phone,contact_email,status,school_category)
  VALUES(NEW.school_name,clean_slug,coalesce(nullif(trim(NEW.country),''),'Uganda'),nullif(trim(NEW.district),''),
    nullif(trim(NEW.address),''),nullif(trim(NEW.contact_phone),''),nullif(trim(NEW.contact_email),''),
    'active'::public.school_status,NEW.school_category)
  RETURNING id INTO new_school_id;

  INSERT INTO public.school_members(school_id,user_id,role,active)
  VALUES(new_school_id,NEW.applicant_user_id,'school_director'::public.member_role,true);

  IF NEW.domain_type='subdomain' THEN
    INSERT INTO public.school_domains(school_id,domain_type,subdomain_label,development_path,is_primary,status)
    VALUES(new_school_id,'subdomain'::public.school_domain_type,clean_slug,'/'||clean_slug,true,'pending_configuration'::public.school_domain_status);
  ELSE
    INSERT INTO public.school_domains(school_id,domain_type,hostname,development_path,is_primary,status)
    VALUES(new_school_id,'custom'::public.school_domain_type,lower(NEW.custom_domain),'/school/'||clean_slug,true,'awaiting_dns'::public.school_domain_status);
  END IF;

  PERFORM public.configure_school_academics(new_school_id,initial_cycles,initial_subjects);
  UPDATE public.school_applications SET status='approved',school_id=new_school_id,school_slug=clean_slug,reviewed_at=now(),reviewed_by=NULL WHERE id=NEW.id;
  INSERT INTO public.platform_audit_logs(actor_user_id,action,entity_type,entity_id,school_id,new_values)
  VALUES(actor,'school.registered_and_activated','school',new_school_id::text,new_school_id,
    jsonb_build_object('school_name',NEW.school_name,'slug',clean_slug,'category',NEW.school_category,'status','active','director_user_id',actor));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS provision_school_after_application_insert ON public.school_applications;
CREATE TRIGGER provision_school_after_application_insert
AFTER INSERT ON public.school_applications
FOR EACH ROW EXECUTE FUNCTION private.provision_school_for_registered_director();

ALTER TYPE public.school_status ADD VALUE IF NOT EXISTS 'inactive';

CREATE OR REPLACE FUNCTION public.platform_set_school_status(p_school_id uuid,p_status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE before_row public.schools%rowtype;
BEGIN
  IF NOT private.is_super_admin() THEN RAISE EXCEPTION 'Only the Grobaltech Super Administrator can change school status' USING ERRCODE='42501'; END IF;
  IF p_status IS NULL OR p_status NOT IN ('active','pending_setup','suspended','inactive','deleted') THEN
    RAISE EXCEPTION 'Choose Active, Pending, Suspended, Deactivated or Deleted';
  END IF;
  SELECT * INTO before_row FROM public.schools WHERE id=p_school_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'School tenant not found'; END IF;
  IF before_row.deleted_at IS NOT NULL AND p_status<>'deleted' THEN
    RAISE EXCEPTION 'This tenant is already deleted; restore requires a separate recovery action';
  END IF;
  IF p_status='deleted' THEN
    UPDATE public.schools SET status='inactive'::public.school_status,deleted_at=coalesce(deleted_at,now()) WHERE id=p_school_id;
  ELSE
    UPDATE public.schools SET status=p_status::public.school_status WHERE id=p_school_id;
  END IF;
  INSERT INTO public.platform_audit_logs(actor_user_id,action,entity_type,entity_id,school_id,old_values,new_values)
  VALUES((select auth.uid()),'school.status_changed','school',p_school_id::text,p_school_id,
    jsonb_build_object('status',before_row.status,'deleted_at',before_row.deleted_at),
    jsonb_build_object('status',CASE WHEN p_status='deleted' THEN 'deleted' ELSE p_status END,
      'deleted_at',CASE WHEN p_status='deleted' THEN coalesce(before_row.deleted_at,now()) ELSE before_row.deleted_at END));
  RETURN jsonb_build_object('school_id',p_school_id,'status',p_status);
END;
$$;
REVOKE ALL ON FUNCTION public.platform_set_school_status(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.platform_set_school_status(uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION private.provision_school_for_registered_director() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION private.prevent_school_category_change() FROM PUBLIC,anon,authenticated;

-- Public school websites are visible only while the tenant is Active.
DROP POLICY IF EXISTS "public read published school profiles" ON public.schools;
CREATE POLICY "public read published school profiles" ON public.schools FOR SELECT TO anon
USING (status='active'::public.school_status AND deleted_at IS NULL);
DROP POLICY IF EXISTS "public read published school branding" ON public.school_branding;
CREATE POLICY "public read published school branding" ON public.school_branding FOR SELECT TO anon
USING (EXISTS(SELECT 1 FROM public.schools s WHERE s.id=school_branding.school_id AND s.status='active'::public.school_status AND s.deleted_at IS NULL));
DROP POLICY IF EXISTS "public read published school website settings" ON public.school_website_settings;
CREATE POLICY "public read published school website settings" ON public.school_website_settings FOR SELECT TO anon
USING (EXISTS(SELECT 1 FROM public.schools s WHERE s.id=school_website_settings.school_id AND s.status='active'::public.school_status AND s.deleted_at IS NULL));
DROP POLICY IF EXISTS "public read published website pages" ON public.school_website_pages;
CREATE POLICY "public read published website pages" ON public.school_website_pages FOR SELECT TO anon,authenticated
USING (status='published' AND EXISTS(SELECT 1 FROM public.schools s WHERE s.id=school_website_pages.school_id AND s.status='active'::public.school_status AND s.deleted_at IS NULL));

-- Apply the automatic activation rule to St. Gonzaga, whose Director is already registered.
UPDATE public.schools s SET status='active'::public.school_status
WHERE s.slug='st-gonzaga' AND s.status='pending_setup'::public.school_status
AND EXISTS(SELECT 1 FROM public.school_members sm WHERE sm.school_id=s.id AND sm.role='school_director'::public.member_role AND sm.active=true);

-- Legacy Super Admin approval desk compatibility: any pre-existing pending
-- application that is manually approved also receives an Active tenant.
CREATE OR REPLACE FUNCTION private.approve_school_application(p_application_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  app public.school_applications%rowtype;
  new_school_id uuid;
  initial_cycles text[];
  initial_subjects text[];
BEGIN
  IF NOT private.is_platform_admin() THEN
    RAISE EXCEPTION 'Only Grobaltech platform administrators can approve school applications';
  END IF;
  SELECT * INTO app FROM public.school_applications WHERE id=p_application_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF app.status <> 'pending' THEN RAISE EXCEPTION 'Only pending applications can be approved'; END IF;
  IF app.school_category NOT IN ('nursery_primary','secondary') THEN RAISE EXCEPTION 'Unsupported school category'; END IF;
  initial_cycles := CASE app.school_category
    WHEN 'secondary' THEN ARRAY['o_level','a_level']::text[]
    ELSE ARRAY['nursery','primary']::text[]
  END;
  initial_subjects := CASE WHEN app.school_category='secondary' THEN ARRAY['CRE']::text[] ELSE ARRAY[]::text[] END;
  INSERT INTO public.schools(name,slug,country,district,address,contact_phone,contact_email,status,school_category)
  VALUES(app.school_name,app.school_slug,app.country,app.district,app.address,app.contact_phone,app.contact_email,'active'::public.school_status,app.school_category)
  RETURNING id INTO new_school_id;
  INSERT INTO public.school_members(school_id,user_id,role,active)
  VALUES(new_school_id,app.applicant_user_id,'school_director',true);
  IF app.domain_type='subdomain' THEN
    INSERT INTO public.school_domains(school_id,domain_type,subdomain_label,development_path,status)
    VALUES(new_school_id,'subdomain'::public.school_domain_type,app.desired_subdomain,'/'||app.school_slug,'pending_configuration'::public.school_domain_status);
  ELSE
    INSERT INTO public.school_domains(school_id,domain_type,hostname,development_path,status)
    VALUES(new_school_id,'custom'::public.school_domain_type,lower(app.custom_domain),'/school/'||app.school_slug,'awaiting_dns'::public.school_domain_status);
  END IF;
  UPDATE public.school_applications SET status='approved',reviewed_by=(select auth.uid()),reviewed_at=now(),school_id=new_school_id WHERE id=p_application_id;
  PERFORM public.configure_school_academics(new_school_id,initial_cycles,initial_subjects);
  RETURN new_school_id;
END;
$function$;
