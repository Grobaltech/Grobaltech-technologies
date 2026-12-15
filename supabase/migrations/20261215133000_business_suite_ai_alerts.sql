-- Business Suite AI anomaly alerts and duplicate-sale identity support.
begin;

ALTER TABLE public.grobaltech_tenants
  ADD COLUMN IF NOT EXISTS business_suite_ai_enabled boolean NOT NULL DEFAULT false;

ALTER TABLE public.business_suite_sales
  ADD COLUMN IF NOT EXISTS customer_id uuid;

CREATE INDEX IF NOT EXISTS business_suite_sales_customer_recent_idx
  ON public.business_suite_sales (tenant_id, customer_id, created_at DESC)
  WHERE customer_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.business_suite_ai_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.grobaltech_tenants(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'anomaly',
  severity text NOT NULL CHECK (severity IN ('low','medium','high','critical')),
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  acknowledged_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS business_suite_ai_alerts_tenant_recent_idx
  ON public.business_suite_ai_alerts (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS business_suite_ai_alerts_tenant_severity_idx
  ON public.business_suite_ai_alerts (tenant_id, severity, created_at DESC);

ALTER TABLE public.business_suite_ai_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS business_suite_ai_alerts_read ON public.business_suite_ai_alerts;
CREATE POLICY business_suite_ai_alerts_read ON public.business_suite_ai_alerts
  FOR SELECT TO authenticated
  USING (private.has_business_suite_access(tenant_id));

DROP POLICY IF EXISTS business_suite_ai_alerts_insert ON public.business_suite_ai_alerts;
CREATE POLICY business_suite_ai_alerts_insert ON public.business_suite_ai_alerts
  FOR INSERT TO authenticated
  WITH CHECK (private.has_business_suite_access(tenant_id));

DROP POLICY IF EXISTS business_suite_ai_alerts_update ON public.business_suite_ai_alerts;
CREATE POLICY business_suite_ai_alerts_update ON public.business_suite_ai_alerts
  FOR UPDATE TO authenticated
  USING (private.has_business_suite_access(tenant_id, ARRAY['owner','admin','manager']))
  WITH CHECK (private.has_business_suite_access(tenant_id, ARRAY['owner','admin','manager']));

commit;
