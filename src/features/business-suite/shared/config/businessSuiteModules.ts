import type { BusinessSuiteModuleKey } from '../types/businessSuite'

export interface BusinessSuiteModuleDefinition {
  key: BusinessSuiteModuleKey
  label: string
  description: string
}

/**
 * Modules shared by every Business Suite category.
 * Category-specific modules are registered separately as their workflows are built.
 */
export const businessSuiteCoreModules: readonly BusinessSuiteModuleDefinition[] = [
  { key: 'dashboard', label: 'Dashboard', description: 'A summary of business activity and key indicators.' },
  { key: 'point-of-sale', label: 'Point of Sale', description: 'Record sales and manage checkout activity.' },
  { key: 'inventory', label: 'Inventory', description: 'Track items, quantities and stock movements.' },
  { key: 'purchases', label: 'Purchases', description: 'Manage supplier orders and incoming stock.' },
  { key: 'sales', label: 'Sales', description: 'Review transactions, invoices and sales history.' },
  { key: 'customers', label: 'Customers', description: 'Maintain customer records and account activity.' },
  { key: 'suppliers', label: 'Suppliers', description: 'Maintain supplier records and purchasing relationships.' },
  { key: 'accounting', label: 'Accounting', description: 'Organise financial records and reporting.' },
  { key: 'human-resources', label: 'HR & Payroll', description: 'Manage team records and payroll workflows.' },
  { key: 'reports', label: 'Reports', description: 'Review operational and financial reports.' },
  { key: 'team', label: 'Team Management', description: 'Manage workspace members and access.' },
  { key: 'settings', label: 'Business Settings', description: 'Configure workspace preferences.' },
  { key: 'assistant', label: 'AI Assistant', description: 'Ask questions about business performance and learn how to use the workspace.' },
]
