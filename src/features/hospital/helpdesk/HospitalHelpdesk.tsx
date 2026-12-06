import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { LifeBuoy, Plus, RefreshCw, Search, Send, Clock3, AlertTriangle, CheckCircle2, MessageSquare, UserRound, Ticket } from 'lucide-react'

type TicketRow = { id:string; ticket_number:number; requester_user_id:string; assigned_to_user_id:string|null; department_id:string|null; subject:string; description:string; category:string; priority:string; status:string; sla_due_at:string; created_at:string; updated_at:string }
type CommentRow = { id:string; author_user_id:string; body:string; is_internal:boolean; created_at:string }
type EventRow = { id:string; actor_user_id:string|null; event_type:string; details:Record<string,unknown>; created_at:string }
type MemberRow = { user_id:string; email:string|null; role:string }
type Department = { id:string; name:string }
const field='w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9b7654]'
const primary='inline-flex items-center justify-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const pretty=(s:string)=>s.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())
const when=(s:string)=>new Date(s).toLocaleString()
const dueTone=(s:string,status:string)=>['resolved','closed','cancelled'].includes(status)?'text-stone-400':new Date(s).getTime()<Date.now()?'text-rose-700':'text-emerald-700'
export default function HospitalHelpdesk(){
 const {slug=''}=useParams()
 const [hospital,setHospital]=useState(''); const [user,setUser]=useState(''); const [role,setRole]=useState('')
 const [tickets,setTickets]=useState<TicketRow[]>([]); const [departments,setDepartments]=useState<Department[]>([]); const [members,setMembers]=useState<MemberRow[]>([])
 const [comments,setComments]=useState<CommentRow[]>([]); const [events,setEvents]=useState<EventRow[]>([])
 const [selected,setSelected]=useState(''); const [tab,setTab]=useState('all'); const [search,setSearch]=useState('')
 const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState(''); const [notice,setNotice]=useState('')
 const [showCreate,setShowCreate]=useState(false); const [reply,setReply]=useState(''); const [internal,setInternal]=useState(false)
 const [form,setForm]=useState({subject:'',description:'',category:'it',priority:'normal',department_id:''})
 const admin=['hospital_owner','hospital_admin'].includes(role)
 const current=useMemo(()=>tickets.find(t=>t.id===selected)||null,[tickets,selected])
 const deptName=(id:string|null)=>departments.find(d=>d.id===id)?.name||'General'
 const memberName=(id:string|null)=>members.find(m=>m.user_id===id)?.email|| (id===user?'You':id?'Hospital staff':'Unassigned')
 const load=useCallback(async(id:string)=>{
  setLoading(true);setError('')
  const [t,d,m]=await Promise.all([
   supabase.from('hospital_helpdesk_tickets').select('*').eq('hospital_id',id).order('created_at',{ascending:false}).limit(500),
   supabase.from('hospital_departments').select('id,name').eq('hospital_id',id).eq('active',true).order('name'),
   supabase.from('hospital_memberships').select('user_id,email,role').eq('hospital_id',id).eq('active',true).in('role',['hospital_owner','hospital_admin'])
  ])
  const e=t.error||d.error||m.error
  if(e)setError(e.message);else{setTickets(t.data||[]);setDepartments(d.data||[]);setMembers(m.data||[])}
  setLoading(false)
 },[])
 useEffect(()=>{void(async()=>{
  const {data:{user:u}}=await supabase.auth.getUser()
  if(!u){setError('Sign in to use the hospital helpdesk.');setLoading(false);return}
  setUser(u.id)
  const {data:h,error:he}=await supabase.from('hospitals').select('id,status').eq('slug',slug).maybeSingle()
  if(he||!h||h.status!=='active'){setError(he?.message||'Active hospital not found.');setLoading(false);return}
  const {data:m,error:me}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',u.id).eq('active',true).maybeSingle()
  if(me||!m){setError(me?.message||'You do not have active access to this hospital.');setLoading(false);return}
  setHospital(h.id);setRole(m.role);await load(h.id)
 })()},[slug,load])
 const openTicket=async(t:TicketRow)=>{
  setSelected(t.id);setReply('');setInternal(false)
  const [c,e]=await Promise.all([
   supabase.from('hospital_helpdesk_comments').select('*').eq('hospital_id',hospital).eq('ticket_id',t.id).order('created_at'),
   supabase.from('hospital_helpdesk_events').select('*').eq('hospital_id',hospital).eq('ticket_id',t.id).order('created_at')
  ])
  if(c.error||e.error)setError(c.error?.message||e.error?.message||'Unable to load ticket history.')
  else{setComments(c.data||[]);setEvents(e.data||[])}
 }
 const createTicket=async(ev:FormEvent)=>{
  ev.preventDefault();if(!hospital||!user)return
  setSaving(true);setError('');setNotice('')
  const {data,error:e}=await supabase.from('hospital_helpdesk_tickets').insert({hospital_id:hospital,requester_user_id:user,subject:form.subject.trim(),description:form.description.trim(),category:form.category,priority:form.priority,department_id:form.department_id||null}).select('*').single()
  setSaving(false)
  if(e){setError(e.message);return}
  setNotice('Helpdesk ticket submitted.');setShowCreate(false);setForm({subject:'',description:'',category:'it',priority:'normal',department_id:''});await load(hospital);if(data)await openTicket(data as TicketRow)
 }
 const addComment=async()=>{
  if(!current||!reply.trim())return
  setSaving(true);setError('');setNotice('')
  const {error:e}=await supabase.from('hospital_helpdesk_comments').insert({hospital_id:hospital,ticket_id:current.id,author_user_id:user,body:reply.trim(),is_internal:admin&&internal})
  setSaving(false)
  if(e)setError(e.message);else{setReply('');setNotice(internal?'Internal note added.':'Reply added.');await openTicket(current);await load(hospital)}
 }
 const updateTicket=async(patch:Partial<TicketRow>)=>{
  if(!current)return
  setSaving(true);setError('');setNotice('')
  const {error:e}=await supabase.from('hospital_helpdesk_tickets').update(patch).eq('hospital_id',hospital).eq('id',current.id)
  setSaving(false)
  if(e)setError(e.message);else{setNotice('Ticket updated.');await load(hospital);const fresh={...current,...patch};await openTicket(fresh)}
 }
 const visible=tickets.filter(t=>{
  const matchTab=tab==='all'||(tab==='mine'&&t.requester_user_id===user)||(tab==='assigned'&&t.assigned_to_user_id===user)||(tab==='open'&&!['resolved','closed','cancelled'].includes(t.status))
  const q=search.trim().toLowerCase();return matchTab&&(!q||[String(t.ticket_number),t.subject,t.category,t.status,t.priority].some(v=>v.toLowerCase().includes(q)))
 })
 const stats={open:tickets.filter(t=>!['resolved','closed','cancelled'].includes(t.status)).length,urgent:tickets.filter(t=>t.priority==='urgent'&&!['resolved','closed','cancelled'].includes(t.status)).length,overdue:tickets.filter(t=>!['resolved','closed','cancelled'].includes(t.status)&&new Date(t.sla_due_at)<new Date()).length,resolved:tickets.filter(t=>t.status==='resolved'||t.status==='closed').length}
 const statusOptions=['open','in_progress','waiting_on_requester','waiting_on_vendor','resolved','closed','cancelled']
 if(loading&&!hospital)return <main className="min-h-screen grid place-items-center bg-[#f8f6f2] text-sm text-stone-500">Opening internal helpdesk…</main>
 if(error&&!hospital)return <main className="min-h-screen grid place-items-center p-6 bg-[#f8f6f2]"><p className="max-w-lg rounded-2xl bg-white p-6 text-sm text-rose-700">{error}</p></main>
 return <main className="min-h-screen bg-[#f8f6f2] p-4 text-stone-800 sm:p-7">
  <div className="mx-auto max-w-7xl">
   <header className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#79583e] text-white"><LifeBuoy/></span><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-stone-400">Hospital operations</p><h1 className="text-2xl font-black">Internal helpdesk</h1><p className="mt-1 text-sm text-stone-500">Report issues, track support and keep a clear resolution history.</p></div></div><div className="flex gap-2"><button onClick={()=>void load(hospital)} className="rounded-xl border border-stone-200 bg-white p-3 text-stone-600"><RefreshCw size={16}/></button><button onClick={()=>setShowCreate(v=>!v)} className={primary}><Plus size={16}/> New ticket</button></div></header>
   {notice&&<p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}{error&&<p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
   <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Active tickets',stats.open,Ticket],['Urgent',stats.urgent,AlertTriangle],['SLA overdue',stats.overdue,Clock3],['Resolved',stats.resolved,CheckCircle2]].map(([label,value,Icon]:any)=><article key={label} className="rounded-2xl border border-stone-200 bg-white p-4"><div className="flex items-center justify-between text-xs font-semibold text-stone-500">{label}<Icon size={16}/></div><p className="mt-2 text-2xl font-black tabular-nums">{value}</p></article>)}</section>
   {showCreate&&<form onSubmit={createTicket} className="mt-6 rounded-2xl border border-stone-200 bg-white p-5"><div className="mb-4 flex justify-between"><h2 className="font-extrabold">Submit a support request</h2><button type="button" onClick={()=>setShowCreate(false)} className="text-xs text-stone-500">Cancel</button></div><div className="grid gap-4 md:grid-cols-2"><label className="text-xs font-bold text-stone-600">Subject<input required minLength={5} maxLength={180} className={field+' mt-1'} value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} placeholder="e.g. Printer not working in OPD"/></label><label className="text-xs font-bold text-stone-600">Department<select className={field+' mt-1'} value={form.department_id} onChange={e=>setForm({...form,department_id:e.target.value})}><option value="">General / not department-specific</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="text-xs font-bold text-stone-600">Category<select className={field+' mt-1'} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['it','facilities','biomedical','hr','finance','supplies','security','other'].map(v=><option key={v} value={v}>{pretty(v)}</option>)}</select></label><label className="text-xs font-bold text-stone-600">Priority<select className={field+' mt-1'} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{['low','normal','high','urgent'].map(v=><option key={v} value={v}>{pretty(v)}</option>)}</select></label><label className="text-xs font-bold text-stone-600 md:col-span-2">Describe the issue or request<textarea required minLength={10} maxLength={12000} rows={4} className={field+' mt-1'} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="What happened, where it happened, who is affected and what you have already tried…"/></label></div><button disabled={saving} className={primary+' mt-4'}>{saving?'Submitting…':'Submit ticket'}</button></form>}
   <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,.85fr)]">
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><div className="flex flex-wrap gap-2">{[['all','All visible'],['open','Active'],['mine','Raised by me'],...(admin?[['assigned','Assigned to me']]:[])].map(([id,label])=><button key={id} onClick={()=>setTab(id)} className={'rounded-lg px-3 py-2 text-xs font-bold '+(tab===id?'bg-[#79583e] text-white':'bg-stone-100 text-stone-600')}>{label}</button>)}</div><div className="relative mt-3"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"/><input className={field+' pl-9'} placeholder="Search ticket, subject, category…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
     <div className="max-h-[760px] overflow-y-auto divide-y divide-stone-100">{visible.map(t=><button key={t.id} onClick={()=>void openTicket(t)} className={'w-full p-4 text-left transition hover:bg-stone-50 '+(selected===t.id?'bg-[#fbf8f3]':'')}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-[#79583e]">HD-{String(t.ticket_number).padStart(6,'0')} · {pretty(t.category)}</p><p className="mt-1 truncate text-sm font-extrabold">{t.subject}</p><p className="mt-1 text-[11px] text-stone-500">{when(t.created_at)} · {deptName(t.department_id)}</p></div><span className={'shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold '+(t.priority==='urgent'?'bg-rose-100 text-rose-700':t.priority==='high'?'bg-amber-100 text-amber-700':'bg-stone-100 text-stone-600')}>{pretty(t.priority)}</span></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px]"><span className="rounded-full bg-stone-100 px-2.5 py-1 font-bold text-stone-600">{pretty(t.status)}</span><span className={dueTone(t.sla_due_at,t.status)}>Due {when(t.sla_due_at)}</span></div></button>)}{visible.length===0&&<p className="p-8 text-center text-sm text-stone-500">No tickets match this view.</p>}</div>
    </section>
    <section className="min-h-[480px] overflow-hidden rounded-2xl border border-stone-200 bg-white">
     {!current?<div className="grid min-h-[480px] place-items-center p-8 text-center"><div><MessageSquare className="mx-auto text-stone-300" size={34}/><p className="mt-3 font-bold">Select a ticket</p><p className="mt-1 text-xs text-stone-500">Its discussion and activity history will appear here.</p></div></div>:<><div className="border-b border-stone-100 p-5"><p className="text-[10px] font-bold uppercase tracking-wider text-[#79583e]">HD-{String(current.ticket_number).padStart(6,'0')} · {pretty(current.category)}</p><h2 className="mt-1 text-lg font-black">{current.subject}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-600">{current.description}</p><div className="mt-3 flex flex-wrap gap-2 text-[10px]"><span className="rounded-full bg-stone-100 px-2.5 py-1 font-bold">{pretty(current.status)}</span><span className="rounded-full bg-stone-100 px-2.5 py-1 font-bold">{pretty(current.priority)}</span><span className="rounded-full bg-stone-100 px-2.5 py-1">{deptName(current.department_id)}</span></div><p className={'mt-3 text-[11px] font-semibold '+dueTone(current.sla_due_at,current.status)}>SLA target: {when(current.sla_due_at)}</p></div>
      {admin&&<div className="grid gap-3 border-b border-stone-100 bg-stone-50 p-4 sm:grid-cols-2"><label className="text-[10px] font-bold uppercase text-stone-500">Assigned helpdesk admin<select className={field+' mt-1'} value={current.assigned_to_user_id||''} onChange={e=>void updateTicket({assigned_to_user_id:e.target.value||null})}><option value="">Unassigned</option>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.email||m.role}</option>)}</select></label><label className="text-[10px] font-bold uppercase text-stone-500">Priority<select className={field+' mt-1'} value={current.priority} onChange={e=>void updateTicket({priority:e.target.value})}>{['low','normal','high','urgent'].map(v=><option key={v} value={v}>{pretty(v)}</option>)}</select></label></div>}
      <div className="border-b border-stone-100 p-4"><div className="flex items-center justify-between"><h3 className="text-xs font-extrabold">Conversation & updates</h3><span className="text-[10px] text-stone-400">{comments.length} messages</span></div><div className="mt-3 max-h-72 space-y-3 overflow-y-auto">{comments.map(c=><article key={c.id} className={'rounded-xl p-3 '+(c.is_internal?'bg-amber-50':'bg-stone-50')}><p className="text-[10px] font-bold text-stone-500">{c.is_internal?'Internal note':'Reply'} · {when(c.created_at)}</p><p className="mt-2 whitespace-pre-wrap text-sm">{c.body}</p></article>)}{comments.length===0&&<p className="text-xs text-stone-400">No replies yet.</p>}</div><textarea rows={3} className={field+' mt-4'} value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a reply or update…"/>{admin&&<label className="mt-2 flex items-center gap-2 text-xs text-stone-500"><input type="checkbox" checked={internal} onChange={e=>setInternal(e.target.checked)}/> Add as internal note (hidden from requester)</label>}<button disabled={saving||!reply.trim()} onClick={()=>void addComment()} className={primary+' mt-3'}><Send size={14}/> Add {internal?'note':'reply'}</button></div>
      <div className="p-4"><h3 className="text-xs font-extrabold">Ticket activity</h3><div className="mt-3 space-y-3">{events.map(ev=><div key={ev.id} className="flex gap-3 text-xs"><span className="mt-1 h-2 w-2 rounded-full bg-[#a17b5a]"/><div><p className="font-semibold">{pretty(ev.event_type)}</p><p className="mt-0.5 text-[10px] text-stone-400">{when(ev.created_at)}</p></div></div>)}</div>{admin&&<div className="mt-4 flex flex-wrap gap-2">{statusOptions.map(s=><button key={s} disabled={saving||current.status===s} onClick={()=>void updateTicket({status:s})} className={'rounded-lg px-3 py-2 text-[10px] font-bold '+(current.status===s?'bg-stone-200 text-stone-400':'border border-stone-200 text-stone-600 hover:bg-stone-50')}>{pretty(s)}</button>)}</div>}{!admin&&current.requester_user_id===user&&current.status==='resolved'&&<button onClick={()=>void updateTicket({status:'closed'})} className={primary+' mt-4'}>Confirm and close</button>}</div>
     </>}
    </section>
   </div>
   <footer className="mt-8 border-t border-stone-200 pt-4 text-[10px] text-stone-400">Grobaltech Technologies · Hospital internal support · Tenant-scoped ticket access</footer>
  </div>
 </main>
}
