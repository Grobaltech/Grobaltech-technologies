import { Activity, ArrowDownUp, Boxes, Tags, ClipboardList, PackagePlus } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import InventorySummaryCards from '../components/InventorySummaryCards'
import InventoryItemTable from '../components/InventoryItemTable'
import InventoryMovementTable from '../components/InventoryMovementTable'

interface InventoryPageProps { workspace: BusinessSuiteTenantContext }

export default function InventoryPage({ workspace }: InventoryPageProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Business operations</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Inventory management</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div>
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"><Activity className="h-3.5 w-3.5" /> Setup in progress</span>
      </div>
      <InventorySummaryCards />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Items & services', detail: 'Catalogue records', Icon: Boxes },
          { label: 'Categories', detail: 'Organise catalogue', Icon: Tags },
          { label: 'Stock adjustments', detail: 'Record verified counts', Icon: PackagePlus },
          { label: 'Movement history', detail: 'Audit stock changes', Icon: ArrowDownUp },
        ].map(({ label, detail, Icon }) => <div key={label} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"><Icon className="h-5 w-5 text-primary-700" /><div><p className="text-sm font-bold text-slate-800">{label}</p><p className="text-xs text-slate-500">{detail}</p></div></div>)}
      </div>
      <InventoryItemTable />
      <InventoryMovementTable />
      <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-800"><ClipboardList className="mr-1 inline h-3.5 w-3.5" /> Inventory writes are disabled. Branch balances, adjustments and transfers will only be enabled after a tenant-scoped stock ledger and role policies are verified.</p>
    </div>
  )
}
