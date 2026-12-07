export type BusinessSuiteMemberRole = 'owner' | 'admin' | 'manager' | 'supervisor' | 'cashier' | 'inventory_manager' | 'accountant'
export type BusinessSuiteMemberStatus = 'invited' | 'active' | 'suspended' | 'removed'
export type BusinessSuiteInvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked'
export type BusinessSuiteAccessScope = 'tenant' | 'branch'

export interface BusinessSuiteTeamMember {
  id: string
  tenantId: string
  userId: string
  displayName: string | null
  email: string
  role: BusinessSuiteMemberRole
  status: BusinessSuiteMemberStatus
  branchIds: string[]
  joinedAt: string | null
  lastActiveAt: string | null
}
export interface BusinessSuiteInvitation {
  id: string
  tenantId: string
  email: string
  role: BusinessSuiteMemberRole
  branchIds: string[]
  status: BusinessSuiteInvitationStatus
  invitedBy: string
  expiresAt: string
  createdAt: string
}
export interface BusinessSuiteRoleDefinition {
  key: BusinessSuiteMemberRole
  label: string
  description: string
  permissions: readonly string[]
}
export interface BusinessSuiteTeamFilters {
  search?: string
  role?: BusinessSuiteMemberRole
  status?: BusinessSuiteMemberStatus
  branchId?: string
}
export interface CreateBusinessSuiteInvitationInput {
  tenantId: string
  email: string
  role: Exclude<BusinessSuiteMemberRole, 'owner'>
  branchIds: string[]
}
