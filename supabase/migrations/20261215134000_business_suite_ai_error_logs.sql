-- Tenant-scoped Business Suite AI error logging with 24-hour fingerprint deduplication.
begin;

CREATE TABLE IF NOT EXISTS public.business_suite_ai_error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.grobaltech_tenants(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  level text NOT NULL CHECK (level IN ('error','warning','info')),
  source text NOT NULL,
  message text NOT NULL,
  stack text,
  context jsonb,
  group_hash text NOT NULL,
  error_source text NOT NULL DEFAULT 'system'
    CHECK (error_source IN ('system','user_report','frontend')),
  error_fingerprint text NOT NULL,
  occurrence_count integer NOT NULL DEFAULT 1 CHECK (occurrence_count > 0),
  last_occurred_at timestamptz NOT NULL DEFAULT now(),
  ai_analysis text,
  ai_suggestion text,
  reported_url text,
  user_agent text,
  browser_info jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, error_fingerprint)
);

CREATE INDEX IF NOT EXISTS business_suite_ai_error_logs_tenant_recent_idx
  ON public.business_suite_ai_error_logs (tenant_id, last_occurred_at DESC);
CREATE INDEX IF NOT EXISTS business_suite_ai_error_logs_tenant_level_idx
  ON public.business_suite_ai_error_logs (tenant_id, level, last_occurred_at DESC);

ALTER TABLE public.business_suite_ai_error_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS business_suite_ai_error_logs_read ON public.business_suite_ai_error_logs;
CREATE POLICY business_suite_ai_error_logs_read ON public.business_suite_ai_error_logs
  FOR SELECT TO authenticated
  USING (private.has_business_suite_access(tenant_id));

DROP POLICY IF EXISTS business_suite_ai_error_logs_insert ON public.business_suite_ai_error_logs;
CREATE POLICY business_suite_ai_error_logs_insert ON public.business_suite_ai_error_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND private.has_business_suite_access(tenant_id));

DROP POLICY IF EXISTS business_suite_ai_error_logs_update ON public.business_suite_ai_error_logs;
CREATE POLICY business_suite_ai_error_logs_update ON public.business_suite_ai_error_logs
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND private.has_business_suite_access(tenant_id))
  WITH CHECK (user_id = auth.uid() AND private.has_business_suite_access(tenant_id));

CREATE OR REPLACE FUNCTION public.business_suite_log_ai_error(
  p_tenant_id uuid,
  p_level text,
  p_source text,
  p_message text,
  p_stack text,
  p_context jsonb,
  p_error_source text,
  p_error_fingerprint text,
  p_group_hash text,
  p_reported_url text,
  p_user_agent text,
  p_browser_info jsonb
)
RETURNS TABLE(log_id uuid, is_new boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_is_new boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_business_suite_access(p_tenant_id) THEN
    RAISE EXCEPTION 'Business Suite workspace access is required';
  END IF;
  IF p_level NOT IN ('error','warning','info')
     OR p_error_source NOT IN ('system','user_report','frontend')
     OR length(trim(p_source)) = 0
     OR length(p_error_fingerprint) = 0 THEN
    RAISE EXCEPTION 'Invalid AI error log data';
  END IF;

  DELETE FROM public.business_suite_ai_error_logs
  WHERE tenant_id = p_tenant_id
    AND error_fingerprint = p_error_fingerprint
    AND last_occurred_at < now() - interval '24 hours';

  INSERT INTO public.business_suite_ai_error_logs AS e (
    tenant_id, user_id, level, source, message, stack, context, group_hash,
    error_source, error_fingerprint, occurrence_count, last_occurred_at,
    reported_url, user_agent, browser_info
  ) VALUES (
    p_tenant_id, auth.uid(), p_level, p_source, p_message, p_stack, p_context,
    p_group_hash, p_error_source, p_error_fingerprint, 1, now(),
    p_reported_url, p_user_agent, p_browser_info
  )
  ON CONFLICT (tenant_id, error_fingerprint) DO UPDATE
    SET occurrence_count = e.occurrence_count + 1,
        last_occurred_at = now(),
        stack = COALESCE(EXCLUDED.stack, e.stack)
  RETURNING e.id, (xmax = 0) INTO v_id, v_is_new;

  RETURN QUERY SELECT v_id, v_is_new;
END;
$$;

REVOKE ALL ON FUNCTION public.business_suite_log_ai_error(uuid,text,text,text,text,jsonb,text,text,text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_suite_log_ai_error(uuid,text,text,text,text,jsonb,text,text,text,text,text,jsonb) TO authenticated;

commit;
