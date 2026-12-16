import type { EfrisProviderKey } from '../types/efris'

export interface EfrisAdapterContext {
  tenantId: string
  tin: string
  environment: 'sandbox' | 'production'
  deviceNumber?: string | null
  credentials: Record<string, string>
}

export interface EfrisDocumentPayload {
  documentType: 'sales_invoice' | 'sales_receipt' | 'credit_note' | 'debit_note' | 'stock_adjustment'
  idempotencyKey: string
  documentDate: string
  currencyCode: string
  customer?: { name?: string; tin?: string; email?: string; phone?: string }
  lines: Array<{
    itemCode?: string
    description: string
    quantity: number
    unitPrice: number
    discountAmount: number
    taxCategory: 'standard_rated' | 'zero_rated' | 'exempt' | 'out_of_scope'
    taxRate?: number
  }>
  paymentMethod?: string
  sourceReference: { table: string; id: string }
}

export interface EfrisSubmissionResult {
  accepted: boolean
  fiscalDocumentNumber?: string
  verificationCode?: string
  verificationQr?: string
  responseCode?: string
  responseMessage: string
  rawResponse?: Record<string, unknown>
}

export interface EfrisAdapter {
  readonly providerKey: EfrisProviderKey
  testConnection(context: EfrisAdapterContext): Promise<{ ok: boolean; message: string }>
  submitDocument(context: EfrisAdapterContext, payload: EfrisDocumentPayload): Promise<EfrisSubmissionResult>
  verifySupplierInvoice(context: EfrisAdapterContext, input: { supplierTin: string; fiscalDocumentNumber: string }): Promise<{ valid: boolean; message: string; details?: Record<string, unknown> }>
}

/**
 * The adapter contract is intentionally provider-neutral. A live implementation
 * must only be registered after its protocol, signing/encryption, device
 * registration and URA UAT requirements have been verified.
 */
export interface EfrisAdapterRegistration {
  providerKey: EfrisProviderKey
  label: string
  implementationReady: boolean
  accreditationRequired: boolean
  readinessNote: string
}
