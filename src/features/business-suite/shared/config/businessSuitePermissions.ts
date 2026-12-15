import type { BusinessSuiteCapability, BusinessSuiteMemberRole } from '../types/businessSuiteAccess'

/**
 * Presentation-level capability map. Protected reads and writes must also be
 * enforced by Supabase RLS and trusted database functions.
 */
const roleCapabilities: Record<BusinessSuiteMemberRole, readonly BusinessSuiteCapability[]> = {
  owner: ['workspace.view', 'workspace.manage', 'members.view', 'members.manage', 'branches.manage', 'registers.manage', 'products.view', 'products.manage', 'sales.create', 'sales.manage', 'shifts.manage', 'accounting.view', 'reports.view'],
  admin: ['workspace.view', 'workspace.manage', 'members.view', 'members.manage', 'branches.manage', 'registers.manage', 'products.view', 'products.manage', 'sales.create', 'sales.manage', 'shifts.manage', 'accounting.view', 'reports.view'],
  manager: ['workspace.view', 'members.view', 'branches.manage', 'registers.manage', 'products.view', 'products.manage', 'sales.create', 'sales.manage', 'shifts.manage', 'accounting.view', 'reports.view'],
  supervisor: ['workspace.view', 'members.view', 'products.view', 'sales.create', 'sales.manage', 'shifts.manage', 'reports.view'],
  cashier: ['workspace.view', 'products.view', 'sales.create', 'shifts.manage'],
  inventory_manager: ['workspace.view', 'products.view', 'products.manage', 'reports.view'],
  accountant: ['workspace.view', 'sales.manage', 'accounting.view', 'reports.view'],
}

export function hasBusinessSuiteCapability(role: BusinessSuiteMemberRole, capability: BusinessSuiteCapability): boolean {
  return roleCapabilities[role].includes(capability)
}

export function getBusinessSuiteCapabilities(role: BusinessSuiteMemberRole): readonly BusinessSuiteCapability[] {
  return roleCapabilities[role]
}
