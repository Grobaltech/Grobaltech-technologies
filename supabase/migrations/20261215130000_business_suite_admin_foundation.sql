-- Tenant-scoped admin support for Business Suite.
-- Authentication remains Grobaltech Supabase Auth; no parallel super-admin credentials.

CREATE OR REPLACE FUNCTION public.business_suite_is_admin(p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_suite_members m
    JOIN public.grobaltech_tenants t ON t.id = m.tenant_id
    WHERE m.tenant_id = p_tenant_id
      AND m.user_id = auth.uid()
      AND m.active = true
      AND m.role IN ('owner', 'admin')
      AND t.feature_key = 'business_suite'
      AND t.status = 'active'
  );
$$;

REVOKE ALL ON FUNCTION public.business_suite_is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_suite_is_admin(uuid) TO authenticated;

CREATE TABLE IF NOT EXISTS public.business_suite_admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.grobaltech_tenants(id) ON DELETE CASCADE,
  actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('login','logout','view','create','update','delete','approve','reject','extend')),
  resource varchar(100) NOT NULL,
  resource_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS business_suite_admin_audit_tenant_created_idx
  ON public.business_suite_admin_audit_logs (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS business_suite_admin_audit_actor_idx
  ON public.business_suite_admin_audit_logs (actor_user_id, created_at DESC);

ALTER TABLE public.business_suite_admin_audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS business_suite_admin_audit_read ON public.business_suite_admin_audit_logs;
CREATE POLICY business_suite_admin_audit_read ON public.business_suite_admin_audit_logs
  FOR SELECT TO authenticated USING (public.business_suite_is_admin(tenant_id));
DROP POLICY IF EXISTS business_suite_admin_audit_insert ON public.business_suite_admin_audit_logs;
CREATE POLICY business_suite_admin_audit_insert ON public.business_suite_admin_audit_logs
  FOR INSERT TO authenticated WITH CHECK (
    actor_user_id = auth.uid() AND public.business_suite_is_admin(tenant_id)
  );

CREATE TABLE IF NOT EXISTS public.business_suite_admin_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.grobaltech_tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint varchar(255) NOT NULL,
  request_count integer NOT NULL DEFAULT 1 CHECK (request_count > 0),
  window_start timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id, endpoint)
);

ALTER TABLE public.business_suite_admin_rate_limits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS business_suite_admin_rate_limits_admin ON public.business_suite_admin_rate_limits;
CREATE POLICY business_suite_admin_rate_limits_admin ON public.business_suite_admin_rate_limits
  FOR ALL TO authenticated USING (
    user_id = auth.uid() AND public.business_suite_is_admin(tenant_id)
  ) WITH CHECK (
    user_id = auth.uid() AND public.business_suite_is_admin(tenant_id)
  );

CREATE OR REPLACE FUNCTION public.business_suite_check_admin_rate_limit(
  p_tenant_id uuid,
  p_endpoint text,
  p_window_ms integer,
  p_max_requests integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_now timestamptz := now();
  v_window_start timestamptz;
  v_count integer;
  v_reset_at timestamptz;
BEGIN
  IF v_user_id IS NULL OR NOT public.business_suite_is_admin(p_tenant_id) THEN
    RAISE EXCEPTION 'Business Suite administrator access is required';
  END IF;
  IF length(trim(p_endpoint)) = 0 OR length(p_endpoint) > 255
     OR p_window_ms < 1000 OR p_window_ms > 86400000
     OR p_max_requests < 1 OR p_max_requests > 10000 THEN
    RAISE EXCEPTION 'Invalid rate limit configuration';
  END IF;

  INSERT INTO public.business_suite_admin_rate_limits
    (tenant_id, user_id, endpoint, request_count, window_start)
  VALUES (p_tenant_id, v_user_id, p_endpoint, 1, v_now)
  ON CONFLICT (tenant_id, user_id, endpoint) DO UPDATE
    SET request_count = CASE
          WHEN business_suite_admin_rate_limits.window_start
               <= v_now - (p_window_ms * interval '1 millisecond') THEN 1
          ELSE business_suite_admin_rate_limits.request_count + 1
        END,
        window_start = CASE
          WHEN business_suite_admin_rate_limits.window_start
               <= v_now - (p_window_ms * interval '1 millisecond') THEN v_now
          ELSE business_suite_admin_rate_limits.window_start
        END
  RETURNING request_count, window_start INTO v_count, v_window_start;

  v_reset_at := v_window_start + (p_window_ms * interval '1 millisecond');
  RETURN jsonb_build_object(
    'success', v_count <= p_max_requests,
    'remaining', greatest(0, p_max_requests - v_count),
    'resetAt', v_reset_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.business_suite_check_admin_rate_limit(uuid, text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_suite_check_admin_rate_limit(uuid, text, integer, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.business_suite_cleanup_admin_rate_limits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.business_suite_admin_rate_limits
  WHERE window_start < now() - interval '1 hour'
    AND user_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.business_suite_cleanup_admin_rate_limits() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_suite_cleanup_admin_rate_limits() TO authenticated;

CREATE TABLE IF NOT EXISTS public.business_suite_admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.grobaltech_tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);

ALTER TABLE public.business_suite_admin_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS business_suite_admin_sessions_self ON public.business_suite_admin_sessions;
CREATE POLICY business_suite_admin_sessions_self ON public.business_suite_admin_sessions
  FOR ALL TO authenticated USING (
    user_id = auth.uid() AND public.business_suite_is_admin(tenant_id)
  ) WITH CHECK (
    user_id = auth.uid() AND public.business_suite_is_admin(tenant_id)
  );

CREATE OR REPLACE FUNCTION public.business_suite_start_admin_session(p_tenant_id uuid)
RETURNS TABLE(id uuid, user_id uuid, tenant_id uuid, last_activity_at timestamptz, expires_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_now timestamptz := now();
BEGIN
  IF v_user_id IS NULL OR NOT public.business_suite_is_admin(p_tenant_id) THEN
    RAISE EXCEPTION 'Business Suite administrator access is required';
  END IF;
  RETURN QUERY
  INSERT INTO public.business_suite_admin_sessions AS s
    (tenant_id, user_id, last_activity_at, expires_at)
  VALUES (p_tenant_id, v_user_id, v_now, v_now + interval '15 minutes')
  ON CONFLICT (tenant_id, user_id) DO UPDATE
    SET last_activity_at = EXCLUDED.last_activity_at,
        expires_at = EXCLUDED.expires_at
  RETURNING s.id, s.user_id, s.tenant_id, s.last_activity_at, s.expires_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.business_suite_validate_admin_session(p_tenant_id uuid)
RETURNS TABLE(id uuid, user_id uuid, tenant_id uuid, last_activity_at timestamptz, expires_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.business_suite_is_admin(p_tenant_id) THEN
    RETURN;
  END IF;
  RETURN QUERY
  UPDATE public.business_suite_admin_sessions s
  SET last_activity_at = now(), expires_at = now() + interval '15 minutes'
  WHERE s.tenant_id = p_tenant_id
    AND s.user_id = auth.uid()
    AND s.expires_at > now()
    AND s.last_activity_at > now() - interval '15 minutes'
  RETURNING s.id, s.user_id, s.tenant_id, s.last_activity_at, s.expires_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.business_suite_destroy_admin_session(p_tenant_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.business_suite_admin_sessions
  WHERE tenant_id = p_tenant_id AND user_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.business_suite_start_admin_session(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.business_suite_validate_admin_session(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.business_suite_destroy_admin_session(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_suite_start_admin_session(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.business_suite_validate_admin_session(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.business_suite_destroy_admin_session(uuid) TO authenticated;
