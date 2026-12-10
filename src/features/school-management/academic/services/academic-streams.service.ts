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

 const existing=await supabase.from('streams').select('id,name,active')
  .eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',academicYearId)
 if(existing.error)throw existing.error
 const existingByName=new Map((existing.data||[]).map(row=>[row.name.toLowerCase(),row]))
 for(const name of clean){
  const found=existingByName.get(name.toLowerCase())
  if(found){
   if(!found.active){
    const result=await supabase.from('streams').update({active:true}).eq('id',found.id).eq('school_id',schoolId)
    if(result.error)throw result.error
   }
  }else{
   const result=await supabase.from('streams').insert({school_id:schoolId,class_id:classId,academic_year_id:academicYearId,name,active:true})
   if(result.error)throw result.error
  }
 }
 const obsolete=(existing.data||[]).filter(row=>row.active&&!clean.some(name=>name.toLowerCase()===row.name.toLowerCase()))
 for(const row of obsolete){
  const used=await supabase.from('school_student_enrolments').select('id',{count:'exact',head:true})
   .eq('school_id',schoolId).eq('stream_id',row.id)
  if(used.error)throw used.error
  if((used.count||0)===0){
   const result=await supabase.from('streams').update({active:false}).eq('id',row.id).eq('school_id',schoolId)
   if(result.error)throw result.error
  }
 }
 return clean
}

export async function autoAllocateClassStreams(schoolId:string,classId:string,academicYearId:string){
 const streamResult=await supabase.from('streams').select('id,name')
  .eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',academicYearId).eq('active',true).order('name')
 if(streamResult.error)throw streamResult.error
 const streams=streamResult.data||[]
 if(!streams.length)throw new Error('Configure this class’s streams before automatic allocation.')

 const enrolments=await supabase.from('school_student_enrolments')
  .select('student_id').eq('school_id',schoolId).eq('class_id',classId)
  .eq('academic_year_id',academicYearId).eq('status','active')
 if(enrolments.error)throw enrolments.error
 const studentIds=[...new Set((enrolments.data||[]).map(row=>row.student_id))]
 if(!studentIds.length)throw new Error('There are no active learners enrolled in this class and academic year.')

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
    .in('student_id',batch)
   if(result.error)throw result.error
  }
 }
 return buckets.map(bucket=>({stream:bucket.stream.name,count:bucket.students.length}))
}
