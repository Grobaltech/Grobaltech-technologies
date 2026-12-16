import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownUp, CheckCircle2 } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import { getInventoryMovementData, postInventoryMovement, type InventoryMovementRow } from '../services/inventoryService'

const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm'
export default function InventoryMovementTable({ workspace }: { workspace: BusinessSuiteTenantContext }) {
  const [items,setItems] = useState<{id:string;name:string;unit:string|null}[]>([])
  const [warehouses,setWarehouses] = useState<{id:string;name:string;code:string}[]>([])
  const [movements,setMovements] = useState<InventoryMovementRow[]>([])
  const [itemId,setItemId] = useState('')
  const [warehouseId,setWarehouseId] = useState('')
  const [type,setType] = useState<'in'|'out'|'adjustment'>('in')
  const [quantity,setQuantity] = useState('')
  const [notes,setNotes] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  async function load() {
    const data = await getInventoryMovementData(workspace)
    setItems(data.items); setWarehouses(data.warehouses); setMovements(data.movements)
    if (!warehouseId && data.warehouses.length) setWarehouseId(data.warehouses[0].id)
    if (!itemId && data.items.length) setItemId(data.items[0].id)
  }
  useEffect(()=>{ void load().catch(e=>setError(e instanceof Error?e.message:'Unable to load stock ledger.')) },[workspace.tenantId])
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    const amount=Number(quantity)
    if(!itemId||!warehouseId||!Number.isFinite(amount)||amount<=0){setError('Choose a product and warehouse, then enter a quantity greater than zero.');setBusy(false);return}
    try {
      const result=await postInventoryMovement(workspace,{warehouseId,itemId,type,quantity:amount,notes})
      const row=Array.isArray(result)?result[0]:result
      setNotice(type==='adjustment' ? `Stock count saved. New balance: ${row?.resulting_stock ?? 'updated'}.` : `Stock movement posted. New balance: ${row?.resulting_stock ?? 'updated'}.`)
      setQuantity('');setNotes('');await load()
    } catch(e) { setError(e instanceof Error?e.message:'Unable to post stock movement.') }
    finally {setBusy(false)}
  }
  const itemNames=new Map(items.map(i=>[i.id,i.name]))
  const warehouseNames=new Map(warehouses.map(w=>[w.id,w.name]))
  return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><ArrowDownUp className="h-5 w-5 text-primary-700"/><div><h3 className="font-bold text-slate-900">Stock receipts, issues & adjustments</h3><p className="text-xs text-slate-500">Each posting updates the warehouse balance and audit ledger atomically.</p></div></div>
    <form onSubmit={submit} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 xl:grid-cols-6">
      <label className="text-xs font-semibold text-slate-700 xl:col-span-2">Product<select required value={itemId} onChange={e=>setItemId(e.target.value)} className={inputClass}><option value="">Choose product</option>{items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-700 xl:col-span-2">Warehouse<select required value={warehouseId} onChange={e=>setWarehouseId(e.target.value)} className={inputClass}><option value="">Choose warehouse</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-700">Movement<select value={type} onChange={e=>setType(e.target.value as 'in'|'out'|'adjustment')} className={inputClass}><option value="in">Goods received (+)</option><option value="out">Stock issued (−)</option><option value="adjustment">Physical stock count</option></select></label>
      <label className="text-xs font-semibold text-slate-700">{type==='adjustment'?'Counted quantity':'Quantity'}<input required min="0.001" step="0.001" type="number" value={quantity} onChange={e=>setQuantity(e.target.value)} className={inputClass}/></label>
      <label className="text-xs font-semibold text-slate-700 sm:col-span-2 xl:col-span-4">Reason / reference notes<input value={notes} onChange={e=>setNotes(e.target.value)} className={inputClass} placeholder="e.g. Opening stock count, delivery note number"/></label>
      <div className="flex items-end xl:col-span-2"><button disabled={busy||!items.length||!warehouses.length} className="w-full rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy?'Posting…':type==='adjustment'?'Save physical count':type==='in'?'Post goods receipt':'Post stock issue'}</button></div>
      {type==='adjustment'&&<p className="sm:col-span-2 xl:col-span-6 text-xs text-amber-800">Enter the actual counted quantity, not the difference. The system calculates and records the adjustment.</p>}
      {!warehouses.length&&<p className="sm:col-span-2 xl:col-span-6 text-xs text-amber-800">Create a warehouse above before posting stock.</p>}
    </form>
    {error&&<p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
    {notice&&<p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700"><CheckCircle2 className="h-4 w-4"/>{notice}</p>}
    <div><h4 className="mb-2 text-sm font-bold text-slate-800">Recent stock movements</h4><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Product</th><th className="px-3 py-2">Warehouse</th><th className="px-3 py-2">Type</th><th className="px-3 py-2 text-right">Quantity change</th><th className="px-3 py-2">Notes</th></tr></thead><tbody>{movements.length?movements.map(m=><tr key={m.id} className="border-t border-slate-100"><td className="px-3 py-2 text-slate-500">{new Date(m.created_at).toLocaleString()}</td><td className="px-3 py-2 font-medium text-slate-800">{itemNames.get(m.item_id)||'Product'}</td><td className="px-3 py-2">{warehouseNames.get(m.warehouse_id)||'Warehouse'}</td><td className="px-3 py-2 capitalize">{m.type==='in'?'Receipt':m.type==='out'?'Issue':'Adjustment'}</td><td className={`px-3 py-2 text-right font-semibold tabular-nums ${m.quantity<0?'text-red-700':'text-emerald-700'}`}>{m.quantity>0?'+':''}{m.quantity.toLocaleString()}</td><td className="px-3 py-2 text-slate-500">{m.notes||'—'}</td></tr>):<tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">No stock movements have been posted for this company.</td></tr>}</tbody></table></div></div>
  </section>
}
