import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import { supabase } from './lib/supabase'
import SchoolWebsite from './pages/SchoolWebsite'
import FeatureBreadcrumbs from './components/FeatureBreadcrumbs'

const AuthLanding = lazy(() => import('./pages/AuthLanding'))
const Products = lazy(() => import('./pages/Products'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Contact = lazy(() => import('./pages/Contact'))
const SchoolRegister = lazy(() => import('./pages/SchoolRegister'))
const SchoolLogin = lazy(() => import('./pages/SchoolLogin'))
const SchoolPortal = lazy(() => import('./pages/SchoolPortal'))
const SchoolStatus = lazy(() => import('./pages/SchoolStatus'))
const SchoolAdmin = lazy(() => import('./pages/SchoolAdmin'))
const PlatformDashboard = lazy(() => import('./pages/PlatformDashboard'))
const PlatformLogin = lazy(() => import('./pages/PlatformLogin'))
const AccountRegister = lazy(() => import('./pages/AccountRegister'))
const AccountLogin = lazy(() => import('./pages/AccountLogin'))
const MyAccount = lazy(() => import('./pages/MyAccount'))
const PlatformShell = lazy(() => import('./components/PlatformShell'))
const PlatformApprovals = lazy(() => import('./pages/PlatformApprovals'))
const PlatformUsers = lazy(() => import('./pages/PlatformUsers'))
const PlatformWorkspace = lazy(() => import('./pages/PlatformWorkspace'))
const AuthComplete = lazy(() => import('./pages/AuthComplete'))
const DashboardRouter = lazy(() => import('./pages/DashboardRouter'))
const SchoolDashboard = lazy(() => import('./pages/SchoolDashboard'))
const SchoolReportVerification = lazy(() => import('./pages/SchoolReportVerification'))
const SocialPublisherLanding = lazy(() => import('./pages/SocialPublisher'))
const SocialPublisherConsole = lazy(() => import('./pages/SocialPublisherConsole'))
const MoneyLending = lazy(() => import('./features/money-lending/MoneyLending'))
const FeaturesIndex = lazy(() => import('./pages/FeaturesIndex'))
const SchoolManagementFeature = lazy(() => import('./pages/SchoolManagementFeature'))
const HospitalManagementFeature = lazy(() => import('./pages/HospitalManagementFeature'))
const HospitalApplication = lazy(() => import('./pages/HospitalApplication'))
const HospitalAccess = lazy(() => import('./pages/HospitalAccess'))
const HospitalWorkspace = lazy(() => import('./pages/HospitalWorkspace'))
const HospitalOperations = lazy(() => import('./features/hospital/operations/HospitalOperations'))
const HospitalLaboratory = lazy(() => import('./features/hospital/laboratory/HospitalLaboratory'))
const HospitalRadiology = lazy(() => import('./features/hospital/radiology/HospitalRadiology'))
const HospitalPharmacy = lazy(() => import('./features/hospital/pharmacy/HospitalPharmacy'))
const HospitalInventory = lazy(() => import('./features/hospital/inventory/HospitalInventory'))
const HospitalBilling = lazy(() => import('./features/hospital/billing/HospitalBilling'))
const HospitalAccounting = lazy(() => import('./features/hospital/accounting/HospitalAccounting'))
const HospitalEmergency = lazy(() => import('./features/hospital/emergency/HospitalEmergency'))
const HospitalMaternity = lazy(() => import('./features/hospital/maternity/HospitalMaternity'))
const HospitalTheatre = lazy(() => import('./features/hospital/theatre/HospitalTheatre'))
const HospitalCSSD = lazy(() => import('./features/hospital/cssd/HospitalCSSD'))
const HospitalImmunisation = lazy(() => import('./features/hospital/immunisation/HospitalImmunisation'))
const HospitalBloodBank = lazy(() => import('./features/hospital/bloodbank/HospitalBloodBank'))
const HospitalMedicalRecords = lazy(() => import('./features/hospital/records/HospitalMedicalRecords'))
const HospitalQueues = lazy(() => import('./features/hospital/queues/HospitalQueues'))
const HospitalDischarge = lazy(() => import('./features/hospital/discharge/HospitalDischarge'))
const HospitalInsurance = lazy(() => import('./features/hospital/insurance/HospitalInsurance'))
const HospitalHR = lazy(() => import('./features/hospital/hr/HospitalHR'))
const HospitalPayroll = lazy(() => import('./features/hospital/payroll/HospitalPayroll'))
const HospitalAssets = lazy(() => import('./features/hospital/assets/HospitalAssets'))
const HospitalIncentives = lazy(() => import('./features/hospital/incentives/HospitalIncentives'))
const HospitalProcurement = lazy(() => import('./features/hospital/inventory/HospitalProcurement'))
const HospitalHelpdesk = lazy(() => import('./features/hospital/helpdesk/HospitalHelpdesk'))
const TenantEntry = lazy(() => import('./pages/TenantEntry'))

function HostDomainRouter() {
  const [schoolSlug, setSchoolSlug] = useState<string | null>(null)
  const [tenantSlug, setTenantSlug] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    const hostname = window.location.hostname.toLowerCase()
    if (hostname === 'localhost' || hostname.endsWith('.workers.dev') || hostname.endsWith('.pages.dev')) {
      setChecked(true)
      return
    }

    let active = true
    void (async () => {
      try {
        const { data: tenantDomain } = await supabase.from('grobaltech_tenant_domains').select('tenant_id,grobaltech_tenants!inner(slug,status)').eq('hostname', hostname).eq('status', 'active').maybeSingle()
        if (!active) return
        const tenant = (tenantDomain as any)?.grobaltech_tenants
        if (tenant?.status === 'active' && tenant?.slug) { setTenantSlug(tenant.slug); setChecked(true); return }
        const { data, error } = await supabase.rpc('resolve_school_website', { p_hostname: hostname })
        if (!active) return
        if (!error && typeof data === 'string' && data) setSchoolSlug(data)
        setChecked(true)
      } catch {
        if (active) setChecked(true)
      }
    })()

    return () => { active = false }
  }, [])

  if (!checked) return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Loading your website…</main>
  if (window.location.pathname.startsWith('/reports/verify/')) return <ApplicationRoutes />
  if (tenantSlug) return <TenantEntry slugOverride={tenantSlug} />
  if (schoolSlug) return (window.location.pathname === '/login' || window.location.pathname === '/login/') ? <SchoolLogin schoolSlug={schoolSlug} /> : <SchoolWebsite slugOverride={schoolSlug} />
  return <ApplicationRoutes />
}

function SocialPublisherRoutes() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const isLanding = path === '/features/social-publisher' || path === '/social-publisher'
  return <><FeatureBreadcrumbs />{isLanding ? <SocialPublisherLanding /> : <SocialPublisherConsole />}</>
}

function ApplicationRoutes() {
  return (
    <Routes>
      {/* Grobaltech's public website shell owns every public feature route. */}
      <Route path="/" element={<Layout />}>
        <Route index element={<AuthLanding />} />
        <Route path="features" element={<FeaturesIndex />} />
        <Route path="platform/login" element={<PlatformLogin />} />
        <Route path="account/register" element={<AccountRegister />} />
        <Route path="account/login" element={<AccountLogin />} />
        <Route path="my-account" element={<MyAccount />} />
        <Route path="features/school-management-system" element={<SchoolManagementFeature />} />
        <Route path="features/hospital-management-system" element={<HospitalManagementFeature />} />
        <Route path="features/hospital-management-system/apply" element={<HospitalApplication />} />
        <Route path="hospital-access" element={<HospitalAccess />} />
        <Route path="features/school-management-system/register" element={<><FeatureBreadcrumbs /><SchoolRegister /></>} />
        <Route path="features/money-lending/*" element={<MoneyLending />} />
        <Route path="features/social-publisher/*" element={<SocialPublisherRoutes />} />
        {/* Legacy links remain inside the same Grobaltech website shell. */}
        <Route path="money-lending/*" element={<MoneyLending />} />
        <Route path="social-publisher/*" element={<SocialPublisherRoutes />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:slug" element={<ProductDetail />} />
        <Route path="contact" element={<Contact />} />
        <Route path="schools/register" element={<SchoolRegister />} />
      </Route>

      {/* Authenticated platform administration and school-specific portals remain focused workspaces. */}
      <Route path="/reports/verify/:token" element={<SchoolReportVerification />} />
      <Route path="/tenant/:slug" element={<TenantEntry />} />
      <Route path="/hospital/:slug/operations" element={<HospitalOperations />} />
      <Route path="/hospital/:slug/laboratory" element={<HospitalLaboratory />} />
      <Route path="/hospital/:slug/radiology" element={<HospitalRadiology />} />
      <Route path="/hospital/:slug/pharmacy" element={<HospitalPharmacy />} />
      <Route path="/hospital/:slug/inventory" element={<HospitalInventory />} />
      <Route path="/hospital/:slug/billing" element={<HospitalBilling />} />
      <Route path="/hospital/:slug/accounting" element={<HospitalAccounting />} />
      <Route path="/hospital/:slug/emergency" element={<HospitalEmergency />} />
      <Route path="/hospital/:slug/maternity" element={<HospitalMaternity />} />
      <Route path="/hospital/:slug/theatre" element={<HospitalTheatre />} />
      <Route path="/hospital/:slug/cssd" element={<HospitalCSSD />} />
      <Route path="/hospital/:slug/immunisation" element={<HospitalImmunisation />} />
      <Route path="/hospital/:slug/blood-bank" element={<HospitalBloodBank />} />
      <Route path="/hospital/:slug/records" element={<HospitalMedicalRecords />} />
      <Route path="/hospital/:slug/queues" element={<HospitalQueues />} />
      <Route path="/hospital/:slug/discharges" element={<HospitalDischarge />} />
      <Route path="/hospital/:slug/insurance" element={<HospitalInsurance />} />
      <Route path="/hospital/:slug/hr" element={<HospitalHR />} />
      <Route path="/hospital/:slug/payroll" element={<HospitalPayroll />} />
      <Route path="/hospital/:slug/assets" element={<HospitalAssets />} />
      <Route path="/hospital/:slug/incentives" element={<HospitalIncentives />} />
      <Route path="/hospital/:slug/procurement" element={<HospitalProcurement />} />
      <Route path="/hospital/:slug/helpdesk" element={<HospitalHelpdesk />} />
      <Route path="/hospital/:slug/*" element={<HospitalWorkspace />} />
      <Route path="/platform" element={<PlatformDashboard />} />
      <Route path="/platform" element={<PlatformShell />}>
        <Route path="approvals" element={<PlatformApprovals />} />
        <Route path="money-lending" element={<MoneyLending />} />
        <Route path="social-publisher" element={<SocialPublisherConsole />} />
        <Route path="users" element={<PlatformUsers />} />
        <Route path="schools" element={<SchoolAdmin />} />
        <Route path="applications" element={<SchoolAdmin />} />
        <Route path=":section" element={<PlatformWorkspace />} />
      </Route>
      <Route path="/schools/login" element={<SchoolLogin />} />
      <Route path="/schools/portal" element={<SchoolPortal />} />
      <Route path="/school/:slug/login" element={<SchoolLogin />} />
      <Route path="/schools/:slug/login" element={<SchoolLogin />} />
      <Route path="/:slug/login" element={<SchoolLogin />} />
      <Route path="/schools/status" element={<SchoolStatus />} />
      <Route path="/auth/complete" element={<AuthComplete />} />
      <Route path="/dashboard" element={<DashboardRouter />} />
      <Route path="/schools/dashboard" element={<SchoolDashboard />} />
      <Route path="/school/:slug" element={<SchoolWebsite />} />
      <Route path="/school/:slug/:pageSlug" element={<SchoolWebsite />} />
      <Route path="/schools/:slug" element={<SchoolWebsite />} />
      <Route path="/schools/:slug/:pageSlug" element={<SchoolWebsite />} />
      {/* Short tenant URLs: /school-slug and /school-slug/page-slug */}
      <Route path="/:slug/:pageSlug" element={<SchoolWebsite />} />
      <Route path="/:slug" element={<SchoolWebsite />} />
      <Route path="/schools/users" element={<PlatformUsers />} />
    </Routes>
  )
}

function App() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Loading your workspace…</main>}>
      <HostDomainRouter />
    </Suspense>
  )
}

export default App
