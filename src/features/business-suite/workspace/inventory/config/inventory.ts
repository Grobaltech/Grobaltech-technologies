import type { InventoryMovementType } from '../types/inventory'

export const inventoryMovementLabels: Record<InventoryMovementType, string> = {
  opening_balance: 'Opening balance',
  purchase_receipt: 'Purchase receipt',
  sale: 'Sale',
  sale_return: 'Sales return',
  supplier_return: 'Supplier return',
  adjustment_in: 'Stock adjustment in',
  adjustment_out: 'Stock adjustment out',
  transfer_in: 'Branch transfer in',
  transfer_out: 'Branch transfer out',
  write_off: 'Write-off',
}

export const inventorySections = [
  { key: 'overview', label: 'Stock overview' },
  { key: 'items', label: 'Products & services' },
  { key: 'categories', label: 'Categories' },
  { key: 'adjustments', label: 'Stock adjustments' },
  { key: 'movements', label: 'Movement history' },
] as const

export type InventorySectionKey = typeof inventorySections[number]['key']
