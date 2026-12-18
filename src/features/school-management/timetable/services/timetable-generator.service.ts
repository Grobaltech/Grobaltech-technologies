export type GeneratorAssignment = { id:string; teacher_user_id:string; class_id:string; subject_id:string; academic_year_id:string; active:boolean }
export type GeneratorStream = { id:string; class_id:string; name:string; academic_year_id:string|null; active:boolean }
export type GeneratorExistingLesson = { id?:string; class_id:string; subject_id:string; teacher_user_id:string; stream_id?:string|null; day_of_week:number; starts_at:string; ends_at:string }
export type GeneratorSlot = { day:number; startsAt:string; endsAt:string; index:number }
export type GeneratedLesson = { assignmentId:string; classId:string; streamId:string|null; subjectId:string; teacherUserId:string; dayOfWeek:number; startsAt:string; endsAt:string; room:string; fixed?:boolean }
export type GeneratorRules = { lessonsPerSubjectPerWeek:number; maxTeacherPeriodsPerWeek:number; maxConsecutiveSubjectPeriods:number; days:number[]; fixedLessons:GeneratedLesson[] }
export type GeneratorResult = { lessons:GeneratedLesson[]; warnings:string[]; unscheduled:{classId:string;streamId:string|null;subjectId:string;teacherUserId:string;reason:string}[]; teacherLoads:{teacherUserId:string;periods:number}[] }

const minutes=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3,5))
const clock=(value:number)=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0')
const overlaps=(a:{startsAt:string;endsAt:string},b:{startsAt:string;endsAt:string})=>minutes(a.startsAt)<minutes(b.endsAt)&&minutes(a.endsAt)>minutes(b.startsAt)

export function buildTeachingSlots(start:string,end:string,periodMinutes:number,breaks:{start:string;end:string}[],days:number[]):GeneratorSlot[]{
 const slots:GeneratorSlot[]=[]
 const endMinute=minutes(end)
 for(const day of days) {
  let cursor=minutes(start),index=0
  while(cursor+periodMinutes<=endMinute){
   const slot={startsAt:clock(cursor),endsAt:clock(cursor+periodMinutes)}
   const pause=breaks.find(item=>minutes(slot.startsAt)<minutes(item.end)&&minutes(slot.endsAt)>minutes(item.start))
   if(pause){cursor=Math.max(cursor+periodMinutes,minutes(pause.end));continue}
   slots.push({day, ...slot,index:index++})
   cursor+=periodMinutes
  }
 }
 return slots
}

export function generateTeachingTimetable(input:{
 assignments:GeneratorAssignment[]; streams:GeneratorStream[]; existing:GeneratorExistingLesson[];
 slots:GeneratorSlot[]; rules:GeneratorRules; periodMinutes:number
}):GeneratorResult {
 const {assignments,streams,existing,slots,rules,periodMinutes}=input
 const lessons:GeneratedLesson[]=[]
 const warnings:string[]=[]
 const unscheduled:GeneratorResult['unscheduled']=[]
 const cohorts=assignments.flatMap(a=>{
  const yearStreams=streams.filter(s=>s.class_id===a.class_id&&s.active!==false&&(!s.academic_year_id||s.academic_year_id===a.academic_year_id))
  return (yearStreams.length?yearStreams:[null]).map(stream=>({assignment:a,streamId:stream?.id||null}))
 })
 const fixed=[...rules.fixedLessons]
 const all:GeneratedLesson[]=existing.map(x=>({assignmentId:'',classId:x.class_id,streamId:x.stream_id||null,subjectId:x.subject_id,teacherUserId:x.teacher_user_id,dayOfWeek:x.day_of_week,startsAt:x.starts_at,endsAt:x.ends_at,room:''}))
 const teacherWeek=new Map<string,number>(),teacherDay=new Map<string,number>(),cohortDay=new Map<string,number>(),subjectDay=new Map<string,number>()
 const cohortKey=(classId:string,streamId:string|null)=>classId+':'+(streamId||'__all__')
 const key=(...parts:(string|number|null)[])=>parts.map(x=>x??'').join(':')
 const blockers=()=>[...all,...lessons]
 const blocked=(candidate:GeneratedLesson)=>{
  const slot={startsAt:candidate.startsAt,endsAt:candidate.endsAt}
  return blockers().some(row=>row.dayOfWeek===candidate.dayOfWeek&&overlaps(slot,{startsAt:row.startsAt,endsAt:row.endsAt})&&(
   row.teacherUserId===candidate.teacherUserId ||
   (row.classId===candidate.classId&&(!row.streamId||!candidate.streamId||row.streamId===candidate.streamId))
  ))
 }
 for(const item of all){
  const units=Math.max(1,Math.round((minutes(item.endsAt)-minutes(item.startsAt))/periodMinutes))
  teacherWeek.set(item.teacherUserId,(teacherWeek.get(item.teacherUserId)||0)+units)
  teacherDay.set(key(item.teacherUserId,item.dayOfWeek),(teacherDay.get(key(item.teacherUserId,item.dayOfWeek))||0)+units)
  cohortDay.set(key(cohortKey(item.classId,item.streamId),item.dayOfWeek),(cohortDay.get(key(cohortKey(item.classId,item.streamId),item.dayOfWeek))||0)+units)
  subjectDay.set(key(cohortKey(item.classId,item.streamId),item.subjectId,item.dayOfWeek),(subjectDay.get(key(cohortKey(item.classId,item.streamId),item.subjectId,item.dayOfWeek))||0)+units)
 }
 const fixedSorted=[...fixed].sort((a,b)=>a.dayOfWeek-b.dayOfWeek||a.startsAt.localeCompare(b.startsAt))
 for(const item of fixedSorted){
  const units=Math.max(1,Math.round((minutes(item.endsAt)-minutes(item.startsAt))/periodMinutes))
  if(units>rules.maxConsecutiveSubjectPeriods){warnings.push('A DOS-reserved lesson exceeds the configured maximum of '+rules.maxConsecutiveSubjectPeriods+' consecutive periods.');continue}
  if(blocked(item)){warnings.push('A DOS-reserved lesson conflicts with another class or teacher booking and was not added.');continue}
  lessons.push(item)
  teacherWeek.set(item.teacherUserId,(teacherWeek.get(item.teacherUserId)||0)+units)
  teacherDay.set(key(item.teacherUserId,item.dayOfWeek),(teacherDay.get(key(item.teacherUserId,item.dayOfWeek))||0)+units)
  cohortDay.set(key(cohortKey(item.classId,item.streamId),item.dayOfWeek),(cohortDay.get(key(cohortKey(item.classId,item.streamId),item.dayOfWeek))||0)+units)
  subjectDay.set(key(cohortKey(item.classId,item.streamId),item.subjectId,item.dayOfWeek),(subjectDay.get(key(cohortKey(item.classId,item.streamId),item.subjectId,item.dayOfWeek))||0)+units)
 }
 const ordered=[...cohorts].sort((a,b)=>{
  const ac=cohorts.filter(x=>x.assignment.teacher_user_id===a.assignment.teacher_user_id).length
  const bc=cohorts.filter(x=>x.assignment.teacher_user_id===b.assignment.teacher_user_id).length
  return bc-ac||a.assignment.class_id.localeCompare(b.assignment.class_id)
 })
 const targets=new Map<string,number>()
 for(const item of ordered){
  const a=item.assignment
  const id=key(a.id,item.streamId)
  targets.set(id,rules.lessonsPerSubjectPerWeek)
 }
 for(const item of ordered){
  const a=item.assignment,cohort=cohortKey(a.class_id,item.streamId),id=key(a.id,item.streamId)
  const existingSubjectCount=blockers().filter(x=>x.classId===a.class_id&&x.subjectId===a.subject_id&&(!x.streamId||!item.streamId||x.streamId===item.streamId)).reduce((sum,x)=>sum+Math.max(1,Math.round((minutes(x.endsAt)-minutes(x.startsAt))/periodMinutes)),0)
  let remaining=Math.max(0,(targets.get(id)||0)-existingSubjectCount)
  const options=[...slots].sort((x,y)=>{
   const xT=teacherDay.get(key(a.teacher_user_id,x.day))||0,yT=teacherDay.get(key(a.teacher_user_id,y.day))||0
   const xC=cohortDay.get(key(cohort,x.day))||0,yC=cohortDay.get(key(cohort,y.day))||0
   const xS=subjectDay.get(key(cohort,a.subject_id,x.day))||0,yS=subjectDay.get(key(cohort,a.subject_id,y.day))||0
   return xT-yT||xC-yC||xS-yS||x.day-y.day||x.index-y.index
  })
  while(remaining>0){
   let placed=false
   for(const slot of options){
    const units=1
    const teacherLoad=teacherWeek.get(a.teacher_user_id)||0
    if(teacherLoad+units>rules.maxTeacherPeriodsPerWeek)continue
    const candidate:GeneratedLesson={assignmentId:a.id,classId:a.class_id,streamId:item.streamId,subjectId:a.subject_id,teacherUserId:a.teacher_user_id,dayOfWeek:slot.day,startsAt:slot.startsAt,endsAt:slot.endsAt,room:''}
    if(blocked(candidate))continue
    const daySubject=subjectDay.get(key(cohort,a.subject_id,slot.day))||0
    // Avoid a third consecutive period of the same subject, including adjacency.
    const sameDay=[...blockers(),candidate].filter(x=>x.classId===a.class_id&&x.subjectId===a.subject_id&&x.dayOfWeek===slot.day&&(!x.streamId||!item.streamId||x.streamId===item.streamId))
    const orderedTimes=sameDay.map(x=>({start:minutes(x.startsAt),end:minutes(x.endsAt)})).sort((x,y)=>x.start-y.start)
    let run=0,previousEnd=-1,tooLong=false
    for(const range of orderedTimes){run=range.start===previousEnd?run+Math.round((range.end-range.start)/periodMinutes):Math.round((range.end-range.start)/periodMinutes);if(run>rules.maxConsecutiveSubjectPeriods)tooLong=true;previousEnd=range.end}
    if(tooLong)continue
    lessons.push(candidate);remaining--;placed=true
    teacherWeek.set(a.teacher_user_id,teacherLoad+units)
    teacherDay.set(key(a.teacher_user_id,slot.day),(teacherDay.get(key(a.teacher_user_id,slot.day))||0)+units)
    cohortDay.set(key(cohort,slot.day),(cohortDay.get(key(cohort,slot.day))||0)+units)
    subjectDay.set(key(cohort,a.subject_id,slot.day),daySubject+units)
    break
   }
   if(!placed){unscheduled.push({classId:a.class_id,streamId:item.streamId,subjectId:a.subject_id,teacherUserId:a.teacher_user_id,reason:'No conflict-free period remains within the configured teacher workload and subject limits.'});break}
  }
 }
 const teacherIds=[...new Set(assignments.map(x=>x.teacher_user_id))]
 const teacherLoads=teacherIds.map(teacherUserId=>({teacherUserId,periods:teacherWeek.get(teacherUserId)||0}))
 if(unscheduled.length)warnings.push(unscheduled.length+' subject/stream allocations could not be fully scheduled. Review teacher capacity and available periods.')
 const loads=teacherLoads.map(x=>x.periods),spread=loads.length?Math.max(...loads)-Math.min(...loads):0
 if(spread>4)warnings.push('Teacher workloads differ by '+spread+' periods. Review reserved lessons, assignment counts and the maximum weekly load.')
 return {lessons, warnings, unscheduled, teacherLoads}
}
