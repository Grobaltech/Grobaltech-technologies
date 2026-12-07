import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

export type SalesDocumentKind = 'quotation' | 'sales_order' | 'invoice' | 'receipt' | 'credit_note'
export type SalesDocumentStatus = 'draft' | 'pending_approval' | 'sent' | 'accepted' | 'partially_fulfilled' | 'fulfilled' | 'cancelled'
export type SalesPaymentStatus = 'unpaid' | 'partially_paid' | 'paid' | 'refunded' | 'overdue'

export interface SalesLine {
  id: string
  productId: string | null
  description: string
  sku: string | null
  quantity: number
  unitPrice: number
  discountAmount: number
  taxRate: number
  fulfilledQuantity: number
}

export interface SalesDocument {
  id: string
  tenantId: BusinessSuiteTenantContext['tenantId']
  documentNumber: string
  customerId: string | null
  customerName: string
  kind: SalesDocumentKind
  status: SalesDocumentStatus
  paymentStatus: SalesPaymentStatus
  documentDate: string
  dueDate: string | null
  currencyCode: string
  subtotal: number
  discountTotal: number
  taxTotal: number
  total: number
  lines: SalesLine[]
}

export interface SalesReturn {
  id: string
  tenantId: BusinessSuiteTenantContext['tenantId']
  returnNumber: string
  originalInvoiceId: string
  customerName: string
  returnDate: string
  reason: string
  totalCredit: number
  status: 'draft' | 'pending_inspection' | 'approved' | 'rejected' | 'refunded'
}
