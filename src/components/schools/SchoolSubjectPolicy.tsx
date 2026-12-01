import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, RefreshCw, Save, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type Props = { schoolId: string; primaryColor: string; canManage: boolean }
type Framework = { id: string; code: string; name: string }
type Subject = { id: string; name: string; code: string; compulsory: boolean; offered: boolean }
type RuleRow = { school_id: string; framework_id: string; level_code: string; subject_id: string; subject_status: 'compulsory'|'elective'|'not_offered' }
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
 const [rules,setRules]=useState<Record<string,RuleRow['subject_status']>>({})
 const [level,setLevel]=useState('S1')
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
    supabase.from('school_subject_rules').select('level_code,subject_id,subject_status').eq('school_id',schoolId).eq('framework_id',frameworkInfo.id)
   ])
   if(items.error)throw items.error
   if(offered.error)throw offered.error
   if(ruleRows.error)throw ruleRows.error
   const ids=[...new Set((items.data||[]).map((x:any)=>x.subject_id).filter(Boolean))]
   const catalogue=ids.length?await supabase.from('curriculum_subjects').select('id,name,code').in('id',ids).order('name'):({data:[],error:null} as any)
   if(catalogue.error)throw catalogue.error
   const compulsoryByLevel=new Map<string,boolean>()
   const availableForLevel=new Set<string>()
   for(const item of items.data||[])if(item.subject_id){const itemKey=key(item.level_code,item.subject_id);availableForLevel.add(itemKey);compulsoryByLevel.set(itemKey,Boolean(item.is_compulsory))}
   setAvailableSubjectKeys([...availableForLevel])
   const offeredIds=new Set((offered.data||[]).map((x:any)=>x.subject_id))
   const subjectRows=(catalogue.data||[]).map((s:any)=>({
    id:s.id,name:s.name,code:s.code,
    compulsory:levels.some(l=>compulsoryByLevel.get(key(l,s.id))===true),
    offered:offeredIds.has(s.id)
   })) as Subject[]
   setSubjects(subjectRows)
   const saved=new Map((ruleRows.data||[]).map((x:any)=>[key(x.level_code,x.subject_id),x.subject_status]))
   const startLevel=settingResult.data?.o_level_subject_selection_start_level||'S3'
   const next:Record<string,RuleRow['subject_status']>={}
   for(const l of levels)for(const s of subjectRows){
    const itemKey=key(l,s.id)
    const savedStatus=saved.get(itemKey) as RuleRow['subject_status']|undefined
    const beforeSelection=levels.indexOf(l)<levels.indexOf(startLevel)
    const defaultStatus=!s.offered||!availableForLevel.has(itemKey)?'not_offered':compulsoryByLevel.get(itemKey)?'compulsory':beforeSelection?'not_offered':'elective'
    next[itemKey]=savedStatus||(defaultStatus as RuleRow['subject_status'])
   }
   setRules(next)
   if(settingResult.data)setSettings({
    o_level_subject_selection_start_level:settingResult.data.o_level_subject_selection_start_level||'S3',
    subject_selection_opens_on:settingResult.data.subject_selection_opens_on||'',
    subject_selection_closes_on:settingResult.data.subject_selection_closes_on||''
   })
  }catch(e){setError(e instanceof Error?e.message:'Unable to load O-Level subject policy.')}
  finally{setLoading(false)}
 },[schoolId])
 useEffect(()=>{void load()},[load])

 const selectedSubjects=useMemo(()=>subjects.filter(s=>s.offered),[subjects])
 function setStatus(levelCode:string,subjectId:string,status:RuleRow['subject_status']){
  setRules(current=>({...current,[key(levelCode,subjectId)]:status}))
 }
 async function save(){
  if(!framework)throw new Error('Curriculum framework is not available.')
  if(settings.subject_selection_opens_on&&settings.subject_selection_closes_on&&settings.subject_selection_closes_on<settings.subject_selection_opens_on)throw new Error('The closing date cannot be earlier than the opening date.')
  setSaving(true);setError('');setNotice('')
  try{
   const auth=await supabase.auth.getUser()
   const settingsSave=await supabase.from('school_academic_settings').upsert({
    school_id:schoolId,
    o_level_subject_selection_start_level:settings.o_level_subject_selection_start_level,
    subject_selection_opens_on:settings.subject_selection_opens_on||null,
    subject_selection_closes_on:settings.subject_selection_closes_on||null,
    updated_at:new Date().toISOString()
   },{onConflict:'school_id'})
   if(settingsSave.error)throw settingsSave.error
   const rows=levels.flatMap(levelCode=>selectedSubjects.map(subject=>({
    school_id:schoolId,framework_id:framework.id,level_code:levelCode,subject_id:subject.id,
    subject_status:(isBeforeSelection(levelCode)&&rules[key(levelCode,subject.id)]==='elective'?'not_offered':rules[key(levelCode,subject.id)]||'not_offered'),
    updated_by:auth.data.user?.id||null,updated_at:new Date().toISOString()
   })))
   if(rows.length){
    const ruleSave=await supabase.from('school_subject_rules').upsert(rows,{onConflict:'school_id,framework_id,level_code,subject_id'})
    if(ruleSave.error)throw ruleSave.error
   }
   setNotice('O-Level subject-selection policy saved for this school.')
   await load()
  }catch(e){setError(e instanceof Error?e.message:'Unable to save subject policy.')}
  finally{setSaving(false)}
 }
 const startIndex=levels.indexOf(settings.o_level_subject_selection_start_level)
 const isBeforeSelection=(l:string)=>levels.indexOf(l)<startIndex
 const compulsoryCount=selectedSubjects.filter(s=>rules[key(level,s.id)]==='compulsory').length
 const electiveCount=selectedSubjects.filter(s=>rules[key(level,s.id)]==='elective').length

 return <div className="space-y-5">
  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
   <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{color:primaryColor}}><SlidersHorizontal size={15}/> Academic configuration</div><h2 className="mt-2 text-xl font-extrabold text-slate-900">O-Level subject-selection policy</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Set when learners begin choosing optional subjects. This policy belongs only to {schoolId? 'this school':'your school'} and never changes another school's curriculum.</p></div><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600"><RefreshCw size={14}/> Refresh</button></div>
   {error&&<div role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
   {notice&&<div role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
   {loading?<p className="py-12 text-center text-sm text-slate-500">Loading your curriculum policy…</p>:<>
    <div className="mt-6 grid gap-4 lg:grid-cols-3">
     <label><span className={label}>Subject selection begins</span><select disabled={!canManage} className={input} value={settings.o_level_subject_selection_start_level} onChange={e=>setSettings(x=>({...x,o_level_subject_selection_start_level:e.target.value}))}>{levels.map(l=><option key={l} value={l}>{l}</option>)}</select></label>
     <label><span className={label}>Selection opens (optional)</span><input disabled={!canManage} type="date" className={input} value={settings.subject_selection_opens_on} onChange={e=>setSettings(x=>({...x,subject_selection_opens_on:e.target.value}))}/></label>
     <label><span className={label}>Selection closes (optional)</span><input disabled={!canManage} type="date" className={input} value={settings.subject_selection_closes_on} onChange={e=>setSettings(x=>({...x,subject_selection_closes_on:e.target.value}))}/></label>
    </div>
    <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
     <p className="text-sm font-extrabold text-slate-800">Current rule</p>
     <p className="mt-1 text-sm leading-6 text-slate-600">Students take compulsory subjects only before {settings.o_level_subject_selection_start_level}. Subject choices open for learners preparing to enter {settings.o_level_subject_selection_start_level}; choices then carry forward into the next O-Level class.</p>
    </div>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-extrabold text-slate-900">Subject classification by class</h3><p className="mt-1 text-xs text-slate-500">Choose whether each subject is compulsory, elective or not offered at each level. Only subjects enabled for this school appear as selectable options.</p></div><div className="flex flex-wrap gap-2">{levels.map(l=><button key={l} onClick={()=>setLevel(l)} className="rounded-xl px-4 py-2 text-xs font-bold" style={level===l?{background:primaryColor,color:'white'}:{background:'#f1f5f9',color:'#475569'}}>{l}</button>)}</div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
     {subjects.map(subject=>{const status=rules[key(level,subject.id)]||'not_offered';const inLevel=availableSubjectKeys.includes(key(level,subject.id));const selectionBlocked=isBeforeSelection(level);return <article key={subject.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 p-3"><div className="min-w-0"><p className="truncate text-sm font-bold text-slate-800">{subject.name}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{subject.code} · {!subject.offered?'Not in school offering':!inLevel?'Not listed for this class':selectionBlocked?'Compulsory programme only':'Available for classification'}</p></div><select aria-label={subject.name+' classification for '+level} disabled={!canManage||!subject.offered||!inLevel} className="max-w-[145px] rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold" value={selectionBlocked&&status==='elective'?'not_offered':status} onChange={e=>setStatus(level,subject.id,e.target.value as RuleRow['subject_status'])}><option value="compulsory">Compulsory</option>{!selectionBlocked&&<option value="elective">Elective</option>}<option value="not_offered">Not offered</option></select></article>})}
    </div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4"><div className="text-xs text-slate-600"><b>{level}</b> · {compulsoryCount} compulsory · {electiveCount} elective · {selectedSubjects.length} school-offered subjects</div>{canManage&&<button disabled={saving} onClick={()=>void save()} className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white disabled:opacity-50" style={{background:primaryColor}}><Save size={16}/>{saving?'Saving…':'Save policy'}</button>}</div>
    {!canManage&&<p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15}/> Only the School Director or Headteacher can change this policy.</p>}
   </>}
  </section>
 </div>
}
