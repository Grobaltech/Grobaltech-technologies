import { useEffect,useState,type FormEvent } from 'react'
import { ArrowDownUp,CheckCircle2,ShieldAlert } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import { getInventoryMovementData,postInventoryMovement,postInventoryStockLoss,type InventoryMovementRow } from '../services/inventoryService'
const inputClass='w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm'
type MovementType='in'|'out'|'adjustment'|'write_off'
type LossReason='spoilage'|'expiry'|'theft'|'damage'|'other'
const lossLabels:Record<LossReason,string>={spoilage:'Spoilage',expiry:'Expired stock',theft:'Theft',damage:'Damage',other:'Other documented loss'}
export default function InventoryMovementTable({workspace}:{workspace:BusinessSuiteTenantContext}){
 const [items,setItems]=useState<{id:string;name:string;unit:string|null}[]>([])
 const [warehouses,setWarehouses]=useState<{id:string;name:string;code:string}[]>([])
 const [movements,setMovements]=useState<InventoryMovementRow[]>([])
 const [itemId,setItemId]=useState(''),[warehouseId,setWarehouseId]=useState('')
 const [type,setType]=useState<MovementType>('in'),[quantity,setQuantity]=useState(''),[notes,setNotes]=useState('')
 const [lossReason,setLossReason]=useState<LossReason>('spoilage'),[evidenceReference,setEvidenceReference]=useState('')
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 async function load(){const data=await getInventoryMovementData(workspace);setItems(data.items);setWarehouses(data.warehouses);setMovements(data.movements);if(!warehouseId&&data.warehouses.length)setWarehouseId(data.warehouses[0].id);if(!itemId&&data.items.length)setItemId(data.items[0].id)}
 useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:'Unable to load stock ledger.'))},[workspace.tenantId])
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError('');setNotice('')
  const amount=Number(quantity)
  if(!itemId||!warehouseId||!Number.isFinite(amount)||amount<=0){setError('Choose a product and warehouse, then enter a quantity greater than zero.');setBusy(false);return}
  if(type==='write_off'&&notes.trim().length<5){setError('Provide a reason note of at least five characters for the stock loss.');setBusy(false);return}
  try{
   const result=type==='write_off'
    ?await postInventoryStockLoss(workspace,{warehouseId,itemId,quantity:amount,reason:lossReason,notes,evidenceReference})
    :await postInventoryMovement(workspace,{warehouseId,itemId,type,quantity:amount,notes})
   const row=Array.isArray(result)?result[0]:result
   setNotice(type==='write_off'?'Stock loss recorded ('+lossLabels[lossReason]+'). New balance: '+(row?.resulting_stock??'updated')+'. EFRIS review is pending; no submission has been made.':type==='adjustment'?'Stock count saved. New balance: '+(row?.resulting_stock??'updated')+'.':'Stock movement posted. New balance: '+(row?.resulting_stock??'updated')+'.')
   setQuantity('');setNotes('');setEvidenceReference('');await load()
  }catch(e){setError(e instanceof Error?e.message:'Unable to post stock movement.')}
  finally{setBusy(false)}
 }
 const itemNames=new Map(items.map(i=>[i.id,i.name])),warehouseNames=new Map(warehouses.map(w=>[w.id,w.name]))
 return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
  <div className="flex items-center gap-2"><ArrowDownUp className="h-5 w-5 text-primary-700"/><div><h3 className="font-bold text-slate-900">Stock receipts, issues, counts & write-offs</h3><p className="text-xs text-slate-500">Stock losses are recorded separately with a reason and EFRIS review status.</p></div></div>
  <form onSubmit={submit} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 xl:grid-cols-6">
   <label className="text-xs font-semibold text-slate-700 xl:col-span-2">Product<select required value={itemId} onChange={e=>setItemId(e.target.value)} className={inputClass}><option value="">Choose product</option>{items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
   <label className="text-xs font-semibold text-slate-700 xl:col-span-2">Warehouse<select required value={warehouseId} onChange={e=>setWarehouseId(e.target.value)} className={inputClass}><option value="">Choose warehouse</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}</select></label>
   <label className="text-xs font-semibold text-slate-700">Movement<select value={type} onChange={e=>setType(e.target.value as MovementType)} className={inputClass}><option value="in">Goods received (+)</option><option value="out">Stock issued (−)</option><option value="adjustment">Physical stock count</option><option value="write_off">Stock loss / write-off</option></select></label>
   <label className="text-xs font-semibold text-slate-700">{type==='adjustment'?'Counted quantity':'Quantity'}<input required min="0.001" step="0.001" type="number" value={quantity} onChange={e=>setQuantity(e.target.value)} className={inputClass}/></label>
   {type==='write_off'&&<><label className="text-xs font-semibold text-slate-700">Loss reason<select value={lossReason} onChange={e=>setLossReason(e.target.value as LossReason)} className={inputClass}>{Object.entries(lossLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label className="text-xs font-semibold text-slate-700">Evidence reference<input value={evidenceReference} onChange={e=>setEvidenceReference(e.target.value)} className={inputClass} placeholder="Incident / photo / report reference"/></label></>}
   <label className="text-xs font-semibold text-slate-700 sm:col-span-2 xl:col-span-4">Reason / reference notes<input required={type==='write_off'} value={notes} onChange={e=>setNotes(e.target.value)} className={inputClass} placeholder={type==='write_off'?'Explain what happened and how the loss was established':'e.g. Opening stock count, delivery note number'}/></label>
   <div className="flex items-end xl:col-span-2"><button disabled={busy||!items.length||!warehouses.length} className="w-full rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy?'Posting…':type==='adjustment'?'Save physical count':type==='in'?'Post goods receipt':type==='write_off'?'Record stock loss':'Post stock issue'}</button></div>
   {type==='adjustment'&&<p className="sm:col-span-2 xl:col-span-6 text-xs text-amber-800">Enter the actual counted quantity, not the difference. The system calculates and records the adjustment.</p>}
   {type==='write_off'&&<p className="sm:col-span-2 xl:col-span-6 flex items-start gap-2 text-xs leading-5 text-amber-800"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0"/>Write-offs reduce stock and are marked for EFRIS review. They are not automatically submitted or treated as deductible until supporting evidence and applicable tax rules are reviewed.</p>}
   {!warehouses.length&&<p className="sm:col-span-2 xl:col-span-6 text-xs text-amber-800">Create a warehouse above before posting stock.</p>}
  </form>
  {error&&<p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}{notice&&<p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700"><CheckCircle2 className="h-4 w-4"/>{notice}</p>}
  <div><h4 className="mb-2 text-sm font-bold text-slate-800">Recent stock movements</h4><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Product</th><th className="px-3 py-2">Warehouse</th><th className="px-3 py-2">Type / reason</th><th className="px-3 py-2 text-right">Quantity change</th><th className="px-3 py-2">EFRIS review</th><th className="px-3 py-2">Notes</th></tr></thead><tbody>{movements.length?movements.map(m=><tr key={m.id} className="border-t border-slate-100"><td className="px-3 py-2 text-slate-500">{new Date(m.created_at).toLocaleString()}</td><td className="px-3 py-2 font-medium text-slate-800">{itemNames.get(m.item_id)||'Product'}</td><td className="px-3 py-2">{warehouseNames.get(m.warehouse_id)||'Warehouse'}</td><td className="px-3 py-2">{m.reason_code?'Write-off · '+lossLabels[m.reason_code as LossReason]:m.type==='in'?'Receipt':m.type==='out'?'Issue':'Adjustment'}</td><td className={m.quantity<0?'px-3 py-2 text-right font-semibold tabular-nums text-red-700':'px-3 py-2 text-right font-semibold tabular-nums text-emerald-700'}>{m.quantity>0?'+':''}{m.quantity.toLocaleString()}</td><td className="px-3 py-2">{m.efris_sync_status==='pending_review'?'Pending review':m.efris_sync_status==='submitted'?'Submitted':m.efris_sync_status==='failed'?'Failed':'—'}</td><td className="px-3 py-2 text-slate-500">{m.notes||'—'}{m.evidence_reference&&<span className="block text-slate-400">Evidence: {m.evidence_reference}</span>}</td></tr>):<tr><td colSpan={7} className="px-3 py-8 text-center text-slate-500">No stock movements have been posted for this company.</td></tr>}</tbody></table></div></div>
 </section>
}
