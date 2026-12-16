import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import type { CompanyProfileSettings, RegionalSettings } from '../types/settings'

export interface BusinessSuiteSetupData {
  company: CompanyProfileSettings
  regional: RegionalSettings
  category: string
  categoryName: string
  savedKeys: string[]
}

const emptyCompany = (name: string): CompanyProfileSettings => ({
  legalName: name, tradingName: name, registrationNumber: '', taxIdentificationNumber: '',
  email: '', phone: '', website: '', address: '',
})
const regionalDefaults: RegionalSettings = {
  currencyCode: 'UGX', locale: 'en-UG', timeZone: 'Africa/Kampala',
  dateFormat: 'dd/MM/yyyy', numberFormat: '1,234.56',
}

function ensureConfigured() {
  if (!isSupabaseConfigured) throw new Error('Business Suite database connection is not configured.')
}

export async function getBusinessSuiteSetupData(workspace: BusinessSuiteTenantContext): Promise<BusinessSuiteSetupData> {
  ensureConfigured()
  const [settingsResult, applicationResult] = await Promise.all([
    supabase.from('business_suite_settings').select('key,value').eq('tenant_id', workspace.tenantId),
    supabase.from('grobaltech_applications').select('details').eq('tenant_id', workspace.tenantId).eq('feature_key', 'business_suite').maybeSingle(),
  ])
  if (settingsResult.error) throw new Error(settingsResult.error.message)
  const saved = new Map((settingsResult.data ?? []).map(row => {
    try { return [row.key, JSON.parse(row.value ?? 'null') as unknown] as const }
    catch { return [row.key, row.value] as const }
  }))
  const details = (applicationResult.data?.details ?? {}) as Record<string, unknown>
  const savedCompany = saved.get('workspace.company_profile') as Partial<CompanyProfileSettings> | undefined
  const savedRegional = saved.get('workspace.regional') as Partial<RegionalSettings> | undefined
  const company = {
    ...emptyCompany(workspace.companyName),
    email: typeof details.contact_email === 'string' ? details.contact_email : '',
    phone: typeof details.phone === 'string' ? details.phone : '',
    address: typeof details.address === 'string' ? details.address : '',
    registrationNumber: typeof details.registration_number === 'string' ? details.registration_number : '',
    ...savedCompany,
  }
  const category = typeof details.business_category === 'string' ? details.business_category : ''
  const categoryName = typeof details.business_category_name === 'string' ? details.business_category_name : ''
  return {
    company,
    regional: { ...regionalDefaults, ...savedRegional },
    category,
    categoryName,
    savedKeys: [...saved.keys()],
  }
}

export async function saveBusinessSuiteSetting(
  workspace: BusinessSuiteTenantContext,
  key: string,
  value: unknown,
) {
  ensureConfigured()
  const { error } = await supabase.from('business_suite_settings').upsert({
    tenant_id: workspace.tenantId,
    key,
    value: JSON.stringify(value),
    type: 'json',
  }, { onConflict: 'tenant_id,key' })
  if (error) throw new Error(error.message)
}

export async function getBusinessSuiteSetting<T>(workspace: BusinessSuiteTenantContext, key: string, fallback: T): Promise<T> {
  ensureConfigured()
  const { data, error } = await supabase.from('business_suite_settings').select('value').eq('tenant_id', workspace.tenantId).eq('key', key).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data?.value) return fallback
  try { return JSON.parse(data.value) as T } catch { return fallback }
}

export interface BusinessSuiteBranchRow {
  id: string
  name: string
  code: string | null
  address: string | null
  phone: string | null
  is_default: boolean
  active: boolean
}
export async function getBusinessSuiteBranches(workspace: BusinessSuiteTenantContext): Promise<BusinessSuiteBranchRow[]> {
  ensureConfigured()
  const { data, error } = await supabase.from('business_suite_branches')
    .select('id,name,code,address,phone,is_default,active')
    .eq('tenant_id', workspace.tenantId).order('created_at')
  if (error) throw new Error(error.message)
  return (data ?? []) as BusinessSuiteBranchRow[]
}
export async function createBusinessSuiteBranch(
  workspace: BusinessSuiteTenantContext,
  input: { name: string; code: string; address: string; phone: string },
) {
  ensureConfigured()
  const { count, error: countError } = await supabase.from('business_suite_branches')
    .select('id', { count: 'exact', head: true }).eq('tenant_id', workspace.tenantId)
  if (countError) throw new Error(countError.message)
  const { data, error } = await supabase.from('business_suite_branches').insert({
    tenant_id: workspace.tenantId,
    name: input.name.trim(),
    code: input.code.trim() || null,
    address: input.address.trim() || null,
    phone: input.phone.trim() || null,
    is_default: (count ?? 0) === 0,
    active: true,
  }).select('id').single()
  if (error) throw new Error(error.message)
  return data
}
