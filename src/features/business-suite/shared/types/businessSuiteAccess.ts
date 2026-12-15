import type { BusinessSuiteTenantContext } from './businessSuite'

/** Roles supported by the Business Suite membership foundation. */
export type BusinessSuiteMemberRole =
  | 'owner' | 'admin' | 'manager' | 'supervisor' | 'cashier'
  | 'inventory_manager' | 'accountant'

export interface BusinessSuiteMembership {
  membershipId: string
  tenantId: string
  userId: string
  role: BusinessSuiteMemberRole
  active: boolean
  tenant: BusinessSuiteTenantContext
}

export type BusinessSuiteCapability =
  | 'workspace.view' | 'workspace.manage' | 'members.view' | 'members.manage'
  | 'branches.manage' | 'registers.manage' | 'products.view' | 'products.manage'
  | 'sales.create' | 'sales.manage' | 'shifts.manage' | 'accounting.view' | 'reports.view'

export interface BusinessSuiteAccessContext {
  tenant: BusinessSuiteTenantContext
  membership: BusinessSuiteMembership | null
  role: BusinessSuiteMemberRole
  isOwner: boolean
}
