import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

export type PurchaseDocumentStatus = 'draft' | 'pending_approval' | 'approved' | 'partially_received' | 'received' | 'cancelled'
export type SupplierInvoiceStatus = 'unmatched' | 'matched' | 'partially_paid' | 'paid' | 'overdue'
export type PurchaseDocumentKind = 'quotation' | 'purchase_order' | 'goods_received' | 'supplier_invoice' | 'purchase_return'

export interface PurchaseLine {
  id: string
  productId: string | null
  description: string
  sku: string | null
  quantity: number
  unitCost: number
  taxRate: number
  receivedQuantity: number
}

export interface PurchaseDocument {
  id: string
  tenantId: BusinessSuiteTenantContext['tenantId']
  documentNumber: string
  supplierId: string
  supplierName: string
  kind: PurchaseDocumentKind
  status: PurchaseDocumentStatus
  documentDate: string
  expectedDate: string | null
  currencyCode: string
  subtotal: number
  taxTotal: number
  total: number
  lines: PurchaseLine[]
}

export interface SupplierInvoice {
  id: string
  tenantId: BusinessSuiteTenantContext['tenantId']
  invoiceNumber: string
  supplierName: string
  purchaseOrderNumber: string | null
  invoiceDate: string
  dueDate: string | null
  total: number
  amountPaid: number
  currencyCode: string
  status: SupplierInvoiceStatus
}
