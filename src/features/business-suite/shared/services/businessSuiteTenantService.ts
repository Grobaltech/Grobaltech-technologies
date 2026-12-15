import { supabase } from '../../../../lib/supabase'
import { getMyBusinessSuiteMemberships } from './businessSuiteMembershipService'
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
  return { tenantId: row.id, tenantSlug: row.slug, companyName: row.company_name, featureKey: 'business_suite' }
}

/** Lists active Business Suite workspaces owned by or assigned to the signed-in user. */
export async function getMyBusinessSuiteTenants(): Promise<BusinessSuiteTenantContext[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) throw new Error('Unable to verify your Grobaltech session.')
  if (!authData.user) return []

  const { data, error } = await supabase
    .from('grobaltech_tenants')
    .select('id, owner_user_id, feature_key, company_name, slug, status')
    .eq('owner_user_id', authData.user.id)
    .eq('feature_key', 'business_suite')
    .eq('status', 'active')
    .order('created_at', { ascending: true })
  if (error) throw new Error('Unable to load your Business Suite workspaces.')

  const owned = ((data ?? []) as GrobaltechTenantRow[]).map(toTenantContext)
  try {
    const memberships = await getMyBusinessSuiteMemberships()
    const byTenantId = new Map(owned.map((workspace) => [workspace.tenantId, workspace]))
    for (const membership of memberships) byTenantId.set(membership.tenantId, membership.tenant)
    return [...byTenantId.values()].sort((a, b) => a.companyName.localeCompare(b.companyName))
  } catch {
    // Preserve owner access while the optional membership migration is not installed.
    return owned
  }
}

/** Resolves an active workspace for its owner or an active workspace member. */
export async function getMyBusinessSuiteTenant(tenantSlug: string): Promise<BusinessSuiteTenantContext | null> {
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
    .eq('feature_key', 'business_suite')
    .eq('status', 'active')
    .maybeSingle()
  if (error) throw new Error('Unable to resolve this Business Suite workspace.')
  if (data) return toTenantContext(data as GrobaltechTenantRow)

  try {
    const memberships = await getMyBusinessSuiteMemberships()
    return memberships.find((membership) => membership.tenant.tenantSlug === normalizedSlug)?.tenant ?? null
  } catch {
    return null
  }
}
