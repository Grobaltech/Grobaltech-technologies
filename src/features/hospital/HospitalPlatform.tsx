import { useLocation, useNavigate, useParams } from 'react-router-dom'
import TopBar from '../../components/TopBar'
import Header from '../../components/Header'
import Footer from '../../components/Footer'
import InteractionTools from '../../components/InteractionTools'
import FeatureBreadcrumbs from '../../components/FeatureBreadcrumbs'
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

const pages: Record<string, React.ComponentType> = {
  dashboard: HospitalWorkspace,
  patients: HospitalWorkspace,
  appointments: HospitalWorkspace,
  clinical: HospitalWorkspace,
  departments: HospitalWorkspace,
  team: HospitalWorkspace,
  operations: HospitalOperations,
  laboratory: HospitalLaboratory,
  radiology: HospitalRadiology,
  pharmacy: HospitalPharmacy,
  inventory: HospitalInventory,
  billing: HospitalBilling,
  accounting: HospitalAccounting,
  emergency: HospitalEmergency,
  maternity: HospitalMaternity,
  theatre: HospitalTheatre,
  cssd: HospitalCSSD,
  immunisation: HospitalImmunisation,
  'blood-bank': HospitalBloodBank,
  records: HospitalMedicalRecords,
  queues: HospitalQueues,
  discharges: HospitalDischarge,
  insurance: HospitalInsurance,
  hr: HospitalHR,
  payroll: HospitalPayroll,
  assets: HospitalAssets,
  incentives: HospitalIncentives,
  procurement: HospitalProcurement,
  helpdesk: HospitalHelpdesk,
}

export const HOSPITAL_FEATURE_BASE = '/dev/platform/features/hospital-management-system'

export function HospitalPlatformShell({ children }: { children: React.ReactNode }) {
  return <div className="site-shell flex min-h-screen flex-col bg-white text-slate-800">
    <TopBar />
    <Header />
    <FeatureBreadcrumbs />
    <main className="hospital-platform-content min-w-0 flex-1">{children}</main>
    <Footer />
    <InteractionTools />
  </div>
}

export function HospitalFeatureRouter() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const page = location.pathname.split('/').filter(Boolean).at(-1) || 'dashboard'
  const Page = pages[page] || HospitalWorkspace
  return <Page key={slug + ':' + page} />
}

export function HospitalLegacyRedirect() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const page = location.pathname.split('/').filter(Boolean).at(-1) || 'dashboard'
  const knownPage = pages[page] ? page : (location.pathname.split('/').filter(Boolean).length <= 2 ? 'dashboard' : page)
  React.useEffect(() => {
    navigate(`${HOSPITAL_FEATURE_BASE}/${slug}/${knownPage}${location.search}`, { replace: true })
  }, [slug, knownPage, location.search, navigate])
  return <main className="grid min-h-[50vh] place-items-center text-sm font-semibold text-slate-500">Opening hospital workspace…</main>
}
