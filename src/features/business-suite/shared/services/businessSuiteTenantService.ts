import { supabase } from '../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../types/businessSuite'

interface GrobaltechTenantRow {
  id: string
  owner_user_id: string
  feature_key: string
  company_name: string
  slug: string
  status: 'pending' | 'active' | 'suspended' | 'closed'
}

function toTenantContext(row: GrobaltechTenantRow): BusinessSuiteTenantContext {
  return {
    tenantId: row.id,
    tenantSlug: row.slug,
    companyName: row.company_name,
    featureKey: 'business-suite',
  }
}

/**
 * Lists active Business Suite workspaces owned by the signed-in user.
 *
 * The query intentionally uses the existing central tenant table. RLS remains
 * the authority for access; this client-side owner filter is not a substitute
 * for database policy enforcement.
 */
export async function getMyBusinessSuiteTenants(): Promise<BusinessSuiteTenantContext[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser()

  if (authError) throw new Error('Unable to verify your Grobaltech session.')
  if (!authData.user) return []

  const { data, error } = await supabase
    .from('grobaltech_tenants')
    .select('id, owner_user_id, feature_key, company_name, slug, status')
    .eq('owner_user_id', authData.user.id)
    .eq('feature_key', 'business-suite')
    .eq('status', 'active')
    .order('created_at', { ascending: true })

  if (error) throw new Error('Unable to load your Business Suite workspaces.')

  return ((data ?? []) as GrobaltechTenantRow[]).map(toTenantContext)
}

/**
 * Resolves one active Business Suite workspace for its authenticated owner.
 * Returns null when the user has no access or the workspace is not active.
 */
export async function getMyBusinessSuiteTenant(
  tenantSlug: string,
): Promise<BusinessSuiteTenantContext | null> {
  const normalizedSlug = tenantSlug.trim().toLowerCase()
  if (!normalizedSlug) return null

  const { data: authData, error: authError } = await supabase.auth.getUser()

  if (authError) throw new Error('Unable to verify your Grobaltech session.')
  if (!authData.user) return null

  const { data, error } = await supabase
    .from('grobaltech_tenants')
    .select('id, owner_user_id, feature_key, company_name, slug, status')
    .eq('slug', normalizedSlug)
    .eq('owner_user_id', authData.user.id)
    .eq('feature_key', 'business-suite')
    .eq('status', 'active')
    .maybeSingle()

  if (error) throw new Error('Unable to resolve this Business Suite workspace.')
  if (!data) return null

  return toTenantContext(data as GrobaltechTenantRow)
}
