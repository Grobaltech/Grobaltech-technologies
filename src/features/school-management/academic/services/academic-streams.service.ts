import { supabase } from '../../../../lib/supabase'

export const DEFAULT_STREAM_NAMES=['Sunshine','Rainbow','Blossom','Sparkle'] as const

export async function saveClassStreams(schoolId:string,classId:string,academicYearId:string,names:string[]){
 const clean=names.map(name=>name.trim()).filter(Boolean)
 if(!schoolId||!classId||!academicYearId)throw new Error('Choose the class and academic year.')
 if(clean.length<1||clean.length>4)throw new Error('A class can have between one and four streams.')
 if(new Set(clean.map(name=>name.toLowerCase())).size!==clean.length)throw new Error('Stream names must be unique within the class.')
 const setting=await supabase.from('school_class_stream_settings').upsert({
  school_id:schoolId,class_id:classId,academic_year_id:academicYearId,
  stream_count:clean.length,stream_names:clean,updated_at:new Date().toISOString()
 },{onConflict:'school_id,class_id,academic_year_id'})
 if(setting.error)throw setting.error

 const existing=await supabase.from('streams').select('id,name,active,sort_order')
  .eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',academicYearId)
 if(existing.error)throw existing.error
 const existingByName=new Map((existing.data||[]).map(row=>[row.name.toLowerCase(),row]))
 for(const name of clean){
  const found=existingByName.get(name.toLowerCase())
  if(found){
   const result=await supabase.from('streams').update({active:true,sort_order:clean.indexOf(name)}).eq('id',found.id).eq('school_id',schoolId)
   if(result.error)throw result.error
  }else{
   const result=await supabase.from('streams').insert({school_id:schoolId,class_id:classId,academic_year_id:academicYearId,name,active:true,sort_order:clean.indexOf(name)})
   if(result.error)throw result.error
  }
 }
 return clean
}

export async function autoAllocateClassStreams(schoolId:string,classId:string,academicYearId:string,termIdsOverride?:string[]){
 const setting=await supabase.from('school_class_stream_settings')
  .select('stream_count,stream_names').eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',academicYearId).single()
 if(setting.error)throw setting.error
 const allStreams=await supabase.from('streams').select('id,name,sort_order,active')
  .eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',academicYearId).eq('active',true)
 if(allStreams.error)throw allStreams.error
 const configuredNames=setting.data.stream_names as string[]
 const streams=(allStreams.data||[]).filter(row=>configuredNames.some(name=>name.toLowerCase()===row.name.toLowerCase()))
  .sort((a,b)=>a.sort_order-b.sort_order)
 if(streams.length!==setting.data.stream_count)throw new Error('Some configured streams are missing. Save the stream configuration again.')

 const openTerms=termIdsOverride?.length?{data:termIdsOverride,error:null}:await supabase.from('terms').select('id')
  .eq('school_id',schoolId).eq('academic_year_id',academicYearId).eq('status','open')
 if(openTerms.error)throw openTerms.error
 const openTermIds=termIdsOverride?.length?termIdsOverride:(openTerms.data||[]).map(term=>term.id)
 const enrolments=openTermIds.length?await supabase.from('school_student_enrolments')
  .select('student_id').eq('school_id',schoolId).eq('class_id',classId)
  .eq('academic_year_id',academicYearId).eq('status','active').in('term_id',openTermIds):{data:[],error:null}
 if(enrolments.error)throw enrolments.error
 const studentIds=[...new Set((enrolments.data||[]).map(row=>row.student_id))]
 if(!studentIds.length){
  for(const old of (allStreams.data||[]).filter(row=>!configuredNames.some(name=>name.toLowerCase()===row.name.toLowerCase()))){
   const inactive=await supabase.from('streams').update({active:false}).eq('id',old.id).eq('school_id',schoolId)
   if(inactive.error)throw inactive.error
  }
  return streams.map(stream=>({stream:stream.name,count:0}))
 }

 const people=await Promise.all(Array.from({length:Math.ceil(studentIds.length/100)},(_,index)=>
  supabase.from('students').select('id,admission_no').eq('school_id',schoolId).in('id',studentIds.slice(index*100,(index+1)*100))
 ))
 const peopleError=people.find(result=>result.error)?.error
 if(peopleError)throw peopleError
 const order=new Map(people.flatMap(result=>result.data||[]).map(row=>[row.id,row.admission_no||row.id]))
 studentIds.sort((a,b)=>String(order.get(a)).localeCompare(String(order.get(b)),undefined,{numeric:true})||a.localeCompare(b))

 const buckets=streams.map(stream=>({stream,students:[] as string[]}))
 studentIds.forEach((studentId,index)=>buckets[index%streams.length].students.push(studentId))
 for(const bucket of buckets){
  for(let offset=0;offset<bucket.students.length;offset+=100){
   const batch=bucket.students.slice(offset,offset+100)
   const result=await supabase.from('school_student_enrolments')
    .update({stream_id:bucket.stream.id})
    .eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',academicYearId)
    .in('term_id',openTermIds).in('student_id',batch)
   if(result.error)throw result.error
  }
 }
 for(const old of (allStreams.data||[]).filter(row=>!configuredNames.some(name=>name.toLowerCase()===row.name.toLowerCase()))){
  const inactive=await supabase.from('streams').update({active:false}).eq('id',old.id).eq('school_id',schoolId)
  if(inactive.error)throw inactive.error
 }
 return buckets.map(bucket=>({stream:bucket.stream.name,count:bucket.students.length}))
}
