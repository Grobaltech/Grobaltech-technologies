import { supabase } from '../../supabase'

export interface CloseTenantResult { tenantId: string; status: 'closed' }

/**
 * Safe platform-wide tenant closure.
 * This intentionally does not cascade-delete customer records. Closure cancels
 * live subscriptions and prevents further use while retaining records for
 * audit, accounting, legal retention and possible recovery.
 */
export async function cascadeDeleteTenant(tenantId: string, confirmationSlug: string): Promise<CloseTenantResult> {
  if (!tenantId || !confirmationSlug.trim()) throw new Error('Tenant ID and exact tenant slug confirmation are required.')
  const { data, error } = await supabase.rpc('platform_close_tenant', {
    p_tenant_id: tenantId, p_confirmation_slug: confirmationSlug.trim(),
  })
  if (error) throw new Error(error.message)
  const result = Array.isArray(data) ? data[0] : data
  if (!result?.tenant_id) throw new Error('The platform did not confirm tenant closure.')
  return { tenantId: result.tenant_id, status: 'closed' }
}
