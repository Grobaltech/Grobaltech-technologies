import { useState } from 'react'
import { Activity, Clock3, Monitor, ShieldCheck } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import CartPanel from '../components/CartPanel'
import PaymentPanel from '../components/PaymentPanel'
import ProductSearch from '../components/ProductSearch'

interface PointOfSalePageProps {
  workspace: BusinessSuiteTenantContext
}

export default function PointOfSalePage({ workspace }: PointOfSalePageProps) {
  const [query, setQuery] = useState('')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Sales workspace</p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Point of Sale</h2>
          <p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
          <Activity className="h-3.5 w-3.5" /> Setup in progress
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Monitor className="h-4 w-4" /> Register</div>
          <p className="mt-2 text-sm font-bold text-slate-800">Not assigned</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Clock3 className="h-4 w-4" /> Cashier shift</div>
          <p className="mt-2 text-sm font-bold text-slate-800">Not started</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><ShieldCheck className="h-4 w-4" /> Transaction safety</div>
          <p className="mt-2 text-sm font-bold text-slate-800">Writes disabled</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <div className="space-y-5">
          <ProductSearch query={query} onQueryChange={setQuery} />
          <PaymentPanel />
        </div>
        <CartPanel />
      </div>
      <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-800">
        This is the first POS interface foundation. It does not create sample sales or pretend to save transactions. Next we will connect the real catalogue, pricing, tax and cashier permissions to the existing Grobaltech database.
      </p>
    </div>
  )
}
