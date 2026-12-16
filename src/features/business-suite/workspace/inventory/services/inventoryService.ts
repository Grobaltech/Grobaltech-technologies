import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

export interface InventoryCatalogueRow {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  category_id: string | null
  cost_price: number
  selling_price: number
  unit: string | null
  track_stock: boolean
  is_active: boolean
  quantity_available: number
}

export interface InventoryCategoryOption {
  id: string
  name: string
}

export interface NewInventoryItem {
  name: string
  sku: string | null
  barcode: string | null
  categoryId: string | null
  unit: string
  costPrice: number
  sellingPrice: number
}

function ensureConfigured() {
  if (!isSupabaseConfigured) throw new Error('Business Suite database connection is not configured.')
}

export async function getInventoryCatalogue(workspace: BusinessSuiteTenantContext) {
  ensureConfigured()
  const [itemsResult, categoriesResult, stockResult] = await Promise.all([
    supabase.from('business_suite_items')
      .select('id,name,sku,barcode,category_id,cost_price,selling_price,unit,track_stock,is_active')
      .eq('tenant_id', workspace.tenantId)
      .order('name'),
    supabase.from('business_suite_categories')
      .select('id,name')
      .eq('tenant_id', workspace.tenantId)
      .eq('is_active', true)
      .order('name'),
    supabase.from('business_suite_warehouse_stock')
      .select('item_id,current_stock,reserved_stock')
      .eq('tenant_id', workspace.tenantId),
  ])
  if (itemsResult.error) throw new Error(itemsResult.error.message)
  if (categoriesResult.error) throw new Error(categoriesResult.error.message)
  if (stockResult.error) throw new Error(stockResult.error.message)

  const quantities = new Map<string, number>()
  for (const row of stockResult.data ?? []) {
    quantities.set(row.item_id, (quantities.get(row.item_id) ?? 0) + Number(row.current_stock) - Number(row.reserved_stock))
  }
  const items: InventoryCatalogueRow[] = (itemsResult.data ?? []).map((row) => ({
    ...row,
    cost_price: Number(row.cost_price),
    selling_price: Number(row.selling_price),
    quantity_available: quantities.get(row.id) ?? 0,
  }))
  return { items, categories: (categoriesResult.data ?? []) as InventoryCategoryOption[] }
}

export async function createInventoryItem(workspace: BusinessSuiteTenantContext, input: NewInventoryItem) {
  ensureConfigured()
  const { data, error } = await supabase.from('business_suite_items').insert({
    tenant_id: workspace.tenantId,
    name: input.name.trim(),
    sku: input.sku?.trim() || null,
    barcode: input.barcode?.trim() || null,
    category_id: input.categoryId || null,
    unit: input.unit.trim() || 'pcs',
    cost_price: input.costPrice,
    selling_price: input.sellingPrice,
    valuation_rate: input.costPrice,
    track_stock: true,
    is_active: true,
  }).select('id').single()
  if (error) throw new Error(error.message)
  return data
}
