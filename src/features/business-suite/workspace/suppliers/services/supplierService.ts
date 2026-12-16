import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

export interface SupplierRecord {
  id: string
  name: string
  email: string | null
  phone: string | null
  address: string | null
  tax_id: string | null
  balance: number
  is_active: boolean
}

export interface NewSupplier {
  name: string
  email: string
  phone: string
  address: string
  taxId: string
}

function ensureConfigured() {
  if (!isSupabaseConfigured) throw new Error('Business Suite database connection is not configured.')
}

export async function getSuppliers(workspace: BusinessSuiteTenantContext) {
  ensureConfigured()
  const { data, error } = await supabase.from('business_suite_suppliers')
    .select('id,name,email,phone,address,tax_id,balance,is_active')
    .eq('tenant_id', workspace.tenantId)
    .order('name')
  if (error) throw new Error(error.message)
  return (data ?? []).map(row => ({ ...row, balance: Number(row.balance) })) as SupplierRecord[]
}

export async function createSupplier(workspace: BusinessSuiteTenantContext, input: NewSupplier) {
  ensureConfigured()
  const name = input.name.trim()
  if (!name) throw new Error('Supplier name is required.')
  const { data: duplicate, error: duplicateError } = await supabase.from('business_suite_suppliers')
    .select('id').eq('tenant_id', workspace.tenantId).ilike('name', name).limit(1)
  if (duplicateError) throw new Error(duplicateError.message)
  if (duplicate?.length) throw new Error('A supplier with this name already exists in this company.')
  const { data, error } = await supabase.from('business_suite_suppliers').insert({
    tenant_id: workspace.tenantId,
    name,
    email: input.email.trim() || null,
    phone: input.phone.trim() || null,
    address: input.address.trim() || null,
    tax_id: input.taxId.trim() || null,
  }).select('id').single()
  if (error) throw new Error(error.message)
  return data
}
