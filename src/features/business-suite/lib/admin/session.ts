import { supabase } from '../../../../lib/supabase'
import type { BusinessSuiteMemberRole } from '../../shared/types/businessSuiteAccess'

const SESSION_TIMEOUT_MS = 15 * 60 * 1000

export interface AdminSession {
  id: string
  superAdminId: string
  sessionToken: string
  lastActivityAt: Date
  expiresAt: Date
  tenantId: string
}

interface AdminMembershipRow {
  tenant_id: string
  role: BusinessSuiteMemberRole
  active: boolean
  tenant: { feature_key: string; status: string } | null
}

interface AdminSessionRow {
  id: string
  user_id: string
  tenant_id: string
  last_activity_at: string
  expires_at: string
}

const isAdminRole = (role: BusinessSuiteMemberRole) => role === 'owner' || role === 'admin'

/** Resolve an active owner/admin membership. Multiple workspaces require an explicit tenant ID. */
export async function resolveBusinessSuiteAdminTenant(tenantId?: string): Promise<string> {
  const { data: auth, error: authError } = await supabase.auth.getUser()
  if (authError || !auth.user) throw new Error('Sign in with your Grobaltech account to continue.')

  let query = supabase
    .from('business_suite_members')
    .select('tenant_id, role, active, tenant:grobaltech_tenants!inner(feature_key, status)')
    .eq('user_id', auth.user.id)
    .eq('active', true)
    .eq('tenant.feature_key', 'business_suite')
    .eq('tenant.status', 'active')

  if (tenantId) query = query.eq('tenant_id', tenantId)
  const { data, error } = await query
  if (error) throw new Error('Unable to verify Business Suite administrator membership.')

  const memberships = ((data ?? []) as unknown as AdminMembershipRow[]).filter(row => isAdminRole(row.role))
  if (tenantId) {
    if (!memberships.length) throw new Error('You do not have Business Suite administrator access to this workspace.')
    return tenantId
  }
  if (memberships.length !== 1) {
    throw new Error(memberships.length ? 'Select a Business Suite workspace before opening its admin session.' : 'Business Suite owner or admin access is required.')
  }
  return memberships[0].tenant_id
}

function toAdminSession(row: AdminSessionRow, accessToken: string): AdminSession {
  return {
    id: row.id,
    superAdminId: row.user_id,
    sessionToken: accessToken,
    lastActivityAt: new Date(row.last_activity_at),
    expiresAt: new Date(row.expires_at),
    tenantId: row.tenant_id,
  }
}

/** Starts the 15-minute inactivity session for the signed-in Grobaltech owner/admin. */
export async function createAdminSession(superAdminId: string, tenantId?: string): Promise<string> {
  const { data: auth, error: authError } = await supabase.auth.getSession()
  if (authError || !auth.session || auth.session.user.id !== superAdminId) {
    throw new Error('The requested administrator does not match the active Grobaltech session.')
  }
  const resolvedTenantId = await resolveBusinessSuiteAdminTenant(tenantId)
  const { data, error } = await supabase.rpc('business_suite_start_admin_session', { p_tenant_id: resolvedTenantId })
  if (error) throw new Error(error.message || 'Unable to start the administrator session.')
  const row = (Array.isArray(data) ? data[0] : data) as AdminSessionRow | null
  if (!row) throw new Error('Unable to start the administrator session.')
  return row.id
}

/** Validates the current Supabase user and refreshes the tenant-scoped inactivity window. */
export async function validateAdminSession(tenantId?: string): Promise<AdminSession | null> {
  const { data: auth, error: authError } = await supabase.auth.getSession()
  if (authError || !auth.session) return null

  let resolvedTenantId: string
  try {
    resolvedTenantId = await resolveBusinessSuiteAdminTenant(tenantId)
  } catch {
    return null
  }

  const { data, error } = await supabase.rpc('business_suite_validate_admin_session', { p_tenant_id: resolvedTenantId })
  if (error) throw new Error(error.message || 'Unable to validate the administrator session.')
  const row = (Array.isArray(data) ? data[0] : data) as AdminSessionRow | null
  return row ? toAdminSession(row, auth.session.access_token) : null
}

/** Supabase Auth handles token refresh; this also refreshes the 15-minute admin activity window. */
export async function validateAdminSessionWithRefresh(tenantId?: string): Promise<AdminSession | null> {
  const { data: refreshed, error } = await supabase.auth.refreshSession()
  if (error || !refreshed.session) return null
  return validateAdminSession(tenantId)
}

/** Ends the tenant admin session without signing the user out of Grobaltech globally. */
export async function destroyAdminSession(_sessionToken?: string, tenantId?: string): Promise<void> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return
  const resolvedTenantId = await resolveBusinessSuiteAdminTenant(tenantId)
  const { error } = await supabase.rpc('business_suite_destroy_admin_session', { p_tenant_id: resolvedTenantId })
  if (error) throw new Error(error.message || 'Unable to end the administrator session.')
}

export async function getSessionTimeRemaining(tenantId?: string): Promise<number | null> {
  const session = await validateAdminSession(tenantId)
  if (!session) return null
  return Math.max(0, Math.ceil((session.expiresAt.getTime() - Date.now()) / 1000))
}

export async function cleanupExpiredSessions(): Promise<void> {
  const { error } = await supabase
    .from('business_suite_admin_sessions')
    .delete()
    .lt('expires_at', new Date().toISOString())
  if (error) throw new Error(error.message || 'Unable to clean up expired administrator sessions.')
}

export async function hasActiveAdminSession(superAdminId: string, tenantId?: string): Promise<boolean> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user || auth.user.id !== superAdminId) return false
  return Boolean(await validateAdminSession(tenantId))
}

export async function getAdminFromSession(tenantId?: string): Promise<{
  id: string
  email: string
  fullName: string
} | null> {
  const session = await validateAdminSession(tenantId)
  if (!session) return null
  const { data: auth, error } = await supabase.auth.getUser()
  if (error || !auth.user) return null
  return {
    id: auth.user.id,
    email: auth.user.email ?? '',
    fullName: String(auth.user.user_metadata?.full_name ?? auth.user.user_metadata?.name ?? ''),
  }
}

/**
 * Compatibility entry point for the original Smart ERP admin login.
 * Credentials are checked by Grobaltech Supabase Auth; access is then restricted
 * to a Business Suite owner/admin membership rather than a separate super_admins table.
 */
export async function authenticateSuperAdmin(
  email: string,
  password: string,
  _ipAddress?: string,
  tenantId?: string,
): Promise<{
  success: boolean
  error?: string
  admin?: { id: string; email: string; fullName: string }
}> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error || !data.user) return { success: false, error: 'Invalid email or password' }

  try {
    const resolvedTenantId = await resolveBusinessSuiteAdminTenant(tenantId)
    await createAdminSession(data.user.id, resolvedTenantId)
  } catch (accessError) {
    return {
      success: false,
      error: accessError instanceof Error ? accessError.message : 'Business Suite administrator access is required.',
    }
  }

  return {
    success: true,
    admin: {
      id: data.user.id,
      email: data.user.email ?? '',
      fullName: String(data.user.user_metadata?.full_name ?? data.user.user_metadata?.name ?? ''),
    },
  }
}
