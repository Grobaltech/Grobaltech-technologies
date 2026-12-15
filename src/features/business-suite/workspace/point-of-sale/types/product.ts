import type { BusinessSuiteCategoryKey } from '../../../shared/types/businessSuite'

export type BusinessSuiteProductType = 'physical' | 'service'
export type BusinessSuiteProductStatus = 'active' | 'inactive'

/**
 * Product contract for the Business Suite catalogue.
 * Stock quantities remain nullable until an inventory movement ledger exists.
 */
export interface BusinessSuiteProduct {
  id: string
  tenantId: string
  categoryId: string | null
  name: string
  sku: string | null
  barcode: string | null
  businessCategory: BusinessSuiteCategoryKey
  itemType: BusinessSuiteProductType
  costPrice: number | null
  sellingPrice: number
  taxRate: number
  trackInventory: boolean
  onHandQuantity: number | null
  status: BusinessSuiteProductStatus
}

export type ProductCatalogueFilter = 'all' | BusinessSuiteProductType
