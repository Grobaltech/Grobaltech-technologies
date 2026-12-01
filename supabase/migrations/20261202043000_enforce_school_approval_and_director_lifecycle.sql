-- School lifecycle enforcement: a tenant is Active only after the application
-- is approved and it has at least one approved (active) school director.

CREATE OR REPLACE FUNCTION private.school_has_approved_director(p_school_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.school_members sm
    WHERE sm.school_id = p_school_id
      AND sm.role = 'school_director'::public.member_role
      AND sm.active = true
  );
$$;
REVOKE ALL ON FUNCTION private.school_has_approved_director(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.sync_school_activation(p_school_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  current_row public.schools%rowtype;
  application_state text;
  has_application boolean;
  has_director boolean;
BEGIN
  SELECT * INTO current_row FROM public.schools WHERE id = p_school_id FOR UPDATE;
  IF NOT FOUND OR current_row.deleted_at IS NOT NULL THEN RETURN; END IF;

  SELECT sa.status::text INTO application_state
  FROM public.school_applications sa
  WHERE sa.school_id = p_school_id
  ORDER BY sa.created_at DESC
  LIMIT 1;
  has_application := FOUND;
  has_director := private.school_has_approved_director(p_school_id);

  IF current_row.status IN ('suspended'::public.school_status, 'inactive'::public.school_status) THEN
    RETURN;
  END IF;

  IF has_director AND (NOT has_application OR application_state = 'approved') THEN
    IF current_row.status <> 'active'::public.school_status THEN
      UPDATE public.schools SET status = 'active'::public.school_status WHERE id = p_school_id;
    END IF;
  ELSIF current_row.status = 'active'::public.school_status THEN
    UPDATE public.schools SET status = 'pending_setup'::public.school_status WHERE id = p_school_id;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION private.sync_school_activation(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.enforce_active_school_has_approved_director()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  app_state text;
  linked_application boolean;
BEGIN
  IF NEW.status = 'active'::public.school_status THEN
    IF NEW.deleted_at IS NOT NULL OR NOT private.school_has_approved_director(NEW.id) THEN
      RAISE EXCEPTION 'A school cannot be Active without an approved active School Director'
        USING ERRCODE = '23514';
    END IF;
    SELECT sa.status::text INTO app_state
    FROM public.school_applications sa
    WHERE sa.school_id = NEW.id
    ORDER BY sa.created_at DESC
    LIMIT 1;
    linked_application := FOUND;
    IF linked_application AND app_state <> 'approved' THEN
      RAISE EXCEPTION 'A school cannot be Active until its application is approved'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.enforce_active_school_has_approved_director() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS schools_require_approved_director_for_active ON public.schools;
CREATE TRIGGER schools_require_approved_director_for_active
BEFORE INSERT OR UPDATE OF status, deleted_at ON public.schools
FOR EACH ROW EXECUTE FUNCTION private.enforce_active_school_has_approved_director();

CREATE OR REPLACE FUNCTION private.on_school_director_membership_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM private.sync_school_activation(OLD.school_id);
    RETURN OLD;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.school_id IS DISTINCT FROM NEW.school_id THEN
    PERFORM private.sync_school_activation(OLD.school_id);
  END IF;
  IF NEW.role = 'school_director'::public.member_role OR (TG_OP = 'UPDATE' AND OLD.role = 'school_director'::public.member_role) THEN
    PERFORM private.sync_school_activation(NEW.school_id);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.on_school_director_membership_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS school_director_membership_lifecycle ON public.school_members;
CREATE TRIGGER school_director_membership_lifecycle
AFTER INSERT OR UPDATE OF active, role, school_id OR DELETE ON public.school_members
FOR EACH ROW EXECUTE FUNCTION private.on_school_director_membership_change();

CREATE OR REPLACE FUNCTION private.on_school_application_approval_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.school_id IS DISTINCT FROM NEW.school_id AND OLD.school_id IS NOT NULL THEN
    PERFORM private.sync_school_activation(OLD.school_id);
  END IF;
  IF NEW.school_id IS NOT NULL THEN
    PERFORM private.sync_school_activation(NEW.school_id);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.on_school_application_approval_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS school_application_lifecycle_sync ON public.school_applications;
CREATE TRIGGER school_application_lifecycle_sync
AFTER UPDATE OF status, school_id ON public.school_applications
FOR EACH ROW EXECUTE FUNCTION private.on_school_application_approval_change();

-- Application submission provisions a private Pending tenant only. It does not
-- approve the application or activate the director.
CREATE OR REPLACE FUNCTION private.provision_school_for_registered_director()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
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
  IF base_slug = '' THEN base_slug := 'school'; END IF;
  clean_slug := base_slug;
  WHILE EXISTS (SELECT 1 FROM public.schools s WHERE s.slug=clean_slug)
     OR EXISTS (SELECT 1 FROM public.school_domains d WHERE lower(d.subdomain_label)=clean_slug) LOOP
    suffix := suffix + 1;
    clean_slug := base_slug || '-' || suffix::text;
  END LOOP;

  initial_cycles := CASE NEW.school_category
    WHEN 'secondary' THEN ARRAY['o_level','a_level']::text[]
    ELSE ARRAY['nursery','primary']::text[]
  END;
  initial_subjects := CASE WHEN NEW.school_category='secondary' THEN ARRAY['CRE']::text[] ELSE ARRAY[]::text[] END;

  INSERT INTO public.schools(name,slug,country,district,address,contact_phone,contact_email,status,school_category)
  VALUES(NEW.school_name,clean_slug,coalesce(nullif(trim(NEW.country),''),'Uganda'),
    nullif(trim(NEW.district),''),nullif(trim(NEW.address),''),nullif(trim(NEW.contact_phone),''),
    nullif(trim(NEW.contact_email),''),'pending_setup'::public.school_status,NEW.school_category)
  RETURNING id INTO new_school_id;

  -- Link the still-Pending application before creating any Director membership,
  -- so membership triggers can never mistake this tenant for a legacy school.
  UPDATE public.school_applications
    SET school_id=new_school_id,school_slug=clean_slug
    WHERE id=NEW.id;

  -- Temporarily active only inside this transaction so the existing academic
  -- provisioning authorization succeeds. The membership is immediately made
  -- inactive and cannot activate the tenant.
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

  UPDATE public.school_members SET active=false
  WHERE school_id=new_school_id AND user_id=NEW.applicant_user_id AND role='school_director'::public.member_role;

  INSERT INTO public.platform_audit_logs(actor_user_id,action,entity_type,entity_id,school_id,new_values)
  VALUES(actor,'school.application_submitted','school',new_school_id::text,new_school_id,
    jsonb_build_object('school_name',NEW.school_name,'slug',clean_slug,'category',NEW.school_category,'status','pending_setup','director_user_id',actor,'director_approved',false));
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.provision_school_for_registered_director() FROM PUBLIC, anon, authenticated;

-- Approval now approves the application and Director membership together;
-- the lifecycle trigger activates the tenant only after both records are approved.
CREATE OR REPLACE FUNCTION private.approve_school_application(p_application_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  app public.school_applications%rowtype;
  new_school_id uuid;
  initial_cycles text[];
  initial_subjects text[];
  clean_slug text;
BEGIN
  IF NOT private.is_platform_admin() THEN
    RAISE EXCEPTION 'Only Grobaltech platform administrators can approve school applications'
      USING ERRCODE='42501';
  END IF;
  SELECT * INTO app FROM public.school_applications WHERE id=p_application_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF app.status::text <> 'pending' THEN RAISE EXCEPTION 'Only pending applications can be approved'; END IF;
  IF app.school_category NOT IN ('nursery_primary','secondary') THEN RAISE EXCEPTION 'Unsupported school category'; END IF;

  initial_cycles := CASE app.school_category
    WHEN 'secondary' THEN ARRAY['o_level','a_level']::text[]
    ELSE ARRAY['nursery','primary']::text[]
  END;
  initial_subjects := CASE WHEN app.school_category='secondary' THEN ARRAY['CRE']::text[] ELSE ARRAY[]::text[] END;

  new_school_id := app.school_id;
  IF new_school_id IS NULL THEN
    clean_slug := coalesce(nullif(app.school_slug,''),app.desired_subdomain, 'school');
    INSERT INTO public.schools(name,slug,country,district,address,contact_phone,contact_email,status,school_category)
    VALUES(app.school_name,clean_slug,coalesce(nullif(trim(app.country),''),'Uganda'),app.district,app.address,app.contact_phone,app.contact_email,
      'pending_setup'::public.school_status,app.school_category)
    RETURNING id INTO new_school_id;
    IF app.domain_type='subdomain' THEN
      INSERT INTO public.school_domains(school_id,domain_type,subdomain_label,development_path,status)
      VALUES(new_school_id,'subdomain'::public.school_domain_type,coalesce(app.desired_subdomain,clean_slug),'/'||clean_slug,'pending_configuration'::public.school_domain_status);
    ELSE
      INSERT INTO public.school_domains(school_id,domain_type,hostname,development_path,status)
      VALUES(new_school_id,'custom'::public.school_domain_type,lower(app.custom_domain),'/school/'||clean_slug,'awaiting_dns'::public.school_domain_status);
    END IF;
    PERFORM public.configure_school_academics(new_school_id,initial_cycles,initial_subjects);
  END IF;

  INSERT INTO public.school_members(school_id,user_id,role,active)
  VALUES(new_school_id,app.applicant_user_id,'school_director'::public.member_role,true)
  ON CONFLICT (school_id,user_id,role) DO UPDATE SET active=true;

  UPDATE public.school_applications
    SET status='approved',reviewed_by=(select auth.uid()),reviewed_at=now(),school_id=new_school_id
    WHERE id=p_application_id;

  PERFORM private.sync_school_activation(new_school_id);
  IF NOT EXISTS(SELECT 1 FROM public.schools s WHERE s.id=new_school_id AND s.status='active'::public.school_status) THEN
    RAISE EXCEPTION 'The application was approved, but the school cannot activate until an approved active School Director is assigned';
  END IF;

  INSERT INTO public.platform_audit_logs(actor_user_id,action,entity_type,entity_id,school_id,new_values)
  VALUES((select auth.uid()),'school.application_approved_and_activated','school',new_school_id::text,new_school_id,
    jsonb_build_object('application_id',p_application_id,'status','active','director_user_id',app.applicant_user_id));
  RETURN new_school_id;
END;
$$;
REVOKE ALL ON FUNCTION private.approve_school_application(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.approve_school_application(uuid) TO authenticated;

-- Super Admin status changes cannot bypass the active Director / approval rule.
CREATE OR REPLACE FUNCTION public.platform_set_school_status(p_school_id uuid,p_status text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  before_row public.schools%rowtype;
BEGIN
  IF NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Only the Grobaltech Super Administrator can change school status' USING ERRCODE='42501';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('active','pending_setup','suspended','inactive','deleted') THEN
    RAISE EXCEPTION 'Choose Active, Pending, Suspended, Deactivated or Deleted';
  END IF;
  SELECT * INTO before_row FROM public.schools WHERE id=p_school_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'School tenant not found'; END IF;
  IF before_row.deleted_at IS NOT NULL AND p_status<>'deleted' THEN
    RAISE EXCEPTION 'This tenant is already deleted; restore requires a separate recovery action';
  END IF;
  IF p_status='active' THEN
    IF NOT private.school_has_approved_director(p_school_id) THEN
      RAISE EXCEPTION 'A school cannot be Active without an approved active School Director' USING ERRCODE='23514';
    END IF;
    IF EXISTS(SELECT 1 FROM public.school_applications sa WHERE sa.school_id=p_school_id AND sa.status::text<>'approved') THEN
      RAISE EXCEPTION 'A school cannot be Active until its application is approved' USING ERRCODE='23514';
    END IF;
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
REVOKE ALL ON FUNCTION public.platform_set_school_status(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.platform_set_school_status(uuid,text) TO authenticated;

-- Legacy schools without a linked application remain eligible only while an
-- active Director exists; St. Gonzaga already has an approved active Director.
SELECT private.sync_school_activation(id) FROM public.schools WHERE deleted_at IS NULL;
