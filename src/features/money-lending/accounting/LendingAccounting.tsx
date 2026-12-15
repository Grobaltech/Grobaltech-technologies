import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'

type Account = { id:string; account_code:string; account_name:string; account_type:string; currency_code:string|null; description:string|null; active:boolean; is_system:boolean }
type Journal = { id:string; journal_number:string; journal_date:string; currency_code:string; description:string; status:string }
type Line = { id:string; journal_id:string; account_id:string; debit:number; credit:number; description:string|null }
type Props = { institutionId:string; institutionName:string; userRole:string; userId:string; repayments:any[]; expenses:any[]; cardClass:string; inputClass:string }
const tabs = ['Cashbook','Chart of accounts','Journal entries','Trial balance']
const types = ['asset','liability','equity','income','expense']
const defaults = [
 ['1000','Cash on hand','asset'],['1010','Bank current account','asset'],['1020','Mobile money wallet','asset'],
 ['1100','Loans receivable - principal','asset'],['1200','Interest receivable','asset'],
 ['2000','Accounts payable','liability'],['2100','Payroll payable','liability'],
 ['3000','Owner capital','equity'],['3100','Retained earnings','equity'],
 ['4000','Interest income','income'],['4100','Loan fees income','income'],
 ['5000','Staff salaries expense','expense'],['5100','Rent expense','expense'],
 ['5200','Transport expense','expense'],['5300','Utilities expense','expense'],
 ['5400','Office and administration expense','expense'],['5500','Loan impairment expense','expense']
] as const

export default function LendingAccounting({institutionId,institutionName,userRole,userId,repayments,expenses,cardClass,inputClass}:Props) {
 const [tab,setTab]=useState('Cashbook')
 const [accounts,setAccounts]=useState<Account[]>([])
 const [journals,setJournals]=useState<Journal[]>([])
 const [lines,setLines]=useState<Line[]>([])
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [showAccount,setShowAccount]=useState(false)
 const [showJournal,setShowJournal]=useState(false)
 const [account,setAccount]=useState({account_code:'',account_name:'',account_type:'asset',currency_code:'',description:''})
 const [journal,setJournal]=useState({journal_date:new Date().toISOString().slice(0,10),currency_code:'UGX',description:'',lines:[{account_id:'',debit:'',credit:'',description:''},{account_id:'',debit:'',credit:'',description:''}]})
 const canManage=['director','accountant'].includes(userRole)

 async function load() {
  setError('')
  const [a,j]=await Promise.all([
   supabase.from('lending_accounts').select('id,account_code,account_name,account_type,currency_code,description,active,is_system').eq('institution_id',institutionId).order('account_code'),
   supabase.from('lending_journals').select('id,journal_number,journal_date,currency_code,description,status').eq('institution_id',institutionId).order('journal_date',{ascending:false}).limit(500)
  ])
  if(a.error)setError(a.error.message);else setAccounts((a.data||[]) as Account[])
  if(j.error)setError(j.error.message);else {
   const rows=(j.data||[]) as Journal[];setJournals(rows)
   if(rows.length){const l=await supabase.from('lending_journal_lines').select('id,journal_id,account_id,debit,credit,description').eq('institution_id',institutionId).in('journal_id',rows.map(x=>x.id));if(l.error)setError(l.error.message);else setLines((l.data||[]) as Line[])}
   else setLines([])
  }
 }
 useEffect(()=>{void load()},[institutionId])
 const currencies=Array.from(new Set([...repayments.map(r=>r.loan?.currency_code||'UGX'),...expenses.map(e=>e.currency_code||'UGX')]))
 const posted=journals.filter(j=>j.status==='posted')
 const trial=useMemo(()=>accounts.map(a=>{const ls=lines.filter(l=>l.account_id===a.id&&posted.some(j=>j.id===l.journal_id));const d=ls.reduce((s,l)=>s+Number(l.debit),0);const c=ls.reduce((s,l)=>s+Number(l.credit),0);return {...a,debit:d,credit:c,balance:d-c}}),[accounts,lines,journals])

 async function initialize() {
  if(!canManage||!window.confirm('Add the standard chart of accounts to '+institutionName+'? Existing account codes will be skipped.'))return
  setBusy(true);setError('');setMessage('')
  const known=new Set(accounts.map(a=>a.account_code))
  const rows=defaults.filter(a=>!known.has(a[0])).map(a=>({institution_id:institutionId,account_code:a[0],account_name:a[1],account_type:a[2],is_system:true,created_by:userId}))
  if(!rows.length)setMessage('The standard chart is already initialized.')
  else {const {error:e}=await supabase.from('lending_accounts').insert(rows);if(e)setError(e.message);else{setMessage(rows.length+' standard accounts added.');await load()}}
  setBusy(false)
 }
 async function saveAccount(e:FormEvent) {
  e.preventDefault();if(!canManage)return
  setBusy(true);setError('');setMessage('')
  const {error:e2}=await supabase.from('lending_accounts').insert({institution_id:institutionId,...account,account_code:account.account_code.trim(),account_name:account.account_name.trim(),currency_code:account.currency_code.trim().toUpperCase()||null,description:account.description.trim()||null,created_by:userId})
  if(e2)setError(e2.message);else{setMessage('Account created.');setShowAccount(false);setAccount({account_code:'',account_name:'',account_type:'asset',currency_code:'',description:''});await load()}
  setBusy(false)
 }
 async function toggleAccount(a:Account) {
  setBusy(true);const {error:e}=await supabase.from('lending_accounts').update({active:!a.active,updated_at:new Date().toISOString()}).eq('id',a.id).eq('institution_id',institutionId)
  if(e)setError(e.message);else{setMessage(a.active?'Account deactivated.':'Account activated.');await load()}setBusy(false)
 }
 function changeLine(i:number,k:string,v:string){setJournal(j=>({...j,lines:j.lines.map((l,n)=>n===i?{...l,[k]:v}:l)}))}
 async function postJournal(e:FormEvent) {
  e.preventDefault();if(!canManage)return
  const prepared=journal.lines.map(l=>({account_id:l.account_id,debit:Number(l.debit||0),credit:Number(l.credit||0),description:l.description.trim()||null}))
  if(prepared.some(l=>!l.account_id||!((l.debit>0&&l.credit===0)||(l.credit>0&&l.debit===0)))){setError('Each line needs an account and either a debit or credit amount.');return}
  const d=prepared.reduce((s,l)=>s+l.debit,0),c=prepared.reduce((s,l)=>s+l.credit,0)
  if(prepared.length<2||d<=0||Math.round(d*100)!==Math.round(c*100)){setError('The journal must have at least two lines and equal debit and credit totals.');return}
  setBusy(true);setError('');setMessage('')
  const {error:e2}=await supabase.rpc('lending_post_journal',{p_institution_id:institutionId,p_journal_date:journal.journal_date,p_description:journal.description.trim(),p_currency_code:journal.currency_code,p_lines:prepared})
  if(e2)setError(e2.message);else{setMessage('Journal posted successfully.');setShowJournal(false);setJournal({journal_date:new Date().toISOString().slice(0,10),currency_code:'UGX',description:'',lines:[{account_id:'',debit:'',credit:'',description:''},{account_id:'',debit:'',credit:'',description:''}]});await load()}
  setBusy(false)
 }
 return <section className="mt-5 space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-extrabold">Accounting & general ledger</h3><p className="text-sm text-slate-500">Institution ledger for {institutionName}. Posted journals are immutable and tenant-scoped.</p></div>{canManage&&<div className="flex flex-wrap gap-2"><button type="button" onClick={()=>void initialize()} disabled={busy} className="rounded-xl border border-primary-200 px-3 py-2 text-sm font-bold text-primary-700">Initialize standard chart</button><button type="button" onClick={()=>{setShowAccount(v=>!v);setShowJournal(false)}} className="rounded-xl border px-3 py-2 text-sm font-bold">+ Account</button><button type="button" onClick={()=>{setShowJournal(v=>!v);setShowAccount(false)}} disabled={!accounts.some(a=>a.active)} className="rounded-xl bg-primary-600 px-3 py-2 text-sm font-bold text-white">+ Journal entry</button></div>}</div>
  {(error||message)&&<p role={error?'alert':'status'} className={'rounded-xl p-3 text-sm '+(error?'bg-rose-50 text-rose-700':'bg-primary-50 text-primary-700')}>{error||message}</p>}
  <nav aria-label="Accounting sections" className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-4">{tabs.map((t,index)=><button key={t} type="button" onClick={()=>{setTab(t);document.getElementById('lending-accounting-content')?.scrollIntoView({behavior:'smooth',block:'start'})}} aria-current={tab===t?'page':undefined} className={'min-h-11 rounded-xl px-2 py-2.5 text-center text-xs font-bold transition sm:text-sm '+(tab===t?'bg-white text-primary-700 shadow-sm ring-1 ring-primary-100':'text-slate-600 hover:bg-white/80')}>{t}</button>)}</nav>
  <div id="lending-accounting-content" className="scroll-mt-4">
  {showAccount&&<form onSubmit={saveAccount} className={cardClass+' space-y-3'}><h4 className="font-bold">Create chart account</h4><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-xs font-bold">Account code<input required className={inputClass} value={account.account_code} onChange={e=>setAccount(v=>({...v,account_code:e.target.value}))}/></label><label className="text-xs font-bold">Account name<input required className={inputClass} value={account.account_name} onChange={e=>setAccount(v=>({...v,account_name:e.target.value}))}/></label><label className="text-xs font-bold">Account type<select className={inputClass} value={account.account_type} onChange={e=>setAccount(v=>({...v,account_type:e.target.value}))}>{types.map(t=><option key={t}>{t}</option>)}</select></label><label className="text-xs font-bold">Currency restriction (optional)<input maxLength={3} placeholder="UGX" className={inputClass} value={account.currency_code} onChange={e=>setAccount(v=>({...v,currency_code:e.target.value}))}/></label><label className="text-xs font-bold sm:col-span-2">Description<input className={inputClass} value={account.description} onChange={e=>setAccount(v=>({...v,description:e.target.value}))}/></label></div><div className="flex gap-2"><button disabled={busy} className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white">Save account</button><button type="button" onClick={()=>setShowAccount(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button></div></form>}
  {showJournal&&<form onSubmit={postJournal} className={cardClass+' space-y-4'}><div><h4 className="font-bold">Post a journal entry</h4><p className="text-xs text-slate-500">A posted journal cannot be edited. Debits and credits must balance in one currency.</p></div><div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-bold">Date<input required type="date" className={inputClass} value={journal.journal_date} onChange={e=>setJournal(v=>({...v,journal_date:e.target.value}))}/></label><label className="text-xs font-bold">Currency<select className={inputClass} value={journal.currency_code} onChange={e=>setJournal(v=>({...v,currency_code:e.target.value}))}><option>UGX</option><option>USD</option><option>KES</option><option>TZS</option></select></label><label className="text-xs font-bold">Description<input required className={inputClass} value={journal.description} onChange={e=>setJournal(v=>({...v,description:e.target.value}))}/></label></div><div className="space-y-3">{journal.lines.map((l,i)=><div key={i} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-12"><label className="text-xs font-bold sm:col-span-4">Account<select required className={inputClass} value={l.account_id} onChange={e=>changeLine(i,'account_id',e.target.value)}><option value="">Select account</option>{accounts.filter(a=>a.active&&(!a.currency_code||a.currency_code===journal.currency_code)).map(a=><option key={a.id} value={a.id}>{a.account_code} · {a.account_name}</option>)}</select></label><label className="text-xs font-bold sm:col-span-2">Debit<input type="number" min="0" step="0.01" className={inputClass} value={l.debit} onChange={e=>changeLine(i,'debit',e.target.value)}/></label><label className="text-xs font-bold sm:col-span-2">Credit<input type="number" min="0" step="0.01" className={inputClass} value={l.credit} onChange={e=>changeLine(i,'credit',e.target.value)}/></label><label className="text-xs font-bold sm:col-span-3">Line note<input className={inputClass} value={l.description} onChange={e=>changeLine(i,'description',e.target.value)}/></label><div className="flex items-end sm:col-span-1"><button type="button" disabled={journal.lines.length<=2} onClick={()=>setJournal(v=>({...v,lines:v.lines.filter((_,n)=>n!==i)}))} className="rounded-lg border px-2 py-2 text-xs disabled:opacity-30">Remove</button></div></div>)}</div><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>setJournal(v=>({...v,lines:[...v.lines,{account_id:'',debit:'',credit:'',description:''}]}))} className="rounded-xl border px-4 py-2 text-sm font-bold">+ Add line</button><button disabled={busy} className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white">{busy?'Posting…':'Post balanced journal'}</button><button type="button" onClick={()=>setShowJournal(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button></div></form>}
  {tab==='Cashbook'&&<section className={cardClass}><h4 className="font-bold">Operational cashbook overview</h4><p className="text-xs text-slate-500">Recorded repayments and approved or paid operating expenses, grouped by currency</p>{currencies.length?currencies.map(currency=>{const income=repayments.filter(r=>(r.loan?.currency_code||'UGX')===currency).reduce((s,r)=>s+Number(r.amount||0),0);const cost=expenses.filter(e=>(e.currency_code||'UGX')===currency&&['approved','paid'].includes(e.status)).reduce((s,e)=>s+Number(e.amount||0),0);const pending=expenses.filter(e=>(e.currency_code||'UGX')===currency&&e.status==='pending').reduce((s,e)=>s+Number(e.amount||0),0);return <div key={currency} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Repayments · {currency}</p><p className="text-lg font-bold">{money(income,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Approved / paid expenses</p><p className="text-lg font-bold">{money(cost,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Net recorded movement</p><p className="text-lg font-bold">{money(income-cost,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Pending expenses</p><p className="text-lg font-bold">{money(pending,currency)}</p></div></div>}) : <p className="py-8 text-center text-sm text-slate-500">No cashbook transactions yet.</p>}<p className="mt-4 text-xs text-slate-500">Operational summary only. Loan disbursements and repayments are not automatically posted to the general ledger until explicit accounting mappings are configured.</p></section>}
  {tab==='Chart of accounts'&&<section className={cardClass}><h4 className="font-bold">Chart of accounts · {accounts.length}</h4>{accounts.length?<div className="mt-3 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Code</th><th className="p-3">Account</th><th className="p-3">Type</th><th className="p-3">Currency</th><th className="p-3">Status</th>{canManage&&<th className="p-3">Action</th>}</tr></thead><tbody>{accounts.map(a=><tr key={a.id} className="border-b"><td className="p-3 font-semibold">{a.account_code}</td><td className="p-3">{a.account_name}<div className="text-xs text-slate-500">{a.description||''}</div></td><td className="p-3 capitalize">{a.account_type}</td><td className="p-3">{a.currency_code||'Multi-currency'}</td><td className="p-3">{a.active?'Active':'Inactive'}</td>{canManage&&<td className="p-3"><button type="button" disabled={busy} onClick={()=>void toggleAccount(a)} className="text-xs font-bold text-primary-700">{a.active?'Deactivate':'Activate'}</button></td>}</tr>)}</tbody></table></div>:<p className="py-8 text-center text-sm text-slate-500">No accounts configured. Initialize the standard chart to begin.</p>}</section>}
  {tab==='Journal entries'&&<section className={cardClass}><h4 className="font-bold">Journal register</h4>{journals.length?<div className="mt-3 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Journal no.</th><th className="p-3">Date</th><th className="p-3">Description</th><th className="p-3">Currency</th><th className="p-3">Status</th></tr></thead><tbody>{journals.map(j=><tr key={j.id} className="border-b"><td className="p-3 font-semibold">{j.journal_number}</td><td className="p-3">{new Date(j.journal_date+'T00:00:00').toLocaleDateString()}</td><td className="p-3">{j.description}</td><td className="p-3">{j.currency_code}</td><td className="p-3 capitalize">{j.status}</td></tr>)}</tbody></table></div>:<p className="py-8 text-center text-sm text-slate-500">No journal entries posted.</p>}</section>}
  {tab==='Trial balance'&&<section className={cardClass}><h4 className="font-bold">Trial balance</h4><p className="text-xs text-slate-500">Posted journals only, grouped by currency</p>{Array.from(new Set(posted.map(j=>j.currency_code))).length?Array.from(new Set(posted.map(j=>j.currency_code))).map(currency=>{const rows=trial.map(a=>({...a,balance:lines.filter(l=>l.account_id===a.id&&posted.some(j=>j.id===l.journal_id&&j.currency_code===currency)).reduce((s,l)=>s+Number(l.debit)-Number(l.credit),0)})).filter(a=>lines.some(l=>l.account_id===a.id&&posted.some(j=>j.id===l.journal_id&&j.currency_code===currency)));const debit=rows.reduce((s,a)=>s+Math.max(0,a.balance),0);const credit=rows.reduce((s,a)=>s+Math.max(0,-a.balance),0);return <div key={currency} className="mt-4"><h5 className="font-bold">{currency}</h5><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Code</th><th className="p-3">Account</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Credit</th></tr></thead><tbody>{rows.map(a=><tr key={a.id} className="border-b"><td className="p-3">{a.account_code}</td><td className="p-3">{a.account_name}</td><td className="p-3 text-right">{a.balance>0?money(a.balance,currency):'—'}</td><td className="p-3 text-right">{a.balance<0?money(-a.balance,currency):'—'}</td></tr>)}</tbody><tfoot><tr className="font-bold"><td className="p-3" colSpan={2}>Totals</td><td className="p-3 text-right">{money(debit,currency)}</td><td className="p-3 text-right">{money(credit,currency)}</td></tr></tfoot></table></div><p className="mt-2 text-xs text-slate-500">Totals should agree. Operational transactions are excluded until posting mappings are approved.</p></div>}):<p className="py-8 text-center text-sm text-slate-500">No posted journals yet.</p>}</section>}
  </div>
 </section>
}
