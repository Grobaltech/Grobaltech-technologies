import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

export type SupplierType = 'individual' | 'business' | 'manufacturer' | 'distributor' | 'service_provider'
export type SupplierStatus = 'active' | 'inactive' | 'blocked'
export type SupplierPaymentTerms = 'cash_on_delivery' | 'prepaid' | 'net_7' | 'net_15' | 'net_30' | 'net_60' | 'custom'
export type SupplierPayableStatus = 'not_due' | 'due_soon' | 'overdue' | 'settled'

export interface SupplierContact {
  name: string
  role: string | null
  phone: string | null
  email: string | null
  isPrimary: boolean
}

export interface Supplier {
  id: string
  tenantId: BusinessSuiteTenantContext['tenantId']
  supplierCode: string
  supplierType: SupplierType
  legalName: string
  tradingName: string | null
  phone: string | null
  email: string | null
  taxIdentificationNumber: string | null
  address: string | null
  contacts: SupplierContact[]
  paymentTerms: SupplierPaymentTerms
  currencyCode: string | null
  payableBalance: number | null
  status: SupplierStatus
  createdAt: string
}

export interface SupplierInvoiceRecord {
  id: string
  tenantId: Supplier['tenantId']
  supplierId: Supplier['id']
  invoiceNumber: string
  purchaseOrderNumber: string | null
  invoiceDate: string
  dueDate: string | null
  total: number
  amountPaid: number
  currencyCode: string
  status: SupplierPayableStatus
}

export interface SupplierActivity {
  id: string
  supplierId: Supplier['id']
  activityType: 'quotation' | 'purchase_order' | 'goods_received' | 'invoice' | 'payment' | 'return' | 'note'
  reference: string
  description: string
  occurredAt: string
  amount: number | null
  currencyCode: string | null
}
