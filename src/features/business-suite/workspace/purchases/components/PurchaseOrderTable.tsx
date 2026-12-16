import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, FileText } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import { getPurchaseRegister, type PurchaseRegisterRow } from '../services/purchaseService'

interface Props { workspace: BusinessSuiteTenantContext }
export default function PurchaseOrderTable({ workspace }: Props) {
  const [rows,setRows]=useState<PurchaseRegisterRow[]>([])
  const [search,setSearch]=useState('')
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const load=useCallback(async()=>{setLoading(true);setError('');try{setRows(await getPurchaseRegister(workspace))}catch(e){setError(e instanceof Error?e.message:'Could not load purchase records.')}finally{setLoading(false)}},[workspace])
  useEffect(()=>{void load()},[load])
  const visible=useMemo(()=>rows.filter(r=>[r.purchase_number,r.supplier_name,r.status,r.supplier_invoice_no].some(v=>v?.toLowerCase().includes(search.toLowerCase()))),[rows,search])
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><div><h3 className="font-bold text-slate-900">Purchase register</h3><p className="mt-1 text-xs text-slate-500">Latest 100 purchase records for this company</p></div><label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><Search className="h-4 w-4 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search documents" className="w-36 bg-transparent outline-none"/></label></div>
    {error&&<p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Document no.','Supplier','Document type','Date','Status','Total'].map(label=><th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead>
    <tbody>{loading?<tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Loading purchase records…</td></tr>:visible.length===0?<tr><td colSpan={6} className="px-4 py-12 text-center"><FileText className="mx-auto h-6 w-6 text-slate-300"/><p className="mt-2 font-semibold text-slate-700">{rows.length?'No matching documents':'No purchase documents recorded yet'}</p><p className="mt-1 text-xs text-slate-500">Purchase records will appear here once purchasing is enabled.</p></td></tr>:visible.map(row=><tr key={row.id} className="border-t border-slate-100"><td className="px-4 py-3 font-semibold text-slate-800">{row.purchase_number}<p className="text-xs font-normal text-slate-400">{row.supplier_invoice_no||''}</p></td><td className="px-4 py-3">{row.supplier_name}</td><td className="px-4 py-3">{row.is_return?'Supplier return':'Purchase'}</td><td className="px-4 py-3">{new Date(row.created_at).toLocaleDateString()}</td><td className="px-4 py-3 capitalize">{row.status.replaceAll('_',' ')}</td><td className="px-4 py-3 text-right tabular-nums">{row.grand_total.toLocaleString()}</td></tr>)}</tbody></table></div>
  </section>
}
