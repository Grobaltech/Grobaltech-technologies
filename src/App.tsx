import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'

const AuthLanding = lazy(() => import('./pages/AuthLanding'))
const Products = lazy(() => import('./pages/Products'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Contact = lazy(() => import('./pages/Contact'))
const SchoolRegister = lazy(() => import('./pages/SchoolRegister'))
const SchoolLogin = lazy(() => import('./pages/SchoolLogin'))
const SchoolStatus = lazy(() => import('./pages/SchoolStatus'))
const SchoolAdmin = lazy(() => import('./pages/SchoolAdmin'))
const PlatformDashboard = lazy(() => import('./pages/PlatformDashboard'))
const PlatformUsers = lazy(() => import('./pages/PlatformUsers'))
const PlatformWorkspace = lazy(() => import('./pages/PlatformWorkspace'))
const AuthComplete = lazy(() => import('./pages/AuthComplete'))
const DashboardRouter = lazy(() => import('./pages/DashboardRouter'))
const SchoolDashboard = lazy(() => import('./pages/SchoolDashboard'))
const SchoolWebsite = lazy(() => import('./pages/SchoolWebsite'))

function App() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Loading your workspace…</main>}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<AuthLanding />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:slug" element={<ProductDetail />} />
          <Route path="contact" element={<Contact />} />
          <Route path="schools/register" element={<SchoolRegister />} />
        </Route>

        {/* Application workspaces and school websites are split into route-level bundles. */}
        <Route path="/schools/login" element={<SchoolLogin />} />
        <Route path="/schools/status" element={<SchoolStatus />} />
        <Route path="/auth/complete" element={<AuthComplete />} />
        <Route path="/dashboard" element={<DashboardRouter />} />
        <Route path="/schools/dashboard" element={<SchoolDashboard />} />
        <Route path="/school/:slug" element={<SchoolWebsite />} />
        <Route path="/platform" element={<PlatformDashboard />} />
        <Route path="/platform/users" element={<PlatformUsers />} />
        <Route path="/platform/:section" element={<PlatformWorkspace />} />
        <Route path="/platform/schools" element={<SchoolAdmin />} />
      </Routes>
    </Suspense>
  )
}

export default App
