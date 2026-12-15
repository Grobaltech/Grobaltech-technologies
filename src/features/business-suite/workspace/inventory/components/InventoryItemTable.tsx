import { Search } from 'lucide-react'
import { useState } from 'react'
import { BusinessSuiteSectionHeader, BusinessSuiteStatusBadge } from '../../../components'

export default function InventoryItemTable() {
  const [query, setQuery] = useState('')

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <BusinessSuiteSectionHeader
          title="Products & services"
          description="Manage catalogue records and inventory tracking settings"
          action={
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-400"
            >
              Add inventory item
            </button>
          }
        />
      </div>

      <label className="m-5 flex max-w-xl items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
        <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by item name, SKU or barcode"
          aria-label="Search inventory items"
          className="w-full bg-transparent text-sm outline-none"
        />
      </label>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Item</th>
              <th className="px-4 py-3">SKU / Barcode</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Tracking</th>
              <th className="px-4 py-3">Available quantity</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={6} className="px-5 py-12 text-center">
                <p className="font-bold text-slate-800">
                  {query.trim() ? 'No connected inventory results' : 'Inventory catalogue is not connected yet'}
                </p>
                <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-slate-500">
                  Real catalogue records and branch stock balances will appear after the inventory schema and stock ledger are implemented. No example items or quantities are displayed.
                </p>
                <BusinessSuiteStatusBadge tone="neutral" className="mt-4">
                  Stock data unavailable
                </BusinessSuiteStatusBadge>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}
