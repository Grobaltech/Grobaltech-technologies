import { supabase } from '../../../../lib/supabase'
import type { BusinessSuiteMembership, BusinessSuiteMemberRole } from '../types/businessSuiteAccess'
import type { BusinessSuiteTenantContext } from '../types/businessSuite'

interface MembershipWithTenantRow {
  id: string
  tenant_id: string
  user_id: string
  role: BusinessSuiteMemberRole
  active: boolean
  tenant: {
    id: string
    owner_user_id: string
    feature_key: string
    company_name: string
    slug: string
    status: 'pending' | 'active' | 'suspended' | 'closed'
  }
}

function toMembership(row: MembershipWithTenantRow): BusinessSuiteMembership {
  const tenant: BusinessSuiteTenantContext = {
    tenantId: row.tenant.id,
    tenantSlug: row.tenant.slug,
    companyName: row.tenant.company_name,
    featureKey: 'business_suite',
  }
  return { membershipId: row.id, tenantId: row.tenant_id, userId: row.user_id, role: row.role, active: row.active, tenant }
}

/** Lists active Business Suite memberships for the signed-in Grobaltech user. */
export async function getMyBusinessSuiteMemberships(): Promise<BusinessSuiteMembership[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) throw new Error('Unable to verify your Grobaltech session.')
  if (!authData.user) return []

  const { data, error } = await supabase
    .from('business_suite_members')
    .select('id, tenant_id, user_id, role, active, tenant:grobaltech_tenants!inner(id, owner_user_id, feature_key, company_name, slug, status)')
    .eq('user_id', authData.user.id)
    .eq('active', true)
    .eq('tenant.feature_key', 'business_suite')
    .eq('tenant.status', 'active')

  if (error) throw new Error('Unable to load your Business Suite memberships. Confirm that the Business Suite membership migration is installed.')
  return ((data ?? []) as unknown as MembershipWithTenantRow[]).map(toMembership)
}
