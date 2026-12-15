import type { SupplierPayableStatus, SupplierPaymentTerms, SupplierStatus, SupplierType } from '../types/suppliers'

export const supplierTypeLabels: Record<SupplierType, string> = {
  individual: 'Individual',
  business: 'Business',
  manufacturer: 'Manufacturer',
  distributor: 'Distributor',
  service_provider: 'Service provider',
}

export const supplierStatusLabels: Record<SupplierStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  blocked: 'Blocked',
}

export const supplierPaymentTermsLabels: Record<SupplierPaymentTerms, string> = {
  cash_on_delivery: 'Cash on delivery',
  prepaid: 'Prepaid',
  net_7: '7 days',
  net_15: '15 days',
  net_30: '30 days',
  net_60: '60 days',
  custom: 'Custom terms',
}

export const supplierPayableStatusLabels: Record<SupplierPayableStatus, string> = {
  not_due: 'Not yet due',
  due_soon: 'Due soon',
  overdue: 'Overdue',
  settled: 'Settled',
}

export const supplierSections = [
  { key: 'directory', label: 'Supplier directory', description: 'Supplier profiles and contacts' },
  { key: 'terms', label: 'Payment terms', description: 'Agreed settlement terms and currencies' },
  { key: 'invoices', label: 'Supplier invoices', description: 'Invoice register and payable status' },
  { key: 'performance', label: 'Supplier performance', description: 'Delivery and purchasing history' },
] as const
