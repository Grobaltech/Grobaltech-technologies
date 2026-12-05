import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw, Plus, BookOpen, Scale, FileText, RotateCcw } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Hospital = { id: string; name: string; slug: string }
type Account = { id: string; account_code: string; account_name: string; account_type: string; normal_side: string; parent_account_id: string | null; is_system: boolean; allow_posting: boolean; active: boolean; description: string | null }
type Journal = { id: string; journal_number: string; entry_date: string; source_type: string; description: string; status: string; reversal_of: string | null; created_at: string }
type JournalLine = { id: string; journal_entry_id: string; account_id: string; line_number: number; description: string | null; debit: number; credit: number }
type TrialBalance = { account_id: string; account_code: string; account_name: string; account_type: string; normal_side: string; total_debits: number; total_credits: number; balance: number }
type DraftLine = { account_id: string; description: string; debit: string; credit: string }
const field = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a17b5a]'
const button = 'inline-flex items-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const label = 'grid gap-1 text-xs font-semibold text-stone-600'
const money = (v: number) => 'UGX ' + Number(v || 0).toLocaleString('en-UG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pretty = (v: string) => v.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase())
const blankLine = (): DraftLine => ({ account_id: '', description: '', debit: '', credit: '' })

export default function HospitalAccounting() {
 const { slug = '' } = useParams()
 const [hospital, setHospital] = useState<Hospital | null>(null)
 const [role, setRole] = useState('')
 const [accounts, setAccounts] = useState<Account[]>([])
 const [journals, setJournals] = useState<Journal[]>([])
 const [journalLines, setJournalLines] = useState<JournalLine[]>([])
 const [trialBalance, setTrialBalance] = useState<TrialBalance[]>([])
 const [loading, setLoading] = useState(true)
 const [busy, setBusy] = useState(false)
 const [error, setError] = useState('')
 const [notice, setNotice] = useState('')
 const [showAccount, setShowAccount] = useState(false)
 const [showJournal, setShowJournal] = useState(false)
 const [ledgerAccountId, setLedgerAccountId] = useState('')
 const [accountForm, setAccountForm] = useState({ account_code: '', account_name: '', account_type: 'asset', normal_side: 'debit', parent_account_id: '', description: '' })
 const [journalForm, setJournalForm] = useState({ entry_date: new Date().toISOString().slice(0, 10), description: '' })
 const [draftLines, setDraftLines] = useState<DraftLine[]>([blankLine(), blankLine()])
 const canManage = ['hospital_owner', 'hospital_admin', 'accountant'].includes(role)
 const canRead = canManage || role === 'auditor'
 const accountMap = useMemo(() => new Map(accounts.map(a => [a.id, a])), [accounts])
 const reversedJournalIds = useMemo(() => new Set(journals.map(j => j.reversal_of).filter((id): id is string => Boolean(id))), [journals])
 const debitTotal = useMemo(() => draftLines.reduce((sum, line) => sum + Number(line.debit || 0), 0), [draftLines])
 const creditTotal = useMemo(() => draftLines.reduce((sum, line) => sum + Number(line.credit || 0), 0), [draftLines])
 const selectedLedger = useMemo(() => journalLines.filter(line => !ledgerAccountId || line.account_id === ledgerAccountId), [journalLines, ledgerAccountId])

 const load = useCallback(async () => {
  setLoading(true); setError('')
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) { setError('Sign in through your hospital account.'); setLoading(false); return }
  const { data: h, error: hospitalError } = await supabase.from('hospitals').select('id,name,slug').eq('slug', slug).maybeSingle()
  if (hospitalError || !h) { setError(hospitalError?.message || 'Hospital not found.'); setLoading(false); return }
  const { data: membership, error: memberError } = await supabase.from('hospital_memberships').select('role').eq('hospital_id', h.id).eq('user_id', auth.user.id).eq('active', true).maybeSingle()
  if (memberError || !membership) { setError(memberError?.message || 'No active hospital membership.'); setLoading(false); return }
  setHospital(h); setRole(membership.role)
  if (!['hospital_owner', 'hospital_admin', 'accountant', 'auditor'].includes(membership.role)) {
   setAccounts([]); setJournals([]); setJournalLines([]); setTrialBalance([])
   setLoading(false); return
  }
  const [a, j, l, tb] = await Promise.all([
   supabase.from('hospital_chart_of_accounts').select('*').eq('hospital_id', h.id).order('account_code'),
   supabase.from('hospital_journal_entries').select('*').eq('hospital_id', h.id).order('entry_date', { ascending: false }).limit(1000),
   supabase.from('hospital_journal_lines').select('*').eq('hospital_id', h.id).limit(5000),
   supabase.from('hospital_trial_balance').select('*').eq('hospital_id', h.id).order('account_code')
  ])
  const failure = a.error || j.error || l.error || tb.error
  if (failure) setError(failure.message)
  else {
   setAccounts(a.data || []); setJournals(j.data || []); setJournalLines(l.data || []); setTrialBalance(tb.data || [])
  }
  setLoading(false)
 }, [slug])
 useEffect(() => { void load() }, [load])

 const run = async (action: () => PromiseLike<{ error: { message: string } | null }>, success: string) => {
  setBusy(true); setError(''); setNotice('')
  const result = await action()
  setBusy(false)
  if (result.error) setError(result.error.message)
  else { setNotice(success); await load() }
 }
 const seedAccounts = async () => {
  if (!hospital || !canManage) return
  setBusy(true); setError(''); setNotice('')
  const { data, error: seedError } = await supabase.rpc('hospital_seed_chart_of_accounts', { p_hospital_id: hospital.id })
  setBusy(false)
  if (seedError) setError(seedError.message)
  else { setNotice('Standard chart initialised. ' + Number(data || 0) + ' new accounts added.'); await load() }
 }
 const saveAccount = async (event: FormEvent) => {
  event.preventDefault()
  if (!hospital || !canManage) return
  await run(() => supabase.from('hospital_chart_of_accounts').insert({
   hospital_id: hospital.id, account_code: accountForm.account_code.trim(), account_name: accountForm.account_name.trim(),
   account_type: accountForm.account_type, normal_side: accountForm.normal_side,
   parent_account_id: accountForm.parent_account_id || null, description: accountForm.description || null
  }), 'Account added to the chart.')
  setShowAccount(false); setAccountForm({ account_code: '', account_name: '', account_type: 'asset', normal_side: 'debit', parent_account_id: '', description: '' })
 }
 const updateLine = (index: number, key: keyof DraftLine, value: string) => {
  setDraftLines(lines => lines.map((line, i) => i === index ? { ...line, [key]: value } : line))
 }
 const createJournal = async (event: FormEvent) => {
  event.preventDefault()
  if (!hospital || !canManage) return
  const prepared = draftLines.map(line => ({
   account_id: line.account_id, description: line.description || null,
   debit: Number(line.debit || 0), credit: Number(line.credit || 0)
  }))
  if (prepared.some(line => !line.account_id || ((line.debit > 0) === (line.credit > 0)))) {
   setError('Each journal line must select an account and contain either a debit or a credit.')
   return
  }
  if (prepared.reduce((sum, line) => sum + line.debit, 0) <= 0 || Math.round(debitTotal * 100) !== Math.round(creditTotal * 100)) {
   setError('Journal debits and credits must be equal and greater than zero.')
   return
  }
  setBusy(true); setError(''); setNotice('')
  const { data, error: journalError } = await supabase.rpc('hospital_create_journal_entry', {
   p_hospital_id: hospital.id, p_entry_date: journalForm.entry_date, p_description: journalForm.description, p_lines: prepared
  })
  setBusy(false)
  if (journalError) { setError(journalError.message); return }
  setNotice('Journal posted: ' + String(data).slice(0, 8))
  setShowJournal(false); setJournalForm({ entry_date: new Date().toISOString().slice(0, 10), description: '' }); setDraftLines([blankLine(), blankLine()])
  await load()
 }
 const reverseJournal = async (journal: Journal) => {
  if (!hospital || !canManage || journal.source_type === 'reversal' || reversedJournalIds.has(journal.id)) return
  if (!window.confirm('Create a reversing journal for ' + journal.journal_number + '? The original entry will remain unchanged.')) return
  const reason = window.prompt('Enter the reason for reversing this journal:')
  if (!reason?.trim()) return
  await run(() => supabase.rpc('hospital_reverse_journal_entry', { p_hospital_id: hospital.id, p_entry_id: journal.id, p_reason: reason.trim() }), 'Reversing journal posted.')
 }
 if (loading) return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm text-stone-500">Loading hospital accounting…</main>
 if (!hospital) return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Accounting unavailable</h1><p className="mt-3 text-sm text-rose-700">{error}</p><Link to="/hospital-access" className="mt-5 inline-block text-sm font-bold">Hospital access</Link></main>
 if (!canRead) return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Accounting access restricted</h1><p className="mt-3 text-sm text-stone-600">This workspace is available to hospital finance staff and authorised auditors.</p><Link to={'/hospital/' + slug} className="mt-5 inline-block text-sm font-bold text-[#79583e]">Return to hospital dashboard</Link></main>
 const totalDebits = trialBalance.reduce((sum, row) => sum + Number(row.total_debits), 0)
 const totalCredits = trialBalance.reduce((sum, row) => sum + Number(row.total_credits), 0)
 const currentBalance = trialBalance.filter(row => row.account_id === ledgerAccountId)
 return <main className="min-h-screen bg-[#f8f6f2] px-4 py-6 text-stone-800 sm:px-7"><div className="mx-auto max-w-7xl">
  <Link to={'/hospital/' + slug} className="inline-flex items-center gap-2 text-xs font-bold text-[#79583e]"><ArrowLeft size={14}/> Hospital dashboard</Link>
  <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9b7654]">{hospital.name}</p><h1 className="mt-1 text-3xl font-extrabold">Accounting & General Ledger</h1><p className="mt-1 text-xs text-stone-500">{pretty(role)} · Double-entry journals and trial balance · UGX</p></div><div className="flex flex-wrap gap-2"><button onClick={() => void load()} className="rounded-xl border border-stone-200 bg-white p-2.5"><RefreshCw size={16}/></button>{canManage && <><button onClick={() => void seedAccounts()} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold">Seed standard accounts</button><button onClick={() => setShowAccount(true)} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold">New account</button><button onClick={() => setShowJournal(true)} className={button}><Plus size={14}/> Journal entry</button></>}</div></div>
  {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  <div className="mt-6 grid gap-3 sm:grid-cols-3"><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Chart accounts</p><p className="mt-2 text-2xl font-extrabold">{accounts.length}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Posted journals</p><p className="mt-2 text-2xl font-extrabold">{journals.length}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Trial balance status</p><p className="mt-2 text-xl font-extrabold">{Math.round(totalDebits * 100) === Math.round(totalCredits * 100) ? 'Balanced' : 'Needs review'}</p><p className="mt-1 text-[10px] text-stone-500">{money(totalDebits)} debits · {money(totalCredits)} credits</p></article></div>
  <div className="mt-6 grid gap-5 xl:grid-cols-2">
   <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="flex items-center justify-between border-b border-stone-100 p-5"><div><h2 className="font-extrabold">Chart of accounts</h2><p className="mt-1 text-xs text-stone-500">Assets, liabilities, equity, revenue and expenses</p></div><BookOpen className="text-[#9b7654]"/></div>{accounts.length===0?<div className="p-8 text-center"><p className="text-sm text-stone-500">No chart of accounts configured yet.</p>{canManage&&<button onClick={() => void seedAccounts()} className={button + ' mt-4'}>Initialise standard chart</button>}</div>:accounts.map(account=><article key={account.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 p-4 last:border-0"><div><p className="font-bold">{account.account_code} · {account.account_name}</p><p className="mt-1 text-xs text-stone-500">{pretty(account.account_type)} · Normal {pretty(account.normal_side)} · {account.is_system?'System account':'Custom account'}</p></div><span className={account.active?'rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700':'rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-bold text-stone-500'}>{account.active?'Active':'Inactive'}</span></article>)}</section>
   <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-5"><h2 className="font-extrabold">Trial balance</h2><p className="mt-1 text-xs text-stone-500">Posted journals only · normal-side balances</p></div>{trialBalance.length===0?<p className="p-8 text-center text-sm text-stone-400">No balances. Initialise the chart and post journals to begin.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[660px] text-left text-xs"><thead className="bg-stone-50 text-[10px] uppercase text-stone-500"><tr><th className="px-3 py-3">Account</th><th className="px-3 py-3 text-right">Debits</th><th className="px-3 py-3 text-right">Credits</th><th className="px-3 py-3 text-right">Balance</th></tr></thead><tbody className="divide-y divide-stone-100">{trialBalance.map(row=><tr key={row.account_id} className="cursor-pointer hover:bg-stone-50" onClick={() => setLedgerAccountId(row.account_id)}><td className="px-3 py-3"><p className="font-bold">{row.account_code} · {row.account_name}</p><p className="text-[10px] text-stone-400">{pretty(row.account_type)}</p></td><td className="px-3 py-3 text-right tabular-nums">{money(Number(row.total_debits))}</td><td className="px-3 py-3 text-right tabular-nums">{money(Number(row.total_credits))}</td><td className="px-3 py-3 text-right font-bold tabular-nums">{money(Number(row.balance))}</td></tr>)}</tbody><tfoot className="bg-stone-50 font-extrabold"><tr><td className="px-3 py-3">Totals</td><td className="px-3 py-3 text-right">{money(totalDebits)}</td><td className="px-3 py-3 text-right">{money(totalCredits)}</td><td className="px-3 py-3 text-right">{money(totalDebits-totalCredits)}</td></tr></tfoot></table></div>}</section>
  </div>
  <section className="mt-5 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-5"><div><h2 className="font-extrabold">General ledger</h2><p className="mt-1 text-xs text-stone-500">Select an account to inspect its posted journal lines</p></div><select className={field+' max-w-sm'} value={ledgerAccountId} onChange={e=>setLedgerAccountId(e.target.value)}><option value="">All accounts</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.account_code} · {a.account_name}</option>)}</select></div>{selectedLedger.length===0?<p className="p-8 text-center text-sm text-stone-400">No journal lines for this account yet.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-stone-50 text-[10px] uppercase text-stone-500"><tr><th className="px-3 py-3">Journal</th><th className="px-3 py-3">Account</th><th className="px-3 py-3">Description</th><th className="px-3 py-3 text-right">Debit</th><th className="px-3 py-3 text-right">Credit</th></tr></thead><tbody className="divide-y divide-stone-100">{selectedLedger.slice(0,500).map(line=>{const journal=journals.find(j=>j.id===line.journal_entry_id);return <tr key={line.id}><td className="px-3 py-3 font-semibold">{journal?.journal_number||'Journal'}</td><td className="px-3 py-3">{accountMap.get(line.account_id)?.account_code||''} · {accountMap.get(line.account_id)?.account_name||'Account'}</td><td className="px-3 py-3 text-stone-500">{line.description||journal?.description||'—'}</td><td className="px-3 py-3 text-right tabular-nums">{money(Number(line.debit))}</td><td className="px-3 py-3 text-right tabular-nums">{money(Number(line.credit))}</td></tr>})}</tbody></table></div>}</section>
  <section className="mt-5 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-5"><h2 className="font-extrabold">Journal register</h2><p className="mt-1 text-xs text-stone-500">Posted entries are immutable; corrections are recorded as reversal journals</p></div>{journals.length===0?<p className="p-8 text-center text-sm text-stone-400">No journals have been posted.</p>:journals.map(journal=><article key={journal.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4 last:border-0"><div><p className="font-bold">{journal.journal_number} · {pretty(journal.source_type)}</p><p className="mt-1 text-xs text-stone-500">{journal.entry_date} · {journal.description}</p>{journal.reversal_of&&<p className="mt-1 text-[10px] text-rose-600">Reversal of {journals.find(j=>j.id===journal.reversal_of)?.journal_number||'previous journal'}</p>}</div>{canManage&&journal.source_type!=='reversal'&&!reversedJournalIds.has(journal.id)&&<button onClick={() => void reverseJournal(journal)} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700"><RotateCcw size={14}/> Reverse</button>}</article>)}</section>
  <footer className="mt-10 border-t border-stone-200 pt-5 text-[10px] text-stone-400">Grobaltech Technologies · Hospital Accounting · Immutable double-entry journals · Tenant-isolated ledger</footer>
 </div>
 {showAccount&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={saveAccount} className="my-6 grid w-full max-w-xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-extrabold">Add account</h2><button type="button" onClick={() => setShowAccount(false)}>×</button></div><div className="grid grid-cols-2 gap-3"><label className={label}>Account code *<input required className={field} value={accountForm.account_code} onChange={e=>setAccountForm({...accountForm,account_code:e.target.value})}/></label><label className={label}>Account name *<input required className={field} value={accountForm.account_name} onChange={e=>setAccountForm({...accountForm,account_name:e.target.value})}/></label></div><div className="grid grid-cols-2 gap-3"><label className={label}>Account type<select className={field} value={accountForm.account_type} onChange={e=>setAccountForm({...accountForm,account_type:e.target.value,normal_side:['asset','expense'].includes(e.target.value)?'debit':'credit'})}>{['asset','liability','equity','revenue','expense'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Normal side<select className={field} value={accountForm.normal_side} onChange={e=>setAccountForm({...accountForm,normal_side:e.target.value})}><option value="debit">Debit</option><option value="credit">Credit</option></select></label></div><label className={label}>Parent account<select className={field} value={accountForm.parent_account_id} onChange={e=>setAccountForm({...accountForm,parent_account_id:e.target.value})}><option value="">No parent</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.account_code} · {a.account_name}</option>)}</select></label><label className={label}>Description<input className={field} value={accountForm.description} onChange={e=>setAccountForm({...accountForm,description:e.target.value})}/></label><div className="flex justify-end"><button disabled={busy} className={button}>Save account</button></div></form></div>}
 {showJournal&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={createJournal} className="my-6 grid w-full max-w-3xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-extrabold">Post journal entry</h2><button type="button" onClick={() => setShowJournal(false)}>×</button></div><div className="grid grid-cols-2 gap-3"><label className={label}>Entry date *<input required type="date" className={field} value={journalForm.entry_date} onChange={e=>setJournalForm({...journalForm,entry_date:e.target.value})}/></label><label className={label}>Description *<input required className={field} value={journalForm.description} onChange={e=>setJournalForm({...journalForm,description:e.target.value})}/></label></div><div className="flex items-center justify-between"><h3 className="text-sm font-extrabold">Debit / credit lines</h3><button type="button" onClick={() => setDraftLines(v=>[...v,blankLine()])} className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-bold">Add line</button></div>{draftLines.map((line,index)=><div key={index} className="grid gap-2 rounded-xl bg-stone-50 p-3 sm:grid-cols-[1.5fr_1fr_1fr_auto]"><label className={label}>Account<select required className={field} value={line.account_id} onChange={e=>updateLine(index,'account_id',e.target.value)}><option value="">Select posting account</option>{accounts.filter(a=>a.active&&a.allow_posting).map(a=><option key={a.id} value={a.id}>{a.account_code} · {a.account_name}</option>)}</select></label><label className={label}>Debit (UGX)<input type="number" min="0" step="0.01" className={field} value={line.debit} onChange={e=>updateLine(index,'debit',e.target.value)}/></label><label className={label}>Credit (UGX)<input type="number" min="0" step="0.01" className={field} value={line.credit} onChange={e=>updateLine(index,'credit',e.target.value)}/></label><button type="button" disabled={draftLines.length<=2} onClick={()=>setDraftLines(v=>v.filter((_,i)=>i!==index))} className="self-end rounded-lg border border-stone-200 px-3 py-2 text-xs font-bold text-stone-500">Remove</button><label className={label+' sm:col-span-4'}>Line description<input className={field} value={line.description} onChange={e=>updateLine(index,'description',e.target.value)}/></label></div>)}<div className="flex flex-wrap justify-between gap-2 rounded-xl bg-stone-50 p-3 text-sm"><span>Debits <strong>{money(debitTotal)}</strong></span><span>Credits <strong>{money(creditTotal)}</strong></span><span className={Math.round(debitTotal*100)===Math.round(creditTotal*100)?'font-bold text-emerald-700':'font-bold text-rose-700'}>{Math.round(debitTotal*100)===Math.round(creditTotal*100)?'Balanced':'Unbalanced'}</span></div><div className="flex justify-end"><button disabled={busy||accounts.filter(a=>a.active&&a.allow_posting).length===0} className={button}>Post journal</button></div></form></div>}
 </main>
}
