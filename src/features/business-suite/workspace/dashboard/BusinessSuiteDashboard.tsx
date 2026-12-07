import {
  BarChart3,
  Boxes,
  Calculator,
  ClipboardList,
  ContactRound,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { BusinessSuiteTenantContext, BusinessSuiteModuleKey } from '../../shared/types/businessSuite'
import { businessSuiteCoreModules } from '../../shared/config/businessSuiteModules'

const moduleIcons: Partial<Record<BusinessSuiteModuleKey, typeof ShoppingCart>> = {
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

export interface BusinessSuiteDashboardProps {
  workspace: BusinessSuiteTenantContext
}

export default function BusinessSuiteDashboard({ workspace }: BusinessSuiteDashboardProps) {
  const modules = businessSuiteCoreModules.filter((module) => module.key !== 'dashboard')

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-dark-900 p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-200">Business overview</p>
        <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Welcome to {workspace.companyName}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
          Your business workspace is ready. Use the modules to organise daily operations as each workflow is brought online.
        </p>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">Your business tools</h2>
          <p className="mt-1 text-sm text-slate-500">Open a module to manage that part of your business.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => {
            const Icon = moduleIcons[module.key] ?? ClipboardList
            return (
              <Link
                key={module.key}
                to={`/features/business-suite/${workspace.tenantSlug}/${module.key}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition group-hover:bg-primary-600 group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-slate-900">{module.label}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">{module.description}</p>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
