import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

export interface PurchaseRegisterRow {
  id: string
  purchase_number: string
  supplier_id: string | null
  supplier_name: string
  status: string
  grand_total: number
  created_at: string
  is_return: boolean
  supplier_invoice_no: string | null
}

export async function getPurchaseRegister(workspace: BusinessSuiteTenantContext) {
  if (!isSupabaseConfigured) throw new Error('Business Suite database connection is not configured.')
  const { data, error } = await supabase.from('business_suite_purchases')
    .select('id,purchase_number,supplier_id,status,grand_total,created_at,is_return,supplier_invoice_no')
    .eq('tenant_id', workspace.tenantId)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw new Error(error.message)
  const supplierIds = [...new Set((data ?? []).map(row => row.supplier_id).filter((id): id is string => Boolean(id)))]
  let names = new Map<string,string>()
  if (supplierIds.length) {
    const suppliers = await supabase.from('business_suite_suppliers').select('id,name')
      .eq('tenant_id', workspace.tenantId).in('id', supplierIds)
    if (suppliers.error) throw new Error(suppliers.error.message)
    names = new Map((suppliers.data ?? []).map(s => [s.id,s.name]))
  }
  return (data ?? []).map(row => ({
    ...row,
    supplier_name: row.supplier_id ? names.get(row.supplier_id) ?? 'Supplier unavailable' : '—',
    grand_total: Number(row.grand_total),
  })) as PurchaseRegisterRow[]
}
