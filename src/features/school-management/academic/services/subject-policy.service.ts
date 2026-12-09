import { supabase } from '../../../../lib/supabase'

export type Framework = { id:string; code:string; name:string }
export type Subject = { id:string; name:string; code:string; offered:boolean }
export type SubjectStatus = 'compulsory'|'elective'|'not_offered'
export type SubjectPolicySettings = { o_level_subject_selection_start_level:string; subject_selection_opens_on:string; subject_selection_closes_on:string }
const levels=['S1','S2','S3','S4']
const subjectKey=(levelCode:string,subjectId:string)=>levelCode+':'+subjectId

export async function loadSchoolSubjectPolicy(schoolId:string){
 const [frameworkRows,settingResult,operationalResult]=await Promise.all([
  supabase.from('school_curriculum_frameworks').select('framework_id,curriculum_frameworks(id,code,name)').eq('school_id',schoolId),
  supabase.from('school_academic_settings').select('o_level_subject_selection_start_level,subject_selection_opens_on,subject_selection_closes_on').eq('school_id',schoolId).maybeSingle(),
  supabase.from('school_operational_settings').select('settings').eq('school_id',schoolId).maybeSingle()
 ])
 if(frameworkRows.error)throw frameworkRows.error
 if(settingResult.error)throw settingResult.error
 if(operationalResult.error)throw operationalResult.error
 const operational=(operationalResult.data?.settings as any)||{}
 const selectionConfig=operational.academics?.subject_selection||{}
 const compulsoryCount=Math.max(1,Math.min(15,Number(selectionConfig.compulsory_subject_count)||8))
 const electiveCount=Math.max(0,Math.min(10,Number(selectionConfig.elective_subject_count)||2))
 const picked=(frameworkRows.data||[]).map((x:any)=>Array.isArray(x.curriculum_frameworks)?x.curriculum_frameworks[0]:x.curriculum_frameworks).find((x:any)=>x?.code==='ug-secondary')
 if(!picked)throw new Error('The Uganda secondary curriculum has not been selected for this school yet.')
 const framework=picked as Framework
 const [items,offered,ruleRows]=await Promise.all([
  supabase.from('curriculum_level_items').select('level_code,subject_id,is_compulsory').eq('framework_id',framework.id).in('level_code',levels).eq('item_type','subject'),
  supabase.from('school_subject_offerings').select('subject_id').eq('school_id',schoolId).eq('cycle_code','o_level').eq('enabled',true),
  supabase.from('school_subject_rules').select('level_code,subject_id,subject_status').eq('school_id',schoolId).eq('framework_id',framework.id).in('level_code',['S3','S4'])
 ])
 if(items.error)throw items.error
 if(offered.error)throw offered.error
 if(ruleRows.error)throw ruleRows.error
 const ids=[...new Set((items.data||[]).map((x:any)=>x.subject_id).filter(Boolean))]
 const catalogue=ids.length?await supabase.from('curriculum_subjects').select('id,name,code').in('id',ids).order('name'):({data:[],error:null} as any)
 if(catalogue.error)throw catalogue.error
 const availableForLevel=new Set((items.data||[]).filter((x:any)=>x.subject_id).map((x:any)=>subjectKey(x.level_code,x.subject_id)))
 const offeredIds=new Set((offered.data||[]).map((x:any)=>x.subject_id))
 const configuredSubjectNames=Array.isArray(operational.academics?.subjects)?operational.academics.subjects.map((x:any)=>String(x).trim().toLowerCase()).filter(Boolean):[]
 const catalogueRows=(catalogue.data||[]) as any[]
 const configuredMatches=catalogueRows.filter(s=>configuredSubjectNames.includes(String(s.name||'').toLowerCase())||configuredSubjectNames.includes(String(s.code||'').toLowerCase()))
 const allowedConfiguredIds=new Set((configuredMatches.length?configuredMatches:catalogueRows).map(s=>s.id))
 const subjects=catalogueRows.map((s:any)=>({id:s.id,name:s.name,code:s.code,offered:offeredIds.has(s.id)&&allowedConfiguredIds.has(s.id)})) as Subject[]
 const saved=new Map((ruleRows.data||[]).map((x:any)=>[subjectKey(x.level_code,x.subject_id),x.subject_status as SubjectStatus]))
 const startLevel=settingResult.data?.o_level_subject_selection_start_level||'S3'
 const validForBoth=subjects.filter(s=>s.offered&&availableForLevel.has(subjectKey('S3',s.id))&&availableForLevel.has(subjectKey('S4',s.id)))
 const savedS3=validForBoth.filter(s=>saved.get(subjectKey('S3',s.id))==='compulsory').map(s=>s.id)
 const savedS4=validForBoth.filter(s=>saved.get(subjectKey('S4',s.id))==='compulsory').map(s=>s.id)
 const common=savedS3.filter(id=>savedS4.includes(id))
 return {
  framework,subjects,availableSubjectKeys:[...availableForLevel],
  compulsoryIds:(common.length?common:savedS3.length?savedS3:savedS4).slice(0,compulsoryCount),
  compulsoryCount,electiveCount,
  minimumOfferedSubjects:compulsoryCount+electiveCount,
  settings:(settingResult.data||operationalResult.data)?{
   o_level_subject_selection_start_level:selectionConfig.selection_start_level||startLevel,
   compulsory_subject_count:compulsoryCount,elective_subject_count:electiveCount,
   subject_selection_opens_on:settingResult.data.subject_selection_opens_on||'',
   subject_selection_closes_on:settingResult.data.subject_selection_closes_on||''
  }:null
 }
}

export async function saveSchoolSubjectPolicy(input:{schoolId:string;framework:Framework;subjects:Subject[];compulsoryIds:string[];opensOn:string;closesOn:string;selectionStartLevel:string;compulsoryCount:number;electiveCount:number}){
 const auth=await supabase.auth.getUser()
 if(auth.error)throw auth.error
 const settingsSave=await supabase.from('school_academic_settings').upsert({
  school_id:input.schoolId,
  o_level_subject_selection_start_level:input.selectionStartLevel,
  subject_selection_opens_on:input.opensOn||null,
  subject_selection_closes_on:input.closesOn||null,
  updated_at:new Date().toISOString()
 },{onConflict:'school_id'})
 if(settingsSave.error)throw settingsSave.error
 const {data:operationalRow,error:operationalError}=await supabase.from('school_operational_settings').select('settings').eq('school_id',input.schoolId).maybeSingle()
 if(operationalError)throw operationalError
 const existingSettings=(operationalRow?.settings||{}) as Record<string,any>
 const existingAcademics=existingSettings.academics||{}
 const existingSelection=existingAcademics.subject_selection||{}
 const {error:configError}=await supabase.from('school_operational_settings').upsert({school_id:input.schoolId,settings:{...existingSettings,academics:{...existingAcademics,subject_selection:{...existingSelection,selection_start_level:input.selectionStartLevel,compulsory_subject_count:input.compulsoryCount,elective_subject_count:input.electiveCount}}},updated_at:new Date().toISOString()},{onConflict:'school_id'})
 if(configError)throw configError
 const compulsory=new Set(input.compulsoryIds)
 const rows=['S3','S4'].flatMap(levelCode=>input.subjects.map(subject=>({
  school_id:input.schoolId,framework_id:input.framework.id,level_code:levelCode,subject_id:subject.id,
  subject_status:(compulsory.has(subject.id)?'compulsory':'elective') as SubjectStatus,
  updated_by:auth.data.user?.id||null,updated_at:new Date().toISOString()
 })))
 const ruleSave=await supabase.from('school_subject_rules').upsert(rows,{onConflict:'school_id,framework_id,level_code,subject_id'})
 if(ruleSave.error)throw ruleSave.error
}
