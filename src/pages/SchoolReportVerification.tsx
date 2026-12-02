import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'

type VerifiedReport={
  verified:boolean
  school:string
  report_number:string
  learner:string
  admission_number:string|null
  class:string
  academic_year:string
  term:number
  overall_percentage:number|null
  overall_grade:string|null
  published_at:string
}

export default function SchoolReportVerification(){
  const {token}=useParams()
  const [report,setReport]=useState<VerifiedReport|null>(null)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    void (async()=>{
      setLoading(true);setError('')
      if(!token){setError('The verification reference is missing.');setLoading(false);return}
      const {data,error}=await supabase.rpc('verify_school_report',{p_token:token})
      if(!active)return
      if(error)setError('The verification service is temporarily unavailable.')
      else if(!data||data.verified!==true)setError('No published report matches this verification code.')
      else setReport(data as VerifiedReport)
      setLoading(false)
    })()
    return()=>{active=false}
  },[token])
  return <main className="min-h-screen bg-slate-50 px-4 py-10">
    <section className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-slate-950 px-6 py-7 text-white"><div className="flex items-center gap-3"><ShieldCheck size={28}/><div><h1 className="text-lg font-black">Report verification</h1><p className="text-xs text-slate-300">Grobaltech Technologies school records</p></div></div></div>
      <div className="p-6">
        {loading?<p className="py-10 text-center text-sm text-slate-500">Checking report authenticity…</p>:report?<><div className="mb-5 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800"><CheckCircle2 size={20}/> Verified official report</div><h2 className="text-xl font-black">{report.school}</h2><p className="mt-1 text-xs text-slate-500">Report number: {report.report_number}</p><dl className="mt-5 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-xs text-slate-500">Learner</dt><dd className="font-bold">{report.learner}</dd></div><div><dt className="text-xs text-slate-500">Admission number</dt><dd className="font-bold">{report.admission_number||'—'}</dd></div><div><dt className="text-xs text-slate-500">Class</dt><dd className="font-bold">{report.class}</dd></div><div><dt className="text-xs text-slate-500">Academic year</dt><dd className="font-bold">{report.academic_year}</dd></div><div><dt className="text-xs text-slate-500">Term</dt><dd className="font-bold">Term {report.term}</dd></div><div><dt className="text-xs text-slate-500">Published</dt><dd className="font-bold">{new Date(report.published_at).toLocaleDateString()}</dd></div><div><dt className="text-xs text-slate-500">Overall result</dt><dd className="font-bold">{report.overall_percentage===null?'—':Number(report.overall_percentage).toFixed(1)+'%'}</dd></div><div><dt className="text-xs text-slate-500">Grade</dt><dd className="font-bold">{report.overall_grade||'—'}</dd></div></dl><p className="mt-6 border-t pt-4 text-xs text-slate-500">This QR reference confirms that the report was published by the school and that its recorded result snapshot has not been altered.</p></>:<div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-800"><XCircle className="mx-auto mb-2" size={24}/>{error||'This report could not be verified.'}</div>}
      </div>
    </section>
  </main>
}
