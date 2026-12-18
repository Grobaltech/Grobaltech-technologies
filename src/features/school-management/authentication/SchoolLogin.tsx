import { useEffect, useState, type FormEvent } from 'react'
import PasswordInput from '../../../components/PasswordInput'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, GraduationCap, LogIn } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { resolveDashboardDestination } from '../../../lib/dashboard-routing'
import { getSchoolApplicationDraft, submitSchoolApplication } from '../admissions/application'

type SchoolInfo={id:string;name:string;slug:string;primary_color:string|null;secondary_color:string|null;logo_url:string|null}
export default function SchoolLogin({schoolSlug:schoolSlugOverride}:{schoolSlug?:string}={}) {
  const navigate=useNavigate()
  const params=useParams()
  const [searchParams]=useSearchParams()
  const nextPath=searchParams.get('next')==='/features/school-management-system/register'?'/features/school-management-system/register':''
  const schoolSlug=schoolSlugOverride||params.slug||''
  const [school,setSchool]=useState<SchoolInfo|null>(null)
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{let alive=true;async function load(){if(!schoolSlug)return;const {data}=await supabase.from('schools').select('id,name,slug').eq('slug',schoolSlug).in('status',['active','pending_setup']).is('deleted_at',null).maybeSingle();if(alive&&data)setSchool(data as SchoolInfo)}void load();return()=>{alive=false}},[schoolSlug])
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError('')
    const {data,error:loginError}=await supabase.auth.signInWithPassword({email:email.trim(),password})
    if(loginError||!data.user){setError(loginError?.message||'Unable to sign in.');setBusy(false);return}
    try{
      if(!school){
        const registrationDraft=getSchoolApplicationDraft(data.user)
        if(registrationDraft){
          const registration=await submitSchoolApplication(data.user.id,registrationDraft)
          if(registration.error)throw registration.error
          navigate('/schools/status',{replace:true})
          return
        }
      }
      if(school){
        const {error:linkError}=await supabase.rpc('link_school_portal_account',{p_school_id:school.id})
        if(linkError)throw linkError
      }
      const studentRequest=school
        ? supabase.from('students').select('id,school_id').eq('auth_user_id',data.user.id).eq('school_id',school.id).maybeSingle()
        : supabase.from('students').select('id,school_id').eq('auth_user_id',data.user.id).limit(1).maybeSingle()
      const guardianRequest=school
        ? supabase.from('guardians').select('id,school_id').eq('auth_user_id',data.user.id).eq('school_id',school.id).maybeSingle()
        : supabase.from('guardians').select('id,school_id').eq('auth_user_id',data.user.id).limit(1).maybeSingle()
      const [student,guardian]=await Promise.all([studentRequest,guardianRequest])
      // A guardian identity takes the parent route; a learner identity takes
      // the student route. Keep the school filter only for school-specific login
      // pages so a parent using the general login can see children across schools.
      if(guardian.data){
        const {data:guardianSchool}=await supabase.from('schools').select('slug').eq('id',guardian.data.school_id).is('deleted_at',null).maybeSingle()
        if(guardianSchool?.slug){
          navigate('/school/'+encodeURIComponent(guardianSchool.slug)+'/portal/parents',{replace:true})
          return
        }
        navigate('/schools/parents',{replace:true})
        return
      }
      if(student.data){
        const {data:studentSchool}=await supabase.from('schools').select('slug').eq('id',student.data.school_id).is('deleted_at',null).maybeSingle()
        if(studentSchool?.slug){
          navigate('/school/'+encodeURIComponent(studentSchool.slug)+'/portal/students',{replace:true})
          return
        }
        navigate('/schools/students',{replace:true})
        return
      }
      const destination=await resolveDashboardDestination(data.user.id)
      if(destination.kind==='school'){
        const firstMembership=destination.memberships[0]
        const {data:memberSchool}=await supabase.from('schools').select('slug').eq('id',firstMembership.school_id).is('deleted_at',null).maybeSingle()
        if(memberSchool?.slug){
          const adminRoles=['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies']
          const teacherRoles=['class_teacher','subject_teacher','teacher','general_teacher']
          const nonTeachingRoles=['bursar','assistant_bursar','registrar','secretary','assistant_secretary','librarian','assistant_librarian','boarding_master','assistant_boarding_master','transport_manager','driver','transport_attendant','storekeeper','procurement_officer','asset_manager','catering','sports','staff']
          const role=firstMembership.role
          const portal=adminRoles.includes(role)?'administrators':teacherRoles.includes(role)?'teachers':nonTeachingRoles.includes(role)?'non-teaching':'administrators'
          navigate('/school/'+encodeURIComponent(memberSchool.slug)+'/portal/'+portal,{replace:true})
          return
        }
      }
      if(destination.kind==='school'||destination.kind==='platform'){
        navigate(destination.path,{replace:true})
        return
      }
      if(!school&&nextPath){navigate(nextPath,{replace:true});return}
      if(school){
        setError('This account is not linked to '+school.name+'. If you are a parent or student, use the email address recorded with the school or contact the school office.')
        setBusy(false)
        return
      }
      navigate(destination.path,{replace:true})
    }catch(err){setError(err instanceof Error?err.message:'Signed in, but your school profile could not be verified.');setBusy(false)}
  }
  return <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-50 px-4 py-12">
    <div className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-blue-100 blur-3xl"/>
    <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-indigo-100 blur-3xl"/>
    <form onSubmit={submit} className="relative w-full max-w-md rounded-[30px] border border-slate-200 bg-white p-7 shadow-2xl shadow-slate-900/10 sm:p-9">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><GraduationCap size={29}/></div>
      <p className="text-[10px] font-black uppercase tracking-[.22em] text-blue-700">{school?.name||'Grobaltech School System'}</p>
      <h1 className="mt-2 text-3xl font-black text-slate-950">School portal login</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Use your email address and password. Your school account will automatically open the right workspace—parent, student, staff or school administrator.</p>
      {error&&<p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-6 space-y-4">
        <label className="block text-sm font-bold text-slate-700">Email address<input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username"/></label>
        <label className="block text-sm font-bold text-slate-700">Password<PasswordInput className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" value={password} onChange={setPassword} required autoComplete="current-password" /></label>
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-blue-700 px-5 py-3.5 font-extrabold text-white transition hover:bg-blue-800 disabled:opacity-60">{busy?'Signing in…':'Sign in securely'} <LogIn size={17}/></button>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-500">
        {schoolSlug?<Link to={'/'+schoolSlug} className="inline-flex items-center gap-1 hover:text-blue-700"><ArrowLeft size={14}/> Back to school website</Link>:<Link to="/features/school-management-system/" className="inline-flex items-center gap-1 hover:text-blue-700"><ArrowLeft size={14}/> School Management</Link>}
        {!schoolSlug&&<Link to="/schools/register" className="text-blue-700 hover:underline">Register a school</Link>}
      </div>
      <p className="mt-6 text-center text-[11px] leading-5 text-slate-400">If you do not yet have portal credentials, contact your school office. Student and guardian accounts must be linked to the correct learner record by authorised school staff.</p>
    </form>
  </main>
}
