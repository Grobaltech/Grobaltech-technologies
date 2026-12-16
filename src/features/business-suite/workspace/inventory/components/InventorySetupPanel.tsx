import { useEffect, useState, type FormEvent } from 'react'
import { Boxes, Plus, Warehouse } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'

type Row = { id: string; name: string; code?: string; is_default?: boolean }

export default function InventorySetupPanel({ workspace }: { workspace: BusinessSuiteTenantContext }) {
  const [categories, setCategories] = useState<Row[]>([])
  const [warehouses, setWarehouses] = useState<Row[]>([])
  const [categoryName, setCategoryName] = useState('')
  const [warehouseName, setWarehouseName] = useState('')
  const [warehouseCode, setWarehouseCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    if (!isSupabaseConfigured) { setError('Business Suite database connection is not configured.'); return }
    const [categoryResult, warehouseResult] = await Promise.all([
      supabase.from('business_suite_categories').select('id,name').eq('tenant_id', workspace.tenantId).eq('is_active', true).order('name'),
      supabase.from('business_suite_warehouses').select('id,name,code,is_default').eq('tenant_id', workspace.tenantId).eq('is_active', true).order('name'),
    ])
    if (categoryResult.error) throw new Error(categoryResult.error.message)
    if (warehouseResult.error) throw new Error(warehouseResult.error.message)
    setCategories(categoryResult.data ?? [])
    setWarehouses(warehouseResult.data ?? [])
  }

  useEffect(() => { void load().catch((e) => setError(e instanceof Error ? e.message : 'Unable to load inventory setup.')) }, [workspace.tenantId])

  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try {
      const { error: insertError } = await supabase.from('business_suite_categories').insert({ tenant_id: workspace.tenantId, name: categoryName.trim(), is_active: true })
      if (insertError) throw new Error(insertError.message)
      setCategoryName(''); await load(); setNotice('Category created.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create category.') }
    finally { setBusy(false) }
  }

  async function addWarehouse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try {
      const code = warehouseCode.trim().toUpperCase()
      const { error: insertError } = await supabase.from('business_suite_warehouses').insert({ tenant_id: workspace.tenantId, name: warehouseName.trim(), code, is_default: warehouses.length === 0, is_active: true })
      if (insertError) throw new Error(insertError.message)
      setWarehouseName(''); setWarehouseCode(''); await load(); setNotice('Warehouse created. The first warehouse is set as the default location.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create warehouse.') }
    finally { setBusy(false) }
  }

  return <section className="grid gap-4 xl:grid-cols-2">
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center gap-2"><Boxes className="h-5 w-5 text-primary-700"/><div><h3 className="font-bold text-slate-900">Product categories</h3><p className="text-xs text-slate-500">Organise this company's catalogue</p></div></div>
      <form onSubmit={addCategory} className="flex gap-2"><input required value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="New category name" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"/><button disabled={busy} className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4"/>Add</button></form>
      <div className="mt-4 flex flex-wrap gap-2">{categories.length ? categories.map(c=><span key={c.id} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">{c.name}</span>) : <p className="text-xs text-slate-500">No categories yet.</p>}</div>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center gap-2"><Warehouse className="h-5 w-5 text-primary-700"/><div><h3 className="font-bold text-slate-900">Warehouses & stores</h3><p className="text-xs text-slate-500">Set up stock locations before receiving goods</p></div></div>
      <form onSubmit={addWarehouse} className="grid gap-2 sm:grid-cols-[1fr_120px_auto]"><input required value={warehouseName} onChange={e=>setWarehouseName(e.target.value)} placeholder="Warehouse name" className="min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm"/><input required value={warehouseCode} onChange={e=>setWarehouseCode(e.target.value)} placeholder="Code" className="min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm"/><button disabled={busy} className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4"/>Add</button></form>
      <div className="mt-4 space-y-2">{warehouses.length ? warehouses.map(w=><div key={w.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"><div><p className="text-sm font-semibold text-slate-800">{w.name}</p><p className="text-xs text-slate-500">{w.code}</p></div>{w.is_default && <span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700">Default</span>}</div>) : <p className="text-xs text-slate-500">No stock locations yet.</p>}</div>
    </div>
    {(error || notice) && <div className="xl:col-span-2">{error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}{notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{notice}</p>}</div>}
  </section>
}
