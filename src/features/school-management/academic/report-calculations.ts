export type ReportAssessment = { id:string; subject_id:string; assessment_type:string; title:string; max_score:number; status?:string; weight?:number }
export type ReportMark = { assessment_id:string; student_id:string; score:number }
export type ReportSubjectRow = {
  subject_id:string
  beginning_of_term:number|null
  midterm:number|null
  end_of_term:number|null
}
export type ExamColumnSummary = { total:number; average:number|null; entered:number; expected:number }
export type ReportMarkIndex = {
  byAssessmentStudent:Map<string,number>
  coverageByAssessment:Map<string,number>
}

export function indexReportMarks(marks:ReportMark[]):ReportMarkIndex {
  const byAssessmentStudent=new Map<string,number>()
  const coverageByAssessment=new Map<string,number>()
  for(const mark of marks) {
    byAssessmentStudent.set(mark.assessment_id+'|'+mark.student_id,Number(mark.score))
    coverageByAssessment.set(mark.assessment_id,(coverageByAssessment.get(mark.assessment_id)||0)+1)
  }
  return {byAssessmentStudent,coverageByAssessment}
}

export function examColumn(type:string,title=''):'beginning_of_term'|'midterm'|'end_of_term'|null {
  const value=(type+' '+title).toLowerCase().replaceAll('-','_').replaceAll(' ','_')
  if(value.includes('beginning_of_term')||value.includes('beginning'))return 'beginning_of_term'
  if(value.includes('midterm')||value.includes('mid_term')||value.includes('mid_term'))return 'midterm'
  if(value.includes('mock'))return 'end_of_term'
  if(value.includes('end_of_term')||value.includes('end_term'))return 'end_of_term'
  return null
}

export function canonicalReportAssessments(
  assessments:ReportAssessment[],
  marks:ReportMark[],
  markIndex:ReportMarkIndex=indexReportMarks(marks)
):ReportAssessment[] {
  const selected=new Map<string,{assessment:ReportAssessment;coverage:number}>()
  for(const assessment of assessments) {
    const column=examColumn(assessment.assessment_type,assessment.title)
    if(!column)continue
    const key=assessment.subject_id+'|'+column
    const coverage=markIndex.coverageByAssessment.get(assessment.id)||0
    const current=selected.get(key)
    if(!current||coverage>current.coverage||(coverage===current.coverage&&assessment.id.localeCompare(current.assessment.id)<0)) {
      selected.set(key,{assessment,coverage})
    }
  }
  return [...selected.values()].map(item=>item.assessment)
}

export function buildTermReportRows(
  subjectIds:string[],
  assessments:ReportAssessment[],
  marks:ReportMark[],
  studentId:string,
  markIndex:ReportMarkIndex=indexReportMarks(marks)
):ReportSubjectRow[] {
  const bySubject=new Map<string,ReportSubjectRow>()
  for(const subjectId of subjectIds) {
    const row:ReportSubjectRow={subject_id:subjectId,beginning_of_term:null,midterm:null,end_of_term:null}
    for(const assessment of assessments.filter(item=>item.subject_id===subjectId)) {
      const column=examColumn(assessment.assessment_type,assessment.title)
      if(!column)continue
      const score=markIndex.byAssessmentStudent.get(assessment.id+'|'+studentId)
      if(score!==undefined)row[column]=score
    }
    bySubject.set(subjectId,row)
  }
  return subjectIds.map(id=>bySubject.get(id)!)
}

export type DisplayReportRow = {
  subject_id?:string
  subject_name:string
  beginning_of_term:number|null
  midterm:number|null
  end_of_term:number|null
}

export function dedupeReportRows(rows:DisplayReportRow[]):DisplayReportRow[] {
  const selected=new Map<string,{row:DisplayReportRow;completeness:number}>()
  for(const row of rows) {
    const key=(row.subject_id||row.subject_name).trim().toLowerCase()
    const completeness=[row.beginning_of_term,row.midterm,row.end_of_term].filter(value=>value!==null&&Number.isFinite(value)).length
    const current=selected.get(key)
    if(!current||completeness>current.completeness)selected.set(key,{row,completeness})
  }
  return [...selected.values()].map(item=>item.row)
}

export function summarizeExamColumns(rows:ReportSubjectRow[]):Record<'beginning_of_term'|'midterm'|'end_of_term',ExamColumnSummary> {
  const keys=['beginning_of_term','midterm','end_of_term'] as const
  return Object.fromEntries(keys.map(key=>{
    const values=rows.map(row=>row[key]).filter((value):value is number=>value!==null&&Number.isFinite(value))
    const total=values.reduce((sum,value)=>sum+value,0)
    return [key,{total,average:values.length?total/values.length:null,entered:values.length,expected:rows.length}]
  })) as Record<typeof keys[number],ExamColumnSummary>
}

export function overallTermAverage(rows:ReportSubjectRow[]):number|null {
  if(!rows.length)return null
  const subjectAverages=rows.map(row=>{
    const entered=[row.beginning_of_term,row.midterm,row.end_of_term]
      .filter((value):value is number=>value!==null&&Number.isFinite(value))
    return entered.length?entered.reduce((sum,value)=>sum+value,0)/entered.length:null
  }).filter((value):value is number=>value!==null)
  if(!subjectAverages.length)return null
  return subjectAverages.reduce((sum,value)=>sum+value,0)/subjectAverages.length
}

export function rankWithinCohort(
  studentId:string,
  scores:Array<{student_id:string;average:number|null}>
):{position:number;population:number}|null {
  if(!scores.length||scores.some(item=>item.average===null||!Number.isFinite(item.average)))return null
  const current=scores.find(item=>item.student_id===studentId)
  if(!current||current.average===null)return null
  return {position:1+scores.filter(item=>(item.average as number)>current.average!).length,population:scores.length}
}

export function ordinal(position:number):string {
  const mod100=position%100
  if(mod100>=11&&mod100<=13)return position+'th'
  const suffix=position%10===1?'st':position%10===2?'nd':position%10===3?'rd':'th'
  return position+suffix
}
