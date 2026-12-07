import { useMemo, useState } from 'react'
import { Barcode, Boxes, CirclePlus, Search, SlidersHorizontal } from 'lucide-react'
import type { BusinessSuiteCategoryKey } from '../../../shared/types/businessSuite'
import type { ProductCatalogueFilter } from '../types/product'

interface ProductCatalogueProps {
  businessCategory: BusinessSuiteCategoryKey
}

const categoryLabels: Record<BusinessSuiteCategoryKey, string> = {
  retail: 'Retail',
  supermarket: 'Supermarket',
  restaurant: 'Restaurant',
  auto_service: 'Auto Service',
  vehicle_dealership: 'Vehicle Dealership',
}

export default function ProductCatalogue({ businessCategory }: ProductCatalogueProps) {
  const [query, setQuery] = useState('')
  const [itemFilter, setItemFilter] = useState<ProductCatalogueFilter>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  const hasFilters = useMemo(
    () => Boolean(query.trim()) || itemFilter !== 'all' || statusFilter !== 'all',
    [query, itemFilter, statusFilter],
  )

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <div className="flex items-center gap-2">
            <Boxes className="h-5 w-5 text-primary-700" />
            <h3 className="font-bold text-slate-900">Product catalogue</h3>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {categoryLabels[businessCategory]} catalogue · products and services
          </p>
        </div>
        <button
          type="button"
          disabled
          title="Catalogue setup will be enabled after the database migration is reviewed and applied"
          className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-400"
        >
          <CirclePlus className="h-4 w-4" /> Add item
        </button>
      </div>

      <div className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-[minmax(220px,1fr)_160px_150px]">
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-primary-500">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, SKU or barcode"
            aria-label="Search product name, SKU or barcode"
            className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
          <Barcode className="h-4 w-4 shrink-0 text-slate-400" />
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
          <select
            value={itemFilter}
            onChange={(event) => setItemFilter(event.target.value as ProductCatalogueFilter)}
            aria-label="Filter item type"
            className="w-full bg-transparent text-sm text-slate-700 outline-none"
          >
            <option value="all">All item types</option>
            <option value="physical">Products</option>
            <option value="service">Services</option>
          </select>
        </label>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
          aria-label="Filter product status"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-primary-500"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Item</th>
              <th className="px-4 py-3">SKU / Barcode</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Cost price</th>
              <th className="px-4 py-3 text-right">Selling price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={7} className="px-5 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                  <Boxes className="h-6 w-6 text-slate-400" />
                </div>
                <p className="mt-3 text-sm font-bold text-slate-800">
                  {hasFilters ? 'No connected catalogue results' : 'Your catalogue is not connected yet'}
                </p>
                <p className="mx-auto mt-1 max-w-lg text-xs leading-5 text-slate-500">
                  {hasFilters
                    ? 'Filters are ready, but there are no product records available to search until the catalogue database is enabled.'
                    : 'Once the approved database foundation is applied, this table will show your real products, services, prices, tax settings and item status.'}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5">Stock: not connected</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1.5">No sample records</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1.5">No database writes</span>
                </div>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => { setQuery(''); setItemFilter('all'); setStatusFilter('all') }}
                    className="mt-4 text-xs font-bold text-primary-700 hover:text-primary-900"
                  >
                    Clear filters
                  </button>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
        <span>Prices will use the workspace currency setting.</span>
        <span>Inventory quantities will appear after stock-ledger implementation.</span>
      </div>
    </section>
  )
}
