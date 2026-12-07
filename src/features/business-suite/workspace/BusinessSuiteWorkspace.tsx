import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  Boxes,
  Building2,
  Calculator,
  ChevronLeft,
  ClipboardList,
  ContactRound,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getMyBusinessSuiteTenant } from '../shared/services/businessSuiteTenantService'
import type { BusinessSuiteTenantContext, BusinessSuiteModuleKey } from '../shared/types/businessSuite'
import { businessSuiteCoreModules } from '../shared/config/businessSuiteModules'
import { useBusinessSuiteWorkspaces } from '../shared/hooks/useBusinessSuiteWorkspaces'
import {
  BusinessSuiteAsyncState,
  BusinessSuiteWorkspaceHeader,
} from '../shared/components'

const moduleIcons: Record<BusinessSuiteModuleKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  'point-of-sale': ShoppingCart,
  inventory: Boxes,
  purchases: Truck,
  sales: ClipboardList,
  customers: ContactRound,
  suppliers: Package,
  accounting: Calculator,
  'human-resources': Users,
  reports: BarChart3,
  team: Users,
  settings: Settings,
}

function BusinessSuiteModulePage({ moduleKey }: { moduleKey: BusinessSuiteModuleKey }) {
  const module = businessSuiteCoreModules.find((item) => item.key === moduleKey)
  if (!module) return null

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Business Suite module</p>
      <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{module.label}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">{module.description}</p>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <p className="text-sm font-semibold text-slate-800">Module foundation</p>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          This module route and workspace navigation are in place. Its operational screens and database workflows will be implemented in their own folders.
        </p>
      </div>
    </section>
  )
}

export default function BusinessSuiteWorkspace() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { workspaces, activeWorkspace, loading, error, refresh, selectWorkspace } = useBusinessSuiteWorkspaces()
  const [resolvedWorkspace, setResolvedWorkspace] = useState<BusinessSuiteTenantContext | null>(null)
  const [resolving, setResolving] = useState(true)
  const [resolveError, setResolveError] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    setResolving(true)
    setResolveError(null)
    setResolvedWorkspace(null)

    void getMyBusinessSuiteTenant(slug)
      .then((workspace) => {
        if (!current) return
        if (!workspace) {
          setResolveError('This workspace is unavailable, inactive, or you do not have owner access.')
        } else {
          setResolvedWorkspace(workspace)
        }
      })
      .catch((caughtError) => {
        if (current) setResolveError(caughtError instanceof Error ? caughtError.message : 'Unable to open this workspace.')
      })
      .finally(() => {
        if (current) setResolving(false)
      })

    return () => { current = false }
  }, [slug])

  const selectedWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.tenantSlug === slug) ?? resolvedWorkspace ?? activeWorkspace,
    [workspaces, slug, resolvedWorkspace, activeWorkspace],
  )
  const pathParts = location.pathname.split('/').filter(Boolean)
  const lastPart = pathParts.at(-1)
  const currentModule = (lastPart === slug ? 'dashboard' : lastPart) as BusinessSuiteModuleKey
  const validModule = businessSuiteCoreModules.some((module) => module.key === currentModule)
    ? currentModule
    : 'dashboard'

  const handleWorkspaceChange = (tenantSlug: string) => {
    if (selectWorkspace(tenantSlug)) navigate(`/features/business-suite/${tenantSlug}/dashboard`)
  }

  if (loading || resolving) {
    return <div className="mx-auto max-w-7xl px-4 py-12"><BusinessSuiteAsyncState state="loading" title="Opening your workspace" message="Checking your active Business Suite access…" /></div>
  }

  if (error || resolveError || !resolvedWorkspace) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <BusinessSuiteAsyncState
          state="error"
          title="Workspace unavailable"
          message={resolveError ?? error ?? 'This workspace could not be loaded.'}
          onRetry={() => { void refresh(); navigate('/features/business-suite') }}
        />
        <Link to="/features/business-suite" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:text-primary-900">
          <ChevronLeft className="h-4 w-4" /> Back to Business Suite
        </Link>
      </div>
    )
  }

  return (
    <main className="min-h-[70vh] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link to="/features/business-suite" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:text-primary-900">
            <ChevronLeft className="h-4 w-4" /> Business Suite
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            <Building2 className="h-3.5 w-3.5" /> Active workspace
          </span>
        </div>

        <BusinessSuiteWorkspaceHeader
          workspaces={workspaces}
          activeWorkspace={selectedWorkspace}
          onSelectWorkspace={handleWorkspaceChange}
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace menu</p>
            <nav aria-label="Business Suite modules" className="grid grid-cols-2 gap-1 lg:grid-cols-1">
              {businessSuiteCoreModules.map((module) => {
                const Icon = moduleIcons[module.key]
                return (
                  <NavLink
                    key={module.key}
                    to={`/features/business-suite/${slug}/${module.key}`}
                    end={module.key === 'dashboard'}
                    className={({ isActive }) => `flex min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive || (module.key === 'dashboard' && validModule === 'dashboard') ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-primary-50 hover:text-primary-800'}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{module.label}</span>
                  </NavLink>
                )
              })}
            </nav>
          </aside>

          <div className="min-w-0">
            {validModule === 'dashboard' ? (
              <div className="space-y-6">
                <section className="rounded-2xl bg-dark-900 p-6 text-white sm:p-8">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-200">Business overview</p>
                  <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Welcome to {resolvedWorkspace.companyName}</h2>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                    Your business workspace is ready. Use the modules to organise daily operations as each workflow is brought online.
                  </p>
                </section>
                <section>
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">Your business tools</h2>
                    <p className="mt-1 text-sm text-slate-500">Shared modules available in the Business Suite workspace.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {businessSuiteCoreModules.filter((module) => module.key !== 'dashboard').map((module) => {
                      const Icon = moduleIcons[module.key]
                      return (
                        <Link key={module.key} to={`/features/business-suite/${slug}/${module.key}`} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 group-hover:bg-primary-600 group-hover:text-white">
                            <Icon className="h-5 w-5" />
                          </span>
                          <h3 className="mt-4 text-sm font-bold text-slate-900">{module.label}</h3>
                          <p className="mt-1 text-xs leading-5 text-slate-500">{module.description}</p>
                        </Link>
                      )
                    })}
                  </div>
                </section>
              </div>
            ) : (
              <BusinessSuiteModulePage moduleKey={validModule} />
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
