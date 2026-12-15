import { Barcode, Search } from 'lucide-react'

interface ProductSearchProps {
  query: string
  onQueryChange: (value: string) => void
}

export default function ProductSearch({ query, onQueryChange }: ProductSearchProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">Find products or services</h3>
          <p className="mt-1 text-sm text-slate-500">Search by name, SKU or barcode</p>
        </div>
        <Barcode className="h-5 w-5 text-primary-700" />
      </div>
      <label className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 focus-within:border-primary-500">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search catalogue…"
          className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          aria-label="Search products or services"
        />
      </label>
      <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center">
        <p className="text-sm font-semibold text-slate-700">Product catalogue not connected yet</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Products, services, prices and barcode lookup will appear here after we verify the existing inventory schema.
        </p>
        {query.trim() && <p className="mt-2 text-xs text-slate-500">Your search is ready: “{query.trim()}”</p>}
      </div>
    </section>
  )
}
