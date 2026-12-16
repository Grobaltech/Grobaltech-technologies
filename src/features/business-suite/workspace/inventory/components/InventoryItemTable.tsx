import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Boxes, CirclePlus, Search } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import { createInventoryItem, getInventoryCatalogue, type InventoryCatalogueRow, type InventoryCategoryOption } from '../services/inventoryService'

interface InventoryItemTableProps { workspace: BusinessSuiteTenantContext }

const fieldClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-500'

export default function InventoryItemTable({ workspace }: InventoryItemTableProps) {
  const [items, setItems] = useState<InventoryCatalogueRow[]>([])
  const [categories, setCategories] = useState<InventoryCategoryOption[]>([])
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ name: '', sku: '', barcode: '', categoryId: '', unit: 'pcs', costPrice: '', sellingPrice: '' })

  async function loadCatalogue() {
    setLoading(true)
    setError('')
    try {
      const result = await getInventoryCatalogue(workspace)
      setItems(result.items)
      setCategories(result.categories)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory catalogue.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadCatalogue() }, [workspace.tenantId])

  const filteredItems = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return items
    return items.filter((item) => [item.name, item.sku ?? '', item.barcode ?? ''].some((value) => value.toLowerCase().includes(term)))
  }, [items, query])

  const categoryNames = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    const costPrice = Number(form.costPrice)
    const sellingPrice = Number(form.sellingPrice)
    if (!form.name.trim() || !Number.isFinite(costPrice) || costPrice < 0 || !Number.isFinite(sellingPrice) || sellingPrice < 0) {
      setError('Enter an item name and valid non-negative cost and selling prices.')
      return
    }
    setSaving(true)
    try {
      await createInventoryItem(workspace, {
        name: form.name,
        sku: form.sku || null,
        barcode: form.barcode || null,
        categoryId: form.categoryId || null,
        unit: form.unit,
        costPrice,
        sellingPrice,
      })
      setForm({ name: '', sku: '', barcode: '', categoryId: '', unit: 'pcs', costPrice: '', sellingPrice: '' })
      setShowForm(false)
      setNotice('Product registered successfully. Record opening stock through a stock receipt or adjustment.')
      await loadCatalogue()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register this product.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div><h3 className="font-bold text-slate-900">Products & services</h3><p className="mt-1 text-xs text-slate-500">Tenant-scoped product catalogue and stock availability</p></div>
        <button type="button" onClick={() => setShowForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-primary-700"><CirclePlus className="h-4 w-4"/>{showForm ? 'Close form' : 'Add inventory item'}</button>
      </div>

      {showForm && <form onSubmit={handleSubmit} className="grid gap-3 border-b border-slate-100 bg-slate-50 p-5 sm:grid-cols-2 xl:grid-cols-3">
        <label className="text-xs font-semibold text-slate-700">Product name<input required value={form.name} onChange={(e) => setForm({...form,name:e.target.value})} className={fieldClass} placeholder="e.g. 1kg Sugar"/></label>
        <label className="text-xs font-semibold text-slate-700">SKU<input value={form.sku} onChange={(e) => setForm({...form,sku:e.target.value})} className={fieldClass} placeholder="Optional stock code"/></label>
        <label className="text-xs font-semibold text-slate-700">Barcode<input value={form.barcode} onChange={(e) => setForm({...form,barcode:e.target.value})} className={fieldClass} placeholder="Optional barcode"/></label>
        <label className="text-xs font-semibold text-slate-700">Category<select value={form.categoryId} onChange={(e) => setForm({...form,categoryId:e.target.value})} className={fieldClass}><option value="">Uncategorised</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-700">Unit of measure<input value={form.unit} onChange={(e) => setForm({...form,unit:e.target.value})} className={fieldClass} placeholder="pcs, kg, litre"/></label>
        <label className="text-xs font-semibold text-slate-700">Cost price<input required type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => setForm({...form,costPrice:e.target.value})} className={fieldClass}/></label>
        <label className="text-xs font-semibold text-slate-700">Selling price<input required type="number" min="0" step="0.01" value={form.sellingPrice} onChange={(e) => setForm({...form,sellingPrice:e.target.value})} className={fieldClass}/></label>
        <div className="flex items-end"><button disabled={saving} type="submit" className="w-full rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save product'}</button></div>
      </form>}

      <label className="m-5 flex max-w-xl items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"><Search className="h-4 w-4 text-slate-400"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by item name, SKU or barcode" aria-label="Search inventory items" className="w-full bg-transparent text-sm outline-none"/></label>
      {error && <p role="alert" className="mx-5 mb-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {notice && <p role="status" className="mx-5 mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{notice}</p>}

      <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Item</th><th className="px-4 py-3">SKU / Barcode</th><th className="px-4 py-3">Category</th><th className="px-4 py-3 text-right">Cost</th><th className="px-4 py-3 text-right">Selling price</th><th className="px-4 py-3 text-right">Available</th><th className="px-5 py-3">Status</th></tr></thead>
        <tbody>{loading ? <tr><td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">Loading tenant catalogue…</td></tr> : filteredItems.length === 0 ? <tr><td colSpan={7} className="px-5 py-12 text-center"><Boxes className="mx-auto h-8 w-8 text-slate-300"/><p className="mt-3 font-bold text-slate-800">{query ? 'No matching products' : 'No products registered yet'}</p><p className="mt-1 text-xs text-slate-500">{query ? 'Try another name, SKU or barcode.' : 'Add the supermarket products here. Stock quantities will appear after goods are received or opening stock is recorded.'}</p></td></tr> : filteredItems.map((item) => <tr key={item.id} className="border-t border-slate-100"><td className="px-5 py-3 font-semibold text-slate-800">{item.name}<span className="block text-[11px] font-normal text-slate-400">{item.unit || 'pcs'}</span></td><td className="px-4 py-3 text-xs text-slate-600">{item.sku || '—'}<span className="block text-slate-400">{item.barcode || '—'}</span></td><td className="px-4 py-3 text-slate-600">{item.category_id ? categoryNames.get(item.category_id) || 'Uncategorised' : 'Uncategorised'}</td><td className="px-4 py-3 text-right tabular-nums">{item.cost_price.toLocaleString()}</td><td className="px-4 py-3 text-right tabular-nums">{item.selling_price.toLocaleString()}</td><td className="px-4 py-3 text-right tabular-nums">{item.track_stock ? item.quantity_available.toLocaleString() : 'Not tracked'}</td><td className="px-5 py-3"><span className={item.is_active ? 'rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700' : 'rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500'}>{item.is_active ? 'Active' : 'Inactive'}</span></td></tr>)}</tbody>
      </table></div>
    </section>
  )
}
