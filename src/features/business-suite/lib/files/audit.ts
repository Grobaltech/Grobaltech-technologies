import { supabase } from '../../../../lib/supabase'

export interface FileAuditParams {
  tenantId: string
  fileId?: string | null
  userId?: string
  action: string
  fileName?: string | null
  ipAddress?: string | null
  userAgent?: string | null
  details?: Record<string, unknown> | null
}

export async function logFileAudit(params: FileAuditParams): Promise<void> {
  try {
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) throw new Error('An authenticated Grobaltech user is required.')
    if (params.userId && params.userId !== auth.user.id) throw new Error('Audit user does not match the signed-in user.')
    const { error } = await supabase.from('business_suite_file_audit_logs').insert({
      tenant_id: params.tenantId,
      file_id: params.fileId || null,
      user_id: auth.user.id,
      action: params.action,
      file_name: params.fileName || null,
      ip_address: params.ipAddress || null,
      user_agent: params.userAgent || null,
      details: params.details || null,
    })
    if (error) throw error
  } catch (error) {
    // Audit failures must not silently disappear; they remain non-blocking for the file operation.
    console.error('[BusinessSuiteFileAudit] Failed to log:', error)
  }
}

export function getRequestMeta(request: Request): { ip: string; userAgent: string } {
  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim() || request.headers.get('cf-connecting-ip') || 'unknown'
  const userAgent = request.headers.get('user-agent') || 'unknown'
  return { ip, userAgent }
}
