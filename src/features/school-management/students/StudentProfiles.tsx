import { useEffect, useState } from 'react'
import { Search, Upload, RefreshCw, UserRound, ImagePlus } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import Student360Records from './Student360Records'
import PassportPhotoCropper from './PassportPhotoCropper'

type Learner={id:string;person_id:string;admission_no:string|null;learner_id:string|null;status:string;boarding:boolean;passport_photo_path:string|null;first_name:string;last_name:string;other_names:string|null;date_of_birth:string|null;sex:string|null;phone:string|null;email:string|null;guardian_name:string|null;guardian_phone:string|null;guardian_email:string|null;latest_academic_year:string|null;latest_class:string|null;latest_stream:string|null;total_count:number;name:string}
type Props={schoolId:string;primaryColor:string;canUpload:boolean}
type HistoryTerm={number:number;status:string;average:number|null;grade:string|null;reportNumber:string|null;promotion:any|null}
type HistoryRow={year:string;className:string;streamName:string;terms:HistoryTerm[]}
const field='w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400'
const pageSize=25

export default function StudentProfiles({schoolId,primaryColor,canUpload}:Props){
 const [rows,setRows]=useState<Learner[]>([]),[photos,setPhotos]=useState<Record<string,string>>({})
 const [search,setSearch]=useState(''),[page,setPage]=useState(0),[total,setTotal]=useState(0),[selected,setSelected]=useState<Learner|null>(null)
 const [loading,setLoading]=useState(false),[uploading,setUploading]=useState(false),[cropFile,setCropFile]=useState<File|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [academicHistory,setAcademicHistory]=useState<HistoryRow[]>([]),[historyLoading,setHistoryLoading]=useState(false),[historyError,setHistoryError]=useState('')
 async function load(query=search,currentPage=page){
  const normalized=query.trim()
  if(normalized.length<2){setRows([]);setTotal(0);setLoading(false);return}
  setLoading(true);setError('')
  try{
   const {data,error:searchError}=await supabase.rpc('student360_search_students',{
    p_school_id:schoolId,p_query:normalized,p_limit:pageSize,p_offset:currentPage*pageSize
   })
   if(searchError)throw searchError
   const mapped=((data||[]) as Omit<Learner,'name'>[]).map(student=>({...student,name:[student.first_name,student.other_names,student.last_name].filter(Boolean).join(' ')}))
   setRows(mapped)
   setTotal(Number(mapped[0]?.total_count||0))
   setSelected(current=>current ? (mapped.find(x=>x.id===current.id) || current) : null)
  }catch(e){setError(e instanceof Error?e.message:'Unable to search student records.');setRows([]);setTotal(0)}
  finally{setLoading(false)}
 }
 useEffect(()=>{setRows([]);setTotal(0);setSelected(null);setPage(0);setAcademicHistory([]);setSearch('')},[schoolId])
 useEffect(()=>{
  const query=search.trim()
  if(query.length<2){setRows([]);setTotal(0);setLoading(false);return}
  const timer=window.setTimeout(()=>{void load(query,page)},250)
  return()=>window.clearTimeout(timer)
 },[schoolId,search,page])
 const pageRows=rows
 useEffect(()=>{let live=true;void Promise.all(pageRows.filter(x=>x.passport_photo_path).map(async x=>{const {data}=await supabase.storage.from('learner-passport-photos').createSignedUrl(x.passport_photo_path!,3600);return [x.id,data?.signedUrl||''] as const})).then(items=>{if(live)setPhotos(old=>({...old,...Object.fromEntries(items)}))});return()=>{live=false}},[pageRows.map(x=>x.id+':'+x.passport_photo_path).join('|')])
 useEffect(()=>{
  if(!selected){setAcademicHistory([]);setHistoryError('');return}
  let active=true
  setHistoryLoading(true);setHistoryError('')
  void Promise.all([
   supabase.from('school_student_enrolments').select('class_id,stream_id,academic_year_id,term_id,status').eq('school_id',schoolId).eq('student_id',selected.id).order('academic_year_id',{ascending:true}),
   supabase.from('school_term_reports').select('term_id,status,overall_percentage,overall_grade,report_number,learner_snapshot').eq('school_id',schoolId).eq('student_id',selected.id),
   supabase.from('school_learner_promotion_decisions').select('from_academic_year_id,decision,annual_average,calculation_method,passmark,decision_note,to_class_id').eq('school_id',schoolId).eq('student_id',selected.id)
  ]).then(async ([enrolments,reports,promotionDecisions])=>{
   const failure=[enrolments,reports,promotionDecisions].find(result=>result.error)?.error
   if(failure)throw failure
   const yearIds=[...new Set((enrolments.data||[]).map(item=>item.academic_year_id))]
   const classIds=[...new Set((enrolments.data||[]).map(item=>item.class_id))]
   const streamIds=[...new Set((enrolments.data||[]).map(item=>item.stream_id).filter(Boolean))]
   const termIds=[...new Set((enrolments.data||[]).map(item=>item.term_id).filter(Boolean))]
   const [years,terms,classes,streams]=await Promise.all([
    yearIds.length?supabase.from('academic_years').select('id,name').eq('school_id',schoolId).in('id',yearIds):Promise.resolve({data:[],error:null}),
    termIds.length?supabase.from('terms').select('id,number').eq('school_id',schoolId).in('id',termIds):Promise.resolve({data:[],error:null}),
    classIds.length?supabase.from('classes').select('id,name').eq('school_id',schoolId).in('id',classIds):Promise.resolve({data:[],error:null}),
    streamIds.length?supabase.from('streams').select('id,name').eq('school_id',schoolId).in('id',streamIds):Promise.resolve({data:[],error:null})
   ])
   const metadataFailure=[years,terms,classes,streams].find(result=>result.error)?.error
   if(metadataFailure)throw metadataFailure
   const yearMap=new Map((years.data||[]).map(item=>[item.id,item.name]))
   const termMap=new Map((terms.data||[]).map(item=>[item.id,Number(item.number)]))
   const classMap=new Map((classes.data||[]).map(item=>[item.id,item.name]))
   const streamMap=new Map((streams.data||[]).map(item=>[item.id,item.name]))
   const reportMap=new Map((reports.data||[]).map(item=>[item.term_id,item]))
   const promotionMap=new Map((promotionDecisions.data||[]).map(item=>[item.from_academic_year_id,item]))
   const grouped=new Map<string,HistoryRow>()
   for(const placement of enrolments.data||[]){
    if(!placement.term_id)continue
    const key=[placement.academic_year_id,placement.class_id,placement.stream_id||''].join(':')
    if(!grouped.has(key))grouped.set(key,{year:yearMap.get(placement.academic_year_id)||'Academic year',className:classMap.get(placement.class_id)||'Class not found',streamName:streamMap.get(placement.stream_id)||'Unassigned',terms:[]})
    const report=reportMap.get(placement.term_id)
    const termNumber=termMap.get(placement.term_id)||0
    const historicalDecision=promotionMap.get(placement.academic_year_id)
    const reconstructedPromotion=historicalDecision?{decision:historicalDecision.decision,recommendation:historicalDecision.decision==='promoted'?'Promoted based on the next-year demo class placement':historicalDecision.decision_note,annual_average:historicalDecision.annual_average,calculation_method:historicalDecision.calculation_method,passmark:historicalDecision.passmark,reconstructed:true}:null
    const term:HistoryTerm={number:termNumber,status:report?.status||placement.status,average:report?.overall_percentage===null||report?.overall_percentage===undefined?null:Number(report.overall_percentage),grade:report?.overall_grade||null,reportNumber:report?.report_number||null,promotion:termNumber===3?(report?.learner_snapshot as any)?.promotion_decision||reconstructedPromotion:null}
    const row=grouped.get(key)!
    if(!row.terms.some(item=>item.number===term.number))row.terms.push(term)
   }
   const result=[...grouped.values()].sort((a,b)=>b.year.localeCompare(a.year)||a.className.localeCompare(b.className))
   result.forEach(row=>row.terms.sort((a,b)=>a.number-b.number))
   if(active)setAcademicHistory(result)
  }).catch(error=>{if(active)setHistoryError(error instanceof Error?error.message:'Unable to load this learner’s academic history.')})
   .finally(()=>{if(active)setHistoryLoading(false)})
  return()=>{active=false}
 },[schoolId,selected?.id])
 async function uploadPhoto(file:File){
  if(!selected||!canUpload)return
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('Choose a JPG, PNG or WebP image.');return}
  if(file.size>5*1024*1024){setError('The photo must be 5 MB or smaller.');return}
  setUploading(true);setError('');setNotice('')
  const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'
  const path=schoolId+'/'+selected.id+'/passport.'+ext
  try{
   const {error:uploadError}=await supabase.storage.from('learner-passport-photos').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'})
   if(uploadError)throw uploadError
   const {error:updateError}=await supabase.from('students').update({passport_photo_path:path}).eq('id',selected.id).eq('school_id',schoolId)
   if(updateError)throw updateError
   const {data:signed,error:signedError}=await supabase.storage.from('learner-passport-photos').createSignedUrl(path,3600)
   if(signedError)throw signedError
   setPhotos(old=>({...old,[selected.id]:signed.signedUrl}))
   setRows(old=>old.map(x=>x.id===selected.id?{...x,passport_photo_path:path}:x))
   setSelected(old=>old?{...old,passport_photo_path:path}:old)
   setNotice('Passport photo saved to this permanent student profile. It will remain the same across class promotions and academic years.')
  }catch(e){setError(e instanceof Error?e.message:'Unable to upload the student photo.')}
  finally{setUploading(false)}
 }
 return <div className="space-y-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-black" style={{color:primaryColor}}>Student 360</h2><p className="mt-1 text-sm text-slate-500">Search every learner ever enrolled at this school. One permanent identity follows the learner across years, classes and streams.</p></div><button onClick={()=>void load(search, page)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"><RefreshCw size={15}/> Refresh</button></div>
  {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  {notice&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
   <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input className={field+' pl-9'} placeholder="Search student name, admission number, learner ID, phone or email (2+ characters)" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);setRows([]);setTotal(0);setSelected(null)}}/></div><span className="text-xs font-bold text-slate-500">{total.toLocaleString()} matching learners</span></div>
    {loading?<div className="grid min-h-40 place-items-center text-sm text-slate-500"><RefreshCw className="animate-spin"/>Loading permanent student records…</div>:<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Learner</th><th className="p-3">Admission no.</th><th className="p-3">Learner ID</th><th className="p-3">Status</th></tr></thead><tbody>{pageRows.map(x=><tr key={x.id} onClick={()=>setSelected(x)} className={'cursor-pointer border-t hover:bg-slate-50 '+(selected?.id===x.id?'bg-blue-50':'')}><td className="p-3 font-semibold">{x.name}</td><td className="p-3">{x.admission_no||'—'}</td><td className="p-3">{x.learner_id||'—'}</td><td className="p-3 capitalize">{x.status.replaceAll('_',' ')}</td></tr>)}</tbody></table>{!pageRows.length&&<p className="p-8 text-center text-sm text-slate-500">{search.trim().length<2?'Enter at least two characters to search all current and former learners.':'No matching learners found. Try another name, admission number or contact.'}</p>}</div>}
    <div className="mt-4 flex items-center justify-between text-xs"><span className="text-slate-500">Page {total? page+1:0} of {Math.max(1,Math.ceil(total/pageSize))}</span><div className="flex gap-2"><button disabled={page===0} onClick={()=>setPage(x=>Math.max(0,x-1))} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><button disabled={(page+1)*pageSize>=total} onClick={()=>setPage(x=>x+1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div></div>
   </section>
   <aside className="rounded-2xl border border-slate-200 bg-white p-4">
    <h3 className="font-extrabold">Learner profile</h3>
    {!selected?<div className="grid min-h-48 place-items-center text-center text-sm text-slate-500"><div><UserRound size={32} className="mx-auto mb-2 text-slate-300"/>Search for a learner, then select a result to open their complete profile.</div></div>:<div className="mt-4 space-y-3">
     <div className="mx-auto grid h-36 w-32 place-items-center overflow-hidden rounded-xl border bg-slate-50">{photos[selected.id]?<img src={photos[selected.id]} alt={'Passport photo of '+selected.name} className="h-full w-full object-cover"/>:<div className="text-center text-xs text-slate-400"><ImagePlus size={28} className="mx-auto mb-2"/>No photo uploaded</div>}</div>
     <div className="text-center"><p className="font-bold text-slate-900">{selected.name}</p><p className="text-xs text-slate-500">{selected.admission_no||'No admission number'} · {selected.learner_id||'No learner ID'}</p></div>
     <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><p><b>Status:</b> <span className="capitalize">{selected.status==='completed'?'Completed / graduated':selected.status.replaceAll('_',' ')}</span></p><p className="mt-1"><b>Boarding:</b> {selected.boarding?'Boarder':'Day scholar'}</p><p className="mt-1"><b>Date of birth:</b> {selected.date_of_birth||'Not recorded'}</p><p className="mt-1"><b>Sex:</b> {selected.sex||'Not recorded'}</p><p className="mt-1"><b>Telephone:</b> {selected.phone||'Not recorded'}</p><p className="mt-1"><b>Email:</b> {selected.email||'Not recorded'}</p><p className="mt-1"><b>Guardian:</b> {selected.guardian_name||'Not recorded'}</p><p className="mt-1"><b>Guardian telephone:</b> {selected.guardian_phone||'Not recorded'}</p><p className="mt-1"><b>Guardian email:</b> {selected.guardian_email||'Not recorded'}</p><p className="mt-1"><b>Latest placement:</b> {[selected.latest_academic_year,selected.latest_class,selected.latest_stream].filter(Boolean).join(' · ')||'No enrolment recorded'}</p><p className="mt-2">This is the permanent learner record. Promotions and repeated term enrolments do not create a new profile.</p></div>
     <section className="rounded-xl border border-slate-200 p-3"><div className="flex items-center justify-between gap-2"><h4 className="text-sm font-extrabold">Academic history</h4><span className="text-[10px] font-bold uppercase text-slate-400">{academicHistory.length} placements</span></div>{historyLoading?<p className="mt-3 text-xs text-slate-500">Loading year-by-year class history…</p>:historyError?<p className="mt-3 text-xs text-red-600">{historyError}</p>:academicHistory.length?<div className="mt-3 space-y-3">{academicHistory.map(row=><div key={row.year+'-'+row.className+'-'+row.streamName} className="border-l-2 border-slate-200 pl-3"><p className="text-xs font-extrabold">{row.year} · {row.className} {row.streamName!=='Unassigned'?row.streamName:''}</p><div className="mt-2 grid grid-cols-3 gap-1">{row.terms.map(term=><div key={term.number} className="rounded-lg bg-slate-50 p-2"><p className="text-[10px] font-bold text-slate-500">Term {term.number||'—'}</p><p className="mt-1 text-xs font-bold">{term.average===null?'No report':term.average.toFixed(1)+'%'}</p><p className="text-[9px] capitalize text-slate-500">{term.status.replaceAll('_',' ')}</p></div>)}</div>{row.terms.find(term=>term.promotion)?.promotion&&<p className="mt-2 text-[10px] font-semibold text-slate-600">Third Term: {row.terms.find(term=>term.promotion)?.promotion.recommendation||'Promotion decision recorded'}</p>}</div>)}</div>:<p className="mt-3 text-xs text-slate-500">No class placements have been recorded for this learner yet.</p>}</section>
     {canUpload?<label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white" style={{background:primaryColor}}><Upload size={16}/>{uploading?'Uploading photo…':selected.passport_photo_path?'Replace passport photo':'Upload passport photo'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={e=>{const file=e.target.files?.[0];if(file){if(file.size>15*1024*1024){setError('Choose a photo smaller than 15 MB.');}else{setError('');setCropFile(file)}}e.currentTarget.value=''}}/></label>:<p className="text-xs text-slate-500">Photo uploads are limited to the school director, head office administrator and registrar roles.</p>}
    </div>}
   </aside>
  </div>
  {selected&&<Student360Records key={selected.id} schoolId={schoolId} studentId={selected.id} personId={selected.person_id}/>}
  {cropFile&&<PassportPhotoCropper file={cropFile} onCancel={()=>setCropFile(null)} onCrop={file=>{setCropFile(null);void uploadPhoto(file)}}/>}
 </div>
}
