import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { CheckCircle2, Plus, Wallet, RefreshCw } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type StaffMember = { user_id:string; email:string; full_name:string; role:string; active:boolean }
type Addon = { id:string; appointment_id:string; name:string; amount:number; frequency:'daily'|'weekly'|'monthly'|'per_appearance'; currency_code:string; starts_on:string; ends_on:string|null; active:boolean }
type Appointment = { id:string; staff_user_id:string; job_title:string; employment_type:string; start_date:string; end_date:string|null; base_salary:number; currency_code:string; base_frequency:string; status:string; addons:Addon[] }
type PayrollRun = { id:string; period_start:string; period_end:string; status:string; created_at:string }
type PayrollItem = { id:string; payroll_run_id:string; appointment_id:string; staff_user_id:string; currency_code:string; base_amount:number; addon_breakdown:any[]; gross_due:number }
type PayrollPayment = { id:string; payroll_item_id:string; amount:number; paid_on:string; payment_method:string; reference:string|null }
type Props = { schoolId:string; primaryColor:string; staff:StaffMember[]; mode:'appointments'|'payroll'; onChange?:()=>Promise<void>|void }
const frequencies = [{value:'daily',label:'Daily'},{value:'weekly',label:'Weekly'},{value:'monthly',label:'Monthly'},{value:'per_appearance',label:'Per appearance'}]
const methods = [{value:'cash',label:'Cash'},{value:'mobile_money',label:'Mobile money'},{value:'bank',label:'Bank transfer'},{value:'cheque',label:'Cheque'},{value:'card',label:'Card'},{value:'other',label:'Other'}]
const input='w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400'
const label='mb-1 block text-xs font-bold text-slate-500'
const btn='inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50'
const today=()=>new Date().toISOString().slice(0,10)
function currentMonthPeriod(){const now=new Date();const year=now.getFullYear();const month=now.getMonth()+1;const mm=String(month).padStart(2,'0');const last=String(new Date(year,month,0).getDate()).padStart(2,'0');return {period_start:year+'-'+mm+'-01',period_end:year+'-'+mm+'-'+last}}
function Field({title,children}:{title:string;children:ReactNode}){return <label className="block min-w-0"><span className={label}>{title}</span>{children}</label>}
function Panel({title,detail,children}:{title:string;detail?:string;children:ReactNode}){return <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4"><h3 className="font-extrabold text-slate-900">{title}</h3>{detail&&<p className="mt-1 text-xs text-slate-500">{detail}</p>}</div>{children}</section>}
function fmt(value:number,currency:string){try{return new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:0}).format(value)}catch{return currency+' '+value.toLocaleString()}}
function nameOf(staff:StaffMember[],id:string){const member=staff.find(x=>x.user_id===id);return member?.full_name||member?.email||'Staff member'}
function inclusiveDays(start:string,end:string){return Math.max(1,Math.floor((new Date(end+'T00:00:00').getTime()-new Date(start+'T00:00:00').getTime())/86400000)+1)}
function unitsFor(frequency:string,start:string,end:string,manual:number,periodStart:string,periodEnd:string){const days=inclusiveDays(start,end);const periodDays=inclusiveDays(periodStart,periodEnd);if(frequency==='monthly')return Number((days/periodDays).toFixed(4));if(frequency==='weekly')return manual>0?manual:Number((days/7).toFixed(4));if(frequency==='daily')return Math.min(days,Math.max(0,manual));return Math.max(0,manual)}
function overlapPeriod(start:string,end:string|null,periodStart:string,periodEnd:string){return {start:start>periodStart?start:periodStart,end:end&&end<periodEnd?end:periodEnd}}
export default function SchoolStaffCompensation({schoolId,primaryColor,staff,mode,onChange}:Props){
 const [appointments,setAppointments]=useState<Appointment[]>([])
 const [runs,setRuns]=useState<PayrollRun[]>([])
 const [items,setItems]=useState<PayrollItem[]>([])
 const [payments,setPayments]=useState<PayrollPayment[]>([])
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false)
 const [error,setError]=useState(''),[notice,setNotice]=useState('')
 const [addonDrafts,setAddonDrafts]=useState<{name:string;amount:string;frequency:string;starts_on:string;ends_on:string}[]>([])
 const [form,setForm]=useState({staff_user_id:'',job_title:'',employment_type:'permanent',start_date:today(),base_salary:'',currency_code:'UGX',base_frequency:'monthly',notes:''})
 const [runForm,setRunForm]=useState(()=>currentMonthPeriod())
 const [units,setUnits]=useState<Record<string,string>>({})
 const [addonUnits,setAddonUnits]=useState<Record<string,string>>({})
 const [paymentForm,setPaymentForm]=useState({payroll_item_id:'',amount:'',paid_on:today(),payment_method:'cash',reference:''})
 const [newAddon,setNewAddon]=useState({appointment_id:'',name:'',amount:'',frequency:'monthly',starts_on:today(),ends_on:''})
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const [a,r]=await Promise.all([
    supabase.from('school_staff_appointments').select('id,staff_user_id,job_title,employment_type,start_date,end_date,base_salary,currency_code,base_frequency,status').eq('school_id',schoolId).order('created_at',{ascending:false}),
    supabase.from('school_payroll_runs').select('id,period_start,period_end,status,created_at').eq('school_id',schoolId).order('period_start',{ascending:false}).limit(24)
   ])
   if(a.error)throw a.error;if(r.error)throw r.error
   const appointmentRows=(a.data||[]) as Omit<Appointment,'addons'>[]
   const ids=appointmentRows.map(x=>x.id)
   const ad=ids.length?await supabase.from('school_salary_addons').select('id,appointment_id,name,amount,frequency,currency_code,starts_on,ends_on,active').eq('school_id',schoolId).in('appointment_id',ids).order('created_at'): {data:[],error:null}
   if(ad.error)throw ad.error
   const addonRows=(ad.data||[]) as Addon[]
   setAppointments(appointmentRows.map(row=>({...row,addons:addonRows.filter(x=>x.appointment_id===row.id)})))
   const runRows=(r.data||[]) as PayrollRun[];setRuns(runRows)
   const runIds=runRows.map(x=>x.id)
   if(runIds.length){
    const [i,p]=await Promise.all([
     supabase.from('school_payroll_items').select('id,payroll_run_id,appointment_id,staff_user_id,currency_code,base_amount,addon_breakdown,gross_due').eq('school_id',schoolId).in('payroll_run_id',runIds),
     supabase.from('school_payroll_payments').select('id,payroll_item_id,amount,paid_on,payment_method,reference').eq('school_id',schoolId)
    ])
    if(i.error)throw i.error;if(p.error)throw p.error
    setItems((i.data||[]) as PayrollItem[]);setPayments((p.data||[]) as PayrollPayment[])
   }else{setItems([]);setPayments([])}
  }catch(e){setError(e instanceof Error?e.message:'Unable to load staff compensation records.')}
  finally{setLoading(false)}
 },[schoolId])
 useEffect(()=>{void load()},[load])
 const activeAppointments=useMemo(()=>appointments.filter(x=>x.status==='active'&&(!x.end_date||x.end_date>=today())),[appointments])
 const paymentTotals=useMemo(()=>payments.reduce<Record<string,number>>((m,p)=>{m[p.payroll_item_id]=(m[p.payroll_item_id]||0)+Number(p.amount);return m},{}),[payments])
 const payrollAppointments=useMemo(()=>appointments.filter(a=>a.start_date<=runForm.period_end&&(!a.end_date||a.end_date>=runForm.period_start)),[appointments,runForm.period_start,runForm.period_end])
 async function createAppointment(e:FormEvent){
  e.preventDefault();setSaving(true);setError('');setNotice('')
  const {data:auth}=await supabase.auth.getUser()
  const result=await supabase.from('school_staff_appointments').insert({school_id:schoolId,staff_user_id:form.staff_user_id,job_title:form.job_title.trim(),employment_type:form.employment_type,start_date:form.start_date,base_salary:Number(form.base_salary),currency_code:form.currency_code,base_frequency:form.base_frequency,notes:form.notes.trim()||null,created_by:auth.user?.id||null}).select('id').single()
  if(result.error){setError(result.error.message);setSaving(false);return}
  const rows=addonDrafts.filter(x=>x.name.trim()&&Number(x.amount)>0).map(x=>({school_id:schoolId,appointment_id:result.data.id,name:x.name.trim(),amount:Number(x.amount),frequency:x.frequency,currency_code:form.currency_code,starts_on:x.starts_on,ends_on:x.ends_on||null}))
  if(rows.length){const added=await supabase.from('school_salary_addons').insert(rows);if(added.error){setError('Appointment saved, but salary add-ons could not be saved: '+added.error.message);setSaving(false);await load();return}}
  setForm({staff_user_id:'',job_title:'',employment_type:'permanent',start_date:today(),base_salary:'',currency_code:'UGX',base_frequency:'monthly',notes:''});setAddonDrafts([]);setNotice('Staff appointment and salary terms saved.');await load();setSaving(false)
 }
 async function addAddon(e:FormEvent){
  e.preventDefault();setSaving(true);setError('');setNotice('')
  const {error:e1}=await supabase.from('school_salary_addons').insert({school_id:schoolId,appointment_id:newAddon.appointment_id,name:newAddon.name.trim(),amount:Number(newAddon.amount),frequency:newAddon.frequency,currency_code:appointments.find(x=>x.id===newAddon.appointment_id)?.currency_code||'UGX',starts_on:newAddon.starts_on,ends_on:newAddon.ends_on||null})
  if(e1)setError(e1.message);else{setNewAddon({appointment_id:newAddon.appointment_id,name:'',amount:'',frequency:'monthly',starts_on:today(),ends_on:''});setNotice('Salary add-on added to the appointment.')}
  await load();setSaving(false)
 }
 async function endAppointment(appointment:Appointment){
  if(!window.confirm('End this appointment as of today? Existing salary and payroll records will remain.'))return
  setSaving(true);setError('');setNotice('')
  const {error:e1}=await supabase.from('school_staff_appointments').update({status:'ended',end_date:today(),updated_at:new Date().toISOString()}).eq('id',appointment.id).eq('school_id',schoolId)
  if(e1)setError(e1.message);else setNotice('Appointment ended. Its historical payroll records remain unchanged.')
  await load();setSaving(false)
 }
 async function toggleAddon(addon:Addon){
  setSaving(true);const {error:e1}=await supabase.from('school_salary_addons').update({active:!addon.active}).eq('id',addon.id).eq('school_id',schoolId)
  if(e1)setError(e1.message);else setNotice(addon.active?'Salary add-on paused.':'Salary add-on reactivated.')
  await load();setSaving(false)
 }
 async function preparePayroll(e:FormEvent){
  e.preventDefault();setSaving(true);setError('');setNotice('')
  if(runForm.period_end<runForm.period_start){setError('The payroll period end must not be before its start.');setSaving(false);return}
  const periodStartDate=new Date(runForm.period_start+'T00:00:00'),periodEndDate=new Date(runForm.period_end+'T00:00:00')
  const monthLastDay=new Date(periodStartDate.getFullYear(),periodStartDate.getMonth()+1,0).getDate()
  if(periodStartDate.getDate()!==1||periodEndDate.getDate()!==monthLastDay||periodStartDate.getFullYear()!==periodEndDate.getFullYear()||periodStartDate.getMonth()!==periodEndDate.getMonth()){setError('Payroll is prepared monthly. Select the first and last day of the same calendar month.');setSaving(false);return}
  const existing=runs.find(x=>x.period_start===runForm.period_start&&x.period_end===runForm.period_end)
  if(existing){setError('A payroll run already exists for this exact period. Open the existing run below.');setSaving(false);return}
  if(!payrollAppointments.length){setError('No staff appointments overlap this payroll period.');setSaving(false);return}
  const {data:auth}=await supabase.auth.getUser()
  const run=await supabase.from('school_payroll_runs').insert({school_id:schoolId,period_start:runForm.period_start,period_end:runForm.period_end,prepared_by:auth.user?.id||null}).select('id').single()
  if(run.error){setError(run.error.message);setSaving(false);return}
  const entries=payrollAppointments.map(appt=>{
   const basePeriod=overlapPeriod(appt.start_date,appt.end_date,runForm.period_start,runForm.period_end)
   const baseUnits=unitsFor(appt.base_frequency,basePeriod.start,basePeriod.end,Number(units[appt.id]||0),runForm.period_start,runForm.period_end)
   const baseAmount=Number((Number(appt.base_salary)*baseUnits).toFixed(2))
   const breakdown=appt.addons.filter(add=>add.active&&add.starts_on<=runForm.period_end&&(!add.ends_on||add.ends_on>=runForm.period_start)).map(add=>{
    const addonPeriod=overlapPeriod(add.starts_on,add.ends_on,runForm.period_start,runForm.period_end)
    const qty=unitsFor(add.frequency,addonPeriod.start,addonPeriod.end,Number(addonUnits[add.id]||0),runForm.period_start,runForm.period_end)
    return {addon_id:add.id,name:add.name,frequency:add.frequency,rate:Number(add.amount),units:qty,amount:Number((Number(add.amount)*qty).toFixed(2))}
   }).filter(x=>x.units>0)
   const addonTotal=breakdown.reduce((s,x)=>s+x.amount,0)
   return {school_id:schoolId,payroll_run_id:run.data.id,appointment_id:appt.id,staff_user_id:appt.staff_user_id,currency_code:appt.currency_code,base_amount:baseAmount,addon_breakdown:breakdown,gross_due:Number((baseAmount+addonTotal).toFixed(2))}
  })
  const inserted=await supabase.from('school_payroll_items').insert(entries)
  if(inserted.error){setError('Payroll batch was created, but its items could not be saved: '+inserted.error.message);setSaving(false);await load();return}
  setNotice('Payroll prepared. Review the gross amounts and record payments as they are made.');await load();setSaving(false)
 }
 async function recordPayrollPayment(e:FormEvent){
  e.preventDefault();setSaving(true);setError('');setNotice('')
  const item=items.find(x=>x.id===paymentForm.payroll_item_id)
  if(!item){setError('Choose a payroll item.');setSaving(false);return}
  const amount=Number(paymentForm.amount),remaining=Number(item.gross_due)-(paymentTotals[item.id]||0)
  if(amount<=0||amount>remaining+0.001){setError('Payment must be greater than zero and cannot exceed the outstanding balance ('+fmt(remaining,item.currency_code)+').');setSaving(false);return}
  const {data:auth}=await supabase.auth.getUser()
  const result=await supabase.from('school_payroll_payments').insert({school_id:schoolId,payroll_item_id:item.id,amount,paid_on:paymentForm.paid_on,payment_method:paymentForm.payment_method,reference:paymentForm.reference.trim()||null,recorded_by:auth.user?.id||null})
  if(result.error)setError(result.error.message);else{setPaymentForm({payroll_item_id:'',amount:'',paid_on:today(),payment_method:'cash',reference:''});setNotice('Salary payment recorded. The remaining balance has been recalculated.')}
  await load();await onChange?.();setSaving(false)
 }
 const memberOptions=staff.filter(x=>x.active)
 const itemForPayment=items.find(x=>x.id===paymentForm.payroll_item_id)
 return <div className="space-y-5">
  {error&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
  {notice&&<div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={16}/>{notice}</div>}
  {loading?<div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading compensation records…</div>:null}
  {mode==='appointments'&&<>
   <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Appointments</p><p className="mt-1 text-2xl font-black">{appointments.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Active appointments</p><p className="mt-1 text-2xl font-black">{activeAppointments.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Salary add-ons</p><p className="mt-1 text-2xl font-black">{appointments.reduce((n,a)=>n+a.addons.filter(x=>x.active).length,0)}</p></div></div>
   <Panel title="Appoint staff and set salary" detail="Select an existing school staff account, record the agreed basic salary, then add allowances or duty-based earnings.">
    {!memberOptions.length?<p className="text-sm text-amber-700">Assign staff accounts above before creating appointments.</p>:<form onSubmit={createAppointment} className="space-y-5">
     <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Field title="Staff member"><select required value={form.staff_user_id} onChange={e=>setForm(v=>({...v,staff_user_id:e.target.value}))} className={input}><option value="">Select staff account</option>{memberOptions.map(x=><option key={x.user_id} value={x.user_id}>{x.full_name||x.email} · {x.role.replaceAll('_',' ')}</option>)}</select></Field>
      <Field title="Position / job title"><input required value={form.job_title} onChange={e=>setForm(v=>({...v,job_title:e.target.value}))} placeholder="e.g. Mathematics teacher" className={input}/></Field>
      <Field title="Employment type"><select value={form.employment_type} onChange={e=>setForm(v=>({...v,employment_type:e.target.value}))} className={input}><option value="permanent">Permanent</option><option value="contract">Contract</option><option value="temporary">Temporary</option><option value="part_time">Part-time</option><option value="casual">Casual</option></select></Field>
      <Field title="Employment start date"><input required type="date" value={form.start_date} onChange={e=>setForm(v=>({...v,start_date:e.target.value}))} className={input}/></Field>
      <Field title="Basic salary / rate"><input required min="0" step="0.01" type="number" value={form.base_salary} onChange={e=>setForm(v=>({...v,base_salary:e.target.value}))} className={input}/></Field>
      <Field title="Currency"><select value={form.currency_code} onChange={e=>setForm(v=>({...v,currency_code:e.target.value}))} className={input}><option>UGX</option><option>USD</option><option>KES</option><option>RWF</option><option>TZS</option></select></Field>
      <Field title="Basic salary frequency"><select value={form.base_frequency} onChange={e=>setForm(v=>({...v,base_frequency:e.target.value}))} className={input}>{frequencies.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></Field>
      <Field title="Appointment notes"><input value={form.notes} onChange={e=>setForm(v=>({...v,notes:e.target.value}))} placeholder="Optional terms" className={input}/></Field>
     </div>
     <div className="rounded-2xl border border-slate-200 p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-bold text-slate-800">Salary add-ons</h4><p className="text-xs text-slate-500">Each add-on has its own rate and frequency.</p></div><button type="button" onClick={()=>setAddonDrafts(v=>[...v,{name:'',amount:'',frequency:'monthly',starts_on:form.start_date,ends_on:''}])} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold"><Plus size={14} className="inline"/> Add component</button></div>
      {addonDrafts.length?addonDrafts.map((a,i)=><div key={i} className="mb-3 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-5"><Field title="Add-on name"><input required value={a.name} onChange={e=>setAddonDrafts(v=>v.map((x,j)=>j===i?{...x,name:e.target.value}:x))} placeholder="Lunch allowance" className={input}/></Field><Field title="Rate"><input required type="number" min="0.01" step="0.01" value={a.amount} onChange={e=>setAddonDrafts(v=>v.map((x,j)=>j===i?{...x,amount:e.target.value}:x))} className={input}/></Field><Field title="Frequency"><select value={a.frequency} onChange={e=>setAddonDrafts(v=>v.map((x,j)=>j===i?{...x,frequency:e.target.value}:x))} className={input}>{frequencies.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></Field><Field title="Starts on"><input type="date" value={a.starts_on} onChange={e=>setAddonDrafts(v=>v.map((x,j)=>j===i?{...x,starts_on:e.target.value}:x))} className={input}/></Field><div className="flex items-end gap-2"><Field title="Ends on (optional)"><input type="date" value={a.ends_on} onChange={e=>setAddonDrafts(v=>v.map((x,j)=>j===i?{...x,ends_on:e.target.value}:x))} className={input}/></Field><button type="button" onClick={()=>setAddonDrafts(v=>v.filter((_,j)=>j!==i))} className="mb-0.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600">×</button></div></div>):<p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No add-ons yet. Add daily, weekly, monthly or per-appearance allowances as needed.</p>}
     </div>
     <button disabled={saving} className={btn}><Plus size={16}/>{saving?'Saving…':'Save appointment and salary terms'}</button>
    </form>}
   </Panel>
   <Panel title="Current appointments and salary terms" detail="Salary history remains attached to the staff appointment. End or pause add-ons without deleting previous payroll records.">
    {appointments.length?<div className="space-y-3">{appointments.map(a=><article key={a.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="font-extrabold text-slate-900">{nameOf(staff,a.staff_user_id)}</h4><p className="mt-1 text-xs text-slate-500">{a.job_title} · {a.employment_type.replaceAll('_',' ')} · From {a.start_date}</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{a.status}</span>{a.status==='active'&&<button type="button" disabled={saving} onClick={()=>void endAppointment(a)} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-bold text-red-600">End appointment</button>}</div></div><p className="mt-3 text-lg font-black" style={{color:primaryColor}}>{fmt(Number(a.base_salary),a.currency_code)} <span className="text-xs font-semibold text-slate-500">per {a.base_frequency.replaceAll('_',' ')}</span></p>{a.addons.length?<div className="mt-3 space-y-2">{a.addons.map(x=><div key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><p className="text-sm font-bold">{x.name}</p><p className="text-xs text-slate-500">{fmt(Number(x.amount),x.currency_code)} · {x.frequency.replaceAll('_',' ')} · Starts {x.starts_on}{x.ends_on?' · Ends '+x.ends_on:''}</p></div><button type="button" disabled={saving} onClick={()=>void toggleAddon(x)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold">{x.active?'Pause':'Reactivate'}</button></div>)}</div>:<p className="mt-2 text-xs text-slate-400">No salary add-ons attached.</p>}</article>)}</div>:<p className="text-sm text-slate-500">No appointments have been created yet.</p>}
   </Panel>
   {appointments.length>0&&<Panel title="Add a salary component later" detail="Add a new allowance to an existing appointment without changing its basic salary.">
    <form onSubmit={addAddon} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><Field title="Appointment"><select required value={newAddon.appointment_id} onChange={e=>setNewAddon(v=>({...v,appointment_id:e.target.value}))} className={input}><option value="">Choose staff</option>{appointments.map(a=><option key={a.id} value={a.id}>{nameOf(staff,a.staff_user_id)} · {a.job_title}</option>)}</select></Field><Field title="Add-on name"><input required value={newAddon.name} onChange={e=>setNewAddon(v=>({...v,name:e.target.value}))} className={input}/></Field><Field title="Amount"><input required min="0.01" type="number" step="0.01" value={newAddon.amount} onChange={e=>setNewAddon(v=>({...v,amount:e.target.value}))} className={input}/></Field><Field title="Frequency"><select value={newAddon.frequency} onChange={e=>setNewAddon(v=>({...v,frequency:e.target.value}))} className={input}>{frequencies.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></Field><Field title="Starts on"><input required type="date" value={newAddon.starts_on} onChange={e=>setNewAddon(v=>({...v,starts_on:e.target.value}))} className={input}/></Field><Field title="Ends on (optional)"><input type="date" value={newAddon.ends_on} onChange={e=>setNewAddon(v=>({...v,ends_on:e.target.value}))} className={input}/></Field><button disabled={saving||!newAddon.appointment_id} className={btn}><Plus size={15}/> Add salary component</button></form>
   </Panel>}
  </>}
  {mode==='payroll'&&<>
   <Panel title="Prepare payroll for a period" detail="Payroll is prepared for a full calendar month. Monthly rates are prorated for active employment days, weekly rates use seven-day units, and daily or per-appearance rates use the quantities you enter.">
    <form onSubmit={preparePayroll} className="grid gap-3 sm:grid-cols-3"><Field title="Period starts"><input required type="date" value={runForm.period_start} onChange={e=>{setRunForm(v=>({...v,period_start:e.target.value}));setUnits({});setAddonUnits({})}} className={input}/></Field><Field title="Period ends"><input required type="date" value={runForm.period_end} onChange={e=>{setRunForm(v=>({...v,period_end:e.target.value}));setUnits({});setAddonUnits({})}} className={input}/></Field><div className="flex items-end"><button disabled={saving||!activeAppointments.length} className={btn}><Wallet size={16}/> Prepare payroll</button></div></form>
    {payrollAppointments.length?<div className="mt-4 space-y-3">{payrollAppointments.map(a=><div key={a.id} className="rounded-xl border border-slate-100 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold">{nameOf(staff,a.staff_user_id)}</p><p className="text-xs text-slate-500">{a.job_title} · Base {fmt(Number(a.base_salary),a.currency_code)} / {a.base_frequency.replaceAll('_',' ')}</p></div>{!['monthly','weekly'].includes(a.base_frequency)&&<div className="w-28"><Field title={a.base_frequency==='daily'?'Days':'Appearances'}><input type="number" min="0" value={units[a.id]||''} step="1" onChange={e=>setUnits(v=>({...v,[a.id]:e.target.value}))} className={input}/></Field></div>}</div>{a.addons.filter(x=>x.active).map(x=><div key={x.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"><div className="text-xs"><strong>{x.name}</strong><span className="text-slate-500"> · {fmt(Number(x.amount),x.currency_code)} / {x.frequency.replaceAll('_',' ')}</span></div>{x.frequency!=='monthly'&&<div className="w-28"><Field title={x.frequency==='daily'?'Days':x.frequency==='weekly'?'Weeks':'Appearances'}><input type="number" min="0" value={addonUnits[x.id]||''} step={x.frequency==='weekly'?'0.01':'1'} onChange={e=>setAddonUnits(v=>({...v,[x.id]:e.target.value}))} className={input}/></Field></div>}</div>)}</div>)}</div>:<p className="mt-3 text-sm text-amber-700">No staff appointments overlap the selected period.</p>}
   </Panel>
   <Panel title="Payroll history" detail="Each payroll run shows gross earnings, payments made and remaining salary balances.">
    {runs.length?<div className="space-y-4">{runs.map(run=>{const rows=items.filter(x=>x.payroll_run_id===run.id);return <div key={run.id} className="overflow-hidden rounded-2xl border border-slate-200"><div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-4"><div><h4 className="font-extrabold">{run.period_start} to {run.period_end}</h4><p className="text-xs capitalize text-slate-500">{run.status} · {rows.length} staff</p></div><span className="text-xs font-bold text-slate-500">{rows.length} payroll lines</span></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Staff</th><th className="p-3">Basic</th><th className="p-3">Add-ons</th><th className="p-3">Gross due</th><th className="p-3">Paid</th><th className="p-3">Balance</th></tr></thead><tbody>{rows.map(item=>{const paid=paymentTotals[item.id]||0,addons=item.addon_breakdown.reduce((s,x)=>s+Number(x.amount||0),0);return <tr key={item.id} className="border-b border-slate-50"><td className="p-3 font-semibold">{nameOf(staff,item.staff_user_id)}</td><td className="p-3">{fmt(Number(item.base_amount),item.currency_code)}</td><td className="p-3"><div>{fmt(addons,item.currency_code)}</div>{item.addon_breakdown.map((x,i)=><p key={i} className="text-[10px] text-slate-500">{x.name}: {x.units} × {fmt(Number(x.rate),item.currency_code)}</p>)}</td><td className="p-3 font-bold">{fmt(Number(item.gross_due),item.currency_code)}</td><td className="p-3">{fmt(paid,item.currency_code)}</td><td className="p-3 font-extrabold" style={{color:primaryColor}}>{fmt(Math.max(0,Number(item.gross_due)-paid),item.currency_code)}</td></tr>})}</tbody></table></div></div>})}</div>:<p className="text-sm text-slate-500">No payroll runs prepared yet.</p>}
   </Panel>
   <Panel title="Record a salary payment" detail="Record full or partial payments. The system prevents payments exceeding the staff member's outstanding balance.">
    <form onSubmit={recordPayrollPayment} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field title="Payroll item / staff"><select required value={paymentForm.payroll_item_id} onChange={e=>setPaymentForm(v=>({...v,payroll_item_id:e.target.value,amount:''}))} className={input}><option value="">Select outstanding salary</option>{items.filter(x=>Number(x.gross_due)>(paymentTotals[x.id]||0)).map(x=><option key={x.id} value={x.id}>{nameOf(staff,x.staff_user_id)} · balance {fmt(Number(x.gross_due)-(paymentTotals[x.id]||0),x.currency_code)}</option>)}</select></Field><Field title="Amount paid"><input required type="number" min="0.01" step="0.01" value={paymentForm.amount} onChange={e=>setPaymentForm(v=>({...v,amount:e.target.value}))} className={input}/></Field><Field title="Payment date"><input required type="date" value={paymentForm.paid_on} onChange={e=>setPaymentForm(v=>({...v,paid_on:e.target.value}))} className={input}/></Field><Field title="Payment method"><select value={paymentForm.payment_method} onChange={e=>setPaymentForm(v=>({...v,payment_method:e.target.value}))} className={input}>{methods.map(m=><option key={m.value} value={m.value}>{m.label}</option>)}</select></Field><Field title="Reference / voucher"><input value={paymentForm.reference} onChange={e=>setPaymentForm(v=>({...v,reference:e.target.value}))} className={input}/></Field><div className="flex items-end"><button disabled={saving||!itemForPayment} className={btn}>Record salary payment</button></div></form>
   </Panel>
   <Panel title="Payment history" detail="Recorded salary payments and their voucher references.">{payments.length?<div className="space-y-2">{payments.map(p=>{const item=items.find(x=>x.id===p.payroll_item_id);return <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><p className="text-sm font-bold">{item?nameOf(staff,item.staff_user_id):'Staff member'}</p><p className="text-xs text-slate-500">{p.paid_on} · {p.payment_method.replaceAll('_',' ')}{p.reference?' · '+p.reference:''}</p></div><strong>{fmt(Number(p.amount),item?.currency_code||'UGX')}</strong></div>})}</div>:<p className="text-sm text-slate-500">No salary payments recorded yet.</p>}</Panel>
  </>}
  <div className="flex justify-end"><button type="button" onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600"><RefreshCw size={14}/> Refresh compensation records</button></div>
 </div>
}
