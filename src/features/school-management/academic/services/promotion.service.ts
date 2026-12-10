import { supabase } from '../../../../lib/supabase'
import { autoAllocateClassStreams, DEFAULT_STREAM_NAMES, saveClassStreams } from './academic-streams.service'

type PromotionInput={
 schoolId:string;studentId:string;fromYearId:string;fromTermId:string;fromClassId:string;
 toClassId:string|null;annualAverage:number|null;calculationMethod:string;passmark:number;
 createdBy:string;belowPassmarkAction?:string;cycleFinal?:boolean
}
type PromotionResult={decision:'promoted'|'completed'|'pending_school_decision'|'pending_setup';recommendation:string;toYearId:string|null;toYearName:string|null;streamPending:boolean}

export async function recordLearnerPromotion(input:PromotionInput):Promise<PromotionResult>{
 const {schoolId,studentId,fromYearId,fromTermId,fromClassId,toClassId,annualAverage,calculationMethod,passmark,createdBy}=input
 const existing=await supabase.from('school_learner_promotion_decisions')
  .select('id,decision,to_academic_year_id,to_class_id')
  .eq('school_id',schoolId).eq('student_id',studentId).eq('from_academic_year_id',fromYearId).maybeSingle()
 if(existing.error)throw existing.error

 if(input.cycleFinal){
  const payload={school_id:schoolId,student_id:studentId,from_academic_year_id:fromYearId,to_academic_year_id:null,from_class_id:fromClassId,to_class_id:null,from_term_id:fromTermId,decision:'completed',annual_average:annualAverage,calculation_method:calculationMethod,passmark,decision_note:'Completed the final class in this school cycle.',created_by:createdBy,approved_by:createdBy,approved_at:new Date().toISOString()}
  const saved=await supabase.from('school_learner_promotion_decisions').upsert(payload,{onConflict:'school_id,student_id,from_academic_year_id'})
  if(saved.error)throw saved.error
  return {decision:'completed',recommendation:'Completed the final class',toYearId:null,toYearName:null,streamPending:false}
 }

 if(annualAverage===null||annualAverage<passmark||!toClassId){
  const action=input.belowPassmarkAction||'school_decision'
  const note=action==='recommend_repeat'?'Repetition recommended for school review.':action==='recommend_promote'?'Promotion recommended for school review.':action==='hold_for_review'?'Held for special school review.':'Final placement is left to the school.'
  const payload={school_id:schoolId,student_id:studentId,from_academic_year_id:fromYearId,to_academic_year_id:null,from_class_id:fromClassId,to_class_id:toClassId,from_term_id:fromTermId,decision:'pending_school_decision',annual_average:annualAverage,calculation_method:calculationMethod,passmark,decision_note:note,created_by:createdBy}
  const saved=await supabase.from('school_learner_promotion_decisions').upsert(payload,{onConflict:'school_id,student_id,from_academic_year_id'})
  if(saved.error)throw saved.error
  return {decision:'pending_school_decision',recommendation:'School decision required',toYearId:null,toYearName:null,streamPending:false}
 }

 const currentYear=await supabase.from('academic_years').select('id,name,starts_on,ends_on')
  .eq('school_id',schoolId).eq('id',fromYearId).single()
 if(currentYear.error)throw currentYear.error
 const nextYear=await supabase.from('academic_years').select('id,name,starts_on')
  .eq('school_id',schoolId).gt('starts_on',currentYear.data.ends_on||currentYear.data.starts_on)
  .order('starts_on').limit(1).maybeSingle()
 if(nextYear.error)throw nextYear.error
 if(!nextYear.data){
  const pending={school_id:schoolId,student_id:studentId,from_academic_year_id:fromYearId,to_academic_year_id:null,from_class_id:fromClassId,to_class_id:toClassId,from_term_id:fromTermId,decision:'pending_setup',annual_average:annualAverage,calculation_method:calculationMethod,passmark,decision_note:'The next academic year has not yet been configured.',created_by:createdBy}
  const saved=await supabase.from('school_learner_promotion_decisions').upsert(pending,{onConflict:'school_id,student_id,from_academic_year_id'})
  if(saved.error)throw saved.error
  return {decision:'pending_setup',recommendation:'Eligible for promotion — next academic year setup is pending',toYearId:null,toYearName:null,streamPending:true}
 }

 const termOne=await supabase.from('terms').select('id').eq('school_id',schoolId).eq('academic_year_id',nextYear.data.id).eq('number',1).maybeSingle()
 if(termOne.error)throw termOne.error
 if(!termOne.data){
  const pending={school_id:schoolId,student_id:studentId,from_academic_year_id:fromYearId,to_academic_year_id:nextYear.data.id,from_class_id:fromClassId,to_class_id:toClassId,from_term_id:fromTermId,decision:'pending_setup',annual_average:annualAverage,calculation_method:calculationMethod,passmark,decision_note:'Term One has not yet been created in the next academic year.',created_by:createdBy}
  const saved=await supabase.from('school_learner_promotion_decisions').upsert(pending,{onConflict:'school_id,student_id,from_academic_year_id'})
  if(saved.error)throw saved.error
  return {decision:'pending_setup',recommendation:'Eligible for promotion — next year Term One setup is pending',toYearId:nextYear.data.id,toYearName:nextYear.data.name,streamPending:true}
 }

 const targetSettings=await supabase.from('school_class_stream_settings').select('stream_names')
  .eq('school_id',schoolId).eq('class_id',toClassId).eq('academic_year_id',nextYear.data.id).maybeSingle()
 if(targetSettings.error)throw targetSettings.error
 const sourceSettings=targetSettings.data?{data:targetSettings.data,error:null}:await supabase.from('school_class_stream_settings').select('stream_names')
  .eq('school_id',schoolId).eq('class_id',toClassId).eq('academic_year_id',fromYearId).maybeSingle()
 if(sourceSettings.error)throw sourceSettings.error
 const streamNames=(sourceSettings.data?.stream_names as string[]|undefined)||DEFAULT_STREAM_NAMES.slice(0,3)
 await saveClassStreams(schoolId,toClassId,nextYear.data.id,streamNames)

 const existingEnrolment=await supabase.from('school_student_enrolments').select('id,class_id')
  .eq('school_id',schoolId).eq('student_id',studentId).eq('academic_year_id',nextYear.data.id).eq('term_id',termOne.data.id).maybeSingle()
 if(existingEnrolment.error)throw existingEnrolment.error
 if(existingEnrolment.data&&existingEnrolment.data.class_id!==toClassId){
  throw new Error('This learner already has a different class placement in the next academic year. Review that placement before confirming promotion.')
 }
 if(!existingEnrolment.data){
  const enrolled=await supabase.from('school_student_enrolments').insert({
   school_id:schoolId,student_id:studentId,class_id:toClassId,stream_id:null,
   academic_year_id:nextYear.data.id,term_id:termOne.data.id,status:'active'
  })
  if(enrolled.error)throw enrolled.error
 }

 const decision={school_id:schoolId,student_id:studentId,from_academic_year_id:fromYearId,to_academic_year_id:nextYear.data.id,from_class_id:fromClassId,to_class_id:toClassId,from_term_id:fromTermId,decision:'promoted',annual_average:annualAverage,calculation_method:calculationMethod,passmark,decision_note:'Automatically promoted after meeting the school passmark and Headteacher approval.',created_by:createdBy,approved_by:createdBy,approved_at:new Date().toISOString()}
 const saved=await supabase.from('school_learner_promotion_decisions').upsert(decision,{onConflict:'school_id,student_id,from_academic_year_id'})
 if(saved.error)throw saved.error
 await autoAllocateClassStreams(schoolId,toClassId,nextYear.data.id)
 return {decision:'promoted',recommendation:'Promoted to the next class',toYearId:nextYear.data.id,toYearName:nextYear.data.name,streamPending:false}
}
