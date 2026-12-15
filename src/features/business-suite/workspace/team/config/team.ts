import type { BusinessSuiteRoleDefinition, BusinessSuiteMemberStatus, BusinessSuiteInvitationStatus } from '../types/team'

export const businessSuiteRoles: readonly BusinessSuiteRoleDefinition[] = [
  { key: 'owner', label: 'Owner', description: 'Business owner with ultimate workspace authority.', permissions: ['workspace.manage', 'team.manage', 'branches.manage', 'all.modules'] },
  { key: 'admin', label: 'Administrator', description: 'Manages day-to-day workspace administration.', permissions: ['workspace.read', 'team.manage', 'branches.manage', 'modules.manage'] },
  { key: 'manager', label: 'Manager', description: 'Oversees assigned business operations and teams.', permissions: ['operations.read', 'operations.manage', 'team.read'] },
  { key: 'supervisor', label: 'Supervisor', description: 'Supervises assigned operational activities.', permissions: ['operations.read', 'operations.supervise'] },
  { key: 'cashier', label: 'Cashier', description: 'Handles authorised point-of-sale activities.', permissions: ['pos.read', 'pos.transact'] },
  { key: 'inventory_manager', label: 'Inventory Manager', description: 'Manages authorised stock and inventory workflows.', permissions: ['inventory.read', 'inventory.manage'] },
  { key: 'accountant', label: 'Accountant', description: 'Handles authorised accounting workflows.', permissions: ['accounting.read', 'accounting.manage'] },
]
export const memberStatusLabels: Record<BusinessSuiteMemberStatus, string> = {
  invited: 'Invited', active: 'Active', suspended: 'Suspended', removed: 'Removed',
}
export const invitationStatusLabels: Record<BusinessSuiteInvitationStatus, string> = {
  pending: 'Pending', accepted: 'Accepted', expired: 'Expired', revoked: 'Revoked',
}
