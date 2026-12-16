import type { BusinessCategory } from '../../overview/businessSuiteCategories'

/**
 * Runtime context for a Business Suite workspace.
 *
 * These are application-level names, not Supabase column names. Map database
 * records into this shape in a service after the existing tenant schema and
 * RLS policies have been reviewed.
 */
export interface BusinessSuiteTenantContext {
  tenantId: string
  tenantSlug: string
  companyName: string
  featureKey: 'business_suite'
}

/**
 * Workspace preferences shared by all five business categories.
 * Optional regional settings deliberately have no hard-coded defaults.
 */
export interface BusinessSuiteWorkspaceSettings {
  category: BusinessCategory['key']
  displayName: string
  currencyCode?: string
  locale?: string
  timeZone?: string
  enabledModules?: readonly string[]
}

/** The five supported business categories, inferred from the overview catalog. */
export type BusinessSuiteCategoryKey = BusinessCategory['key']

/** Stable identifiers for common modules shared across categories. */
export type BusinessSuiteModuleKey =
  | 'dashboard'
  | 'point-of-sale'
  | 'inventory'
  | 'purchases'
  | 'sales'
  | 'customers'
  | 'suppliers'
  | 'accounting'
  | 'human-resources'
  | 'reports'
  | 'team'
  | 'settings'
  | 'assistant'
