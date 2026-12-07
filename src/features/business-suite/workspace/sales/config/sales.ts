import type { SalesDocumentKind, SalesDocumentStatus, SalesPaymentStatus } from '../types/sales'

export const salesDocumentLabels: Record<SalesDocumentKind, string> = {
  quotation: 'Quotation',
  sales_order: 'Sales order',
  invoice: 'Invoice',
  receipt: 'Receipt',
  credit_note: 'Credit note',
}

export const salesDocumentStatusLabels: Record<SalesDocumentStatus, string> = {
  draft: 'Draft',
  pending_approval: 'Pending approval',
  sent: 'Sent',
  accepted: 'Accepted',
  partially_fulfilled: 'Partially fulfilled',
  fulfilled: 'Fulfilled',
  cancelled: 'Cancelled',
}

export const salesPaymentStatusLabels: Record<SalesPaymentStatus, string> = {
  unpaid: 'Unpaid',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  refunded: 'Refunded',
  overdue: 'Overdue',
}

export const salesWorkflowSteps = [
  { key: 'quotation', label: 'Quotation', description: 'Prepare and share a customer offer' },
  { key: 'sales_order', label: 'Sales order', description: 'Confirm accepted customer orders' },
  { key: 'fulfilment', label: 'Fulfilment', description: 'Reserve and release available stock' },
  { key: 'invoice', label: 'Invoice', description: 'Issue the customer billing document' },
  { key: 'receipt', label: 'Payment receipt', description: 'Reconcile payment through accounting' },
] as const
