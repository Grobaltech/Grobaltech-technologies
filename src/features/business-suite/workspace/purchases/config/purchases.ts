import type { PurchaseDocumentKind, PurchaseDocumentStatus, SupplierInvoiceStatus } from '../types/purchases'

export const purchaseDocumentLabels: Record<PurchaseDocumentKind, string> = {
  quotation: 'Supplier quotations',
  purchase_order: 'Purchase orders',
  goods_received: 'Goods received',
  supplier_invoice: 'Supplier invoices',
  purchase_return: 'Purchase returns',
}

export const purchaseStatusLabels: Record<PurchaseDocumentStatus, string> = {
  draft: 'Draft',
  pending_approval: 'Pending approval',
  approved: 'Approved',
  partially_received: 'Partially received',
  received: 'Received',
  cancelled: 'Cancelled',
}

export const supplierInvoiceStatusLabels: Record<SupplierInvoiceStatus, string> = {
  unmatched: 'Unmatched',
  matched: 'Matched',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  overdue: 'Overdue',
}

export const purchaseWorkflowSteps = [
  { key: 'quotation', label: 'Quotation', description: 'Capture and compare supplier offers' },
  { key: 'purchase_order', label: 'Purchase order', description: 'Prepare and approve an order' },
  { key: 'goods_received', label: 'Goods received', description: 'Verify quantities and condition' },
  { key: 'supplier_invoice', label: 'Supplier invoice', description: 'Match supplier billing to received goods' },
  { key: 'purchase_return', label: 'Purchase return', description: 'Record goods returned to a supplier' },
] as const
