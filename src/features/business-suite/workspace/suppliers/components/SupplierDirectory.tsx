import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus, Search, Truck } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import { createSupplier, getSuppliers, type SupplierRecord } from '../services/supplierService'

interface Props { workspace: BusinessSuiteTenantContext }
const emptyForm = { name: '', email: '', phone: '', address: '', taxId: '' }

export default function SupplierDirectory({ workspace }: Props) {
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([])
  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setSuppliers(await getSuppliers(workspace)) }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load suppliers.') }
    finally { setLoading(false) }
  }, [workspace])
  useEffect(() => { void load() }, [load])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try {
      await createSupplier(workspace, form)
      setForm(emptyForm); setShowForm(false); setNotice('Supplier saved to this company.')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save supplier.') }
    finally { setSaving(false) }
  }

  const visible = suppliers.filter(s => [s.name,s.email,s.phone,s.tax_id].some(v => v?.toLowerCase().includes(search.toLowerCase())))
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
      <div><h3 className="font-bold text-slate-900">Supplier directory</h3><p className="mt-1 text-xs text-slate-500">Supplier contacts registered for {workspace.companyName}</p></div>
      <div className="flex flex-wrap gap-2">
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><Search className="h-4 w-4 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search suppliers" className="w-36 bg-transparent outline-none"/></label>
        <button onClick={()=>setShowForm(v=>!v)} className="inline-flex items-center gap-2 rounded-lg bg-primary-700 px-3 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4"/> Add supplier</button>
      </div>
    </div>
    {showForm && <form onSubmit={submit} className="grid gap-3 border-b border-slate-100 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
      <label className="text-xs font-semibold text-slate-600">Supplier / business name *<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal"/></label>
      <label className="text-xs font-semibold text-slate-600">Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal"/></label>
      <label className="text-xs font-semibold text-slate-600">Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal"/></label>
      <label className="text-xs font-semibold text-slate-600">Tax identification number<input value={form.taxId} onChange={e=>setForm({...form,taxId:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal"/></label>
      <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal"/></label>
      <div className="flex items-end gap-2"><button disabled={saving} className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving?'Saving…':'Save supplier'}</button><button type="button" onClick={()=>setShowForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div>
    </form>}
    {error && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="m-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
    <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Supplier','Contact','Tax ID','Outstanding balance','Status'].map(label=><th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead>
      <tbody>{loading ? <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">Loading supplier records…</td></tr> : visible.length===0 ? <tr><td colSpan={5} className="px-4 py-12 text-center"><Truck className="mx-auto h-6 w-6 text-slate-300"/><p className="mt-2 font-semibold text-slate-700">{suppliers.length?'No matching suppliers':'No suppliers registered yet'}</p><p className="mt-1 text-xs text-slate-500">Add a supplier to start recording purchases.</p></td></tr> : visible.map(s=><tr key={s.id} className="border-t border-slate-100"><td className="px-4 py-3 font-semibold text-slate-800">{s.name}<p className="text-xs font-normal text-slate-400">{s.address||'—'}</p></td><td className="px-4 py-3 text-slate-600">{s.phone||'—'}<p className="text-xs text-slate-400">{s.email||''}</p></td><td className="px-4 py-3 text-slate-600">{s.tax_id||'—'}</td><td className="px-4 py-3 tabular-nums">{s.balance.toLocaleString()}</td><td className="px-4 py-3"><span className={s.is_active?'text-emerald-700':'text-slate-500'}>{s.is_active?'Active':'Inactive'}</span></td></tr>)}</tbody>
    </table></div>
  </section>
}
