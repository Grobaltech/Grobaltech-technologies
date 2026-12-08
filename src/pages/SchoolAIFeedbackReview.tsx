import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, LoaderCircle, RefreshCw, ShieldCheck, ThumbsDown } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Feedback = { id:string; school_id:string|null; user_id:string|null; capability:string; rating:number; feedback_text:string|null; review_status:string; created_at:string }

export default function SchoolAIFeedbackReview() {
  const [rows,setRows]=useState<Feedback[]>([])
  const [loading,setLoading]=useState(true)
  const [busyId,setBusyId]=useState('')
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const load=useCallback(async()=>{
    setLoading(true);setError('')
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'list_feedback',scope_type:'national'}})
      if(invokeError)throw new Error(invokeError.message)
      if(data?.error)throw new Error(data.error)
      setRows(data?.feedback||[])
    } catch(err) { setError(err instanceof Error?err.message:'Unable to load feedback.') }
    finally { setLoading(false) }
  },[])
  useEffect(()=>{void load()},[load])
  async function review(row:Feedback,status:'reviewed'|'rejected'){
    setBusyId(row.id);setError('');setNotice('')
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'review_feedback',scope_type:'national',feedback_id:row.id,review_status:status}})
      if(invokeError)throw new Error(invokeError.message)
      if(data?.error)throw new Error(data.error)
      setNotice(status==='reviewed'?'Feedback marked as reviewed.':'Feedback rejected.')
      await load()
    } catch(err) { setError(err instanceof Error?err.message:'Unable to update feedback.') }
    finally { setBusyId('') }
  }
  const pending=rows.filter(row=>row.review_status==='pending').length
  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-extrabold text-slate-900">School AI Feedback Review</h1><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">Review ratings and corrections submitted by learners, guardians and school staff. Feedback is not used for training automatically.</p></div><button type="button" onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600"><RefreshCw size={15}/>Refresh</button></div>
    <div className="flex flex-wrap gap-3 text-xs"><span className="rounded-xl bg-amber-50 px-3 py-2 font-bold text-amber-800">{pending} pending review</span><span className="rounded-xl bg-slate-100 px-3 py-2 font-bold text-slate-600">{rows.length} recent submissions</span></div>
    {notice&&<p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-xs text-emerald-800">{notice}</p>}
    {error&&<p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
    {loading?<div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin"/>Loading feedback…</div>:!rows.length?<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><ShieldCheck className="mx-auto text-slate-300" size={32}/><p className="mt-3 text-sm font-bold text-slate-700">No feedback submissions yet</p></div>:<div className="space-y-3">{rows.map(row=><article key={row.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-extrabold text-slate-800">{row.capability.replaceAll('-',' ')}</h2><p className="mt-1 text-[11px] text-slate-400">School {row.school_id?.slice(0,8)||'—'} · {new Date(row.created_at).toLocaleString()}</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">{row.rating}/5</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{row.review_status}</span></div></div>
      {row.feedback_text&&<p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">{row.feedback_text}</p>}
      {row.review_status==='pending'&&<div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={!!busyId} onClick={()=>void review(row,'reviewed')} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"><CheckCircle2 size={14}/>{busyId===row.id?'Saving…':'Mark reviewed'}</button><button type="button" disabled={!!busyId} onClick={()=>void review(row,'rejected')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40"><ThumbsDown size={14}/>Reject</button></div>}
    </article>)}</div>}
  </section>
}
