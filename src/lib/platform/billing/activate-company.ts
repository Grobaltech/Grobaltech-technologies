import { supabase } from '../../supabase'
import type { PlatformBillingInterval } from './pricing'
import { getNextPeriodDates } from './proration'

export interface ActivationResult {
  tenantId: string; tenantSlug: string; tenantName: string; subscriptionId: string
}
export class ActivationError extends Error {
  code: string
  constructor(message: string, code: string) { super(message); this.name = 'ActivationError'; this.code = code }
}

/**
 * Activates billing for an already provisioned Grobaltech tenant.
 * Tenant creation itself remains in the central feature-provisioning workflow.
 * The SQL RPC validates Super Admin access, approved application, plan/feature
 * compatibility and creates the subscription atomically.
 */
export async function activateCompanyFromPending(
  applicationId: string,
  planId: string,
  billingInterval: PlatformBillingInterval,
  startDate = new Date(),
  paymentTransactionId?: string | null,
): Promise<ActivationResult> {
  if (!applicationId || !planId) throw new ActivationError('Application and plan are required.', 'INVALID_INPUT')
  const { periodStart, periodEnd } = getNextPeriodDates(startDate, billingInterval)
  const { data, error } = await supabase.rpc('platform_activate_tenant_subscription', {
    p_application_id: applicationId,
    p_plan_id: planId,
    p_billing_interval: billingInterval,
    p_period_start: periodStart.toISOString(),
    p_period_end: periodEnd?.toISOString() ?? null,
    p_payment_transaction_id: paymentTransactionId ?? null,
  })
  if (error) throw new ActivationError(error.message, 'ACTIVATION_FAILED')
  const result = Array.isArray(data) ? data[0] : data
  if (!result?.tenant_id || !result?.subscription_id) throw new ActivationError('The platform did not return an activated subscription.', 'INVALID_RESULT')
  const { data: tenant, error: tenantError } = await supabase.from('grobaltech_tenants')
    .select('id,slug,company_name').eq('id', result.tenant_id).single()
  if (tenantError || !tenant) throw new ActivationError(tenantError?.message || 'Activated tenant could not be loaded.', 'TENANT_LOOKUP_FAILED')
  return { tenantId: tenant.id, tenantSlug: tenant.slug, tenantName: tenant.company_name, subscriptionId: result.subscription_id }
}

export async function notifyPendingCompanyRejected(applicationId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('platform_reject_feature_application', {
    p_application_id: applicationId, p_reason: reason.trim(),
  })
  if (error) throw new Error(error.message)
}
