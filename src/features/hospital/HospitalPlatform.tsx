import { useEffect, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import TopBar from '../../components/TopBar'
import Header from '../../components/Header'
import Footer from '../../components/Footer'
import InteractionTools from '../../components/InteractionTools'
import { supabase } from '../../lib/supabase'
import HospitalWorkspace from '../../pages/HospitalWorkspace'
import HospitalOperations from './operations/HospitalOperations'
import HospitalLaboratory from './laboratory/HospitalLaboratory'
import HospitalRadiology from './radiology/HospitalRadiology'
import HospitalPharmacy from './pharmacy/HospitalPharmacy'
import HospitalInventory from './inventory/HospitalInventory'
import HospitalBilling from './billing/HospitalBilling'
import HospitalAccounting from './accounting/HospitalAccounting'
import HospitalEmergency from './emergency/HospitalEmergency'
import HospitalMaternity from './maternity/HospitalMaternity'
import HospitalTheatre from './theatre/HospitalTheatre'
import HospitalCSSD from './cssd/HospitalCSSD'
import HospitalImmunisation from './immunisation/HospitalImmunisation'
import HospitalBloodBank from './bloodbank/HospitalBloodBank'
import HospitalMedicalRecords from './records/HospitalMedicalRecords'
import HospitalQueues from './queues/HospitalQueues'
import HospitalDischarge from './discharge/HospitalDischarge'
import HospitalInsurance from './insurance/HospitalInsurance'
import HospitalHR from './hr/HospitalHR'
import HospitalPayroll from './payroll/HospitalPayroll'
import HospitalAssets from './assets/HospitalAssets'
import HospitalIncentives from './incentives/HospitalIncentives'
import HospitalProcurement from './inventory/HospitalProcurement'
import HospitalHelpdesk from './helpdesk/HospitalHelpdesk'

const pages: Record<string, ComponentType> = {
  dashboard: HospitalWorkspace, patients: HospitalWorkspace, appointments: HospitalWorkspace, branding: HospitalWorkspace,
  clinical: HospitalWorkspace, departments: HospitalWorkspace, team: HospitalWorkspace,
  operations: HospitalOperations, laboratory: HospitalLaboratory, radiology: HospitalRadiology,
  pharmacy: HospitalPharmacy, inventory: HospitalInventory, billing: HospitalBilling,
  accounting: HospitalAccounting, emergency: HospitalEmergency, maternity: HospitalMaternity,
  theatre: HospitalTheatre, cssd: HospitalCSSD, immunisation: HospitalImmunisation,
  'blood-bank': HospitalBloodBank, records: HospitalMedicalRecords, queues: HospitalQueues,
  discharges: HospitalDischarge, insurance: HospitalInsurance, hr: HospitalHR, payroll: HospitalPayroll,
  assets: HospitalAssets, incentives: HospitalIncentives, procurement: HospitalProcurement, helpdesk: HospitalHelpdesk,
}
const labels: Record<string, string> = {
  dashboard: 'Dashboard', patients: 'Patients', appointments: 'Appointments', clinical: 'Clinical Records',
  departments: 'Departments', team: 'Staff & Access', branding: 'Branding & appearance', operations: 'Hospital Operations', laboratory: 'Laboratory',
  radiology: 'Radiology', pharmacy: 'Pharmacy', inventory: 'Inventory', billing: 'Billing',
  accounting: 'Accounting', emergency: 'Emergency', maternity: 'Maternity', theatre: 'Theatre',
  cssd: 'CSSD', immunisation: 'Immunisation', 'blood-bank': 'Blood Bank', records: 'Medical Records',
  queues: 'Queues', discharges: 'Discharges', insurance: 'Insurance', hr: 'Human Resources',
  payroll: 'Payroll', assets: 'Assets', incentives: 'Incentives', procurement: 'Procurement', helpdesk: 'Helpdesk',
}
export const HOSPITAL_FEATURE_BASE = '/features/hospital-management-system'

export function HospitalPlatformShell({ children }: { children: ReactNode }) {
  const { slug = '' } = useParams()
  const location = useLocation()
  const lastPathSegment = location.pathname.split('/').filter(Boolean).at(-1)
  const page = lastPathSegment === slug ? 'dashboard' : lastPathSegment || 'dashboard'
  const [hospitalName, setHospitalName] = useState(slug.split('-').map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(' '))
  useEffect(() => {
    let active = true
    void supabase.from('hospitals').select('name').eq('slug', slug).maybeSingle()
      .then(({ data }) => { if (active && data?.name) setHospitalName(data.name) })
    return () => { active = false }
  }, [slug])
  const crumbs = [
    { label: 'Home', to: '/' },
    { label: 'Features', to: '/features/' },
    { label: 'Hospital Management System', to: '/features/hospital-management-system/' },
    { label: hospitalName, to: HOSPITAL_FEATURE_BASE + '/' + slug + '/dashboard' },
    { label: labels[page] || 'Dashboard', to: location.pathname },
  ]
  return <div className="site-shell flex min-h-screen flex-col bg-white text-slate-800">
    <TopBar />
    <Header />
    <nav aria-label="Breadcrumb" className="border-b border-slate-200 bg-slate-50">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 text-xs sm:px-6 lg:px-8">
        {crumbs.map((item, index) => <span key={item.label + item.to} className="inline-flex min-w-0 max-w-full items-center gap-2">
          {index > 0 && <span aria-hidden="true" className="text-primary-300">/</span>}
          {index === crumbs.length - 1
            ? <span aria-current="page" className="font-semibold text-slate-700">{item.label}</span>
            : <Link to={item.to} className="font-medium text-primary-600 transition hover:text-primary-800">{item.label}</Link>}
        </span>)}
      </div>
    </nav>
    <nav aria-label="Hospital services" className="hospital-service-nav sticky top-20 z-40 border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 py-2 sm:px-6 lg:px-8">
        {Object.entries(labels).map(([key, label]) => <Link key={key} to={HOSPITAL_FEATURE_BASE + '/' + slug + '/' + key} aria-current={page === key ? 'page' : undefined} className={`hospital-service-link shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${page === key ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-primary-50 hover:text-primary-700'}`}>{label}</Link>)}
      </div>
    </nav>
    <main className="hospital-platform-content min-w-0 flex-1">{children}</main>
    <Footer />
    <InteractionTools />
  </div>
}

export function HospitalFeatureRouter() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const parts = location.pathname.split('/').filter(Boolean)
  const page = parts[parts.length - 1] === slug ? 'dashboard' : parts[parts.length - 1] || 'dashboard'
  const Page = pages[page] || HospitalWorkspace
  return <Page key={slug + ':' + page} />
}

export function HospitalLegacyRedirect() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const parts = location.pathname.split('/').filter(Boolean)
  const page = parts.at(-1) === slug ? 'dashboard' : parts.at(-1) || 'dashboard'
  useEffect(() => {
    navigate(`${HOSPITAL_FEATURE_BASE}/${slug}/${page}${location.search}`, { replace: true })
  }, [slug, page, location.search, navigate])
  return <main className="grid min-h-[50vh] place-items-center text-sm font-semibold text-slate-500">Opening hospital workspace…</main>
}

export default function HospitalPlatform() {
  return <HospitalPlatformShell><HospitalFeatureRouter /></HospitalPlatformShell>
}
