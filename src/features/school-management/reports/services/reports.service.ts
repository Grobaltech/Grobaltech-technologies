import {supabase} from '../../../../lib/supabase'

const REPORT_PAGE_SIZE=500
async function reportPaged(build:(from:number,to:number)=>any){
 const rows:any[]=[]
 for(let offset=0;;offset+=REPORT_PAGE_SIZE){
  const {data,error}=await build(offset,offset+REPORT_PAGE_SIZE-1)
  if(error)throw error
  rows.push(...(data||[]))
  if((data||[]).length<REPORT_PAGE_SIZE)break
 }
 return {data:rows,error:null}
}

export type ReportYear={id:string;name:string;starts_on:string;ends_on:string}
export type ReportTerm={id:string;academic_year_id:string;number:number;starts_on:string;ends_on:string;status:string}
export type ReportClass={id:string;name:string;level_code:string}
export type LearnerResult={student_id:string;admission_no:string;learner_name:string;class_id:string;class_name:string;average:number;assessments:number;attendance_rate:number;present:number;absent:number}
export type ClassPerformance={class_id:string;class_name:string;learners:number;average:number;pass_rate:number}
export type ArchivedReportCard={id:string;student_id:string;class_id:string;report_number:string;status:string;overall_percentage:number|null;overall_grade:string|null;published_at:string|null;learner_name:string;admission_no:string;class_name:string;results_snapshot:any[];attendance_snapshot:any[]}
export type SchoolReportsData={
 years:ReportYear[];terms:ReportTerm[];classes:ReportClass[];
 enrolment:{total:number;boarders:number;day:number;byClass:{name:string;count:number}[]};
 attendance:{total:number;present:number;absent:number;late:number;rate:number;byClass:{name:string;rate:number;total:number}[]};
 academic:{assessments:number;marked:number;average:number;passRate:number;byClass:ClassPerformance[];learners:LearnerResult[]};
 reportCards:ArchivedReportCard[];
 finance:{assessed:number;collected:number;outstanding:number;expenses:number;currency:string;payments:number;expenseCount:number};
 staffing:{active:number;byRole:{role:string;count:number}[]};
 inventory:{items:number;assets:number;stockValue:number;assetValue:number;movements:number};
}

export async function loadSchoolReportSetup(schoolId:string){
 const [years,terms,classes]=await Promise.all([
  supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false}),
  supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on,status').eq('school_id',schoolId).order('number'),
  supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('name')
 ])
 for(const r of [years,terms,classes])if(r.error)throw r.error
 return {years:(years.data||[]) as ReportYear[],terms:(terms.data||[]) as ReportTerm[],classes:(classes.data||[]) as ReportClass[]}
}

export async function loadSchoolReports(schoolId:string,yearId:string,termId:string,classId:string,canViewFinance:boolean):Promise<SchoolReportsData>{
 const setup=await loadSchoolReportSetup(schoolId)
 const term=setup.terms.find(t=>t.id===termId)
 const fromDate=term?.starts_on||setup.years.find(y=>y.id===yearId)?.starts_on||'1900-01-01'
 const toDate=term?.ends_on||setup.years.find(y=>y.id===yearId)?.ends_on||'2999-12-31'
 const [enrolments,students,assessments,reportCards,attendance,feeAssessments,payments,expenses,staff,items,assets,movements]=await Promise.all([
  reportPaged((from,to)=>supabase.from('school_student_enrolments').select('student_id,class_id,academic_year_id,term_id,status').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('status','active').eq('term_id',termId).order('id').range(from,to)),
  reportPaged((from,to)=>supabase.from('students').select('id,person_id,admission_no,boarding').eq('school_id',schoolId).order('id').range(from,to)),
  reportPaged((from,to)=>supabase.from('school_assessments').select('id,class_id,subject_id,title,max_score,weight,status').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).order('id').range(from,to)),
  reportPaged((from,to)=>supabase.from('school_term_reports').select('id,student_id,class_id,report_number,status,overall_percentage,overall_grade,published_at,learner_snapshot,results_snapshot,attendance_snapshot').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).order('created_at',{ascending:false}).range(from,to)),
  reportPaged((from,to)=>supabase.from('student_attendance_records').select('student_id,attendance_date,status').eq('school_id',schoolId).gte('attendance_date',fromDate).lte('attendance_date',toDate).order('id').range(from,to)),
  canViewFinance?reportPaged((from,to)=>supabase.from('school_fee_assessments').select('id,student_id,amount,currency_code,status').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).order('id').range(from,to)):Promise.resolve({data:[],error:null} as any),
  canViewFinance?reportPaged((from,to)=>supabase.from('school_fee_payments').select('assessment_id,amount,currency_code,paid_on').eq('school_id',schoolId).gte('paid_on',fromDate).lte('paid_on',toDate).order('id').range(from,to)):Promise.resolve({data:[],error:null} as any),
  canViewFinance?reportPaged((from,to)=>supabase.from('school_expenses').select('amount,currency_code,expense_date').eq('school_id',schoolId).gte('expense_date',fromDate).lte('expense_date',toDate).order('id').range(from,to)):Promise.resolve({data:[],error:null} as any),
  supabase.from('school_staff_appointments').select('job_title,status').eq('school_id',schoolId),
  supabase.from('school_inventory_items').select('id').eq('school_id',schoolId).eq('active',true),
  supabase.from('school_inventory_assets').select('id,current_value,status').eq('school_id',schoolId),
  reportPaged((from,to)=>supabase.from('school_inventory_movements').select('id,quantity,unit_cost,movement_type,movement_date').eq('school_id',schoolId).gte('movement_date',fromDate).lte('movement_date',toDate).order('id').range(from,to))
 ])
 for(const r of [enrolments,students,assessments,reportCards,attendance,feeAssessments,payments,expenses,staff,items,assets,movements])if(r.error)throw r.error
 const enrollmentRows=(enrolments.data||[]).filter(x=>!classId||x.class_id===classId)
 const studentRows=students.data||[]
 const studentMap=new Map(studentRows.map(x=>[x.id,x]))
 const personIds=[...new Set(enrollmentRows.map(x=>studentMap.get(x.student_id)?.person_id).filter(Boolean) as string[])]
 const personBatches=Array.from({length:Math.ceil(personIds.length/100)},(_,i)=>personIds.slice(i*100,(i+1)*100))
 const peopleBatches=await Promise.all(personBatches.map(ids=>supabase.from('persons').select('id,first_name,last_name,other_names').eq('school_id',schoolId).in('id',ids)))
 const peopleError=peopleBatches.find(result=>result.error)?.error
 if(peopleError)throw peopleError
 const assessmentIds=(assessments.data||[]).map(x=>x.id)
 const assessmentBatches=Array.from({length:Math.ceil(assessmentIds.length/50)},(_,i)=>assessmentIds.slice(i*50,(i+1)*50))
 const markBatches=await Promise.all(assessmentBatches.map(ids=>reportPaged((from,to)=>supabase.from('school_assessment_marks').select('assessment_id,student_id,score').eq('school_id',schoolId).in('assessment_id',ids).order('id').range(from,to))))
 const peopleResult={data:peopleBatches.flatMap(result=>result.data||[]),error:null}
 const marksResult={data:markBatches.flatMap(result=>result.data||[]),error:null}
 if(peopleResult.error)throw peopleResult.error
 if(marksResult.error)throw marksResult.error
 const personMap=new Map<string,any>((peopleResult.data||[]).map((p:any)=>[p.id,p]))
 const classMap=new Map(setup.classes.map(c=>[c.id,c.name]))
 const archivedReportCards:ArchivedReportCard[]=(reportCards.data||[]).filter((row:any)=>!classId||row.class_id===classId).map((row:any)=>{const snapshot=row.learner_snapshot||{};return {id:row.id,student_id:row.student_id,class_id:row.class_id,report_number:row.report_number||'',status:row.status||'unknown',overall_percentage:row.overall_percentage===null?null:Number(row.overall_percentage),overall_grade:row.overall_grade||null,published_at:row.published_at||null,learner_name:snapshot.name||'Learner',admission_no:snapshot.admission_no||'',class_name:classMap.get(row.class_id)||'Class',results_snapshot:Array.isArray(row.results_snapshot)?row.results_snapshot:[],attendance_snapshot:Array.isArray(row.attendance_snapshot)?row.attendance_snapshot:[]}})
 const assessmentsRows=(assessments.data||[]).filter(a=>!classId||a.class_id===classId)
 const assessmentMap=new Map(assessmentsRows.map(a=>[a.id,a]))
 const markRows=(marksResult.data||[]).filter((m:any)=>assessmentMap.has(m.assessment_id))
 const marksByStudent=new Map<string,{weighted:number;weight:number;count:number}>()
 for(const m of markRows){const a=assessmentMap.get(m.assessment_id)!;const weight=Number(a.weight)||1;const pct=Number(a.max_score)>0?Number(m.score)/Number(a.max_score)*100:0;const old=marksByStudent.get(m.student_id)||{weighted:0,weight:0,count:0};old.weighted+=pct*weight;old.weight+=weight;old.count++;marksByStudent.set(m.student_id,old)}
 const attendByStudent=new Map<string,{total:number;present:number;absent:number}>()
 for(const a of attendance.data||[]){const old=attendByStudent.get(a.student_id)||{total:0,present:0,absent:0};old.total++;if(a.status==='present'||a.status==='late')old.present++;if(a.status==='absent')old.absent++;attendByStudent.set(a.student_id,old)}
 const learnerResults:LearnerResult[]=enrollmentRows.map(e=>{const st=studentMap.get(e.student_id);const person=st?personMap.get(st.person_id):null;const result=marksByStudent.get(e.student_id);const att=attendByStudent.get(e.student_id)||{total:0,present:0,absent:0};return {student_id:e.student_id,admission_no:st?.admission_no||'',learner_name:person?[person.first_name,person.other_names,person.last_name].filter(Boolean).join(' '):'Learner',class_id:e.class_id,class_name:classMap.get(e.class_id)||'Class',average:result?.weight?result.weighted/result.weight:0,assessments:result?.count||0,attendance_rate:att.total?att.present/att.total*100:0,present:att.present,absent:att.absent}})
 const filteredAttendance=(attendance.data||[]).filter(a=>!classId||enrollmentRows.some(e=>e.student_id===a.student_id))
 const totalAttendance=filteredAttendance.length,present=filteredAttendance.filter(a=>a.status==='present'||a.status==='late').length,absent=filteredAttendance.filter(a=>a.status==='absent').length,late=filteredAttendance.filter(a=>a.status==='late').length
 const byClass=setup.classes.filter(c=>!classId||c.id===classId).map(c=>{const rows=learnerResults.filter(l=>l.class_id===c.id);const withMarks=rows.filter(l=>l.assessments>0);return {class_id:c.id,class_name:c.name,learners:rows.length,average:withMarks.length?withMarks.reduce((s,l)=>s+l.average,0)/withMarks.length:0,pass_rate:withMarks.length?withMarks.filter(l=>l.average>=50).length/withMarks.length*100:0}})
 const feeRows=feeAssessments.data||[]
 const allowedAssessmentIds=new Set(feeRows.filter(f=>!classId||enrollmentRows.some(e=>e.student_id===f.student_id)).map(f=>f.id))
 const paymentRows=(payments.data||[]).filter(p=>allowedAssessmentIds.has(p.assessment_id))
 const assessed=feeRows.filter(f=>!classId||enrollmentRows.some(e=>e.student_id===f.student_id)).reduce((s,x)=>s+Number(x.amount),0)
 const collected=paymentRows.reduce((s,x)=>s+Number(x.amount),0)
 const expenseRows=expenses.data||[]
 const activeStaff=(staff.data||[]).filter(x=>x.status==='active')
 const byRole=Object.entries(activeStaff.reduce((acc:any,x)=>{const role=x.job_title||'Other';acc[role]=(acc[role]||0)+1;return acc},{})).map(([role,count])=>({role,count:Number(count)})).sort((a,b)=>b.count-a.count)
 const assetRows=assets.data||[]
 const stockMovements=movements.data||[]
 const stockValue=stockMovements.filter(x=>x.movement_type==='receipt').reduce((s,x)=>s+Number(x.quantity)*Number(x.unit_cost||0),0)
 const currency=(feeRows[0]?.currency_code||paymentRows[0]?.currency_code||'UGX')
 return {
  ...setup,
  enrolment:{total:enrollmentRows.length,boarders:enrollmentRows.filter(e=>studentMap.get(e.student_id)?.boarding).length,day:enrollmentRows.filter(e=>!studentMap.get(e.student_id)?.boarding).length,byClass:byClass.map(c=>({name:c.class_name,count:c.learners}))},
  attendance:{total:totalAttendance,present,absent,late,rate:totalAttendance?present/totalAttendance*100:0,byClass:byClass.map(c=>{const ids=new Set(enrollmentRows.filter(e=>e.class_id===c.class_id).map(e=>e.student_id));const rows=filteredAttendance.filter(a=>ids.has(a.student_id));const attended=rows.filter(a=>a.status==='present'||a.status==='late').length;return {name:c.class_name,rate:rows.length?attended/rows.length*100:0,total:rows.length}})},
  reportCards:archivedReportCards,
  academic:{assessments:assessmentsRows.length,marked:markRows.length,average:learnerResults.filter(l=>l.assessments).length?learnerResults.filter(l=>l.assessments).reduce((s,l)=>s+l.average,0)/learnerResults.filter(l=>l.assessments).length:0,passRate:learnerResults.filter(l=>l.assessments).length?learnerResults.filter(l=>l.assessments&&l.average>=50).length/learnerResults.filter(l=>l.assessments).length*100:0,byClass,learners:learnerResults.sort((a,b)=>a.class_name.localeCompare(b.class_name)||a.learner_name.localeCompare(b.learner_name))},
  finance:{assessed,collected,outstanding:Math.max(0,assessed-collected),expenses:expenseRows.reduce((s,x)=>s+Number(x.amount),0),currency,payments:paymentRows.length,expenseCount:expenseRows.length},
  staffing:{active:activeStaff.length,byRole},
  inventory:{items:(items.data||[]).length,assets:assetRows.length,stockValue,assetValue:assetRows.reduce((s,x)=>s+Number(x.current_value||0),0),movements:stockMovements.length}
 }
}
