export type InventoryMovementType =
  | 'opening_balance'
  | 'purchase_receipt'
  | 'sale'
  | 'sale_return'
  | 'supplier_return'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'transfer_in'
  | 'transfer_out'
  | 'write_off'

export type InventoryItemStatus = 'active' | 'inactive'
export type InventoryTrackingMode = 'quantity' | 'service' | 'serialized' | 'batch'

export interface InventoryProduct {
  id: string
  tenantId: string
  categoryId: string | null
  name: string
  sku: string | null
  barcode: string | null
  trackingMode: InventoryTrackingMode
  unitOfMeasure: string
  reorderLevel: number | null
  status: InventoryItemStatus
}

export interface InventoryStockBalance {
  productId: string
  branchId: string
  quantityOnHand: number
  quantityReserved: number
  quantityAvailable: number
}

export interface InventoryMovement {
  id: string
  tenantId: string
  productId: string
  branchId: string
  movementType: InventoryMovementType
  quantity: number
  reference: string | null
  notes: string | null
  occurredAt: string
}

export interface InventoryCategory {
  id: string
  tenantId: string
  name: string
  description: string | null
  isActive: boolean
}
