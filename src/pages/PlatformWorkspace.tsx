import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Loader2, Plus, RefreshCw, Save, Search, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Row = Record<string, any>
const FEATURE_OPTIONS = ['school_management','hospital_management','money_lending','social_publisher','business_suite']
type ModuleKey = 'admins' | 'staff' | 'leads' | 'services' | 'plans' | 'subscriptions' | 'invoices' | 'payments' | 'tickets' | 'audit' | 'settings'
type ModuleConfig = {
  title: string; description: string; table: string; columns: string[]
  createFields?: { key: string; label: string; type?: string; required?: boolean; options?: string[] }[]
  editable?: string[]; readOnly?: boolean
}

const modules: Record<ModuleKey, ModuleConfig> = {
  admins: { title: 'Platform administrators', description: 'Review provisioned Grobaltech platform administrators and control active access.', table: 'platform_admins', columns: ['user_id','role','active','created_at'], editable: ['role','active'] },
  staff: { title: 'Platform staff', description: 'Manage the internal Grobaltech operations team and staff access.', table: 'platform_staff', columns: ['user_id','display_name','role','phone','active','created_at'], editable: ['role','phone','active'] },
  leads: { title: 'Business leads & CRM', description: 'Capture enquiries, track follow-ups and convert prospects into school tenants.', table: 'platform_leads', columns: ['organisation_name','contact_name','email','phone','source','status','next_follow_up_at','internal_notes','created_at'], createFields: [{key:'organisation_name',label:'Organisation'},{key:'contact_name',label:'Contact name',required:true},{key:'email',label:'Email',type:'email'},{key:'phone',label:'Phone'},{key:'source',label:'Source'},{key:'message',label:'Enquiry / message',type:'textarea'}], editable: ['status','assigned_to','next_follow_up_at','internal_notes'] },
  services: { title: 'Services & products', description: 'Maintain the services and products presented by Grobaltech Technologies.', table: 'platform_services', columns: ['code','name','category','description','active','created_at'], createFields: [{key:'code',label:'Unique code',required:true},{key:'name',label:'Service / product name',required:true},{key:'category',label:'Category',required:true},{key:'description',label:'Description',type:'textarea'}], editable: ['name','category','description','active'] },
  plans: { title: 'Platform subscription plans', description: 'Create feature-specific plans or a shared plan available to every Grobaltech feature.', table: 'platform_subscription_plans', columns: ['code','name','feature_key','billing_interval','amount','currency_code','trial_days','active','description'], createFields: [{key:'code',label:'Plan code',required:true},{key:'name',label:'Plan name',required:true},{key:'feature_key',label:'Available to feature',options:['all_features',...FEATURE_OPTIONS]},{key:'description',label:'Description',type:'textarea'},{key:'billing_interval',label:'Billing interval',options:['monthly','quarterly','annually','one_time']},{key:'amount',label:'Amount',type:'number',required:true},{key:'currency_code',label:'Currency',options:['UGX','USD','KES','TZS']},{key:'trial_days',label:'Trial days',type:'number'}], editable: ['name','description','feature_key','amount','currency_code','billing_interval','trial_days','active'] },
  subscriptions: { title: 'Feature subscriptions', description: 'Review subscriptions for every provisioned Grobaltech tenant. Activate subscriptions through the approved application workflow so tenant and billing state stay consistent.', table: 'platform_subscriptions', columns: ['tenant_id','feature_key','school_id','plan_id','status','starts_at','current_period_start','current_period_end','trial_ends_at','subscribed_amount','subscribed_currency_code','created_at'], readOnly: true },
  invoices: { title: 'Invoices & billing', description: 'Issue and track invoices for any Grobaltech feature tenant.', table: 'platform_invoices', columns: ['invoice_number','tenant_id','feature_key','school_id','currency_code','subtotal','tax_amount','total_amount','amount_paid','status','due_at','created_at'], createFields: [{key:'tenant_id',label:'Grobaltech tenant',type:'tenant',required:true},{key:'invoice_number',label:'Invoice number',required:true},{key:'currency_code',label:'Currency',options:['UGX','USD','KES','TZS']},{key:'subtotal',label:'Subtotal',type:'number',required:true},{key:'tax_amount',label:'Tax amount',type:'number'},{key:'total_amount',label:'Total amount',type:'number',required:true},{key:'due_at',label:'Due date',type:'date'},{key:'notes',label:'Notes',type:'textarea'}], editable: ['status','amount_paid','due_at','notes'] },
  payments: { title: 'Payment transactions', description: 'Review payment transactions across every platform feature. Payment status is reconciled by the payment integration, not manually edited here.', table: 'platform_payment_transactions', columns: ['provider','provider_transaction_ref','tenant_id','feature_key','school_id','invoice_id','amount','currency_code','status','paid_at','failure_reason','created_at'], readOnly: true },
  tickets: { title: 'Support tickets', description: 'Triage school support requests, set priority and update ticket progress.', table: 'platform_support_tickets', columns: ['ticket_number','requester_name','requester_email','subject','category','priority','status','school_id','assigned_to','created_at'], editable: ['priority','status','assigned_to'] },
  audit: { title: 'Audit logs', description: 'Review an append-only history of important platform administration actions.', table: 'platform_audit_logs', columns: ['created_at','actor_user_id','action','entity_type','entity_id','school_id','old_values','new_values'], readOnly: true },
  settings: { title: 'System settings', description: 'Manage platform-wide configuration values. Secret values are masked in this interface.', table: 'platform_settings', columns: ['key','description','value','is_secret','updated_at'], createFields: [{key:'key',label:'Setting key',required:true},{key:'description',label:'Description'},{key:'value',label:'JSON value',type:'textarea',required:true}], editable: ['description','value','is_secret'] },
}

const labels: Record<string,string> = {
  admins:'Platform administrators', staff:'Platform staff', leads:'Business leads & CRM', services:'Services & products',
  plans:'Plans & subscriptions', subscriptions:'Feature subscriptions', invoices:'Invoices & billing',
  payments:'Payment transactions', tickets:'Support tickets', audit:'Audit logs', settings:'System settings',
}
const statusOptions: Record<string,string[]> = {
  status: ['new','contacted','qualified','converted','closed','pending','approved','rejected','trialing','active','past_due','suspended','cancelled','expired','draft','issued','partially_paid','paid','overdue','void','succeeded','failed','refunded','open','in_progress','waiting_on_customer','resolved','closed'],
  role: ['super_admin','platform_admin','operations','finance','support','sales','technical'],
  priority: ['low','normal','high','urgent'],
  billing_interval: ['monthly','quarterly','annually','one_time'],
  currency_code: ['UGX','USD','KES','TZS'],
}

const optionsFor = (moduleKey: ModuleKey, field: string) => {
  if (field === 'feature_key') return ['all_features', ...FEATURE_OPTIONS]
  if (field === 'status') {
    if (moduleKey === 'leads') return ['new','contacted','qualified','converted','closed']
    if (moduleKey === 'subscriptions') return ['trialing','active','past_due','suspended','cancelled','expired']
    if (moduleKey === 'invoices') return ['draft','issued','partially_paid','paid','overdue','void']
    if (moduleKey === 'tickets') return ['open','in_progress','waiting_on_customer','resolved','closed']
  }
  if (field === 'role' && moduleKey === 'admins') return ['super_admin','platform_admin']
  if (field === 'role' && moduleKey === 'staff') return ['operations','finance','support','sales','technical']
  return statusOptions[field] || []
}

const format = (value: any, key: string) => {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'object') return JSON.stringify(value)
  if (key.endsWith('_at') || key === 'created_at' || key === 'updated_at') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
  }
  return String(value)
}

export default function PlatformWorkspace() {
  const { section = '' } = useParams()
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState<Row>({})
  const [editing, setEditing] = useState<Row | null>(null)
  const [lookups, setLookups] = useState<{tenants: Row[]; plans: Row[]}>({ tenants: [], plans: [] })
  const key = section as ModuleKey
  const config = modules[key]

  async function load() {
    if (!config) return
    setLoading(true); setError('')
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) { navigate('/schools/login?next=/platform/' + section, { replace: true }); return }
    const { data: admin, error: adminError } = await supabase.from('platform_admins').select('role,active').eq('user_id', auth.user.id).maybeSingle()
    if (adminError || !admin?.active || admin.role !== 'super_admin') {
      setAuthorized(false); setLoading(false); return
    }
    setAuthorized(true)
    if (key === 'subscriptions' || key === 'invoices') {
      const [tenantResult, planResult] = await Promise.all([
        supabase.from('grobaltech_tenants').select('id,company_name,slug,feature_key,status').neq('status','closed').order('company_name'),
        key === 'subscriptions' ? supabase.from('platform_subscription_plans').select('id,name,code,feature_key').eq('active', true).order('name') : Promise.resolve({ data: [] as Row[], error: null }),
      ])
      if (tenantResult.error) setError(tenantResult.error.message)
      if (planResult.error) setError(planResult.error.message)
      setLookups({ tenants: tenantResult.data || [], plans: planResult.data || [] })
    }
    const orderColumn = key === 'settings' ? 'updated_at' : 'created_at'
    const { data, error: queryError } = await supabase.from(config.table).select('*').order(orderColumn, { ascending: false }).limit(250)
    if (queryError) setError(queryError.message)
    else setRows((data || []) as Row[])
    setLoading(false)
  }

  useEffect(() => { void load() }, [section])

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return rows
    return rows.filter(row => Object.values(row).some(value => format(value, '').toLowerCase().includes(term)))
  }, [rows, search])

  function beginEdit(row: Row) {
    setEditing(row)
    setForm(Object.fromEntries((config?.editable || []).map(field => [field, field === 'value' && row.is_secret ? '' : field === 'feature_key' && !row[field] ? 'all_features' : row[field] ?? ''])))
    setError(''); setNotice('')
  }

  async function saveNew(event: FormEvent) {
    event.preventDefault()
    if (!config?.createFields) return
    setSaving(true); setError(''); setNotice('')
    const payload: Row = { ...form }
    if (key === 'services') payload.active = true
    if (key === 'plans') { payload.amount = Number(payload.amount); payload.trial_days = Number(payload.trial_days || 0); payload.active = true; payload.feature_key = payload.feature_key === 'all_features' ? null : payload.feature_key; payload.features = {}; payload.limits = {} }
    if (key === 'leads') {
      payload.source = payload.source || 'manual'
      if (!payload.email && !payload.phone) { setError('Enter an email address or phone number for this lead.'); setSaving(false); return }
    }
    if (key === 'invoices') { const tenant = lookups.tenants.find(item => item.id === payload.tenant_id); if (!tenant) { setError('Choose a valid Grobaltech tenant.'); setSaving(false); return } payload.feature_key = tenant.feature_key; payload.school_id = null; payload.subtotal = Number(payload.subtotal); payload.tax_amount = Number(payload.tax_amount || 0); payload.total_amount = Number(payload.total_amount); payload.amount_paid = 0; payload.status = 'draft' }
    if (key === 'settings') {
      try { payload.value = JSON.parse(String(payload.value)) } catch { setError('The setting value must be valid JSON.'); setSaving(false); return }
      payload.is_secret = false
    }
    const { error: insertError } = await supabase.from(config.table).insert(payload)
    if (insertError) setError(insertError.message)
    else { setNotice('Record created successfully.'); setForm({}); await load() }
    setSaving(false)
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault()
    if (!config || !editing) return
    setSaving(true); setError(''); setNotice('')
    const primary = key === 'admins' || key === 'staff' ? 'user_id' : key === 'settings' ? 'key' : 'id'
    const patch: Row = { ...form }
    if (key === 'settings' && editing.is_secret && patch.value === '') delete patch.value
    if (key === 'plans' && patch.feature_key === 'all_features') patch.feature_key = null
    for (const field of Object.keys(patch)) {
      if (patch[field] === '') patch[field] = null
      if (['active','is_secret'].includes(field) && typeof patch[field] === 'string') patch[field] = patch[field] === 'true'
      if (['amount','trial_days','amount_paid'].includes(field) && patch[field] !== null) patch[field] = Number(patch[field])
      if (field === 'value' && typeof patch[field] === 'string') {
        try { patch[field] = JSON.parse(patch[field]) } catch { setError('The setting value must be valid JSON.'); setSaving(false); return }
      }
    }
    const { error: updateError } = await supabase.from(config.table).update(patch).eq(primary, editing[primary])
    if (updateError) setError(updateError.message)
    else { setNotice('Changes saved successfully.'); setEditing(null); await load() }
    setSaving(false)
  }

  if (!config) return <main className="min-h-screen bg-slate-50 p-8"><Link to="/platform" className="text-primary-600">← Back to platform</Link><h1 className="mt-5 text-2xl font-bold">Workspace not found</h1></main>
  if (loading && authorized === null) return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-500"><Loader2 className="animate-spin"/> Verifying administrator access…</main>
  if (authorized === false) return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><section className="max-w-lg rounded-3xl bg-white p-8 text-center shadow-sm"><ShieldCheck className="mx-auto text-primary-600" size={36}/><h1 className="mt-4 text-xl font-extrabold">Super Administrator access required</h1><Link to="/platform" className="mt-5 inline-flex rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Return to dashboard</Link></section></main>

  return <main className="min-h-screen bg-slate-50 px-4 py-7 sm:px-6">
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/platform" className="inline-flex items-center gap-2 text-sm font-bold text-primary-700"><ArrowLeft size={16}/> Super Administrator dashboard</Link>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600"><RefreshCw size={15}/> Refresh</button>
      </div>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">Grobaltech control centre</p><h1 className="mt-2 text-3xl font-extrabold text-slate-900">{config.title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{config.description}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-400">Records loaded</p><p className="text-2xl font-extrabold text-slate-900">{rows.length}</p></div>
      </div>
      <nav className="mt-5 flex gap-2 overflow-x-auto pb-2">{Object.entries(labels).map(([slug,label]) => <Link key={slug} to={'/platform/'+slug} className={'whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold '+(slug===key?'bg-primary-600 text-white':'border border-slate-200 bg-white text-slate-600')}>{label}</Link>)}</nav>
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</p>}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-extrabold text-slate-900">Live database records</h2><p className="mt-1 text-xs text-slate-400">Showing up to 250 most recent records</p></div><label className="relative block w-full sm:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search records…" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary-500"/></label></div>
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">{config.columns.map(col=><th key={col} className="px-3 py-3 font-bold">{col.replaceAll('_',' ')}</th>)}{config.editable && <th className="px-3 py-3">Action</th>}</tr></thead><tbody>{visibleRows.map((row,index)=><tr key={row.id || row.user_id || row.key || index} className="border-b border-slate-50 align-top hover:bg-slate-50/70">{config.columns.map(col=><td key={col} className="max-w-[220px] px-3 py-3 text-slate-600"><span className="block break-words">{col==='value' && row.is_secret ? '••••••••' : format(row[col],col)}</span></td>)}{config.editable && <td className="px-3 py-3"><button onClick={()=>beginEdit(row)} className="rounded-lg border border-primary-100 px-3 py-1.5 font-bold text-primary-700 hover:bg-primary-50">Manage</button></td>}</tr>)}</tbody></table>
            {visibleRows.length===0 && <div className="py-12 text-center text-sm text-slate-400">No records found for this workspace yet.</div>}
          </div>
        </section>
        <aside className="space-y-4">
          {config.createFields && <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Plus size={18} className="text-primary-600"/><h2 className="font-extrabold text-slate-900">Create record</h2></div><form onSubmit={e=>void saveNew(e)} className="mt-4 space-y-3">{config.createFields.map(field=><label key={field.key} className="block text-xs font-bold text-slate-600">{field.label}{field.type==='tenant'?<select required={field.required} value={form[field.key]||''} onChange={e=>setForm({...form,[field.key]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal"><option value="">Choose Grobaltech tenant</option>{lookups.tenants.map(item=><option key={item.id} value={item.id}>{item.company_name} · {item.feature_key} · {item.slug}</option>)}</select>:field.type==='plan'?<select required={field.required} value={form[field.key]||''} onChange={e=>setForm({...form,[field.key]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal"><option value="">Choose subscription plan</option>{lookups.plans.map(item=><option key={item.id} value={item.id}>{item.name} · {item.code}</option>)}</select>:field.type==='textarea'?<textarea required={field.required} value={form[field.key]||''} onChange={e=>setForm({...form,[field.key]:e.target.value})} rows={3} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal outline-none focus:border-primary-500"/>:field.options?<select required={field.required} value={form[field.key]||field.options[0]} onChange={e=>setForm({...form,[field.key]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal">{field.options.map(option=><option key={option}>{option}</option>)}</select>:<input required={field.required} type={field.type||'text'} value={form[field.key]||''} onChange={e=>setForm({...form,[field.key]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal outline-none focus:border-primary-500"/>}</label>)}<button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Plus size={16}/>{saving?'Saving…':'Create record'}</button></form></section>}
          {editing && <section className="rounded-3xl border border-primary-100 bg-primary-50/40 p-5"><div className="flex items-center justify-between"><h2 className="font-extrabold text-slate-900">Update record</h2><button onClick={()=>setEditing(null)} className="text-xs font-bold text-slate-500">Cancel</button></div><form onSubmit={e=>void saveEdit(e)} className="mt-4 space-y-3">{(config.editable||[]).map(field=><label key={field} className="block text-xs font-bold capitalize text-slate-600">{field.replaceAll('_',' ')}{['active','is_secret'].includes(field)?<select value={String(form[field]??false)} onChange={e=>setForm({...form,[field]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"><option value="true">Enabled</option><option value="false">Disabled</option></select>:optionsFor(key,field).length>0?<select value={form[field]??''} onChange={e=>setForm({...form,[field]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm">{optionsFor(key,field).map(option=><option key={option}>{option}</option>)}</select>:field==='value'?<textarea rows={4} value={typeof form[field]==='string'?form[field]:JSON.stringify(form[field]??{},null,2)} onChange={e=>setForm({...form,[field]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal"/>:<input type={field.endsWith('_at')?'datetime-local':field.includes('amount')?'number':'text'} value={form[field]??''} onChange={e=>setForm({...form,[field]:e.target.value})} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal"/>}</label>)}<button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Save size={16}/>{saving?'Saving…':'Save changes'}</button></form></section>}
          {config.readOnly && <p className="rounded-2xl bg-slate-100 p-4 text-xs leading-5 text-slate-500">This ledger is read-only here to protect financial integrity and the audit trail. Use the related invoice or payment provider workflow to make financial changes.</p>}
          {!config.createFields && !config.editable && <p className="rounded-2xl bg-slate-100 p-4 text-xs leading-5 text-slate-500">This workspace is currently a read-only register. Actions requiring privileged identity provisioning are intentionally not exposed to the browser.</p>}
        </aside>
      </div>
    </div>
  </main>
}
