import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

export type CustomerType = 'individual' | 'business' | 'institution'
export type CustomerStatus = 'active' | 'inactive' | 'blocked'
export type CustomerCreditStatus = 'not_enabled' | 'within_limit' | 'limit_reached' | 'over_limit'

export interface CustomerContact {
  name: string
  role: string | null
  phone: string | null
  email: string | null
  isPrimary: boolean
}

export interface Customer {
  id: string
  tenantId: BusinessSuiteTenantContext['tenantId']
  customerCode: string
  customerType: CustomerType
  displayName: string
  phone: string | null
  email: string | null
  taxIdentificationNumber: string | null
  billingAddress: string | null
  deliveryAddress: string | null
  contacts: CustomerContact[]
  creditEnabled: boolean
  creditLimit: number | null
  outstandingBalance: number | null
  currencyCode: string | null
  creditStatus: CustomerCreditStatus
  status: CustomerStatus
  createdAt: string
}

export interface CustomerActivity {
  id: string
  customerId: Customer['id']
  activityType: 'quotation' | 'order' | 'invoice' | 'payment' | 'return' | 'note'
  reference: string
  description: string
  occurredAt: string
  amount: number | null
  currencyCode: string | null
}
