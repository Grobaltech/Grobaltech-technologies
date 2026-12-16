import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import type { EfrisConnection, EfrisConnectionInput, EfrisDocument } from '../types/efris'

function ensureConfigured() {
  if (!isSupabaseConfigured) throw new Error('Business Suite database connection is not configured.')
}

export async function getEfrisConnection(workspace: BusinessSuiteTenantContext): Promise<EfrisConnection | null> {
  ensureConfigured()
  const { data, error } = await supabase.from('business_suite_efris_connections')
    .select('id,tenant_id,branch_id,provider_key,provider_name,environment,tin,device_number,status,provider_base_url,last_tested_at,last_error,updated_at')
    .eq('tenant_id', workspace.tenantId).maybeSingle()
  if (error) throw new Error(error.message)
  return data as EfrisConnection | null
}

export async function saveEfrisConnection(workspace: BusinessSuiteTenantContext, input: EfrisConnectionInput) {
  ensureConfigured()
  const providerBaseUrl = input.providerBaseUrl.trim()
  if (providerBaseUrl && (!providerBaseUrl.startsWith('https://') || providerBaseUrl.length > 500)) {
    throw new Error('Provider endpoint must be a valid HTTPS URL.')
  }
  const tin = input.tin.trim()
  if (!/^\d{9,12}$/.test(tin)) throw new Error('Enter the business TIN registered with URA.')
  const { data, error } = await supabase.from('business_suite_efris_connections').upsert({
    tenant_id: workspace.tenantId,
    branch_id: input.branchId || null,
    provider_key: input.providerKey,
    provider_name: input.providerKey === 'ura_direct' ? 'Uganda Revenue Authority' : input.providerName.trim() || null,
    environment: input.environment,
    tin,
    device_number: input.deviceNumber.trim() || null,
    provider_base_url: providerBaseUrl || null,
    status: 'pending_authorisation',
    last_error: null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'tenant_id' }).select('id').single()
  if (error) throw new Error(error.message)
  return data
}

export async function getEfrisDocuments(workspace: BusinessSuiteTenantContext): Promise<EfrisDocument[]> {
  ensureConfigured()
  const { data, error } = await supabase.from('business_suite_efris_documents')
    .select('id,document_type,status,fiscal_document_number,verification_code,verification_qr,attempt_count,last_error,submitted_at,accepted_at,created_at')
    .eq('tenant_id', workspace.tenantId).order('created_at', { ascending: false }).limit(30)
  if (error) throw new Error(error.message)
  return (data ?? []) as EfrisDocument[]
}
