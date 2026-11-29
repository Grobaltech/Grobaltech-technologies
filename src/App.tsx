import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import AuthLanding from './pages/AuthLanding'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Contact from './pages/Contact'
import SchoolRegister from './pages/SchoolRegister'
import SchoolLogin from './pages/SchoolLogin'
import SchoolStatus from './pages/SchoolStatus'
import SchoolAdmin from './pages/SchoolAdmin'
import PlatformDashboard from './pages/PlatformDashboard'
import AuthComplete from './pages/AuthComplete'
import DashboardRouter from './pages/DashboardRouter'
import SchoolDashboard from './pages/SchoolDashboard'
import SchoolWebsite from './pages/SchoolWebsite'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<AuthLanding />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:slug" element={<ProductDetail />} />
        <Route path="contact" element={<Contact />} />
        <Route path="schools/register" element={<SchoolRegister />} />
      </Route>

      {/* The application workspaces are independent of the corporate website shell. */}
      <Route path="/schools/login" element={<SchoolLogin />} />
      <Route path="/schools/status" element={<SchoolStatus />} />
      <Route path="/auth/complete" element={<AuthComplete />} />
      <Route path="/dashboard" element={<DashboardRouter />} />
      <Route path="/schools/dashboard" element={<SchoolDashboard />} />
      <Route path="/school/:slug" element={<SchoolWebsite />} />
      <Route path="/platform" element={<PlatformDashboard />} />
      <Route path="/platform/schools" element={<SchoolAdmin />} />
    </Routes>
  )
}

export default App
