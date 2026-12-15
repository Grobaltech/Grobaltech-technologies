import { supabase } from '../../../../lib/supabase'

export type AuditAction = 'login' | 'logout' | 'view' | 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'extend'

export interface AuditLogParams {
  tenantId: string
  action: AuditAction
  resource: string
  resourceId?: string
  details?: Record<string, unknown>
}

/** Records an administrator action inside the selected Business Suite tenant. */
export async function logAdminAction({
  tenantId,
  action,
  resource,
  resourceId,
  details = {},
}: AuditLogParams): Promise<void> {
  if (!tenantId) throw new Error('A Business Suite tenant is required to record an admin action.')
  if (!resource.trim()) throw new Error('An audit resource is required.')

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser()
    if (authError || !authData.user) return

    const { error } = await supabase.from('business_suite_admin_audit_logs').insert({
      tenant_id: tenantId,
      actor_user_id: authData.user.id,
      action,
      resource,
      resource_id: resourceId || null,
      details,
    })
    if (error) console.error('Failed to log Business Suite admin action:', error)
  } catch (error) {
    // Preserve the source behaviour: audit failures must not break the main operation.
    console.error('Failed to log Business Suite admin action:', error)
  }
}

/** Convenience helpers matching the original Smart ERP audit actions. */
export const adminAudit = {
  login: (tenantId: string) => logAdminAction({ tenantId, action: 'login', resource: 'session' }),
  logout: (tenantId: string) => logAdminAction({ tenantId, action: 'logout', resource: 'session' }),
  view: (tenantId: string, resource: string, resourceId?: string) =>
    logAdminAction({ tenantId, action: 'view', resource, resourceId }),
  create: (tenantId: string, resource: string, resourceId: string, details?: Record<string, unknown>) =>
    logAdminAction({ tenantId, action: 'create', resource, resourceId, details }),
  update: (tenantId: string, resource: string, resourceId: string, details?: Record<string, unknown>) =>
    logAdminAction({ tenantId, action: 'update', resource, resourceId, details }),
  delete: (tenantId: string, resource: string, resourceId: string, details?: Record<string, unknown>) =>
    logAdminAction({ tenantId, action: 'delete', resource, resourceId, details }),
  approve: (tenantId: string, resource: string, resourceId: string, details?: Record<string, unknown>) =>
    logAdminAction({ tenantId, action: 'approve', resource, resourceId, details }),
  reject: (tenantId: string, resource: string, resourceId: string, details?: Record<string, unknown>) =>
    logAdminAction({ tenantId, action: 'reject', resource, resourceId, details }),
  extend: (tenantId: string, resource: string, resourceId: string, details?: Record<string, unknown>) =>
    logAdminAction({ tenantId, action: 'extend', resource, resourceId, details }),
}
