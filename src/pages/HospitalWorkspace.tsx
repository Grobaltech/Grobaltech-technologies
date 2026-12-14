import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  CalendarDays, CheckCircle2, FileHeart, Hospital, Package, ReceiptText, Droplet, BookOpen, HeartPulse, Baby, Scissors, ListOrdered, ClipboardCheck,
  LayoutDashboard, LogOut, Menu, Plus, RefreshCw, Search,
  ShieldCheck, Stethoscope, Users, Wallet, Boxes, Award, X, LifeBuoy
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import TenantBrandingSettings from '../components/TenantBrandingSettings'

type HospitalRow = { id: string; name: string; slug: string; country: string; district: string | null; status: string }
type Membership = { id: string; hospital_id: string; user_id: string; role: string; active: boolean }
type Patient = {
  id: string; hospital_id: string; patient_number: string; first_name: string; middle_name: string | null;
  last_name: string; date_of_birth: string | null; sex: string | null; phone: string | null; email: string | null;
  blood_group: string | null; allergies: string | null; medical_alerts: string | null; created_at: string
}
type Department = { id: string; name: string; code: string | null; active: boolean }
type Appointment = { id: string; patient_id: string; department_id: string | null; scheduled_at: string; duration_minutes: number; reason: string | null; status: string }
type Encounter = { id: string; patient_id: string; department_id: string | null; encounter_type: string; status: string; chief_complaint: string | null; diagnosis_summary: string | null; treatment_plan: string | null; recorded_at: string }
type StaffMember = { id: string; user_id: string; email: string | null; role: string; active: boolean; created_at: string }
type Tab = 'overview' | 'patients' | 'appointments' | 'clinical' | 'departments' | 'team' | 'branding'

const nav: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'appointments', label: 'Appointments', icon: CalendarDays },
  { id: 'clinical', label: 'Clinical records', icon: FileHeart },
  { id: 'departments', label: 'Departments', icon: Hospital },
  { id: 'team', label: 'Staff & access', icon: ShieldCheck },
  { id: 'branding', label: 'Branding & appearance', icon: ShieldCheck },
]
const canRegister = (role: string) => ['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer'].includes(role)
const canSchedule = (role: string) => ['hospital_owner','hospital_admin','doctor','nurse','receptionist'].includes(role)
const canWriteClinical = (role: string) => ['hospital_owner','hospital_admin','doctor','nurse'].includes(role)
const canManageDepartments = (role: string) => ['hospital_owner','hospital_admin'].includes(role)
const pretty = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase())

export default function HospitalWorkspace() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [email, setEmail] = useState('')
  const [hospital, setHospital] = useState<HospitalRow | null>(null)
  const [branding,setBranding] = useState<any>(null)
  const [membership, setMembership] = useState<Membership | null>(null)
  const [tab, setTab] = useState<Tab>(() => {
    const page = location.pathname.split('/').filter(Boolean).at(-1)
    return (['patients', 'appointments', 'clinical', 'departments', 'team', 'branding'].includes(page || '') ? page : 'overview') as Tab
  })
  const [patients, setPatients] = useState<Patient[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [encounters, setEncounters] = useState<Encounter[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [sendingLink, setSendingLink] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [patientForm, setPatientForm] = useState({ first_name:'', middle_name:'', last_name:'', date_of_birth:'', sex:'', phone:'', email:'', blood_group:'', allergies:'', medical_alerts:'' })
  const [appointmentForm, setAppointmentForm] = useState({ patient_id:'', department_id:'', scheduled_at:'', duration_minutes:'30', reason:'' })
  const [encounterForm, setEncounterForm] = useState({ patient_id:'', department_id:'', encounter_type:'outpatient', chief_complaint:'', diagnosis_summary:'', clinical_notes:'', treatment_plan:'' })
  const [departmentForm, setDepartmentForm] = useState({ name:'', code:'' })
  const [staffForm, setStaffForm] = useState({ email:'', role:'doctor' })

  const role = membership?.role || ''
  useEffect(() => {
    if (!hospital?.id) return
    let active = true
    void supabase.from('tenant_branding').select('logo_url,logo_path,primary_color,secondary_color,accent_color,font_family,corner_style').eq('tenant_type','hospital').eq('tenant_id',hospital.id).maybeSingle().then(({data}) => { if (active) setBranding(data) })
    return () => { active = false }
  }, [hospital?.id])
  const patientNames = useMemo(() => new Map(patients.map(p => [p.id, [p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' ')])), [patients])
  const departmentNames = useMemo(() => new Map(departments.map(d => [d.id,d.name])), [departments])
  const filteredPatients = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return patients
    return patients.filter(p => [p.patient_number,p.first_name,p.middle_name,p.last_name,p.phone,p.email].some(v => String(v || '').toLowerCase().includes(term)))
  }, [patients, search])

  const loadData = useCallback(async (hospitalId: string, quiet = false, accessRole = role) => {
    if (quiet) setRefreshing(true); else setLoading(true)
    setError('')
    const mayReadAppointments = ['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer'].includes(accessRole)
    const mayReadClinical = ['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor'].includes(accessRole)
    const mayManageTeam = ['hospital_owner','hospital_admin'].includes(accessRole)
    const [p,d,a,e,m] = await Promise.all([
      supabase.from('hospital_patients').select('*').eq('hospital_id',hospitalId).order('created_at',{ascending:false}).limit(500),
      supabase.from('hospital_departments').select('id,name,code,active').eq('hospital_id',hospitalId).order('name'),
      mayReadAppointments
        ? supabase.from('hospital_appointments').select('*').eq('hospital_id',hospitalId).order('scheduled_at',{ascending:true}).limit(500)
        : Promise.resolve({ data: [] as Appointment[], error: null }),
      mayReadClinical
        ? supabase.from('hospital_encounters').select('*').eq('hospital_id',hospitalId).order('recorded_at',{ascending:false}).limit(500)
        : Promise.resolve({ data: [] as Encounter[], error: null }),
      mayManageTeam
        ? supabase.from('hospital_memberships').select('id,user_id,email,role,active,created_at').eq('hospital_id',hospitalId).order('created_at')
        : Promise.resolve({ data: [] as StaffMember[], error: null }),
    ])
    const failure = p.error || d.error || a.error || e.error || m.error
    if (failure) setError(failure.message)
    else {
      setPatients(p.data || [])
      setDepartments(d.data || [])
      setAppointments(a.data || [])
      setEncounters(e.data || [])
      setStaff(m.data || [])
    }
    setLoading(false); setRefreshing(false)
  }, [role])

  const initialise = useCallback(async () => {
    setLoading(true); setError('')
    const { data: authData, error: authError } = await supabase.auth.getUser()
    if (authError) setError(authError.message)
    const current = authData.user
    if (!current) { setUser(null); setLoading(false); return }
    setUser({ id: current.id, email: current.email || '' })
    const { data: hospitalData, error: hospitalError } = await supabase.from('hospitals').select('id,name,slug,country,district,status').eq('slug',slug).maybeSingle()
    if (hospitalError || !hospitalData) { setError(hospitalError?.message || 'Hospital workspace not found.'); setLoading(false); return }
    if (hospitalData.status !== 'active') { setError('This hospital workspace is not active. Contact Grobaltech support.'); setLoading(false); return }
    setHospital(hospitalData)
    const { data: memberData, error: memberError } = await supabase.from('hospital_memberships').select('*').eq('hospital_id',hospitalData.id).eq('user_id',current.id).eq('active',true).maybeSingle()
    if (memberError || !memberData) { setMembership(null); setError(memberError?.message || 'Your account is not an active member of this hospital. Ask the hospital administrator to grant access.'); setLoading(false); return }
    setMembership(memberData)
    await loadData(hospitalData.id, false, memberData.role)
  }, [slug, loadData])

  useEffect(() => { void initialise() }, [initialise])

  const signIn = async () => {
    setError(''); setMessage('')
    if (!email.trim()) { setError('Enter your email address.'); return }
    setSendingLink(true)
    const { error: authError } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.href } })
    setSendingLink(false)
    if (authError) setError(authError.message)
    else setMessage('A secure sign-in link has been sent. Open it on this device to continue to the hospital workspace.')
  }

  const savePatient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!hospital || !user || !canRegister(role)) return
    setSaving(true); setError(''); setMessage('')
    const patientNumber = `PT-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}`
    const { error: saveError } = await supabase.from('hospital_patients').insert({
      hospital_id:hospital.id, patient_number:patientNumber, ...patientForm,
      middle_name:patientForm.middle_name || null, date_of_birth:patientForm.date_of_birth || null,
      sex:patientForm.sex || null, phone:patientForm.phone || null, email:patientForm.email || null,
      blood_group:patientForm.blood_group || null, allergies:patientForm.allergies || null,
      medical_alerts:patientForm.medical_alerts || null, created_by:user.id,
    })
    setSaving(false)
    if (saveError) setError(saveError.message)
    else { setMessage('Patient registered successfully.'); setShowForm(false); setPatientForm({first_name:'',middle_name:'',last_name:'',date_of_birth:'',sex:'',phone:'',email:'',blood_group:'',allergies:'',medical_alerts:''}); await loadData(hospital.id,true) }
  }

  const saveAppointment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!hospital || !user || !canSchedule(role)) return
    setSaving(true); setError(''); setMessage('')
    const { error: saveError } = await supabase.from('hospital_appointments').insert({
      hospital_id:hospital.id, patient_id:appointmentForm.patient_id,
      department_id:appointmentForm.department_id || null,
      scheduled_at:new Date(appointmentForm.scheduled_at).toISOString(),
      duration_minutes:Number(appointmentForm.duration_minutes), reason:appointmentForm.reason || null, created_by:user.id,
    })
    setSaving(false)
    if (saveError) setError(saveError.message)
    else { setMessage('Appointment scheduled.'); setShowForm(false); setAppointmentForm({patient_id:'',department_id:'',scheduled_at:'',duration_minutes:'30',reason:''}); await loadData(hospital.id,true) }
  }

  const saveEncounter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!hospital || !user || !canWriteClinical(role)) return
    setSaving(true); setError(''); setMessage('')
    const { error: saveError } = await supabase.from('hospital_encounters').insert({
      hospital_id:hospital.id, patient_id:encounterForm.patient_id,
      department_id:encounterForm.department_id || null, clinician_user_id:user.id,
      encounter_type:encounterForm.encounter_type, chief_complaint:encounterForm.chief_complaint || null,
      diagnosis_summary:encounterForm.diagnosis_summary || null, clinical_notes:encounterForm.clinical_notes || null,
      treatment_plan:encounterForm.treatment_plan || null,
    })
    setSaving(false)
    if (saveError) setError(saveError.message)
    else { setMessage('Clinical encounter recorded.'); setShowForm(false); setEncounterForm({patient_id:'',department_id:'',encounter_type:'outpatient',chief_complaint:'',diagnosis_summary:'',clinical_notes:'',treatment_plan:''}); await loadData(hospital.id,true) }
  }

  const saveDepartment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!hospital || !canManageDepartments(role)) return
    setSaving(true); setError(''); setMessage('')
    const { error: saveError } = await supabase.from('hospital_departments').insert({ hospital_id:hospital.id, name:departmentForm.name.trim(), code:departmentForm.code.trim() || null })
    setSaving(false)
    if (saveError) setError(saveError.message)
    else { setMessage('Department added.'); setShowForm(false); setDepartmentForm({name:'',code:''}); await loadData(hospital.id,true) }
  }

  const updateRecordStatus = async (table: 'hospital_appointments' | 'hospital_encounters', id: string, status: string) => {
    if (!hospital) return
    setSaving(true); setError(''); setMessage('')
    const { error: updateError } = await supabase.from(table).update({ status, updated_at: new Date().toISOString() }).eq('id', id).eq('hospital_id', hospital.id)
    setSaving(false)
    if (updateError) setError(updateError.message)
    else { setMessage('Record status updated.'); await loadData(hospital.id, true) }
  }

  const saveStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!hospital || !canManageDepartments(role)) return
    setSaving(true); setError(''); setMessage('')
    const { error: saveError } = await supabase.rpc('add_hospital_member_by_email', {
      p_hospital_id: hospital.id, p_email: staffForm.email.trim(), p_role: staffForm.role,
    })
    setSaving(false)
    if (saveError) setError(saveError.message)
    else { setMessage('Staff access granted. The staff member can now sign in to this hospital workspace.'); setShowForm(false); setStaffForm({email:'',role:'doctor'}); await loadData(hospital.id,true) }
  }

  const setStaffActive = async (member: StaffMember, active: boolean) => {
    if (!hospital || member.role==='hospital_owner') return
    setSaving(true); setError(''); setMessage('')
    const { error: updateError } = await supabase.rpc('set_hospital_member_active', {
      p_hospital_id:hospital.id, p_membership_id:member.id, p_active:active,
    })
    setSaving(false)
    if (updateError) setError(updateError.message)
    else { setMessage(active?'Staff access restored.':'Staff access suspended.'); await loadData(hospital.id,true) }
  }

  const closeForm = () => { setShowForm(false); setError('') }
  const button = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#63452f] disabled:opacity-50'
  const field = 'mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm text-stone-800 outline-none focus:border-[#a17b5a] focus:ring-2 focus:ring-[#a17b5a]/10'
  const label = 'block text-xs font-semibold text-stone-600'

  if (loading && !hospital) return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm font-semibold text-stone-500">Opening secure hospital workspace…</main>
  if (!user) return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] px-4 py-10"><section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-sm"><Hospital className="h-9 w-9 text-[#79583e]"/><h1 className="mt-4 text-2xl font-bold text-stone-900">Hospital staff sign-in</h1><p className="mt-2 text-sm leading-6 text-stone-500">Sign in with the email address linked to your hospital staff account.</p><label className={label}>Email address<input className={field} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@hospital.org"/></label><button className={`${button} mt-4 w-full`} disabled={sendingLink} onClick={()=>void signIn()}>{sendingLink?'Sending secure link…':'Send secure sign-in link'}</button>{message&&<p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}{error&&<p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}</section></main>
  if (!hospital || !membership) return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] px-4 py-10"><section className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm"><Hospital className="mx-auto h-9 w-9 text-[#79583e]"/><h1 className="mt-4 text-2xl font-bold text-stone-900">Hospital access unavailable</h1><p className="mt-3 text-sm leading-6 text-stone-500">{error || 'Your account does not have access to this workspace.'}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Link to="/hospital-access" className="rounded-full bg-[#79583e] px-5 py-2.5 text-xs font-bold text-white">Find my hospital workspace</Link><button className="rounded-full border border-stone-200 px-5 py-2.5 text-xs font-bold text-stone-600" onClick={()=>void supabase.auth.signOut().then(()=>{setUser(null);setMembership(null)})}>Sign out</button></div></section></main>

  const formTitle = tab==='patients'?'Register patient':tab==='appointments'?'Schedule appointment':tab==='clinical'?'New clinical encounter':tab==='team'?'Add staff member':'Add department'
  const openForm = () => { setError(''); setMessage(''); setShowForm(true) }
  const visibleNav = nav.filter(item => item.id !== 'team' || canManageDepartments(role))
  const patientInput = (name: keyof typeof patientForm, value: string) => setPatientForm(current=>({...current,[name]:value}))
  const appointmentInput = (name: keyof typeof appointmentForm, value: string) => setAppointmentForm(current=>({...current,[name]:value}))
  const encounterInput = (name: keyof typeof encounterForm, value: string) => setEncounterForm(current=>({...current,[name]:value}))

  return <main style={branding?{fontFamily:branding.font_family}:undefined} className="min-h-screen bg-[#f8f6f2] text-stone-800">
    <div className="flex min-h-screen">
      {mobileNav && <button aria-label="Close menu" onClick={()=>setMobileNav(false)} className="fixed inset-0 z-40 bg-stone-950/40 lg:hidden"/>}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-stone-200 bg-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileNav?'translate-x-0':'-translate-x-full'}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-stone-100 px-5"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#79583e] text-white"><Hospital size={20}/></span>{branding?.logo_url&&<img src={branding.logo_url} alt="" className="max-h-10 max-w-16 object-contain"/>}<div className="min-w-0"><b className="block truncate text-sm">{hospital.name}</b><small className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Hospital workspace</small></div><button onClick={()=>setMobileNav(false)} className="ml-auto lg:hidden"><X size={18}/></button></div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">{visibleNav.map(item=>{const Icon=item.icon;return <button key={item.id} onClick={()=>{setTab(item.id);setMobileNav(false);setShowForm(false)}} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${tab===item.id?'bg-[#f5eee7] text-[#79583e]':'text-stone-500 hover:bg-stone-50'}`}><Icon size={17}/>{item.label}</button>})}</nav>
        <div className="space-y-2 px-3 pb-3"><a href={`/hospital/${slug}/helpdesk`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><LifeBuoy size={17}/> Internal helpdesk</a><a href={`/hospital/${slug}/procurement`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Package size={17}/> Procurement & supplier accounts</a><a href={`/hospital/${slug}/operations`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Hospital size={17}/> Admissions, wards & nursing</a><a href={`/hospital/${slug}/laboratory`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Stethoscope size={17}/> Laboratory / LIS</a><a href={`/hospital/${slug}/radiology`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Hospital size={17}/> Radiology / RIS</a><a href={`/hospital/${slug}/pharmacy`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Stethoscope size={17}/> Pharmacy & dispensary</a><a href={`/hospital/${slug}/inventory`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Package size={17}/> Inventory & procurement</a><a href={`/hospital/${slug}/billing`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><ReceiptText size={17}/> Billing & invoicing</a><a href={`/hospital/${slug}/accounting`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><BookOpen size={17}/> Accounting & ledger</a><a href={`/hospital/${slug}/emergency`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><HeartPulse size={17}/> Emergency & triage</a><a href={`/hospital/${slug}/maternity`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Baby size={17}/> Maternity & newborn care</a><a href={`/hospital/${slug}/theatre`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Scissors size={17}/> Operation theatre</a><a href={`/hospital/${slug}/cssd`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Package size={17}/> CSSD & sterilisation</a><a href={`/hospital/${slug}/immunisation`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><HeartPulse size={17}/> Vaccination & immunisation</a><a href={`/hospital/${slug}/blood-bank`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Droplet size={17}/> Blood bank & transfusion</a><a href={`/hospital/${slug}/records`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><FileHeart size={17}/> Medical records & documents</a><a href={`/hospital/${slug}/queues`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><ListOrdered size={17}/> Queue management</a><a href={`/hospital/${slug}/discharges`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><ClipboardCheck size={17}/> Discharge planning</a><a href={`/hospital/${slug}/insurance`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><ShieldCheck size={17}/> Insurance & claims</a><a href={`/hospital/${slug}/hr`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Users size={17}/> Employee & HR management</a><a href={`/hospital/${slug}/payroll`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Wallet size={17}/> Payroll & compensation</a><a href={`/hospital/${slug}/incentives`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Award size={17}/> Staff incentives</a><a href={`/hospital/${slug}/assets`} className="flex w-full items-center gap-3 rounded-xl border border-[#eadfce] bg-[#fbf8f3] px-3 py-3 text-sm font-bold text-[#79583e] hover:bg-[#f5eee7]"><Boxes size={17}/> Fixed asset management</a></div>
        <div className="border-t border-stone-100 p-4"><p className="truncate text-xs font-bold text-stone-700">{user.email}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">{pretty(role)}</p><button onClick={()=>void supabase.auth.signOut().then(()=>{setUser(null);setMembership(null)})} className="mt-4 flex items-center gap-2 text-xs font-bold text-rose-600"><LogOut size={15}/> Sign out</button></div>
      </aside>
      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur sm:px-7"><div className="flex items-center gap-3"><button className="rounded-xl p-2 text-stone-600 hover:bg-stone-100 lg:hidden" onClick={()=>setMobileNav(true)}><Menu size={20}/></button><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7654]">Grobaltech healthcare</p><h1 className="text-sm font-extrabold text-stone-900">{visibleNav.find(n=>n.id===tab)?.label || 'Hospital workspace'}</h1></div></div><button onClick={()=>hospital&&void loadData(hospital.id,true)} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-600"><RefreshCw size={14} className={refreshing?'animate-spin':''}/> Refresh</button></header>
        <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-[#9b7654]">{hospital.district ? hospital.district+', ' : ''}{hospital.country}</p><h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">{tab==='overview'?'Hospital overview':nav.find(n=>n.id===tab)?.label}</h2><p className="mt-2 text-sm text-stone-500">Secure workspace · {pretty(role)}</p></div>{tab!=='overview'&&((tab==='patients'&&canRegister(role))||(tab==='appointments'&&canSchedule(role))||(tab==='clinical'&&canWriteClinical(role))||(tab==='departments'&&canManageDepartments(role))||(tab==='team'&&canManageDepartments(role)))&&<button onClick={openForm} className={button}><Plus size={15}/>{tab==='patients'?'Register patient':tab==='appointments'?'Schedule appointment':tab==='clinical'?'New encounter':'Add department'}</button>}</div>
          {error&&<p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
          {message&&<p role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={17}/>{message}</p>}
          {showForm&&<section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-center justify-between"><h3 className="font-extrabold">{formTitle}</h3><button onClick={closeForm} aria-label="Close form" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100"><X size={18}/></button></div>
            {tab==='patients'&&<form onSubmit={savePatient} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className={label}>First name *<input required className={field} value={patientForm.first_name} onChange={e=>patientInput('first_name',e.target.value)}/></label><label className={label}>Middle name<input className={field} value={patientForm.middle_name} onChange={e=>patientInput('middle_name',e.target.value)}/></label><label className={label}>Last name *<input required className={field} value={patientForm.last_name} onChange={e=>patientInput('last_name',e.target.value)}/></label>
              <label className={label}>Date of birth<input type="date" className={field} value={patientForm.date_of_birth} onChange={e=>patientInput('date_of_birth',e.target.value)}/></label><label className={label}>Sex<select className={field} value={patientForm.sex} onChange={e=>patientInput('sex',e.target.value)}><option value="">Not specified</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option><option value="undisclosed">Prefer not to say</option></select></label><label className={label}>Phone<input className={field} value={patientForm.phone} onChange={e=>patientInput('phone',e.target.value)}/></label>
              <label className={label}>Email<input type="email" className={field} value={patientForm.email} onChange={e=>patientInput('email',e.target.value)}/></label><label className={label}>Blood group<select className={field} value={patientForm.blood_group} onChange={e=>patientInput('blood_group',e.target.value)}><option value="">Unknown</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(v=><option key={v}>{v}</option>)}</select></label>
              <label className={label}>Allergies<input className={field} value={patientForm.allergies} onChange={e=>patientInput('allergies',e.target.value)}/></label><label className={`${label} sm:col-span-2 lg:col-span-3`}>Medical alerts<textarea rows={2} className={field} value={patientForm.medical_alerts} onChange={e=>patientInput('medical_alerts',e.target.value)}/></label><div className="flex justify-end sm:col-span-2 lg:col-span-3"><button disabled={saving} className={button}>{saving?'Saving…':'Save patient record'}</button></div>
            </form>}
            {tab==='appointments'&&<form onSubmit={saveAppointment} className="grid gap-4 sm:grid-cols-2"><label className={label}>Patient *<select required className={field} value={appointmentForm.patient_id} onChange={e=>appointmentInput('patient_id',e.target.value)}><option value="">Select patient</option>{patients.map(p=><option key={p.id} value={p.id}>{p.patient_number} · {patientNames.get(p.id)}</option>)}</select></label><label className={label}>Department<select className={field} value={appointmentForm.department_id} onChange={e=>appointmentInput('department_id',e.target.value)}><option value="">Unassigned</option>{departments.filter(d=>d.active).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className={label}>Date and time *<input required type="datetime-local" className={field} value={appointmentForm.scheduled_at} onChange={e=>appointmentInput('scheduled_at',e.target.value)}/></label><label className={label}>Duration (minutes)<input required type="number" min="5" max="480" className={field} value={appointmentForm.duration_minutes} onChange={e=>appointmentInput('duration_minutes',e.target.value)}/></label><label className={`${label} sm:col-span-2`}>Reason for visit<textarea rows={2} className={field} value={appointmentForm.reason} onChange={e=>appointmentInput('reason',e.target.value)}/></label><div className="flex justify-end sm:col-span-2"><button disabled={saving||patients.length===0} className={button}>{saving?'Saving…':'Save appointment'}</button></div></form>}
            {tab==='clinical'&&<form onSubmit={saveEncounter} className="grid gap-4 sm:grid-cols-2"><label className={label}>Patient *<select required className={field} value={encounterForm.patient_id} onChange={e=>encounterInput('patient_id',e.target.value)}><option value="">Select patient</option>{patients.map(p=><option key={p.id} value={p.id}>{p.patient_number} · {patientNames.get(p.id)}</option>)}</select></label><label className={label}>Department<select className={field} value={encounterForm.department_id} onChange={e=>encounterInput('department_id',e.target.value)}><option value="">Unassigned</option>{departments.filter(d=>d.active).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className={label}>Encounter type<select className={field} value={encounterForm.encounter_type} onChange={e=>encounterInput('encounter_type',e.target.value)}><option value="outpatient">Outpatient</option><option value="inpatient">Inpatient</option><option value="emergency">Emergency</option><option value="telehealth">Telehealth</option></select></label><label className={label}>Chief complaint<input className={field} value={encounterForm.chief_complaint} onChange={e=>encounterInput('chief_complaint',e.target.value)}/></label><label className={label}>Diagnosis summary<input className={field} value={encounterForm.diagnosis_summary} onChange={e=>encounterInput('diagnosis_summary',e.target.value)}/></label><label className={label}>Treatment plan<input className={field} value={encounterForm.treatment_plan} onChange={e=>encounterInput('treatment_plan',e.target.value)}/></label><label className={`${label} sm:col-span-2`}>Clinical notes<textarea rows={4} className={field} value={encounterForm.clinical_notes} onChange={e=>encounterInput('clinical_notes',e.target.value)}/></label><div className="flex justify-end sm:col-span-2"><button disabled={saving||patients.length===0} className={button}>{saving?'Saving…':'Save clinical record'}</button></div></form>}
            {tab==='team'&&<form onSubmit={saveStaff} className="grid gap-4 sm:grid-cols-2"><label className={label}>Staff Grobaltech account email *<input required type="email" className={field} value={staffForm.email} onChange={e=>setStaffForm(v=>({...v,email:e.target.value}))} placeholder="staff@example.com"/><span className="mt-1 block text-[11px] font-normal text-stone-400">The staff member must first sign in to Grobaltech using this email address.</span></label><label className={label}>Hospital role<select className={field} value={staffForm.role} onChange={e=>setStaffForm(v=>({...v,role:e.target.value}))}>{(role==='hospital_owner'?['hospital_admin','doctor','nurse','midwife','surgeon','anaesthetist','theatre_nurse','cssd_technician','vaccinator','blood_bank_technician','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor']:['doctor','nurse','midwife','surgeon','anaesthetist','theatre_nurse','cssd_technician','vaccinator','blood_bank_technician','receptionist','lab_technician','radiologist','pharmacist','accountant','records_officer','auditor']).map(r=><option key={r} value={r}>{pretty(r)}</option>)}</select></label><div className="flex justify-end sm:col-span-2"><button disabled={saving} className={button}>{saving?'Saving…':'Grant hospital access'}</button></div></form>}\n            {tab==='departments'&&<form onSubmit={saveDepartment} className="grid gap-4 sm:grid-cols-2"><label className={label}>Department name *<input required minLength={2} className={field} value={departmentForm.name} onChange={e=>setDepartmentForm(v=>({...v,name:e.target.value}))}/></label><label className={label}>Department code<input className={field} value={departmentForm.code} onChange={e=>setDepartmentForm(v=>({...v,code:e.target.value.toUpperCase()}))}/></label><div className="flex justify-end sm:col-span-2"><button disabled={saving} className={button}>{saving?'Saving…':'Add department'}</button></div></form>}
          </section>}
          {loading&&hospital?<p className="mt-6 rounded-2xl bg-white p-8 text-center text-sm text-stone-500">Loading hospital records…</p>:tab==='overview'?<div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[{label:'Registered patients',value:patients.length,icon:Users},{label:'Appointments',value:appointments.length,icon:CalendarDays},{label:'Clinical encounters',value:encounters.length,icon:Stethoscope},{label:'Active departments',value:departments.filter(d=>d.active).length,icon:Hospital}].map(card=>{const Icon=card.icon;return <article key={card.label} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-stone-500">{card.label}</span><Icon size={18} className="text-[#9b7654]"/></div><p className="mt-4 text-3xl font-extrabold tabular-nums">{card.value}</p></article>})}
            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:col-span-2 xl:col-span-4"><h3 className="font-extrabold">Upcoming appointments</h3>{appointments.filter(a=>new Date(a.scheduled_at)>=new Date()&&a.status==='scheduled').slice(0,6).length===0?<p className="mt-4 text-sm text-stone-500">No upcoming appointments.</p>:<div className="mt-4 divide-y divide-stone-100">{appointments.filter(a=>new Date(a.scheduled_at)>=new Date()&&a.status==='scheduled').slice(0,6).map(a=><div key={a.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="font-semibold">{patientNames.get(a.patient_id)||'Patient record'}</span><span className="text-stone-500">{new Date(a.scheduled_at).toLocaleString()} · {departmentNames.get(a.department_id||'')||'General'}</span></div>)}</div>}</section>
          </div>:tab==='patients'?<section className="mt-7 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4"><h3 className="font-extrabold">Patient register <span className="ml-1 text-xs font-medium text-stone-400">({patients.length})</span></h3><div className="relative w-full sm:w-72"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"/><input className="w-full rounded-xl border border-stone-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#a17b5a]" placeholder="Search name, patient no. or phone" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-stone-50 text-[10px] uppercase tracking-wider text-stone-500"><tr><th className="px-4 py-3">Patient number</th><th className="px-4 py-3">Patient name</th><th className="px-4 py-3">Sex / DOB</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Blood group</th><th className="px-4 py-3">Registered</th></tr></thead><tbody className="divide-y divide-stone-100">{filteredPatients.map(p=><tr key={p.id}><td className="px-4 py-3 font-bold text-[#79583e]">{p.patient_number}</td><td className="px-4 py-3 font-semibold">{patientNames.get(p.id)}</td><td className="px-4 py-3 text-stone-500">{p.sex?pretty(p.sex):'—'} / {p.date_of_birth||'—'}</td><td className="px-4 py-3 text-stone-500">{p.phone||'—'}</td><td className="px-4 py-3 text-stone-500">{p.blood_group||'—'}</td><td className="px-4 py-3 text-stone-500">{new Date(p.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div>{filteredPatients.length===0&&<p className="p-8 text-center text-sm text-stone-500">No patient records match this search.</p>}</section>:tab==='appointments'?<section className="mt-7 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><h3 className="font-extrabold">Appointment schedule</h3></div>{appointments.length===0?<p className="p-8 text-center text-sm text-stone-500">No appointments have been scheduled.</p>:<div className="divide-y divide-stone-100">{appointments.map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-bold">{patientNames.get(a.patient_id)||'Patient record'}</p><p className="mt-1 text-xs text-stone-500">{new Date(a.scheduled_at).toLocaleString()} · {a.duration_minutes} minutes · {departmentNames.get(a.department_id||'')||'General'}</p><p className="mt-1 text-xs text-stone-400">{a.reason||'No visit reason supplied'}</p></div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-stone-100 px-3 py-1.5 text-[10px] font-bold uppercase text-stone-600">{pretty(a.status)}</span>{canSchedule(role)&&a.status==='scheduled'&&<><button disabled={saving} onClick={()=>void updateRecordStatus('hospital_appointments',a.id,'checked_in')} className="rounded-lg border border-stone-200 px-3 py-1.5 text-[10px] font-bold text-stone-600 disabled:opacity-50">Check in</button><button disabled={saving} onClick={()=>void updateRecordStatus('hospital_appointments',a.id,'cancelled')} className="rounded-lg border border-rose-200 px-3 py-1.5 text-[10px] font-bold text-rose-600 disabled:opacity-50">Cancel</button></>}{canSchedule(role)&&a.status==='checked_in'&&<button disabled={saving} onClick={()=>void updateRecordStatus('hospital_appointments',a.id,'completed')} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-50">Complete</button>}</div></article>)}</div>}</section>:tab==='clinical'?<section className="mt-7 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><h3 className="font-extrabold">Clinical encounters</h3></div>{encounters.length===0?<p className="p-8 text-center text-sm text-stone-500">No clinical encounters recorded.</p>:<div className="divide-y divide-stone-100">{encounters.map(e=><article key={e.id} className="p-5"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-bold">{patientNames.get(e.patient_id)||'Patient record'}</p><p className="mt-1 text-xs text-stone-500">{pretty(e.encounter_type)} · {departmentNames.get(e.department_id||'')||'General'} · {new Date(e.recorded_at).toLocaleString()}</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-stone-100 px-3 py-1 text-[10px] font-bold uppercase text-stone-600">{pretty(e.status)}</span>{canWriteClinical(role)&&e.status!=='completed'&&e.status!=='cancelled'&&<><button disabled={saving} onClick={()=>void updateRecordStatus('hospital_encounters',e.id,'completed')} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[10px] font-bold text-white disabled:opacity-50">Complete</button><button disabled={saving} onClick={()=>void updateRecordStatus('hospital_encounters',e.id,'in_progress')} className="rounded-lg border border-stone-200 px-3 py-1.5 text-[10px] font-bold text-stone-600 disabled:opacity-50">In progress</button></>}</div></div><div className="mt-3 grid gap-3 text-sm sm:grid-cols-3"><p><b className="block text-[10px] uppercase text-stone-400">Chief complaint</b>{e.chief_complaint||'—'}</p><p><b className="block text-[10px] uppercase text-stone-400">Diagnosis</b>{e.diagnosis_summary||'—'}</p><p><b className="block text-[10px] uppercase text-stone-400">Treatment plan</b>{e.treatment_plan||'—'}</p></div></article>)}</div>}</section>:tab==='branding'?<TenantBrandingSettings tenantType="hospital" tenantId={hospital.id} tenantName={hospital.name} userRole={role} onBrandingChange={setBranding}/>:tab==='team'?<section className="mt-7 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><h3 className="font-extrabold">Hospital staff access <span className="ml-1 text-xs font-medium text-stone-400">({staff.length})</span></h3><p className="mt-1 text-xs text-stone-500">Grant access to existing Grobaltech accounts and suspend access when staff leave.</p></div>{staff.length===0?<p className="p-8 text-center text-sm text-stone-500">No staff memberships found.</p>:<div className="divide-y divide-stone-100">{staff.map(member=><article key={member.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{member.email||member.user_id}</p><p className="mt-1 text-xs text-stone-500">{pretty(member.role)} · {member.user_id.slice(0,8)}…</p></div><div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${member.active?'bg-emerald-50 text-emerald-700':'bg-stone-100 text-stone-500'}`}>{member.active?'Active':'Suspended'}</span>{member.role!=='hospital_owner'&&<button disabled={saving||(role!=='hospital_owner'&&member.role==='hospital_admin')} onClick={()=>void setStaffActive(member,!member.active)} className="rounded-lg border border-stone-200 px-3 py-1.5 text-[10px] font-bold text-stone-600 disabled:opacity-40">{member.active?'Suspend':'Restore'}</button>}</div></article>)}</div>}</section>:<section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{departments.map(d=><article key={d.id} className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex items-center justify-between"><h3 className="font-extrabold">{d.name}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${d.active?'bg-emerald-50 text-emerald-700':'bg-stone-100 text-stone-500'}`}>{d.active?'Active':'Inactive'}</span></div><p className="mt-2 text-xs text-stone-500">{d.code||'No department code'}</p></article>)}{departments.length===0&&<p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500 sm:col-span-2 xl:col-span-3">No departments have been configured yet.</p>}</section>}
          <footer className="mt-9 flex flex-wrap justify-between gap-2 border-t border-stone-200 pt-5 text-[10px] text-stone-400"><span>Grobaltech Technologies · Hospital EMR</span><span>Hospital data is isolated by tenant access policies</span></footer>
        </div>
      </section>
    </div>
  </main>
}
