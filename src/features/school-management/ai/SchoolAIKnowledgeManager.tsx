import { useEffect, useState, type FormEvent } from 'react'
import { BookOpen, CheckCircle2, FileText, RefreshCw, UploadCloud } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Source = { id:string; title:string; description:string|null; source_type:string; audience:string; status:string; created_at:string; approved_at:string|null }

export default function SchoolAIKnowledgeManager({ schoolId, primaryColor, scopeType = "school" }: { schoolId?:string; primaryColor:string; scopeType?:"school"|"national" }) {
  const [title,setTitle]=useState('')
  const [description,setDescription]=useState('')
  const [content,setContent]=useState('')
  const [sourceType,setSourceType]=useState('curriculum')
  const [audience,setAudience]=useState('all')
  const [sources,setSources]=useState<Source[]>([])
  const [busy,setBusy]=useState(false)
  const [syncing,setSyncing]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')

  async function load() {
    const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'list',scope_type:scopeType,...(schoolId?{school_id:schoolId}:{})}})
    if(invokeError) throw new Error(invokeError.message)
    if(data?.error) throw new Error(data.error)
    setSources(data?.sources||[])
  }
  useEffect(()=>{ void load().catch(err=>setError(err instanceof Error?err.message:'Unable to load knowledge sources.')) },[schoolId,scopeType])

  async function ingest(event:FormEvent) {
    event.preventDefault()
    if(!title.trim()||content.trim().length<80)return
    setBusy(true);setError('');setNotice('')
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'ingest',scope_type:scopeType,...(schoolId?{school_id:schoolId}:{}),title,description,content,source_type:sourceType,audience}})
      if(invokeError)throw new Error(invokeError.message)
      if(data?.error)throw new Error(data.error)
      setNotice(`Processed ${data.chunks_created} knowledge sections. Review the draft below before publishing it.`)
      setTitle('');setDescription('');setContent('')
      await load()
    } catch(err) { setError(err instanceof Error?err.message:'Unable to process this resource.') }
    finally { setBusy(false) }
  }

  async function syncCurriculum() {
    setSyncing(true);setError('');setNotice('')
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'sync_national_curriculum',scope_type:'national'}})
      if(invokeError)throw new Error(invokeError.message)
      if(data?.error)throw new Error(data.error)
      const created=(data?.results||[]).filter((item: {status:string})=>item.status==='draft').length
      setNotice(`Curriculum sync finished. ${created} new framework resource(s) were prepared as drafts for review.`)
      await load()
    } catch(err) { setError(err instanceof Error?err.message:'Unable to synchronise the curriculum catalogue.') }
    finally { setSyncing(false) }
  }

  async function publish(sourceId:string) {
    setBusy(true);setError('');setNotice('')
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'publish',scope_type:scopeType,...(schoolId?{school_id:schoolId}:{}),source_id:sourceId}})
      if(invokeError)throw new Error(invokeError.message)
      if(data?.error)throw new Error(data.error)
      setNotice('Knowledge source published. The School AI can now retrieve it.')
      await load()
    } catch(err) { setError(err instanceof Error?err.message:'Unable to publish this resource.') }
    finally { setBusy(false) }
  }

  return <section className="mb-5 overflow-hidden rounded-3xl border border-slate-200 bg-white">
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl" style={{background:primaryColor+'18',color:primaryColor}}><BookOpen size={20}/></span><div><h2 className="font-extrabold">{scopeType==='national'?'National School AI Knowledge':'School AI Knowledge'}</h2><p className="text-xs text-slate-500">{scopeType==='national'?'Manage verified Uganda-wide curriculum and education references':'Add approved school policies, curriculum resources and guidance'}</p></div></div>
      <div className="flex items-center gap-2">{scopeType==='national'&&<button type="button" disabled={syncing||busy} onClick={()=>void syncCurriculum()} className="rounded-xl px-3 py-2 text-xs font-bold text-white disabled:opacity-40" style={{background:primaryColor}}>{syncing?'Synchronising…':'Sync curriculum catalogue'}</button>}<button type="button" onClick={()=>void load().catch(err=>setError(err.message))} className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50" aria-label="Refresh knowledge sources"><RefreshCw size={17}/></button></div>
    </div>
    <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={ingest} className="space-y-3">
        <h3 className="text-sm font-bold">Add a knowledge resource</h3>
        <input value={title} onChange={e=>setTitle(e.target.value)} required maxLength={240} placeholder="Resource title" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"/>
        <input value={description} onChange={e=>setDescription(e.target.value)} maxLength={2000} placeholder="Short description (optional)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"/>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600">Resource type<select value={sourceType} onChange={e=>setSourceType(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="curriculum">Curriculum</option><option value="policy">School policy</option><option value="syllabus">Syllabus</option><option value="assessment">Assessment</option><option value="handbook">Handbook</option><option value="faq">FAQ</option><option value="teacher_resource">Teacher resource</option><option value="document">Other document</option></select></label>
          <label className="text-xs font-semibold text-slate-600">Who can use it?<select value={audience} onChange={e=>setAudience(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="all">All audiences</option><option value="leadership">School leadership</option><option value="teachers">Teachers</option><option value="learners">Learners</option><option value="guardians">Guardians</option><option value="staff">Staff</option><option value="public">Public visitors</option></select></label>
        </div>
        <textarea value={content} onChange={e=>setContent(e.target.value)} required minLength={80} maxLength={500000} rows={8} placeholder="Paste the approved resource text here (at least 80 characters)..." className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm leading-6 outline-none focus:border-slate-400"/>
        <p className="text-[11px] leading-5 text-slate-400">Text resources only at this stage. Uploaded content is processed into searchable sections and remains a draft until a school leader publishes it. Do not include passwords or unnecessary learner personal data.</p>
        <button disabled={busy||!title.trim()||content.trim().length<80} className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40" style={{background:primaryColor}}><UploadCloud size={16}/>{busy?'Processing…':'Process as draft'}</button>
      </form>
      <div className="space-y-3">
        <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Knowledge sources</h3><span className="text-xs text-slate-400">{sources.length} shown</span></div>
        {!sources.length&&<div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400"><FileText className="mx-auto mb-2" size={24}/>No school knowledge resources yet.</div>}
        {sources.map(source=><article key={source.id} className="rounded-2xl border border-slate-200 p-3">
          <div className="flex items-start justify-between gap-2"><div><h4 className="text-sm font-bold text-slate-800">{source.title}</h4><p className="mt-1 text-xs text-slate-500">{source.source_type.replaceAll('_',' ')} · {source.audience}</p></div><span className={'rounded-full px-2 py-1 text-[10px] font-bold '+(source.status==='published'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700')}>{source.status}</span></div>
          {source.description&&<p className="mt-2 text-xs leading-5 text-slate-500">{source.description}</p>}
          {source.status==='draft'&&<button type="button" disabled={busy} onClick={()=>void publish(source.id)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><CheckCircle2 size={14}/>Publish approved resource</button>}
        </article>)}
      </div>
    </div>
    {notice&&<p role="status" className="border-t border-emerald-100 bg-emerald-50 px-5 py-3 text-xs text-emerald-800">{notice}</p>}
    {error&&<p role="alert" className="border-t border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700">{error}</p>}
  </section>
}
