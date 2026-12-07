import type { CustomerCreditStatus, CustomerStatus, CustomerType } from '../types/customers'

export const customerTypeLabels: Record<CustomerType, string> = {
  individual: 'Individual',
  business: 'Business',
  institution: 'Institution',
}

export const customerStatusLabels: Record<CustomerStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  blocked: 'Blocked',
}

export const customerCreditStatusLabels: Record<CustomerCreditStatus, string> = {
  not_enabled: 'Credit not enabled',
  within_limit: 'Within credit limit',
  limit_reached: 'Credit limit reached',
  over_limit: 'Over credit limit',
}

export const customerSections = [
  { key: 'directory', label: 'Customer directory', description: 'Customer profiles and contact records' },
  { key: 'contacts', label: 'Contacts', description: 'Primary and additional contact persons' },
  { key: 'credit', label: 'Credit accounts', description: 'Approved credit limits and balances' },
  { key: 'activity', label: 'Customer activity', description: 'Quotes, orders, invoices and payments' },
] as const
