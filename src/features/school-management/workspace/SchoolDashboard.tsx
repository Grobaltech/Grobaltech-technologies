import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BookOpen, Building2, Boxes, Bus, CalendarDays, FileBarChart, MessageSquare, CalendarCheck, Check, ChevronDown, ChevronRight, ClipboardList, BrainCircuit, FilePlus2,
  ExternalLink, Globe2, GraduationCap, LayoutDashboard, LogOut,
  Menu, Palette, Save, Search, Settings2, ShieldCheck, Sparkles, Users, UserRoundCheck, Wallet, X
} from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { resolveDashboardDestination } from '../../../lib/dashboard-routing'
import { OwlCarousel, WebsiteMotionRoot } from '../../../components/website/WebsiteEffects'
import WebsiteStudio from '../../../components/website/WebsiteStudio'
import SchoolOperations from '../operations/SchoolOperations'
import SchoolAcademicWorkflow from '../academic/SchoolAcademicWorkflow'
import SchoolSyllabusWorkflow from '../academic/SchoolSyllabusWorkflow'
import SchoolSubjectPolicy from '../academic/SchoolSubjectPolicy'
import SchoolRoleHome from '../dashboard/SchoolRoleHome'
import SchoolRegisters from '../students/SchoolRegisters'
import StudentProfiles from '../students/StudentProfiles'
import LearnerAdmissions from '../admissions/LearnerAdmissions'
import SchoolAttendance from '../attendance/SchoolAttendance'
import SchoolLibrary from '../library/SchoolLibrary'
import SchoolBoarding from '../boarding/SchoolBoarding'
import SchoolTransport from '../transport/SchoolTransport'
import SchoolInventory from '../inventory/SchoolInventory'
import SchoolCommunications from '../communications/SchoolCommunications'
import SchoolReports from '../reports/SchoolReports'
import SchoolAIHub from '../ai/SchoolAIHub'
import SchoolEmblemUpload from './SchoolEmblemUpload'
import SchoolOperationalSettings from '../settings/SchoolOperationalSettings'

type School = { id: string; name: string; slug: string; status: string; address?: string | null; district?: string | null; country?: string | null; contact_phone?: string | null; contact_email?: string | null; school_category?: 'nursery_primary'|'secondary'|'combined'|null }
type Membership = { school_id: string; role: string; school: School | null }
type Branding = { logo_url: string | null; primary_color: string; secondary_color: string; accent_color: string; font_family: string; corner_style: 'rounded'|'soft'|'square' }
type Metrics = { students: number; staff: number; classes: number; academicYears: number }
type Section = 'overview'|'themes'|'website'|'brand'|'students'|'student-profiles'|'admissions'|'staff'|'academics'|'syllabuses'|'subject-policy'|'timetable'|'examinations'|'registers'|'prefects'|'attendance'|'library'|'boarding'|'transport'|'inventory'|'communications'|'reports'|'report-cards'|'ai'|'finance'|'settings'|'users'
type WebsiteTheme = { id: string; name: string; category: string; description: string; colors: [string,string,string]; tag: string }
type HeaderIdentity = { mode:'full'|'custom'|'logo'; displayName:string; tagline:string; fontSize:number; maxWidth:number }
const defaultHeaderIdentity:HeaderIdentity={mode:'custom',displayName:'',tagline:'Learning • Growing • Thriving',fontSize:19,maxWidth:190}
const websiteThemes: WebsiteTheme[] = [
  { id:'nursery-playful', name:'Little Explorers', category:'Nursery & Kindergarten', description:'A cheerful, playful design for early learning, playgroups and kindergarten communities.', colors:['#E91E63','#4B176E','#FFD600'], tag:'Ready-to-edit Kiddino demo' },
  { id:'primary-discovery', name:'Bright Futures', category:'Primary School', description:'A welcoming academic layout for school life, learning programmes, achievements and admissions.', colors:['#2476B9','#17334D','#F3B544'], tag:'Coming next' },
  { id:'secondary-academic', name:'Campus Edge', category:'Secondary School', description:'A confident, structured design for academics, departments, student life and leadership.', colors:['#174A73','#102B43','#C8A45D'], tag:'Coming next' },
  { id:'institution-modern', name:'Modern Institution', category:'College & Institution', description:'A clean, editorial design for programmes, facilities, research and institutional news.', colors:['#3157D5','#13213C','#56B9A8'], tag:'Coming next' },
]

const defaultBrand: Branding = { logo_url: null, primary_color: '#E91E63', secondary_color: '#4B176E', accent_color: '#FFD600', font_family: 'Nunito', corner_style: 'rounded' }
function BrandColorControl({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){
  const safe=value.match(/^#[0-9a-f]{6}$/i)?value.toUpperCase():'#000000'
  const [hexDraft,setHexDraft]=useState(safe)
  useEffect(()=>setHexDraft(safe),[safe])
  const rgb=[1,3,5].map(index=>parseInt(safe.slice(index,index+2),16))
  const updateRgb=(index:number,next:number)=>{
    if(!Number.isFinite(next)||next<0||next>255)return
    const channels=[...rgb];channels[index]=next
    onChange('#'+channels.map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase())
  }
  return <div className="rounded-2xl border border-slate-200 p-3">
    <label className="block text-sm font-semibold text-slate-700">{label}</label>
    <div className="mt-2 flex items-center gap-3">
      <input aria-label={label+' colour picker'} type="color" value={safe} onChange={e=>onChange(e.target.value.toUpperCase())} className="h-11 w-14 cursor-pointer rounded-lg border-0 bg-transparent p-0"/>
      <label className="min-w-0 flex-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">HEX
        <input aria-label={label+' HEX colour'} value={hexDraft} maxLength={7} onChange={e=>{const next=e.target.value.trim();setHexDraft(next);if(/^#[0-9a-f]{6}$/i.test(next))onChange(next.toUpperCase())}} onBlur={()=>{if(!/^#[0-9a-f]{6}$/i.test(hexDraft))setHexDraft(safe)}} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-sm font-bold text-slate-800 outline-none focus:border-[var(--school-primary)]"/>
      </label>
    </div>
    <div className="mt-3 grid grid-cols-3 gap-2">{['R','G','B'].map((channel,index)=><label key={channel} className="text-[10px] font-bold uppercase text-slate-400">{channel}
      <input aria-label={label+' '+channel+' value'} type="number" min="0" max="255" value={rgb[index]} onChange={e=>updateRgb(index,Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-sm font-semibold text-slate-800 outline-none focus:border-[var(--school-primary)]"/>
    </label>)}</div>
  </div>
}

const roleNames: Record<string,string> = {
  owner:'School Director', school_director:'School Director',
  admin:'Headteacher', headteacher:'Headteacher',
  deputy_headteacher:'Deputy Headteacher',
  director_of_studies:'Director of Studies',
  assistant_director_of_studies:'Assistant Director of Studies',
  bursar:'Bursar', assistant_bursar:'Assistant Bursar',
  registrar:'Registrar', secretary:'Secretary',
  assistant_secretary:'Assistant Secretary / Secretarial Assistant',
  librarian:'Librarian', assistant_librarian:'Assistant Librarian',
  boarding_master:'Boarding Master', assistant_boarding_master:'Assistant Boarding Master',
  transport_manager:'Transport Manager', driver:'Driver', transport_attendant:'Transport Attendant',
  storekeeper:'Storekeeper', procurement_officer:'Procurement Officer', asset_manager:'Asset Manager',
  class_teacher:'Class Teacher', subject_teacher:'Subject Teacher',
  teacher:'Teacher (General / Assistant Teacher)', general_teacher:'Teacher (General / Assistant Teacher)',
  catering:'Catering', sports:'Sports', staff:'School Staff'
}
const leadership = ['owner','school_director','admin','headteacher']
const academicLeaders = [...leadership,'deputy_headteacher','director_of_studies','assistant_director_of_studies']
const academics = [...academicLeaders,'registrar','secretary','assistant_secretary','class_teacher','subject_teacher','teacher','general_teacher']
const attendanceRoles = [...leadership,'deputy_headteacher','registrar','class_teacher','subject_teacher','teacher','general_teacher']
const finance = ['owner','school_director','admin','headteacher','bursar','assistant_bursar']
const staffDirectory = leadership
const navItems: { id: Section; label: string; icon: typeof LayoutDashboard; roles: string[] }[] = [
  { id:'overview', label:'Overview', icon:LayoutDashboard, roles:['*'] },
  { id:'students', label:'Students & guardians', icon:GraduationCap, roles:[...academics,'assistant_secretary','staff'] },
  { id:'admissions', label:'Learner admissions', icon:FilePlus2, roles:[...academics,'bursar','assistant_bursar','secretary','assistant_secretary'] },
  { id:'student-profiles', label:'Student 360 – Student search', icon:UserRoundCheck, roles:[...academics,'assistant_secretary'] },
  { id:'staff', label:'Staff management', icon:Users, roles:staffDirectory },
  { id:'users', label:'User & role management', icon:ShieldCheck, roles:['owner','school_director','admin','headteacher'] },
  { id:'academics', label:'Academics', icon:BookOpen, roles:academicLeaders },
  { id:'syllabuses', label:'Subject syllabuses', icon:BookOpen, roles:['director_of_studies','class_teacher','subject_teacher','teacher','general_teacher'] },
  { id:'subject-policy', label:'Subject selection policy', icon:Settings2, roles:leadership },
  { id:'timetable', label:'Timetable & teaching', icon:CalendarDays, roles:academicLeaders },
  { id:'examinations', label:'Examinations & results', icon:ClipboardList, roles:academics },
  { id:'registers', label:'Class registers & lists', icon:Users, roles:academics },
  { id:'attendance', label:'Attendance', icon:CalendarCheck, roles:attendanceRoles },
  { id:'library', label:'Library', icon:BookOpen, roles:[...leadership,'librarian','assistant_librarian'] },
  { id:'boarding', label:'Boarding', icon:Building2, roles:[...leadership,'boarding_master','assistant_boarding_master'] },
  { id:'transport', label:'Transport', icon:Bus, roles:[...leadership,'transport_manager','driver','transport_attendant'] },
  { id:'inventory', label:'Inventory & assets', icon:Boxes, roles:[...leadership,'storekeeper','procurement_officer','asset_manager'] },
  { id:'communications', label:'Communications', icon:MessageSquare, roles:[...academics,'bursar','assistant_bursar','librarian','assistant_librarian','boarding_master','assistant_boarding_master','transport_manager','driver','transport_attendant','storekeeper','procurement_officer','asset_manager','catering','sports','staff'] },
  { id:'reports', label:'Reports & analytics', icon:FileBarChart, roles:[...academicLeaders,'registrar','secretary','assistant_secretary','bursar','assistant_bursar'] },
  { id:'report-cards', label:'Learner report cards', icon:FileBarChart, roles:[...academics] },
  { id:'ai', label:'AI assistants', icon:BrainCircuit, roles:academics },
  { id:'prefects', label:'Prefects', icon:UserRoundCheck, roles:academicLeaders },
  { id:'finance', label:'Fees & finance', icon:Wallet, roles:finance },
  { id:'themes', label:'Website themes', icon:Sparkles, roles:leadership },
  { id:'website', label:'Website studio', icon:Globe2, roles:leadership },
  { id:'brand', label:'Brand & identity', icon:Palette, roles:leadership },
  { id:'settings', label:'School settings', icon:Settings2, roles:leadership },
]

const navGroups: { id:string; label:string; items:Section[] }[] = [
  { id:'dashboard', label:'Dashboard', items:['overview'] },
  { id:'people', label:'People & administration', items:['students','admissions','student-profiles','staff','users','subject-policy'] },
  { id:'learning', label:'Teaching & learning', items:['academics','syllabuses','timetable','examinations','registers','attendance','prefects'] },
  { id:'services', label:'School services', items:['library','boarding','transport','inventory','finance'] },
  { id:'insights', label:'Communication & insights', items:['communications','reports','report-cards','ai'] },
  { id:'website', label:'Website & settings', items:['themes','website','brand','settings'] },
]

export type SchoolPortalType = 'administrators' | 'teachers' | 'non-teaching'

const portalRoleGroups: Record<SchoolPortalType, string[]> = {
  administrators: ['owner','school_director','admin','headteacher','deputy_headteacher','director_of_studies','assistant_director_of_studies'],
  teachers: ['class_teacher','subject_teacher','teacher','general_teacher'],
  'non-teaching': ['bursar','assistant_bursar','registrar','secretary','assistant_secretary','librarian','assistant_librarian','boarding_master','assistant_boarding_master','transport_manager','driver','transport_attendant','storekeeper','procurement_officer','asset_manager','catering','sports','staff'],
}

export default function SchoolDashboard({ portalType, schoolSlug }: { portalType?: SchoolPortalType; schoolSlug?: string }) {
  const navigate = useNavigate()
  const [memberships,setMemberships] = useState<Membership[]>([])
  const [schoolId,setSchoolId] = useState('')
  const [section,setSection] = useState<Section>('overview')
  const [brand,setBrand] = useState<Branding>(defaultBrand)
  const [selectedTheme,setSelectedTheme] = useState('nursery-playful')
  const [websiteThemeSettings,setWebsiteThemeSettings] = useState<Record<string,unknown>>({})
  const [headerIdentity,setHeaderIdentity] = useState<HeaderIdentity>(defaultHeaderIdentity)
  const [metrics,setMetrics] = useState<Metrics>({students:0,staff:0,classes:0,academicYears:0})
  const [loading,setLoading] = useState(true)
  const [saving,setSaving] = useState(false)
  const [mobileMenu,setMobileMenu] = useState(false)
  const [navSearch,setNavSearch] = useState('')
  const [expandedGroups,setExpandedGroups] = useState<string[]>(['dashboard'])
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [userEmail,setUserEmail] = useState('')
  const [platformAdminMode,setPlatformAdminMode] = useState(false)
  const [selectedRole,setSelectedRole] = useState<string | null>(null)
  const [operationalModules,setOperationalModules] = useState<{disabled:string[];boardingEnabled:boolean;transportEnabled:boolean}>({disabled:[],boardingEnabled:true,transportEnabled:true})

  const activeMembership = memberships.find(item=>item.school_id===schoolId) || memberships[0]
  const activeSchool = activeMembership?.school
  const assignedRoles = useMemo(()=>[...new Set(memberships.filter(m=>m.school_id===schoolId).map(m=>m.role))],[memberships,schoolId])
  const roles = useMemo(()=>selectedRole ? [selectedRole] : [],[selectedRole])
  const visibleNav = navItems.filter(item=>{
    if(!(item.roles.includes('*')||item.roles.some(role=>roles.includes(role))))return false
    if(item.id==='subject-policy'&&!['secondary','combined'].includes(activeSchool?.school_category||''))return false
    if(item.id!=='settings'&&operationalModules.disabled.includes(item.id))return false
    if(item.id==='boarding'&&!operationalModules.boardingEnabled)return false
    if(item.id==='transport'&&!operationalModules.transportEnabled)return false
    return true
  })
  const visibleNavGroups = navGroups.map(group => ({ ...group, items: visibleNav.filter(item => group.items.includes(item.id)).filter(item => !navSearch.trim() || item.label.toLowerCase().includes(navSearch.trim().toLowerCase())) })).filter(group => group.items.length > 0)
  const themeStyle = { '--school-primary':brand.primary_color, '--school-secondary':brand.secondary_color, '--school-accent':brand.accent_color, fontFamily:brand.font_family } as CSSProperties

  const loadSchoolData = useCallback(async (id: string) => {
    setError('')
    const [brandingResult,studentsResult,staffResult,classesResult,yearsResult,websiteSettingsResult,operationalSettingsResult] = await Promise.all([
      supabase.from('school_branding').select('logo_url,primary_color,secondary_color,accent_color,font_family,corner_style').eq('school_id',id).maybeSingle(),
      supabase.from('students').select('id',{count:'exact',head:true}).eq('school_id',id),
      supabase.from('school_members').select('user_id',{count:'exact',head:true}).eq('school_id',id).eq('active',true),
      supabase.from('classes').select('id',{count:'exact',head:true}).eq('school_id',id),
      supabase.from('academic_years').select('id',{count:'exact',head:true}).eq('school_id',id),
      supabase.from('school_website_settings').select('theme_id,theme_settings').eq('school_id',id).maybeSingle(),
      supabase.from('school_operational_settings').select('settings').eq('school_id',id).maybeSingle(),
    ])
    if (brandingResult.error) throw brandingResult.error
    if (studentsResult.error) throw studentsResult.error
    if (staffResult.error) throw staffResult.error
    if (classesResult.error) throw classesResult.error
    if (yearsResult.error) throw yearsResult.error
    if (websiteSettingsResult.error) throw websiteSettingsResult.error
    if (operationalSettingsResult.error) throw operationalSettingsResult.error
    const operational=operationalSettingsResult.data?.settings||{}
    const disabled=Array.isArray(operational.modules?.disabled)?operational.modules.disabled.filter((x:unknown)=>typeof x==='string'):[]
    setOperationalModules({disabled,boardingEnabled:operational.boarding?.enabled!==false,transportEnabled:operational.transport?.enabled!==false})
    setBrand(brandingResult.data ? brandingResult.data as Branding : defaultBrand)
    setSelectedTheme(websiteSettingsResult.data?.theme_id || 'nursery-playful')
    const savedThemeSettings=(websiteSettingsResult.data?.theme_settings||{}) as Record<string,unknown>
    setWebsiteThemeSettings(savedThemeSettings)
    setHeaderIdentity({...defaultHeaderIdentity,...((savedThemeSettings.header_identity||{}) as Partial<HeaderIdentity>)})
    setMetrics({students:studentsResult.count||0,staff:staffResult.count||0,classes:classesResult.count||0,academicYears:yearsResult.count||0})
  },[])

  useEffect(()=>{
    let active=true
    async function init(){
      const {data:auth}=await supabase.auth.getUser()
      if(!auth.user){navigate('/schools/login',{replace:true});return}
      setUserEmail(auth.user.email||'')
      try{
        const {data:platformAdmin}=await supabase.from('platform_admins').select('role,active').eq('user_id',auth.user.id).maybeSingle()
        if(platformAdmin?.active && platformAdmin.role === 'super_admin'){
          let requestedSchoolId=new URLSearchParams(window.location.search).get('schoolId') || ''
          if(schoolSlug){const {data:schoolBySlug}=await supabase.from('schools').select('id').eq('slug',schoolSlug).is('deleted_at',null).maybeSingle();requestedSchoolId=schoolBySlug?.id||''}
          if(!requestedSchoolId){navigate('/platform/schools',{replace:true});return}
          const {data:school,error:schoolError}=await supabase.from('schools').select('id,name,slug,status,address,district,country,contact_phone,contact_email,school_category').eq('id',requestedSchoolId).is('deleted_at',null).maybeSingle()
          if(schoolError)throw schoolError
          if(!school)throw new Error('The selected school tenant could not be found.')
          if(!active)return
          setPlatformAdminMode(true)
          setSelectedRole('owner')
          const adminMembership:Membership={school_id:school.id,role:'owner',school}
          setMemberships([adminMembership])
          setSchoolId(school.id)
          await loadSchoolData(school.id)
        }else{
          const destination=await resolveDashboardDestination(auth.user.id)
          if(destination.kind!=='school'){navigate(destination.path,{replace:true});return}
          const {data,error:memberError}=await supabase.from('school_members').select('school_id,role,schools(id,name,slug,status,address,district,country,contact_phone,contact_email,school_category)').eq('user_id',auth.user.id).eq('active',true)
          if(memberError)throw memberError
          const allItems=(data||[]).map((item:any)=>({school_id:item.school_id,role:item.role,school:Array.isArray(item.schools)?item.schools[0]||null:item.schools||null})) as Membership[]
          const items=portalType ? allItems.filter(item=>portalRoleGroups[portalType].includes(item.role)) : allItems
          if(!active)return
          setMemberships(items)
          if(portalType && !items.length)throw new Error('Your account does not have an active role assigned to this portal. Please use the portal matching your school appointment or contact the school administrator.')
          if(items.length){
            const params=new URLSearchParams(window.location.search)
            const requestedSchool=params.get('schoolId')
            const requestedRole=params.get('role')
            const routeMembership=schoolSlug?items.find(item=>item.school?.slug===schoolSlug):null
            if(schoolSlug&&!routeMembership)throw new Error('Your account does not have an active appointment at this school.')
            const chosenSchool=routeMembership?.school_id||items.find(item=>item.school_id===requestedSchool)?.school_id||items[0].school_id
            setSchoolId(chosenSchool)
            if(requestedRole && items.some(item=>item.school_id===chosenSchool&&item.role===requestedRole)){
              const {error:roleError}=await supabase.rpc('set_active_school_role',{p_school_id:chosenSchool,p_role:requestedRole})
              if(roleError)throw roleError
              if(active)setSelectedRole(requestedRole)
            }else{
              const {error:clearError}=await supabase.rpc('set_active_school_role',{p_school_id:chosenSchool,p_role:null})
              if(clearError)throw clearError
              if(active)setSelectedRole(null)
            }
            await loadSchoolData(chosenSchool)
          }
        }
      }catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load your school workspace.')}
      finally{if(active)setLoading(false)}
    }
    void init()
    return()=>{active=false}
  },[navigate,loadSchoolData,schoolSlug])

  async function changeSchool(id:string){setSchoolId(id);setSelectedRole(null);setLoading(true);setNotice('');try{const {error:clearError}=await supabase.rpc('set_active_school_role',{p_school_id:id,p_role:null});if(clearError)throw clearError;await loadSchoolData(id);const nextSlug=memberships.find(item=>item.school_id===id)?.school?.slug;if(portalType&&nextSlug)navigate('/school/'+encodeURIComponent(nextSlug)+'/portal/'+portalType,{replace:true})}catch(err){setError(err instanceof Error?err.message:'Unable to load this school.')}finally{setLoading(false)}}
  async function chooseRole(role:string){
    if(!schoolId||!assignedRoles.includes(role))return
    setSaving(true);setError('')
    const {error:roleError}=await supabase.rpc('set_active_school_role',{p_school_id:schoolId,p_role:role})
    if(roleError){setError(roleError.message);setSaving(false);return}
    setSelectedRole(role)
    const activeSlug=memberships.find(item=>item.school_id===schoolId)?.school?.slug
    navigate(portalType&&activeSlug?'/school/'+encodeURIComponent(activeSlug)+'/portal/'+portalType+'?role='+encodeURIComponent(role):(portalType ? '/schools/'+portalType : '/schools/dashboard')+'?schoolId='+encodeURIComponent(schoolId)+'&role='+encodeURIComponent(role),{replace:true})
    setSaving(false)
  }
  async function switchRole(){
    const {error:clearError}=await supabase.rpc('set_active_school_role',{p_school_id:schoolId,p_role:null})
    if(clearError){setError(clearError.message);return}
    setSelectedRole(null);setSection('overview');setNotice('')
    const activeSlug=memberships.find(item=>item.school_id===schoolId)?.school?.slug
    navigate(portalType&&activeSlug?'/school/'+encodeURIComponent(activeSlug)+'/portal/'+portalType:(portalType ? '/schools/'+portalType : '/schools/dashboard')+'?schoolId='+encodeURIComponent(schoolId),{replace:true})
  }
  async function signOut(){await supabase.auth.signOut();navigate('/schools/login',{replace:true})}
  async function applyWebsiteTheme(themeId:string){if(!activeSchool)return;setSaving(true);setError('');setNotice('');const {error:themeError}=await supabase.from('school_website_settings').upsert({school_id:activeSchool.id,theme_id:themeId,updated_at:new Date().toISOString()},{onConflict:'school_id'});if(themeError)setError(themeError.message);else{setSelectedTheme(themeId);setNotice('Website theme selected for this school. You can now customize its identity and build your pages.')}setSaving(false)}
  async function saveBrand(event:FormEvent){event.preventDefault();if(!activeSchool)return;setSaving(true);setError('');setNotice('');const [brandingSave,settingsSave]=await Promise.all([supabase.from('school_branding').upsert({school_id:activeSchool.id,...brand,updated_at:new Date().toISOString()},{onConflict:'school_id'}),supabase.from('school_website_settings').upsert({school_id:activeSchool.id,theme_id:selectedTheme,theme_settings:{...websiteThemeSettings,header_identity:headerIdentity},updated_at:new Date().toISOString()},{onConflict:'school_id'})]);if(brandingSave.error||settingsSave.error)setError(brandingSave.error?.message||settingsSave.error?.message||'Unable to save identity settings.');else{setWebsiteThemeSettings(current=>({...current,header_identity:headerIdentity}));setNotice('Your school identity and mobile header display settings have been saved.')}setSaving(false)}

  if(loading)return <main className="min-h-screen grid place-items-center bg-slate-50 text-slate-500">Preparing your school workspace…</main>
  if(!activeSchool)return <main className="min-h-screen grid place-items-center bg-slate-50 p-6"><div className="max-w-lg rounded-3xl bg-white p-8 text-center shadow-sm"><Building2 className="mx-auto text-slate-400" size={36}/><h1 className="mt-4 text-xl font-bold">No active school workspace</h1><p className="mt-2 text-sm text-slate-500">Your account is signed in, but it has no active school membership yet. Contact the school owner or Grobaltech support.</p><button onClick={signOut} className="mt-5 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">Sign out</button></div></main>
  if(!platformAdminMode&&!selectedRole)return <main className="min-h-screen bg-[#f4f6fa] px-4 py-10 text-slate-900 sm:px-6"><div className="mx-auto max-w-5xl"><div className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-blue-700">Grobaltech school system</p><h1 className="mt-2 text-3xl font-black">Choose your workspace role</h1><p className="mt-2 text-sm text-slate-500">Select the responsibility you want to work under. Your access will be limited to this selected role.</p></div><button onClick={signOut} className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600">Sign out</button></div>{memberships.length>1&&<div className="mb-6 max-w-md"><label className="mb-2 block text-sm font-bold">Choose school</label><select value={schoolId} onChange={e=>void changeSchool(e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-semibold">{memberships.map(m=><option key={m.school_id} value={m.school_id}>{m.school?.name||'School'}</option>)}</select></div>}<section className="mb-6 rounded-3xl bg-slate-900 p-6 text-white"><p className="text-xs font-bold uppercase tracking-wider text-white/60">Selected school</p><h2 className="mt-2 text-2xl font-extrabold">{activeSchool.name}</h2><p className="mt-1 text-sm text-white/60">{assignedRoles.length} assigned role{assignedRoles.length===1?'':'s'} available</p></section>{error&&<div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{assignedRoles.map(role=><button key={role} disabled={saving} onClick={()=>void chooseRole(role)} className="group rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-lg disabled:opacity-50"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-blue-700"><ShieldCheck size={21}/></span><h3 className="mt-4 font-extrabold">{roleNames[role]||role.replaceAll('_',' ')}</h3><p className="mt-1 text-xs leading-5 text-slate-500">Enter the {roleNames[role]||role.replaceAll('_',' ')} workspace with permissions assigned to this role.</p><span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-blue-700">{saving?'Opening…':'Continue'} <ChevronRight size={14}/></span></button>)}</div></div></main>

  const panelClass='rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'
  const headingClass='text-lg font-extrabold tracking-tight text-slate-900'
  const navButton=(item:typeof navItems[number])=>{const Icon=item.icon;return <button key={item.id} onClick={()=>{setMobileMenu(false);if(item.id==='users'){navigate('/schools/users?schoolId='+encodeURIComponent(schoolId));return}setSection(item.id);setNotice('');setError('')}} className={`flex w-full items-center gap-3 rounded-r-full border-l-[3px] px-3 py-2 text-left text-sm font-medium transition ${section===item.id?'border-[var(--school-primary)] bg-white text-[var(--school-primary)]':'border-transparent text-slate-600 hover:border-slate-300 hover:bg-white/70 hover:text-slate-900'}`}><Icon size={18}/>{item.label}{section===item.id&&<ChevronRight className="ml-auto" size={16}/>}</button>}
  return <div style={themeStyle} className="min-h-screen bg-[#f4f6fa] text-slate-900">
    {mobileMenu&&<button aria-label="Close menu" onClick={()=>setMobileMenu(false)} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"/>}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[278px] flex-col border-r border-slate-200 bg-[#F7F9FC] p-4 transition-transform lg:translate-x-0 ${mobileMenu?'translate-x-0':'-translate-x-full'}`}>
      <div className="flex items-center gap-3 px-2 py-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--school-primary)] text-white"><GraduationCap size={23}/></div><div className="min-w-0"><p className="truncate text-sm font-extrabold">{activeSchool.name}</p><p className="text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">School workspace</p></div><button onClick={()=>setMobileMenu(false)} className="ml-auto rounded-lg p-2 text-slate-400 lg:hidden"><X size={18}/></button></div>
      {memberships.length>1&&<div className="relative mt-3"><label className="mb-1 block px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Switch school</label><select value={schoolId} onChange={e=>void changeSchool(e.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 pr-8 text-sm font-semibold outline-none focus:border-[var(--school-primary)]">{memberships.map(m=><option key={m.school_id} value={m.school_id}>{m.school?.name||'School'}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-8 text-slate-400" size={15}/></div>}
       <div className="mt-5 px-1"><label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-400"><Search size={16}/><input value={navSearch} onChange={e=>setNavSearch(e.target.value)} placeholder="Find a school tool" className="min-w-0 w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"/></label></div>
       <div className="mt-5 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">{visibleNavGroups.map(group=>{const expanded=!!navSearch.trim()||expandedGroups.includes(group.id);return <section key={group.id} className="rounded-2xl"><button type="button" onClick={()=>setExpandedGroups(current=>current.includes(group.id)?current.filter(id=>id!==group.id):[...current,group.id])} aria-expanded={expanded} className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[11px] font-extrabold uppercase tracking-[.12em] text-slate-500 transition hover:bg-white"><span>{group.label}</span><ChevronDown size={15} className={`transition-transform ${expanded?'rotate-180':''}`}/></button>{expanded&&<nav className="mt-1 space-y-1">{group.items.map(navButton)}</nav>}</section>})}{!visibleNavGroups.length&&<p className="px-3 py-4 text-xs leading-5 text-slate-400">No matching tools for this role.</p>}</div>
      <div className="mt-auto space-y-2 border-t border-slate-100 pt-4"><div className="rounded-2xl bg-slate-50 p-3"><div className="flex items-center gap-2 text-xs font-bold text-slate-700"><ShieldCheck size={15} className="text-[var(--school-primary)]"/>{platformAdminMode?'Grobaltech Super Administrator':roles.map(r=>roleNames[r]||r).join(' · ')}</div><p className="mt-1 truncate text-[11px] text-slate-400">{userEmail}</p></div>{platformAdminMode?<Link to="/platform/schools" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[var(--school-primary)] hover:bg-slate-50"><ExternalLink size={17}/> Return to platform</Link>:<Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50"><ExternalLink size={17}/> Grobaltech website</Link>}<button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600"><LogOut size={17}/> Sign out</button></div>
    </aside>
    <main className="min-h-screen lg:pl-[278px]">
      <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 shadow-sm backdrop-blur-xl sm:px-7">
        <div className="flex min-w-0 items-center gap-3"><button onClick={()=>setMobileMenu(true)} className="rounded-xl border border-slate-200 p-2.5 text-slate-600 lg:hidden"><Menu size={19}/></button><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-400">{activeSchool.name} <span className="px-1">/</span> {visibleNav.find(n=>n.id===section)?.label}</p><h1 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl">{section==='overview'?'Good day':visibleNav.find(n=>n.id===section)?.label}</h1></div></div>
        <div className="flex items-center gap-2"><span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 sm:inline-flex"><span className="mr-2 h-1.5 w-1.5 self-center rounded-full bg-emerald-500"/>{activeSchool.status.replaceAll('_',' ')}</span>{!platformAdminMode&&<button type="button" onClick={()=>void switchRole()} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Switch role</button>}<div className="grid h-9 w-9 place-items-center rounded-full bg-[var(--school-secondary)] text-xs font-extrabold text-white">{activeSchool.name.slice(0,1).toUpperCase()}</div><button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"><LogOut size={15}/><span className="hidden sm:inline">Sign out</span></button></div>
      </header>
      <div className="mx-auto max-w-[1600px] p-4 sm:p-7 xl:p-9">
        {error&&<div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {notice&&<div role="status" className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"><Check size={17}/>{notice}</div>}
        {section==='overview'&&<><SchoolRoleHome schoolName={activeSchool.name} role={roles[0]||'staff'} roles={roles} metrics={metrics} onNavigate={target=>{setSection(target);setNotice('');setError('')}}/>{roles.some(role=>academics.includes(role))&&<button type="button" onClick={()=>{setSection('ai');setNotice('');setError('')}} className="mt-5 flex w-full items-center gap-4 rounded-3xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white p-5 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-600 text-white"><BrainCircuit size={23}/></span><span className="min-w-0 flex-1"><strong className="block text-sm font-extrabold text-slate-900">Explore School AI assistants</strong><span className="mt-1 block text-xs leading-5 text-slate-600">Open the AI tools available to your selected school role, including academic, teaching and administration support.</span></span><span className="text-sm font-bold text-indigo-700">Open AI →</span></button>}</>}
        {section==='brand'&&<div className="grid gap-5 xl:grid-cols-[1fr_.8fr]"><section className={panelClass}><h2 className={headingClass}>Your school's visual identity</h2><p className="mt-1 text-sm text-slate-500">Make the platform feel like your school. These choices apply to your workspace and public website.</p><form onSubmit={saveBrand} className="mt-6 space-y-5"><SchoolEmblemUpload schoolId={schoolId} logoUrl={brand.logo_url} onUploaded={url=>setBrand(current=>({...current,logo_url:url}))} onColorsSuggested={colors=>{setBrand(current=>({...current,primary_color:colors[0],secondary_color:colors[1],accent_color:colors[2]}));setNotice('Colours sampled from your uploaded logo. Review the HEX and RGB values, then save your school identity.')}}/><div><div className="mb-3"><h3 className="font-extrabold text-slate-900">School colour palette</h3><p className="mt-1 text-xs leading-5 text-slate-500">Pick a colour visually, enter its HEX code, or adjust individual RGB values. Uploading a logo can suggest a matching palette automatically.</p></div><div className="grid gap-3 sm:grid-cols-3"><BrandColorControl label="Primary colour" value={brand.primary_color} onChange={value=>setBrand(current=>({...current,primary_color:value}))}/><BrandColorControl label="Secondary colour" value={brand.secondary_color} onChange={value=>setBrand(current=>({...current,secondary_color:value}))}/><BrandColorControl label="Accent colour" value={brand.accent_color} onChange={value=>setBrand(current=>({...current,accent_color:value}))}/></div></div><label className="block text-sm font-semibold text-slate-700">Typography<select value={brand.font_family} onChange={e=>setBrand(current=>({...current,font_family:e.target.value}))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-medium outline-none focus:border-[var(--school-primary)]"><option>Plus Jakarta Sans</option><option>DM Sans</option><option>DM Serif Display</option><option>Inter</option><option>Roboto</option><option>Lato</option><option>Manrope</option><option>Montserrat</option><option>Poppins</option><option>Nunito</option><option>Open Sans</option><option>Oswald</option><option>Playfair Display</option><option>Source Sans 3</option></select></label><div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4"><h3 className="font-extrabold text-slate-900">Long school name display</h3><p className="mt-1 text-xs leading-5 text-slate-500">Control how the school name fits in the desktop header and the mobile slide-out menu. This prevents long names from wrapping awkwardly or making the menu feel crowded.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold text-slate-700">Name appearance<select value={headerIdentity.mode} onChange={e=>setHeaderIdentity(v=>({...v,mode:e.target.value as HeaderIdentity['mode']}))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"><option value="full">Full official school name</option><option value="custom">Use a shorter display name</option><option value="logo">Show logo only</option></select></label><label className="block text-sm font-semibold text-slate-700">Display name<input value={headerIdentity.displayName} onChange={e=>setHeaderIdentity(v=>({...v,displayName:e.target.value}))} placeholder={activeSchool.name} disabled={headerIdentity.mode!=='custom'} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 disabled:bg-slate-100"/></label><label className="block text-sm font-semibold text-slate-700">Tagline / second line<input value={headerIdentity.tagline} onChange={e=>setHeaderIdentity(v=>({...v,tagline:e.target.value}))} placeholder="Your school motto or short tagline" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"/></label><label className="block text-sm font-semibold text-slate-700">Name text size · {headerIdentity.fontSize}px<input type="range" min="13" max="25" value={headerIdentity.fontSize} onChange={e=>setHeaderIdentity(v=>({...v,fontSize:Number(e.target.value)}))} className="mt-4 w-full"/></label><label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Maximum name width · {headerIdentity.maxWidth}px<input type="range" min="100" max="320" step="5" value={headerIdentity.maxWidth} onChange={e=>setHeaderIdentity(v=>({...v,maxWidth:Number(e.target.value)}))} className="mt-4 w-full"/></label></div><div className="mt-4 flex items-center gap-3 rounded-xl bg-white p-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white" style={{background:brand.primary_color}}><GraduationCap/></div>{headerIdentity.mode!=='logo'&&<div className="min-w-0"><strong className="block truncate" style={{fontSize:headerIdentity.fontSize,maxWidth:headerIdentity.maxWidth}}>{headerIdentity.mode==='custom'?(headerIdentity.displayName.trim()||activeSchool.name):activeSchool.name}</strong><small className="block truncate text-xs text-slate-500" style={{maxWidth:headerIdentity.maxWidth}}>{headerIdentity.tagline}</small></div>}<span className="ml-auto text-[10px] font-bold uppercase tracking-wide text-slate-400">Mobile preview</span></div></div><label className="block text-sm font-semibold text-slate-700">Corner style<select value={brand.corner_style} onChange={e=>setBrand(current=>({...current,corner_style:e.target.value as Branding['corner_style']}))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-medium outline-none"><option value="rounded">Rounded</option><option value="soft">Soft and subtle</option><option value="square">Square and formal</option></select></label><button disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[var(--school-primary)] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"><Save size={16}/>{saving?'Saving…':'Save school identity'}</button></form></section><section className={panelClass}><h2 className={headingClass}>Live identity preview</h2><p className="mt-1 text-sm text-slate-500">A preview of how your school's colours work together.</p><div className="mt-6 overflow-hidden rounded-3xl border border-slate-200" style={{fontFamily:brand.font_family}}><div className="flex items-center gap-3 p-5 text-white" style={{background:brand.secondary_color}}><div className="grid h-11 w-11 place-items-center rounded-2xl text-white" style={{background:brand.primary_color}}><GraduationCap/></div><div><p className="font-extrabold">{activeSchool.name}</p><p className="text-[10px] uppercase tracking-wider text-white/60">Official school identity</p></div></div><div className="p-6"><span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase" style={{background:brand.accent_color,color:brand.secondary_color}}>Welcome</span><h3 className="mt-4 text-2xl font-extrabold" style={{color:brand.secondary_color}}>Learning. Growing. Achieving.</h3><p className="mt-2 text-sm text-slate-500">A school website that reflects your community and values.</p><button className="mt-5 rounded-full px-5 py-2.5 text-xs font-bold text-white" style={{background:brand.primary_color}}>Explore our school</button></div><div className="h-2" style={{background:brand.accent_color}}/></div><div className="mt-4 rounded-2xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">Your brand settings are stored separately for this school. Another school can choose a completely different identity.</div></section></div>}
        {section==='themes'&&<div className="space-y-5">
          <section className={panelClass}><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="inline-flex items-center gap-2 rounded-full bg-[var(--school-primary)]/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--school-primary)]"><Sparkles size={13}/> Theme library</span><h2 className={`${headingClass} mt-3`}>Choose how your school's website looks</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">Start with a design made for your school category. Your school can then customize its colours, logo, content and pages independently.</p></div><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">School-specific selection</span></div>
            <div className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">{websiteThemes.map(theme=>{const active=selectedTheme===theme.id;return <article key={theme.id} className={`overflow-hidden rounded-3xl border bg-white transition ${active?'border-[var(--school-primary)] ring-2 ring-[var(--school-primary)]/15':'border-slate-200 hover:border-slate-300'}`}>
              <div className="relative h-48 overflow-hidden p-4" style={{background:`linear-gradient(135deg, ${theme.colors[1]}, ${theme.colors[0]})`}}>
                <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full border-[22px] border-white/10"/><div className="relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                  <div className="flex items-center justify-between px-3 py-2" style={{background:theme.colors[1]}}><div className="h-2 w-16 rounded-full bg-white/90"/><div className="flex gap-1"><i className="h-1.5 w-5 rounded-full bg-white/60"/><i className="h-1.5 w-5 rounded-full bg-white/60"/><i className="h-1.5 w-5 rounded-full bg-white/60"/></div></div>
                  <div className="grid flex-1 grid-cols-[1.1fr_.9fr] items-center gap-2 p-3"><div><div className="h-2 w-14 rounded-full" style={{background:theme.colors[2]}}/><div className="mt-2 h-4 w-full rounded bg-slate-800/90"/><div className="mt-1 h-2 w-4/5 rounded bg-slate-300"/><div className="mt-2 h-5 w-16 rounded-full" style={{background:theme.colors[0]}}/></div><div className="flex h-20 items-center justify-center rounded-2xl text-3xl" style={{background:`${theme.colors[0]}22`}}>{theme.id==='nursery-playful'?'🧸':theme.id==='primary-discovery'?'📚':theme.id==='secondary-academic'?'🎓':'🏛️'}</div></div>
                  <div className="flex gap-1 px-3 pb-3"><div className="h-1.5 flex-1 rounded-full" style={{background:theme.colors[0]}}/><div className="h-1.5 flex-1 rounded-full" style={{background:theme.colors[2]}}/><div className="h-1.5 flex-1 rounded-full" style={{background:theme.colors[1]}}/></div>
                </div><span className="absolute bottom-6 left-6 rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-slate-700">{theme.tag}</span>
              </div>
              <div className="p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[var(--school-primary)]">{theme.category}</p><h3 className="mt-1 text-base font-extrabold">{theme.name}</h3></div>{active&&<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700"><Check size={12}/> Selected</span>}</div><p className="mt-2 min-h-10 text-xs leading-5 text-slate-500">{theme.description}</p><div className="mt-4 flex items-center justify-between gap-3"><div className="flex gap-1.5">{theme.colors.map(color=><span key={color} className="h-5 w-5 rounded-full border border-black/5" style={{background:color}}/>)}</div><button disabled={saving||theme.tag==='Coming next'} onClick={()=>void applyWebsiteTheme(theme.id)} className="rounded-full px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45" style={{background:theme.colors[0]}}>{active?'Currently selected':theme.tag==='Coming next'?'Coming soon':'Choose theme'}</button></div></div>
            </article>})}</div>
            <WebsiteMotionRoot className="mt-7">
              <section className="wow animate__fadeInUp rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[var(--school-primary)]">Little Explorers design preview</p><h3 className="mt-1 text-lg font-extrabold text-slate-900">A joyful first impression for families</h3><p className="mt-1 text-xs text-slate-500">This carousel demonstrates the motion and content components available to the nursery theme.</p></div><span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500">Swipe to explore</span></div>
                <OwlCarousel className="nursery-feature-carousel" options={{loop:true,margin:16,nav:true,dots:true,autoplay:false,smartSpeed:650,responsive:{0:{items:1},560:{items:2},960:{items:3}}}}>
                  <article className="min-h-48 rounded-2xl bg-white p-5 shadow-sm"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-2xl">🧩</div><h4 className="mt-4 font-extrabold text-slate-900">Play-based learning</h4><p className="mt-2 text-xs leading-5 text-slate-500">Showcase learning through discovery, creativity and age-appropriate play.</p></article>
                  <article className="min-h-48 rounded-2xl bg-white p-5 shadow-sm"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-2xl">👩🏽‍🏫</div><h4 className="mt-4 font-extrabold text-slate-900">Caring teachers</h4><p className="mt-2 text-xs leading-5 text-slate-500">Introduce the people who nurture, guide and support every learner.</p></article>
                  <article className="min-h-48 rounded-2xl bg-white p-5 shadow-sm"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-2xl">🌱</div><h4 className="mt-4 font-extrabold text-slate-900">Safe spaces to grow</h4><p className="mt-2 text-xs leading-5 text-slate-500">Present classrooms, outdoor spaces and the school environment.</p></article>
                  <article className="min-h-48 rounded-2xl bg-white p-5 shadow-sm"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-2xl">🤝</div><h4 className="mt-4 font-extrabold text-slate-900">Family partnership</h4><p className="mt-2 text-xs leading-5 text-slate-500">Make it easy for parents to connect, ask questions and get involved.</p></article>
                </OwlCarousel>
              </section>
            </WebsiteMotionRoot>
          </section><section className="rounded-2xl border border-dashed border-slate-300 p-5"><p className="font-bold">Your school remains in control</p><p className="mt-1 text-xs leading-5 text-slate-500">Choosing a theme changes only this school's website configuration. It does not change the CRM identity or another school's website. More themes will be added as their page layouts become available.</p></section>
        </div>}
        {section==='website'&&<WebsiteStudio schoolId={schoolId} schoolName={activeSchool.name} schoolSlug={activeSchool.slug} primaryColor={brand.primary_color}/>}
        {section==='students'&&<SchoolOperations section='students' schoolId={schoolId} primaryColor={brand.primary_color} canManageTerms={platformAdminMode||['owner','admin','school_director'].includes(selectedRole||'')}/>}
        {section==='syllabuses'&&<SchoolSyllabusWorkflow schoolId={schoolId} primaryColor={brand.primary_color} role={selectedRole||''}/>}
        {section==='admissions'&&<LearnerAdmissions schoolId={schoolId} role={selectedRole||''} primaryColor={brand.primary_color} mode='staff'/>}
        {section==='student-profiles'&&<StudentProfiles schoolId={schoolId} primaryColor={brand.primary_color} canUpload={platformAdminMode||['owner','admin','school_director','headteacher','registrar'].includes(selectedRole||'')}/>}
        {['staff','academics','finance'].includes(section)&&<SchoolOperations section={section as 'staff'|'academics'|'finance'} schoolId={schoolId} primaryColor={brand.primary_color} canManageTerms={platformAdminMode||['owner','admin','school_director'].includes(selectedRole||'')}/>} 
        {section==='subject-policy'&&['secondary','combined'].includes(activeSchool.school_category||'')&&<SchoolSubjectPolicy schoolId={schoolId} primaryColor={brand.primary_color} canManage={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher'].includes(role))}/>}
        {(section==='timetable'||section==='examinations'||section==='report-cards')&&<SchoolAcademicWorkflow section={section} schoolId={schoolId} primaryColor={brand.primary_color} role={selectedRole||'owner'}/>}
         {(section==='registers'||section==='prefects')&&<SchoolRegisters section={section} schoolId={schoolId} primaryColor={brand.primary_color}/>}
        {section==='attendance'&&<SchoolAttendance schoolId={schoolId} primaryColor={brand.primary_color}/>}
        {section==='library'&&<SchoolLibrary schoolId={schoolId} primaryColor={brand.primary_color}/>}
        {section==='boarding'&&<SchoolBoarding schoolId={schoolId} primaryColor={brand.primary_color} canManage={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','boarding_master'].includes(role))} canOperate={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','boarding_master','assistant_boarding_master'].includes(role))}/>}
        {section==='transport'&&<SchoolTransport schoolId={schoolId} primaryColor={brand.primary_color} canManage={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','transport_manager'].includes(role))} canOperate={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','transport_manager','driver','transport_attendant'].includes(role))}/>}
        {section==='inventory'&&<SchoolInventory schoolId={schoolId} primaryColor={brand.primary_color} canManageCatalog={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','storekeeper'].includes(role))} canStore={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','storekeeper'].includes(role))} canProcure={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','procurement_officer'].includes(role))} canApprove={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher'].includes(role))} canManageAssets={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','asset_manager'].includes(role))}/>}
        {section==='communications'&&<SchoolCommunications schoolId={schoolId} primaryColor={brand.primary_color} canManage={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','secretary','assistant_secretary'].includes(role))}/>}
        {section==='reports'&&<SchoolReports schoolId={schoolId} primaryColor={brand.primary_color} canViewFinance={platformAdminMode||roles.some(role=>['owner','admin','school_director','headteacher','bursar','assistant_bursar'].includes(role))}/> }
        {section==='ai'&&<SchoolAIHub schoolId={schoolId} schoolName={activeSchool.name} role={selectedRole||'owner'} primaryColor={brand.primary_color}/ >}
        {section==='settings'&&<SchoolOperationalSettings schoolId={schoolId} schoolName={activeSchool.name} schoolSlug={activeSchool.slug} primaryColor={brand.primary_color}/ >}
        <footer className="mt-8 border-t border-slate-200 bg-white/80 px-4 py-6 text-center text-xs text-slate-500"><p className="font-extrabold text-slate-800">{activeSchool.name}</p>{(activeSchool.address || activeSchool.district || activeSchool.country) && <p className="mt-1">{[activeSchool.address,activeSchool.district,activeSchool.country].filter(Boolean).join(', ')}</p>}<div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">{activeSchool.contact_phone && <a href={`tel:${activeSchool.contact_phone}`} className="font-semibold text-blue-700">{activeSchool.contact_phone}</a>}{activeSchool.contact_email && <a href={`mailto:${activeSchool.contact_email}`} className="font-semibold text-blue-700">{activeSchool.contact_email}</a>}</div><p className="mt-3 text-[10px] text-slate-400">© {new Date().getFullYear()} {activeSchool.name}. School workspace powered by Grobaltech Technologies.</p></footer>
      </div>
    </main>
  </div>
}
