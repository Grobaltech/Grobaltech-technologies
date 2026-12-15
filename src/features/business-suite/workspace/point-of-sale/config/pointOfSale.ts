import type { PointOfSaleCategoryConfig, PointOfSalePaymentMethod } from '../types/pointOfSale'

/**
 * Category capabilities are configuration only at this stage.
 * They become active when a workspace's verified category/settings are loaded.
 */
export const pointOfSaleCategoryConfigs: readonly PointOfSaleCategoryConfig[] = [
  { category: 'retail', capabilities: { barcodeScanning: true, variants: true, multipleCheckoutTerminals: false, cashierShifts: true, tableAndKitchenOrders: false, serviceWorkOrders: false, vehicleSales: false } },
  { category: 'supermarket', capabilities: { barcodeScanning: true, variants: true, multipleCheckoutTerminals: true, cashierShifts: true, tableAndKitchenOrders: false, serviceWorkOrders: false, vehicleSales: false } },
  { category: 'restaurant', capabilities: { barcodeScanning: false, variants: false, multipleCheckoutTerminals: true, cashierShifts: true, tableAndKitchenOrders: true, serviceWorkOrders: false, vehicleSales: false } },
  { category: 'auto_service', capabilities: { barcodeScanning: true, variants: false, multipleCheckoutTerminals: false, cashierShifts: true, tableAndKitchenOrders: false, serviceWorkOrders: true, vehicleSales: false } },
  { category: 'vehicle_dealership', capabilities: { barcodeScanning: false, variants: false, multipleCheckoutTerminals: false, cashierShifts: false, tableAndKitchenOrders: false, serviceWorkOrders: false, vehicleSales: true } },
]

export const pointOfSalePaymentMethods: readonly { value: PointOfSalePaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'mobile_money', label: 'Mobile Money' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'split', label: 'Split payment' },
]
