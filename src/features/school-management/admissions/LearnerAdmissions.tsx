import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2, FilePlus2, Loader2, Search, ShieldCheck } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useNavigate, useParams } from 'react-router-dom'
import LocationPicker, { type UgandaLocationValue } from '../../../components/LocationPicker'

type Props = { schoolId?: string; schoolSlug?: string; loginPath?: string; role?: string; primaryColor?: string; mode?: 'staff'|'apply'|'tracking' }
type Application = { id:string; school_id:string; application_reference:string; capture_source:string; applicant_type:string; applicant_location?:any; learner_location?:any; learner_first_name:string; learner_last_name:string; learner_other_names:string|null; learner_phone:string|null; learner_email:string|null; learner_date_of_birth:string|null; learner_sex:string|null; requested_class_id:string|null; requested_academic_year_id:string|null; boarding:boolean; guardian_details:any[]; status:string; decision_note:string|null; application_note:string|null; submitted_at:string; student_id:string|null }
type Option = {id:string;name:string}
type UceResult = {subject:string;grade:string}
type ALevelGuidance = {available_combinations?:Array<{code:string;name:string;subjects?:Array<{code?:string;name?:string}>}>;recommendations?:Array<{code:string;name:string;reason:string;strengths?:string[];considerations?:string[]}>;manual_assessment?:Array<{combination:string;assessment:string}>;summary?:string}
const statuses:Record<string,string>={submitted:'Submitted',under_review:'Under review',assessment:'Assessment / interview',offered:'Admission offered',waitlisted:'Waitlisted',rejected:'Not admitted',accepted:'Offer accepted',enrolled:'Enrolled',withdrawn:'Withdrawn'}
const field='w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400'
const button='inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50'
const emptyLearner={first_name:'',last_name:'',other_names:'',date_of_birth:'',sex:'',phone:'',email:''}
const emptyLocation:UgandaLocationValue={country:'Uganda',district:'',county:'',sub_county:'',parish:'',village:'',address_line:''}
const emptyGuardian={first_name:'',last_name:'',other_names:'',relationship:'Parent',phone:'',email:'',pays_fees:true,primary_sms:true}
const emptyUce:UceResult[]=[{subject:'',grade:''}]

export default function LearnerAdmissions({schoolId:schoolIdProp,schoolSlug,loginPath,role='',primaryColor='#2563eb',mode='staff'}:Props){
 const navigate=useNavigate()
 const routeParams=useParams<{slug:string}>()
 const resolvedSchoolSlug=schoolSlug||routeParams.slug
 const [schoolId,setSchoolId]=useState(schoolIdProp||'')
 useEffect(()=>{if(schoolIdProp)setSchoolId(schoolIdProp)},[schoolIdProp])
 const [schoolName,setSchoolName]=useState('')
 const [applications,setApplications]=useState<Application[]>([])
 const [classes,setClasses]=useState<Option[]>([])
 const [years,setYears]=useState<Option[]>([])
 const [terms,setTerms]=useState<Array<Option & {academic_year_id:string;number:number}>>([])
 const [streams,setStreams]=useState<Array<Option & {class_id:string}>>([])
 const [learner,setLearner]=useState(emptyLearner)
 const [guardian,setGuardian]=useState(emptyGuardian)
 const [applicantLocation,setApplicantLocation]=useState(emptyLocation)
 const [learnerLocation,setLearnerLocation]=useState(emptyLocation)
 const [applicantType,setApplicantType]=useState<'parent'|'guardian'|'student'>('parent')
 const [classId,setClassId]=useState('')
 const [yearId,setYearId]=useState('')
 const [termId,setTermId]=useState('')
 const [streamId,setStreamId]=useState('')
 const [note,setNote]=useState('')
 const [boarding,setBoarding]=useState(false)
 const [uceResults,setUceResults]=useState<UceResult[]>(emptyUce)
 const [manualPreferences,setManualPreferences]=useState(['','',''])
 const [aiGuidance,setAiGuidance]=useState<ALevelGuidance|null>(null)
 const [aiRaw,setAiRaw]=useState('')
 const [aiLoading,setAiLoading]=useState(false)
 const [selected,setSelected]=useState<Application|null>(null)
 const [search,setSearch]=useState('')
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [preview,setPreview]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const staffRoles=['school_director','owner','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies','bursar','assistant_bursar','secretary','assistant_secretary','registrar','class_teacher','subject_teacher','general_teacher','teacher']
 const canCapture=staffRoles.includes(role)
 const canConfirm=['headteacher','director_of_studies'].includes(role)

 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   let activeSchoolId=schoolId
   if(!activeSchoolId&&resolvedSchoolSlug){
    const {data,error}=await supabase.from('schools').select('id,name,status').eq('slug',resolvedSchoolSlug).maybeSingle()
    if(error)throw error
    if(!data||data.status!=='active')throw new Error('This school is not currently accepting admission applications.')
    activeSchoolId=data.id;setSchoolId(data.id);setSchoolName(data.name)
   }
   const {data:auth}=await supabase.auth.getUser()
   if(String(mode)==='apply'&&!auth.user){navigate(loginPath||(resolvedSchoolSlug?'/school/'+resolvedSchoolSlug+'/login':'/schools/login'),{replace:true});return}
   if(String(mode)==='tracking'){
    if(!auth.user){setApplications([]);setError('Sign in to view your admission applications.');return}
    const {error:linkError}=await supabase.rpc('link_school_admission_applications')
    if(linkError)throw linkError
    const {data,error}=await supabase.from('school_admission_applications').select('*').eq('applicant_user_id',auth.user.id).order('submitted_at',{ascending:false})
    if(error)throw error
    setApplications((data||[]) as Application[]);return
   }
   if(!activeSchoolId){setApplications([]);return}
   const [school,appRows,classRows,yearRows,termRows,streamRows]=await Promise.all([
    supabase.from('schools').select('name').eq('id',activeSchoolId).maybeSingle(),
    supabase.from('school_admission_applications').select('*').eq('school_id',activeSchoolId).order('submitted_at',{ascending:false}),
    supabase.from('classes').select('id,name').eq('school_id',activeSchoolId).order('name'),
    supabase.from('academic_years').select('id,name').eq('school_id',activeSchoolId).order('starts_on',{ascending:false}),
    supabase.from('terms').select('id,academic_year_id,number').eq('school_id',activeSchoolId).order('number'),
    supabase.from('streams').select('id,name,class_id').eq('school_id',activeSchoolId).order('name')
   ])
   const failure=[school,appRows,classRows,yearRows,termRows,streamRows].find(x=>x.error)?.error
   if(failure)throw failure
   setSchoolName(school.data?.name||'School')
   setApplications((appRows.data||[]) as Application[])
   setClasses((classRows.data||[]) as Option[])
   setYears((yearRows.data||[]) as Option[])
   setTerms((termRows.data||[]) as Array<Option & {academic_year_id:string;number:number}>)
   setStreams((streamRows.data||[]) as Array<Option & {class_id:string}>)
  }catch(e){setError(e instanceof Error?e.message:'Unable to load admission records.')}
  finally{setLoading(false)}
 },[schoolId,resolvedSchoolSlug,mode,navigate,loginPath])
 useEffect(()=>{void load()},[load])

 const filtered=useMemo(()=>{const q=search.trim().toLowerCase();return applications.filter(a=>!q||[a.application_reference,a.learner_first_name,a.learner_last_name,a.learner_other_names].some(v=>v?.toLowerCase().includes(q)))},[applications,search])
 const visibleTerms=terms.filter(t=>t.academic_year_id===yearId)
 const visibleStreams=streams.filter(s=>s.class_id===classId)
 const isALevelApplication=/\bS5\b|senior\s*five/i.test(classes.find(x=>x.id===classId)?.name||'')

 async function reviewForm(event:FormEvent){event.preventDefault();setError('');setNotice('');setAiGuidance(null);setAiRaw('');if(isALevelApplication){const valid=uceResults.filter(x=>x.subject.trim()&&x.grade.trim());if(!valid.length){setError('Enter the Senior Four subjects and grades before requesting A-Level guidance.');return}setAiLoading(true);try{const message='Prepare the A-Level admission preview as valid JSON only, with keys available_combinations, recommendations, manual_assessment, summary. List every active combination supplied in the school context under available_combinations, including its code, name and subjects. Recommend exactly three distinct combinations selected ONLY from that list under recommendations. For each recommendation include code, name, reason, strengths and considerations. Assess these learner-entered manual preferences against the same school list and UCE grades; do not invent or silently replace them. If there are fewer than three available combinations, return only those that exist and explain the limitation. Never invent combinations or eligibility thresholds. Explain that this is advisory and school officials make the final decision. Senior Four UCE results: '+JSON.stringify(uceResults.filter(x=>x.subject.trim()&&x.grade.trim()))+'. Student manual preferences: '+JSON.stringify(manualPreferences.filter(Boolean))+'. Return concise, practical guidance.';const {data,error:invokeError}=await supabase.functions.invoke('school-ai-assistant',{body:{school_id:schoolId,capability:'a-level-combination-assistant',message,history:[]}});if(invokeError)throw new Error(invokeError.message||'Unable to generate A-Level guidance.');if(data?.error)throw new Error(data.error);const reply=String(data?.reply||'');setAiRaw(reply);try{const clean=reply.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');setAiGuidance(JSON.parse(clean))}catch{setAiGuidance(null)}}catch(e){setError(e instanceof Error?e.message:'Unable to generate A-Level guidance.');return}finally{setAiLoading(false)}}setPreview(true)}
 async function submit(){
  setSaving(true);setError('');setNotice('')
  try{
   const learnerPayload={first_name:learner.first_name,last_name:learner.last_name,other_names:learner.other_names,date_of_birth:learner.date_of_birth,sex:learner.sex,phone:learner.phone,email:learner.email,applicant_location:applicantLocation,learner_location:learnerLocation,academic_profile:isALevelApplication?{level:'A-Level',previous_level:'Senior Four',uce_results:uceResults.filter(x=>x.subject.trim()&&x.grade.trim()),ai_guidance:aiGuidance,manual_preferences:manualPreferences.filter(Boolean)}:{}}
   const guardians=guardian.first_name.trim()&&guardian.last_name.trim()?[guardian]:[]
   const result=mode==='apply'
    ?await supabase.rpc('submit_school_admission_application_with_location',{p_school_id:schoolId,p_applicant_type:applicantType,p_learner:learnerPayload,p_guardians:guardians,p_requested_class_id:classId||null,p_requested_academic_year_id:yearId||null,p_boarding:boarding,p_note:note||null})
    :await supabase.rpc('capture_school_admission_application_with_location',{p_school_id:schoolId,p_applicant_type:applicantType,p_learner:learnerPayload,p_guardians:guardians,p_requested_class_id:classId||null,p_requested_academic_year_id:yearId||null,p_boarding:boarding,p_note:note||null})
   if(result.error)throw result.error
   const data=result.data
   setLearner(emptyLearner);setGuardian(emptyGuardian);setApplicantLocation(emptyLocation);setLearnerLocation(emptyLocation);setUceResults(emptyUce);setManualPreferences(['','','']);setAiGuidance(null);setAiRaw('');setNote('');setPreview(false);setNotice('Application received. Reference: '+String(data||'submitted'))
   if(mode==='staff')await load()
  }catch(e){setError(e instanceof Error?e.message:'Unable to submit this application.')}
  finally{setSaving(false)}
 }
 async function updateStatus(app:Application,status:string){
  setSaving(true);setError('');setNotice('')
  try{const {error}=await supabase.rpc('update_school_admission_status',{p_application_id:app.id,p_status:status,p_note:note||null});if(error)throw error;setNotice('Application updated: '+(statuses[status]||status));setSelected(null);setNote('');await load()}
  catch(e){setError(e instanceof Error?e.message:'Unable to update application.')}finally{setSaving(false)}
 }
 async function confirmEnrolment(app:Application){
  if(!classId||!yearId||!termId){setError('Choose the class, academic year and term before confirming enrolment.');return}
  setSaving(true);setError('');setNotice('')
  try{const {data,error}=await supabase.rpc('confirm_school_admission_enrolment',{p_application_id:app.id,p_class_id:classId,p_academic_year_id:yearId,p_term_id:termId,p_stream_id:streamId||null});if(error)throw error;setNotice('Enrolment confirmed. Learner registered successfully ('+String(data)+').');setSelected(null);await load()}
  catch(e){setError(e instanceof Error?e.message:'Unable to confirm enrolment.')}finally{setSaving(false)}
 }

 if(loading)return <div className="grid min-h-48 place-items-center text-sm text-slate-500"><Loader2 className="animate-spin" size={22}/> Loading admissions…</div>
 return <div className="space-y-5">
  {error&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
  {notice&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
  {mode!=='tracking'&&<header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest" style={{color:primaryColor}}>Learner admissions</p><h2 className="mt-1 text-xl font-black text-slate-900">{mode==='apply'?'Apply for admission':'Admission register'}</h2><p className="mt-1 text-sm text-slate-500">{schoolName} · Online and school-based applications in one register</p></div>{mode==='staff'&&<span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{applications.length} applications</span>}</header>}
  {mode==='apply'&&!preview&&<form onSubmit={reviewForm} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
   <div><h3 className="font-extrabold">Applicant details</h3><p className="text-xs text-slate-500">Submit as the learner, parent or guardian. Sign in is required so you can track the application.</p></div>
   <label className="block text-xs font-bold text-slate-500">I am applying as<select className={field+' mt-1'} value={applicantType} onChange={e=>setApplicantType(e.target.value as any)}><option value="parent">Parent</option><option value="guardian">Guardian</option><option value="student">Student</option></select></label>
   <LearnerFields learner={learner} setLearner={setLearner}/>
   <LocationPicker title="Learner's place of residence" value={learnerLocation} onChange={setLearnerLocation}/>
   <GuardianFields guardian={guardian} setGuardian={setGuardian} required={applicantType!=='student'}/>
   <LocationPicker title="Applicant's current location" value={applicantLocation} onChange={setApplicantLocation}/>
   <PlacementFields classes={classes} years={years} classId={classId} setClassId={setClassId} yearId={yearId} setYearId={setYearId} boarding={boarding} setBoarding={setBoarding}/>
   {isALevelApplication&&<ALevelApplicationFields uceResults={uceResults} setUceResults={setUceResults} manualPreferences={manualPreferences} setManualPreferences={setManualPreferences}/>}
   {isALevelApplication&&<ALevelApplicationFields uceResults={uceResults} setUceResults={setUceResults} manualPreferences={manualPreferences} setManualPreferences={setManualPreferences}/>}
   <label className="block text-xs font-bold text-slate-500">Additional information<textarea className={field+' mt-1'} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="Anything the school should know?"/></label>
   <button disabled={saving} className={button} style={{background:primaryColor}}>{saving?<Loader2 className="animate-spin" size={16}/>:<FilePlus2 size={16}/>} Submit application</button>
  </form>}
  {mode==='staff'&&canCapture&&!preview&&<form onSubmit={reviewForm} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
   <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><FilePlus2/></span><div><h3 className="font-extrabold">Capture a new application</h3><p className="text-xs text-slate-500">This records the application; it does not approve or enrol the learner.</p></div></div>
   <label className="block text-xs font-bold text-slate-500">Application received from<select className={field+' mt-1'} value={applicantType} onChange={e=>setApplicantType(e.target.value as any)}><option value="parent">Parent</option><option value="guardian">Guardian</option><option value="student">Student</option></select></label>
   <LearnerFields learner={learner} setLearner={setLearner} requireEmail={applicantType==='student'}/>
   <LocationPicker title="Learner's place of residence" value={learnerLocation} onChange={setLearnerLocation}/>
   <GuardianFields guardian={guardian} setGuardian={setGuardian} required={applicantType!=='student'} requireEmail={applicantType!=='student'}/>
   <LocationPicker title="Applicant's current location" value={applicantLocation} onChange={setApplicantLocation}/>
   <PlacementFields classes={classes} years={years} classId={classId} setClassId={setClassId} yearId={yearId} setYearId={setYearId} boarding={boarding} setBoarding={setBoarding}/>
   <label className="block text-xs font-bold text-slate-500">Notes<textarea className={field+' mt-1'} rows={2} value={note} onChange={e=>setNote(e.target.value)}/></label>
   <button disabled={saving} className={button} style={{background:primaryColor}}>{saving?<Loader2 className="animate-spin" size={16}/>:<FilePlus2 size={16}/>} Save application</button>
  </form>}
  {preview&&(mode==='apply'||(mode==='staff'&&canCapture))&&<section className="space-y-5 rounded-3xl border border-blue-200 bg-blue-50/50 p-5 shadow-sm">
   <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700"><ShieldCheck size={20}/></span><div><h3 className="text-lg font-black text-slate-900">Review application details</h3><p className="mt-1 text-sm text-slate-600">Please check every detail below. Nothing has been submitted yet. Go back to edit any incorrect information.</p></div></div>
   <div className="grid gap-4 md:grid-cols-2">
    <PreviewGroup title="Applicant" rows={[['Applying as',applicantType],['Applicant location',formatLocation(applicantLocation)]]}/>
    <PreviewGroup title="Learner details" rows={ [['Full name',[learner.first_name,learner.other_names,learner.last_name].filter(Boolean).join(' ')],['Date of birth',learner.date_of_birth||'Not provided'],['Sex',learner.sex||'Not specified'],['Phone',learner.phone||'Not provided'],['Email',learner.email||'Not provided'],['Residence',formatLocation(learnerLocation)]] }/>
    <PreviewGroup title="Parent / guardian" rows={ [['Full name',[guardian.first_name,guardian.other_names,guardian.last_name].filter(Boolean).join(' ')||'Not provided'],['Relationship',guardian.relationship||'Not provided'],['Phone',guardian.phone||'Not provided'],['Email',guardian.email||'Not provided'],['Responsible for fees',guardian.pays_fees?'Yes':'No']] }/>
    <PreviewGroup title="Requested placement" rows={ [['Class',classes.find(x=>x.id===classId)?.name||'Not selected'],['Academic year',years.find(x=>x.id===yearId)?.name||'Not selected'],['Accommodation',boarding?'Boarding':'Day']] }/>
   </div>
   {isALevelApplication&&<ALevelPreview schoolName={schoolName} uceResults={uceResults} guidance={aiGuidance} raw={aiRaw} manualPreferences={manualPreferences}/>}
   <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Additional information</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{note.trim()||'None provided'}</p></div>
   {aiLoading&&<p className="rounded-xl bg-indigo-50 p-3 text-sm font-semibold text-indigo-700"><Loader2 className="mr-2 inline animate-spin" size={16}/>AI is comparing Senior Four results with this school's configured A-Level combinations…</p>}
   <div className="flex flex-wrap gap-3 border-t border-blue-100 pt-4"><button type="button" onClick={()=>setPreview(false)} disabled={saving||aiLoading} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700">Back to edit</button><button type="button" onClick={()=>void submit()} disabled={saving} className={button} style={{background:primaryColor}}>{saving?<Loader2 className="animate-spin" size={16}/>:<CheckCircle2 size={16}/>} Confirm details & submit</button></div>
  </section>}
  {(mode==='staff'||mode==='tracking')&&<section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-extrabold">{mode==='tracking'?'My admission applications':'All applications'}</h3><p className="text-xs text-slate-500">{mode==='tracking'?'Applications submitted from your account.':'Shared register for online and school-captured applications.'}</p></div><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={15}/><input className={field+' pl-9'} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search applicant or reference"/></label></div>
   <div className="mt-4 space-y-3">{filtered.map(app=><article key={app.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold" style={{color:primaryColor}}>{app.application_reference}</p><h4 className="mt-1 font-extrabold">{[app.learner_first_name,app.learner_other_names,app.learner_last_name].filter(Boolean).join(' ')}</h4><p className="mt-1 text-xs text-slate-500">{app.capture_source==='online'?'Online · '+app.applicant_type:'Captured at school · '+app.applicant_type} · {new Date(app.submitted_at).toLocaleDateString()}</p><p className="mt-2 text-xs text-slate-600">Date of birth: {app.learner_date_of_birth||'Not provided'} · Sex: {app.learner_sex||'Not specified'} · {app.boarding?'Boarding':'Day'}{app.learner_phone?' · '+app.learner_phone:''}{app.learner_email?' · '+app.learner_email:''}</p>{app.guardian_details?.length>0&&<p className="mt-1 text-xs text-slate-600">Parent / guardian: {app.guardian_details.map(g=>[g.first_name,g.other_names,g.last_name,g.relationship,g.phone].filter(Boolean).join(' · ')).join(' | ')}</p>}{app.applicant_location&&<p className="mt-1 text-xs text-slate-600">Applicant location: {[app.applicant_location.address_line,app.applicant_location.village,app.applicant_location.parish,app.applicant_location.sub_county,app.applicant_location.county,app.applicant_location.district,app.applicant_location.country].filter(Boolean).join(', ')}</p>}{app.learner_location&&<p className="mt-1 text-xs text-slate-600">Learner residence: {[app.learner_location.address_line,app.learner_location.village,app.learner_location.parish,app.learner_location.sub_county,app.learner_location.county,app.learner_location.district,app.learner_location.country].filter(Boolean).join(', ')}</p>}{app.application_note&&<p className="mt-1 text-xs text-slate-600">Application note: {app.application_note}</p>}</div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold">{statuses[app.status]||app.status}</span></div>{app.decision_note&&<p className="mt-2 text-sm text-slate-600">{app.decision_note}</p>}{mode==='tracking'&&app.status==='accepted'&&<p className="mt-2 text-xs font-semibold text-emerald-700">You accepted the offer. The school is awaiting enrolment confirmation by the Headteacher or Director of Studies.</p>}{mode==='tracking'&&app.status==='enrolled'&&<p className="mt-2 text-xs font-semibold text-emerald-700">Your learner has been registered. Sign in to the student or parent portal to view the learner record.</p>}{mode==='tracking'&&['submitted','under_review','assessment','waitlisted'].includes(app.status)&&<p className="mt-2 text-xs text-slate-500">The school is processing this application. Check this portal for updates and any decision notes.</p>}{mode==='staff'&&<button className="mt-3 text-xs font-bold" style={{color:primaryColor}} onClick={()=>{setSelected(app);setClassId(app.requested_class_id||'');setYearId(app.requested_academic_year_id||'')}}>Review application →</button>}{mode==='tracking'&&app.status==='offered'&&<button className="mt-3 rounded-xl px-3 py-2 text-xs font-bold text-white" style={{background:primaryColor}} onClick={()=>void updateStatus(app,'accepted')}>Accept admission offer</button>}{mode==='tracking'&&!['enrolled','rejected','withdrawn'].includes(app.status)&&<button className="ml-2 mt-3 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600" onClick={()=>void updateStatus(app,'withdrawn')}>Withdraw application</button>}</article>)}{!filtered.length&&<div className="py-8 text-center text-sm text-slate-500">No admission applications found.</div>}</div>
  </section>}
  {mode==='staff'&&selected&&<section className="space-y-4 rounded-3xl border border-blue-200 bg-blue-50/50 p-5"><div className="flex items-center justify-between"><div><h3 className="font-extrabold">Review {selected.application_reference}</h3><p className="text-xs text-slate-500">{statuses[selected.status]}</p></div><button className="text-sm font-bold text-slate-500" onClick={()=>setSelected(null)}>Close</button></div>
   <label className="block text-xs font-bold text-slate-500">Review note<textarea className={field+' mt-1'} rows={2} value={note} onChange={e=>setNote(e.target.value)} placeholder="Reason, assessment notes or instructions"/></label>
   <div className="flex flex-wrap gap-2">{selected.status==='submitted'&&<Action onClick={()=>void updateStatus(selected,'under_review')} label="Start review"/>}{['submitted','under_review','assessment','waitlisted'].includes(selected.status)&&<>{selected.status==='under_review'&&<Action onClick={()=>void updateStatus(selected,'assessment')} label="Send to assessment"/>}<Action onClick={()=>void updateStatus(selected,'offered')} label="Offer admission" primary/><Action onClick={()=>void updateStatus(selected,'waitlisted')} label="Waitlist"/><Action onClick={()=>void updateStatus(selected,'rejected')} label="Reject"/></>}{selected.status==='offered'&&<span className="text-sm text-slate-600">Waiting for applicant to accept the offer.</span>}</div>
   {selected.status==='accepted'&&<div className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4"><div className="flex items-center gap-2 font-extrabold text-emerald-800"><ShieldCheck size={18}/> Enrolment confirmation</div><p className="text-xs text-slate-600">Only the Headteacher or Director of Studies can complete this action. The database checks the active school appointment and records the approver and timestamp.</p>{canConfirm?<><div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-bold text-slate-500">Class<select className={field+' mt-1'} value={classId} onChange={e=>{setClassId(e.target.value);setStreamId('')}}><option value="">Choose class</option>{classes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="text-xs font-bold text-slate-500">Academic year<select className={field+' mt-1'} value={yearId} onChange={e=>setYearId(e.target.value)}><option value="">Choose year</option>{years.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="text-xs font-bold text-slate-500">Term<select className={field+' mt-1'} value={termId} onChange={e=>setTermId(e.target.value)}><option value="">Choose term</option>{visibleTerms.map(x=><option key={x.id} value={x.id}>Term {x.number}</option>)}</select></label></div>{visibleStreams.length>0&&<label className="block text-xs font-bold text-slate-500">Stream<select className={field+' mt-1'} value={streamId} onChange={e=>setStreamId(e.target.value)}><option value="">No stream / assign later</option>{visibleStreams.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}<button disabled={saving} onClick={()=>void confirmEnrolment(selected)} className={button} style={{background:'#047857'}}>{saving?<Loader2 className="animate-spin" size={16}/>:<CheckCircle2 size={16}/>} Confirm enrolment & register learner</button></>:<p className="text-sm font-semibold text-amber-700">Your selected role cannot confirm enrolment. Switch to Headteacher or Director of Studies.</p>}</div>}
  </section>}
 </div>
}

function Action({onClick,label,primary=false}:{onClick:()=>void;label:string;primary?:boolean}){return <button onClick={onClick} className={primary?'rounded-xl bg-blue-700 px-3 py-2 text-xs font-bold text-white':'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700'}>{label}</button>}
function LearnerFields({learner,setLearner,requireEmail=false}:any){return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field label="Learner first name" value={learner.first_name} onChange={(v:string)=>setLearner((x:any)=>({...x,first_name:v}))}/><Field label="Learner last name" value={learner.last_name} onChange={(v:string)=>setLearner((x:any)=>({...x,last_name:v}))}/><Field label="Other names" value={learner.other_names} onChange={(v:string)=>setLearner((x:any)=>({...x,other_names:v}))}/><Field label="Date of birth" value={learner.date_of_birth} type="date" onChange={(v:string)=>setLearner((x:any)=>({...x,date_of_birth:v}))}/><label className="block text-xs font-bold text-slate-500">Sex<select className={field+' mt-1'} value={learner.sex} onChange={e=>setLearner((x:any)=>({...x,sex:e.target.value}))}><option value="">Not specified</option><option value="female">Female</option><option value="male">Male</option></select></label><Field label="Learner phone (optional)" value={learner.phone} onChange={(v:string)=>setLearner((x:any)=>({...x,phone:v}))}/><Field label={requireEmail?'Learner email':'Learner email (optional)'} value={learner.email} required={requireEmail} onChange={(v:string)=>setLearner((x:any)=>({...x,email:v}))}/></div>}
function Field({label,value,onChange,type='text',required}:any){return <label className="block text-xs font-bold text-slate-500">{label}<input required={required??(label.includes('first name')||label.includes('last name'))} type={type} className={field+' mt-1'} value={value} onChange={e=>onChange(e.target.value)}/></label>}
function GuardianFields({guardian,setGuardian,required=false,requireEmail=false}:any){return <div className="space-y-3 rounded-2xl bg-slate-50 p-4"><div><h4 className="font-bold">Parent / guardian details</h4><p className="text-xs text-slate-500">Add at least one parent or guardian so the school can contact the family.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[['First name','first_name'],['Last name','last_name'],['Other names','other_names'],['Relationship','relationship'],['Phone','phone'],['Email','email']].map(([label,key])=><label key={key} className="block text-xs font-bold text-slate-500">{label}<input required={(required&&(key==='first_name'||key==='last_name'))||(requireEmail&&key==='email')} className={field+' mt-1'} value={guardian[key]} onChange={e=>setGuardian((x:any)=>({...x,[key]:e.target.value}))}/></label>)}</div><label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={guardian.pays_fees} onChange={e=>setGuardian((x:any)=>({...x,pays_fees:e.target.checked}))}/> Responsible for fees</label></div>}
function PlacementFields({classes,years,classId,setClassId,yearId,setYearId,boarding,setBoarding}:any){return <div className="grid gap-3 sm:grid-cols-3"><label className="block text-xs font-bold text-slate-500">Requested class<select className={field+' mt-1'} value={classId} onChange={e=>setClassId(e.target.value)}><option value="">Not selected</option>{classes.map((x:Option)=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="block text-xs font-bold text-slate-500">Academic year<select className={field+' mt-1'} value={yearId} onChange={e=>setYearId(e.target.value)}><option value="">Not selected</option>{years.map((x:Option)=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="flex items-center gap-2 pt-5 text-xs font-semibold text-slate-600"><input type="checkbox" checked={boarding} onChange={e=>setBoarding(e.target.checked)}/> Apply as boarder</label></div>}

function ALevelApplicationFields({uceResults,setUceResults,manualPreferences,setManualPreferences}:{uceResults:UceResult[];setUceResults:(value:UceResult[])=>void;manualPreferences:string[];setManualPreferences:(value:string[])=>void}){return <section className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4"><div><h4 className="font-extrabold text-slate-900">Senior Four UCE performance</h4><p className="text-xs text-slate-600">Enter the subjects and grades exactly as shown on the learner's UCE results. AI uses these results to compare the learner with combinations offered by this school.</p></div><div className="space-y-2">{uceResults.map((row,index)=><div key={index} className="grid gap-2 sm:grid-cols-[1fr_140px_auto]"><input className={field} aria-label={'UCE subject '+(index+1)} placeholder="UCE subject" value={row.subject} onChange={e=>setUceResults(uceResults.map((x,i)=>i===index?{...x,subject:e.target.value}:x))}/><input className={field} aria-label={'UCE grade '+(index+1)} placeholder="Grade (e.g. D1)" value={row.grade} onChange={e=>setUceResults(uceResults.map((x,i)=>i===index?{...x,grade:e.target.value}:x))}/><button type="button" disabled={uceResults.length===1} onClick={()=>setUceResults(uceResults.filter((_,i)=>i!==index))} className="rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600">Remove</button></div>)}</div><button type="button" onClick={()=>setUceResults([...uceResults,{subject:'',grade:''}])} className="text-xs font-bold text-indigo-700">+ Add another UCE subject</button><div className="border-t border-indigo-100 pt-3"><h4 className="font-extrabold text-slate-900">Three manual combination preferences</h4><p className="mb-2 text-xs text-slate-600">Enter up to three combinations the learner would personally prefer. These are kept separate from AI recommendations and are subject to school review.</p>{manualPreferences.map((value,index)=><input key={index} className={field+' mb-2'} placeholder={'Manual preference '+(index+1)+' — combination name or code'} value={value} onChange={e=>setManualPreferences(manualPreferences.map((x,i)=>i===index?e.target.value:x))}/>)}</div></section>}
function ALevelPreview({schoolName,uceResults,guidance,raw,manualPreferences}:{schoolName:string;uceResults:UceResult[];guidance:ALevelGuidance|null;raw:string;manualPreferences:string[]}){return <section className="break-before-page space-y-4 rounded-2xl border border-indigo-200 bg-white p-4 print:break-before-page print:border-0"><div className="border-b-2 border-slate-800 pb-3 text-center"><p className="text-xs font-bold uppercase tracking-widest text-indigo-700">{schoolName}</p><h3 className="mt-1 text-lg font-black">A-Level Combination Guidance</h3><p className="text-xs text-slate-500">Page 2 · Senior Four performance assessment and learner preferences</p></div><div><h4 className="font-extrabold">Senior Four UCE results supplied</h4><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{uceResults.filter(x=>x.subject.trim()&&x.grade.trim()).map((x,i)=><div key={i} className="rounded-lg bg-slate-50 p-2 text-xs"><strong>{x.subject}</strong><span className="float-right font-black">{x.grade}</span></div>)}</div></div><div><h4 className="font-extrabold">School-provided combinations</h4><p className="text-xs text-slate-500">Only active combinations configured by this school are eligible for selection.</p>{guidance?.available_combinations?.length?<div className="mt-2 grid gap-2 sm:grid-cols-2">{guidance.available_combinations.map((c,i)=><div key={c.code||i} className="rounded-xl border border-slate-200 p-3"><strong className="text-sm">{c.code} · {c.name}</strong><p className="mt-1 text-xs text-slate-600">{(c.subjects||[]).map(s=>s.code?s.code+' — '+s.name:s.name).join(', ')}</p></div>)}</div>:<p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">The AI response did not return the school combination list in a readable format. Please confirm the school's published combinations before making a choice.</p>}</div><div><h4 className="font-extrabold">AI performance advice</h4>{guidance?.recommendations?.length?<div className="mt-2 space-y-2">{guidance.recommendations.slice(0,3).map((r,i)=><article key={r.code||i} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3"><p className="text-xs font-black uppercase text-indigo-700">AI recommendation {i+1}</p><h5 className="mt-1 font-extrabold">{r.code} · {r.name}</h5><p className="mt-1 text-sm text-slate-700">{r.reason}</p>{r.strengths?.length>0&&<p className="mt-1 text-xs text-slate-600">Strengths: {r.strengths.join(', ')}</p>}{r.considerations?.length>0&&<p className="mt-1 text-xs text-slate-600">Consider: {r.considerations.join(', ')}</p>}</article>)}</div>:<pre className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{raw||'AI guidance is not available yet.'}</pre>}{guidance?.summary&&<p className="mt-2 text-sm text-slate-700">{guidance.summary}</p>}</div><div><h4 className="font-extrabold">Learner's three manual preferences</h4><ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-slate-700">{manualPreferences.filter(Boolean).map((x,i)=><li key={i}>{x}</li>)}{!manualPreferences.some(Boolean)&&<li className="list-none">No manual preferences entered.</li>}</ol></div><p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">AI guidance is advisory only. It does not guarantee eligibility or admission. The school must verify entry requirements, subject availability and final placement. Manual preferences are recorded as requested and are not automatically replaced by AI suggestions.</p></section>}
function formatLocation(value:UgandaLocationValue){return [value.address_line,value.village,value.parish,value.sub_county,value.county,value.district,value.country].filter(Boolean).join(', ')||'Not provided'}
function PreviewGroup({title,rows}:{title:string;rows:Array<[string,string]>}){return <section className="rounded-2xl border border-slate-200 bg-white p-4"><h4 className="mb-3 font-extrabold text-slate-900">{title}</h4><dl className="space-y-2">{rows.map(([label,value])=><div key={label} className="flex flex-col gap-0.5 border-b border-slate-100 pb-2 last:border-0 last:pb-0 sm:flex-row sm:justify-between"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="break-words text-sm font-semibold text-slate-800 sm:max-w-[65%] sm:text-right">{value}</dd></div>)}</dl></section>}
