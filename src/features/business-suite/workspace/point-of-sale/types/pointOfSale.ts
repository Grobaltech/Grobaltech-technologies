import type { BusinessSuiteCategoryKey } from '../../../shared/types/businessSuite'

export type PointOfSalePaymentMethod = 'cash' | 'mobile_money' | 'card' | 'bank_transfer' | 'split'

export interface PointOfSaleCategoryCapabilities {
  barcodeScanning: boolean
  variants: boolean
  multipleCheckoutTerminals: boolean
  cashierShifts: boolean
  tableAndKitchenOrders: boolean
  serviceWorkOrders: boolean
  vehicleSales: boolean
}

export const emptyPointOfSaleCapabilities: PointOfSaleCategoryCapabilities = {
  barcodeScanning: false,
  variants: false,
  multipleCheckoutTerminals: false,
  cashierShifts: false,
  tableAndKitchenOrders: false,
  serviceWorkOrders: false,
  vehicleSales: false,
}

export type PointOfSaleCategoryConfig = {
  category: BusinessSuiteCategoryKey
  capabilities: PointOfSaleCategoryCapabilities
}
