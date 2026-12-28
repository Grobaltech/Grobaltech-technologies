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
const AboutPage = lazy(() => import('./pages/AboutPage'))
const PricingPage = lazy(() => import('./pages/PricingPage'))
const SchoolRegister = lazy(() => import('./pages/SchoolRegister'))
const SchoolLogin = lazy(() => import('./pages/SchoolLogin'))
const SchoolPortal = lazy(() => import('./pages/SchoolPortal'))
const SchoolAdministratorPortal = lazy(() => import('./features/school-management/portal/SchoolAdministratorPortal'))
const SchoolTeachersPortal = lazy(() => import('./features/school-management/portal/SchoolTeachersPortal'))
const SchoolNonTeachingPortal = lazy(() => import('./features/school-management/portal/SchoolNonTeachingPortal'))
const SchoolStudentPortal = lazy(() => import('./features/school-management/portal/SchoolStudentPortal'))
const SchoolParentPortal = lazy(() => import('./features/school-management/portal/SchoolParentPortal'))
const SchoolPortalLegacyRedirect = lazy(() => import('./features/school-management/portal/SchoolPortalLegacyRedirect'))
const SchoolStatus = lazy(() => import('./pages/SchoolStatus'))
const SchoolAdmin = lazy(() => import('./pages/SchoolAdmin'))
const PlatformDashboard = lazy(() => import('./pages/PlatformDashboard'))
const PlatformLogin = lazy(() => import('./pages/PlatformLogin'))
const AccountRegister = lazy(() => import('./pages/AccountRegister'))
const AccountLogin = lazy(() => import('./pages/AccountLogin'))
const MyAccount = lazy(() => import('./pages/MyAccount'))
const ProfessionalProfile = lazy(() => import('./pages/ProfessionalProfile'))
const ProfessionalProfileErrorBoundary = lazy(() => import('./components/ProfessionalProfileErrorBoundary'))
const PublicProfessionalProfile = lazy(() => import('./pages/PublicProfessionalProfile'))
const PlatformShell = lazy(() => import('./components/PlatformShell'))
const PlatformApprovals = lazy(() => import('./pages/PlatformApprovals'))
const PlatformUsers = lazy(() => import('./pages/PlatformUsers'))
const PlatformGlobalUsers = lazy(() => import('./pages/PlatformGlobalUsers'))
const PlatformGlobalUserDetail = lazy(() => import('./pages/PlatformGlobalUserDetail'))
const PlatformWorkspace = lazy(() => import('./pages/PlatformWorkspace'))
const NationalSchoolAIKnowledge = lazy(() => import('./pages/NationalSchoolAIKnowledge'))
const SchoolAIFeedbackReview = lazy(() => import('./pages/SchoolAIFeedbackReview'))
const AuthComplete = lazy(() => import('./pages/AuthComplete'))
const DashboardRouter = lazy(() => import('./pages/DashboardRouter'))
const SchoolDashboard = lazy(() => import('./pages/SchoolDashboard'))
const SchoolReportVerification = lazy(() => import('./pages/SchoolReportVerification'))
const SocialPublisherLanding = lazy(() => import('./pages/SocialPublisher'))
const SocialPublisherConsole = lazy(() => import('./pages/SocialPublisherConsole'))
const MoneyLending = lazy(() => import('./features/money-lending/MoneyLending'))
const BusinessSuiteLanding = lazy(() => import('./features/business-suite/overview/BusinessSuiteLanding'))
const BusinessSuiteApplication = lazy(() => import('./features/business-suite/overview/BusinessSuiteApplication'))
const BusinessSuiteWorkspace = lazy(() => import('./features/business-suite/workspace/BusinessSuiteWorkspace'))
const FeaturesIndex = lazy(() => import('./pages/FeaturesIndex'))
const SchoolManagementFeature = lazy(() => import('./pages/SchoolManagementFeature'))
const HospitalManagementFeature = lazy(() => import('./pages/HospitalManagementFeature'))
const HospitalApplication = lazy(() => import('./pages/HospitalApplication'))
const HospitalAccess = lazy(() => import('./pages/HospitalAccess'))
const HospitalLogin = lazy(() => import('./pages/HospitalLogin'))
const HospitalPlatform = lazy(() => import('./features/hospital/HospitalPlatform'))
const HospitalLegacyRedirect = lazy(() => import('./features/hospital/HospitalPlatform').then(module => ({ default: module.HospitalLegacyRedirect })))
const TenantEntry = lazy(() => import('./pages/TenantEntry'))
const LendingPublicSite = lazy(() => import('./pages/LendingPublicSite'))
const LendingBorrowerPortal = lazy(() => import('./pages/LendingBorrowerPortal'))
const LendingEmployeePortal = lazy(() => import('./pages/LendingEmployeePortal'))

function HostDomainRouter() {
  const [schoolSlug, setSchoolSlug] = useState<string | null>(null)
  const [tenantSlug, setTenantSlug] = useState<string | null>(null)
  const [lendingPublicSlug, setLendingPublicSlug] = useState<string | null>(null)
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
        const { data: tenantDomain } = await supabase.from('grobaltech_public_tenant_routes').select('slug,status').eq('hostname', hostname).maybeSingle()
        if (!active) return
        const tenant = tenantDomain
        if (tenant?.status === 'active' && tenant?.slug) {
          const { data: tenantRecord } = await supabase.from('grobaltech_public_tenants').select('id,feature_key').eq('slug', tenant.slug).eq('status','active').maybeSingle()
          if (!active) return
          if (tenantRecord?.feature_key === 'money_lending') {
            const { data: publicSite } = await supabase.from('lending_public_site_directory').select('slug').eq('tenant_id', tenantRecord.id).maybeSingle()
            if (!active) return
            if (publicSite?.slug) setLendingPublicSlug(publicSite.slug)
            else setTenantSlug(tenant.slug)
          } else setTenantSlug(tenant.slug)
          setChecked(true); return
        }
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
  if (lendingPublicSlug) { const path = window.location.pathname; if (path === '/employee' || path === '/employee/' || path.startsWith('/employee/') || path.includes('/employee/')) return <LendingEmployeePortal slugOverride={lendingPublicSlug} />; if (path === '/user-account' || path === '/user-account/') return <LendingBorrowerPortal slugOverride={lendingPublicSlug} />; const accountPrefix = '/user-account/'; if (path.startsWith(accountPrefix)) return <LendingBorrowerPortal slugOverride={lendingPublicSlug} borrowerNameOverride={path.slice(accountPrefix.length).split('/')[0]} />; return <LendingPublicSite slugOverride={lendingPublicSlug} /> }
  if (tenantSlug) return <TenantEntry slugOverride={tenantSlug} />
  if (schoolSlug) {
    if (window.location.pathname.replace(/\/+$/, '') === '/admissions') return <SchoolWebsite slugOverride={schoolSlug} />
    return (window.location.pathname === '/login' || window.location.pathname === '/login/') ? <SchoolLogin schoolSlug={schoolSlug} /> : <SchoolWebsite slugOverride={schoolSlug} />
  }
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
      {/* School websites render independently of Grobaltech's public-site shell. */}
      <Route path="/features/schools/:slug/login" element={<SchoolLogin />} />
      <Route path="/features/schools/:slug/admissions" element={<SchoolWebsite />} />
      <Route path="/features/schools/:slug/:pageSlug" element={<SchoolWebsite />} />
      <Route path="/features/schools/:slug" element={<SchoolWebsite />} />
      {/* Grobaltech's public website shell owns every public feature route. */}
      <Route path="/" element={<Layout />}>
        <Route index element={<AuthLanding />} />
        <Route path="features" element={<FeaturesIndex />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="features/business-suite" element={<BusinessSuiteLanding />} />
        <Route path="features/business-suite/apply" element={<BusinessSuiteApplication />} />
        <Route path="features/business-suite/:slug/*" element={<BusinessSuiteWorkspace />} />
        <Route path="platform/login" element={<PlatformLogin />} />
        <Route path="account/register" element={<AccountRegister />} />
        <Route path="account/login" element={<AccountLogin />} />
        <Route path="my-account" element={<MyAccount />} />
        <Route path="my-account/profile" element={<ProfessionalProfileErrorBoundary><ProfessionalProfile /></ProfessionalProfileErrorBoundary>} />
        <Route path="professionals/:slug" element={<ProfessionalProfileErrorBoundary><PublicProfessionalProfile /></ProfessionalProfileErrorBoundary>} />
        <Route path="features/school-management-system" element={<SchoolManagementFeature />} />
        <Route path="features/school-management-system/login" element={<SchoolLogin />} />
        <Route path="features/hospital-management-system" element={<HospitalManagementFeature />} />
        <Route path="features/hospital-management-system/apply" element={<HospitalApplication />} />
        <Route path="features/hospital-management-system/login" element={<HospitalLogin />} />
        <Route path="hospital-access" element={<HospitalAccess />} />
        <Route path="features/school-management-system/register" element={<><FeatureBreadcrumbs /><SchoolRegister /></>} />
        <Route path="features/money-lending/*" element={<MoneyLending />} />
        <Route path="features/social-publisher/*" element={<SocialPublisherRoutes />} />
        {/* Legacy links remain inside the same Grobaltech website shell. */}
        <Route path="money-lending/*" element={<MoneyLending />} />
        <Route path="social-publisher/*" element={<SocialPublisherRoutes />} />
        <Route path="pricing" element={<PricingPage />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:slug" element={<ProductDetail />} />
        <Route path="contact" element={<Contact />} />
        <Route path="schools/register" element={<SchoolRegister />} />
      </Route>

      {/* Authenticated platform administration and school-specific portals remain focused workspaces. */}
      <Route path="/reports/verify/:token" element={<SchoolReportVerification />} />
      <Route path="/tenant/:slug" element={<TenantEntry />} />
      <Route path="/lending/:slug" element={<LendingPublicSite />} />
      <Route path="/lending/:slug/employee/*" element={<LendingEmployeePortal />} />
      <Route path="/lending/:slug/:branchSlug/employee/:designation/:name/*" element={<LendingEmployeePortal />} />
      <Route path="/lending/:slug/user-account" element={<LendingBorrowerPortal />} />
      <Route path="/lending/:slug/user-account/:name" element={<LendingBorrowerPortal />} />
      <Route path="/lending/:slug/portal" element={<LendingBorrowerPortal />} />
      {/* Canonical hospital workspaces live under the Features namespace. */}
      <Route path="/features/hospital-management-system/:slug/*" element={<HospitalPlatform />} />
      {/* Redirect all earlier hospital workspace URL formats to the canonical URL. */}
      <Route path="/platform/hospital-management-system/:slug/*" element={<HospitalLegacyRedirect />} />
      <Route path="/dev/platform/hospital-management-system/:slug/*" element={<HospitalLegacyRedirect />} />
      <Route path="/hospital/:slug/*" element={<HospitalLegacyRedirect />} />
      <Route path="/platform" element={<PlatformDashboard />} />
      <Route path="/platform" element={<PlatformShell />}>
        <Route path="approvals" element={<PlatformApprovals />} />
        <Route path="money-lending" element={<MoneyLending />} />
        <Route path="social-publisher" element={<SocialPublisherConsole />} />
        <Route path="users" element={<PlatformGlobalUsers />} />
        <Route path="users/:userId" element={<PlatformGlobalUserDetail />} />
        <Route path="schools" element={<SchoolAdmin />} />
        <Route path="school-ai-knowledge" element={<NationalSchoolAIKnowledge />} />
        <Route path="school-ai-feedback" element={<SchoolAIFeedbackReview />} />
        <Route path="applications" element={<SchoolAdmin />} />
        <Route path=":section" element={<PlatformWorkspace />} />
      </Route>
      <Route path="/schools/login" element={<SchoolLogin />} />
      <Route path="/schools/portal" element={<SchoolPortal />} />
      <Route path="/schools/administrators/*" element={<SchoolPortalLegacyRedirect audience="administrators" />} />
      <Route path="/schools/teachers/*" element={<SchoolPortalLegacyRedirect audience="teachers" />} />
      <Route path="/schools/non-teaching/*" element={<SchoolPortalLegacyRedirect audience="non-teaching" />} />
      <Route path="/schools/students/*" element={<SchoolPortalLegacyRedirect audience="student" />} />
      {/* Canonical school-scoped portal URLs keep every workspace under its school's identity. */}
      <Route path="/school/:slug/portal/parents/*" element={<SchoolParentPortal />} />
      <Route path="/school/:slug/portal/students/*" element={<SchoolStudentPortal />} />
      <Route path="/school/:slug/portal/administrators/*" element={<SchoolAdministratorPortal />} />
      <Route path="/school/:slug/portal/teachers/*" element={<SchoolTeachersPortal />} />
      <Route path="/school/:slug/portal/non-teaching/*" element={<SchoolNonTeachingPortal />} />
      {/* Legacy global portal URLs remain available for accounts spanning multiple schools. */}
      <Route path="/schools/parents/*" element={<SchoolPortalLegacyRedirect audience="parent" />} />
      <Route path="/schools/:slug/admissions" element={<SchoolWebsite />} />
      <Route path="/school/:slug/admissions" element={<SchoolWebsite />} />
      <Route path="/:slug/admissions" element={<SchoolWebsite />} />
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
