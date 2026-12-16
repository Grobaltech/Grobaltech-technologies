export type EfrisProviderKey = 'ura_direct' | 'accredited_provider'
export type EfrisEnvironment = 'sandbox' | 'production'
export type EfrisConnectionStatus = 'not_configured' | 'pending_authorisation' | 'connected' | 'suspended'
export type EfrisDocumentStatus = 'queued' | 'processing' | 'submitted' | 'rejected' | 'failed' | 'cancelled'
export type EfrisTaxCategory = 'standard_rated' | 'zero_rated' | 'exempt' | 'out_of_scope' | 'unclassified'

export interface EfrisConnection {
  id: string
  tenant_id: string
  branch_id: string | null
  provider_key: EfrisProviderKey
  provider_name: string | null
  environment: EfrisEnvironment
  tin: string
  device_number: string | null
  status: EfrisConnectionStatus
  provider_base_url: string | null
  last_tested_at: string | null
  last_error: string | null
  updated_at: string
}

export interface EfrisConnectionInput {
  branchId: string | null
  providerKey: EfrisProviderKey
  providerName: string
  environment: EfrisEnvironment
  tin: string
  deviceNumber: string
  providerBaseUrl: string
}

export interface EfrisDocument {
  id: string
  document_type: string
  status: EfrisDocumentStatus
  fiscal_document_number: string | null
  verification_code: string | null
  verification_qr: string | null
  attempt_count: number
  last_error: string | null
  submitted_at: string | null
  accepted_at: string | null
  created_at: string
}
