import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw, Save, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Props = { schoolId: string; primaryColor: string; canManage: boolean }
type Framework = { id: string; code: string; name: string }
type Subject = { id: string; name: string; code: string; offered: boolean }
type Status = 'compulsory' | 'elective' | 'not_offered'
type Settings = { o_level_subject_selection_start_level: string; subject_selection_opens_on: string; subject_selection_closes_on: string }
const levels = ['S1','S2','S3','S4']
const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400'
const label = 'mb-1.5 block text-xs font-bold text-slate-500'

export default function SchoolSubjectPolicy({schoolId,primaryColor,canManage}:Props) {
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false)
 const [error,setError]=useState(''),[notice,setNotice]=useState('')
 const [framework,setFramework]=useState<Framework|null>(null)
 const [subjects,setSubjects]=useState<Subject[]>([])
 const [availableSubjectKeys,setAvailableSubjectKeys]=useState<string[]>([])
 const [settings,setSettings]=useState<Settings>({o_level_subject_selection_start_level:'S3',subject_selection_opens_on:'',subject_selection_closes_on:''})
 const [compulsoryIds,setCompulsoryIds]=useState<string[]>([])
 const key=(levelCode:string,subjectId:string)=>levelCode+':'+subjectId

 const load=useCallback(async()=>{
  setLoading(true);setError('');setNotice('')
  try{
   const [frameworkRows,settingResult]=await Promise.all([
    supabase.from('school_curriculum_frameworks').select('framework_id,curriculum_frameworks(id,code,name)').eq('school_id',schoolId),
    supabase.from('school_academic_settings').select('o_level_subject_selection_start_level,subject_selection_opens_on,subject_selection_closes_on').eq('school_id',schoolId).maybeSingle()
   ])
   if(frameworkRows.error)throw frameworkRows.error
   if(settingResult.error)throw settingResult.error
   const picked=(frameworkRows.data||[]).map((x:any)=>Array.isArray(x.curriculum_frameworks)?x.curriculum_frameworks[0]:x.curriculum_frameworks).find((x:any)=>x?.code==='ug-secondary')
   if(!picked)throw new Error('The Uganda secondary curriculum has not been selected for this school yet.')
   const frameworkInfo=picked as Framework
   setFramework(frameworkInfo)
   const [items,offered,ruleRows]=await Promise.all([
    supabase.from('curriculum_level_items').select('level_code,subject_id,is_compulsory').eq('framework_id',frameworkInfo.id).in('level_code',levels).eq('item_type','subject'),
    supabase.from('school_subject_offerings').select('subject_id').eq('school_id',schoolId).eq('cycle_code','o_level').eq('enabled',true),
    supabase.from('school_subject_rules').select('level_code,subject_id,subject_status').eq('school_id',schoolId).eq('framework_id',frameworkInfo.id).in('level_code',['S3','S4'])
   ])
   if(items.error)throw items.error
   if(offered.error)throw offered.error
   if(ruleRows.error)throw ruleRows.error
   const ids=[...new Set((items.data||[]).map((x:any)=>x.subject_id).filter(Boolean))]
   const catalogue=ids.length?await supabase.from('curriculum_subjects').select('id,name,code').in('id',ids).order('name'):({data:[],error:null} as any)
   if(catalogue.error)throw catalogue.error
   const availableForLevel=new Set((items.data||[]).filter((x:any)=>x.subject_id).map((x:any)=>key(x.level_code,x.subject_id)))
   setAvailableSubjectKeys([...availableForLevel])
   const offeredIds=new Set((offered.data||[]).map((x:any)=>x.subject_id))
   const subjectRows=(catalogue.data||[]).map((s:any)=>({id:s.id,name:s.name,code:s.code,offered:offeredIds.has(s.id)})) as Subject[]
   setSubjects(subjectRows)
   const saved=new Map((ruleRows.data||[]).map((x:any)=>[key(x.level_code,x.subject_id),x.subject_status as Status]))
   const startLevel=settingResult.data?.o_level_subject_selection_start_level||'S3'
   const validForBoth=subjectRows.filter(s=>s.offered&&availableForLevel.has(key('S3',s.id))&&availableForLevel.has(key('S4',s.id)))
   const savedS3=validForBoth.filter(s=>saved.get(key('S3',s.id))==='compulsory').map(s=>s.id)
   const savedS4=validForBoth.filter(s=>saved.get(key('S4',s.id))==='compulsory').map(s=>s.id)
   const common=savedS3.filter(id=>savedS4.includes(id))
   setCompulsoryIds((common.length?common:savedS3.length?savedS3:savedS4).slice(0,8))
   if(settingResult.data)setSettings({
    o_level_subject_selection_start_level:startLevel,
    subject_selection_opens_on:settingResult.data.subject_selection_opens_on||'',
    subject_selection_closes_on:settingResult.data.subject_selection_closes_on||''
   })
  }catch(e){setError(e instanceof Error?e.message:'Unable to load O-Level subject policy.')}
  finally{setLoading(false)}
 },[schoolId])
 useEffect(()=>{void load()},[load])

 const selectableSubjects=useMemo(()=>subjects.filter(s=>s.offered&&availableSubjectKeys.includes(key('S3',s.id))&&availableSubjectKeys.includes(key('S4',s.id))),[subjects,availableSubjectKeys])
 const remainingCount=selectableSubjects.length-compulsoryIds.length
 function toggleCompulsory(id:string){
  setCompulsoryIds(current=>current.includes(id)?current.filter(x=>x!==id):current.length>=8?current:[...current,id])
 }
 async function save(){
  setSaving(true);setError('');setNotice('')
  try{
   if(!framework)throw new Error('The Uganda secondary curriculum is not configured for this school.')
   if(compulsoryIds.length!==8)throw new Error('Select exactly 8 compulsory subjects before saving.')
   if(selectableSubjects.length<10)throw new Error('This school must offer at least 10 subjects across both S3 and S4 before saving the 8+2 policy.')
   if(settings.subject_selection_opens_on&&settings.subject_selection_closes_on&&settings.subject_selection_closes_on<settings.subject_selection_opens_on)throw new Error('The closing date cannot be earlier than the opening date.')
   const auth=await supabase.auth.getUser()
   const settingsSave=await supabase.from('school_academic_settings').upsert({
    school_id:schoolId,
    o_level_subject_selection_start_level:'S3',
    subject_selection_opens_on:settings.subject_selection_opens_on||null,
    subject_selection_closes_on:settings.subject_selection_closes_on||null,
    updated_at:new Date().toISOString()
   },{onConflict:'school_id'})
   if(settingsSave.error)throw settingsSave.error
   const compulsory=new Set(compulsoryIds)
   const rows=['S3','S4'].flatMap(levelCode=>selectableSubjects.map(subject=>({
    school_id:schoolId,framework_id:framework.id,level_code:levelCode,subject_id:subject.id,
    subject_status:(compulsory.has(subject.id)?'compulsory':'elective') as Status,
    updated_by:auth.data.user?.id||null,updated_at:new Date().toISOString()
   })))
   const ruleSave=await supabase.from('school_subject_rules').upsert(rows,{onConflict:'school_id,framework_id,level_code,subject_id'})
   if(ruleSave.error)throw ruleSave.error
   setNotice('Saved: 8 school-compulsory subjects and the remaining school-offered subjects as student electives for S3 and S4.')
   await load()
  }catch(e){setError(e instanceof Error?e.message:'Unable to save subject policy.')}
  finally{setSaving(false)}
 }

 return <div className="space-y-5">
  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
   <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{color:primaryColor}}><SlidersHorizontal size={15}/> Academic configuration</div><h2 className="mt-2 text-xl font-extrabold text-slate-900">O-Level subject-selection policy</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Choose the school's fixed eight compulsory subjects. Each learner will then choose two additional subjects from the remaining electives offered by this school. This policy is isolated to this school.</p></div><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600"><RefreshCw size={14}/> Refresh</button></div>
   {error&&<div role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
   {notice&&<div role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
   {loading?<p className="py-12 text-center text-sm text-slate-500">Loading your curriculum policy…</p>:<>
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
     <label><span className={label}>Selection opens (optional)</span><input disabled={!canManage} type="date" className={input} value={settings.subject_selection_opens_on} onChange={e=>setSettings(x=>({...x,subject_selection_opens_on:e.target.value}))}/></label>
     <label><span className={label}>Selection closes (optional)</span><input disabled={!canManage} type="date" className={input} value={settings.subject_selection_closes_on} onChange={e=>setSettings(x=>({...x,subject_selection_closes_on:e.target.value}))}/></label>
    </div>
    <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
     <p className="text-sm font-extrabold text-slate-800">How the 8 + 2 rule works</p>
     <p className="mt-1 text-sm leading-6 text-slate-600">S1 and S2 follow the compulsory programme only. The school confirms its eight compulsory subjects before learners enter S3. During the school's selection window, each learner chooses exactly two electives. The selected subjects continue through S3 and S4.</p>
    </div>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-extrabold text-slate-900">Select the school's 8 compulsory subjects</h3><p className="mt-1 text-xs text-slate-500">Only subjects enabled by the school and available in both S3 and S4 can be selected. All remaining subjects become electives.</p></div><div className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-extrabold text-slate-700">{compulsoryIds.length} / 8 selected</div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
     {selectableSubjects.map(subject=>{const checked=compulsoryIds.includes(subject.id);return <label key={subject.id} className={'flex cursor-pointer items-center gap-3 rounded-2xl border p-3 '+(checked?'border-blue-200 bg-blue-50/60':'border-slate-100 bg-white')}><input type="checkbox" checked={checked} disabled={!canManage||(!checked&&compulsoryIds.length>=8)} onChange={()=>toggleCompulsory(subject.id)} className="h-4 w-4 rounded" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-slate-800">{subject.name}</span><span className="mt-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">{subject.code}</span></span><span className="text-[10px] font-bold uppercase text-slate-500">{checked?'Compulsory':'Elective'}</span></label>})}
    </div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-600"><b>School policy:</b> 8 compulsory · {remainingCount} electives available · each learner selects 2</div>{canManage&&<button disabled={saving||compulsoryIds.length!==8||selectableSubjects.length<10} onClick={()=>void save()} className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white disabled:opacity-50" style={{background:primaryColor}}><Save size={16}/>{saving?'Saving…':'Save 8 + 2 policy'}</button>}</div>
    {!canManage&&<p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15}/> Only the School Director or Headteacher can change this policy.</p>}
   </>}
  </section>
 </div>
}
