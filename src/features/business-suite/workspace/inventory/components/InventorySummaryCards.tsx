import { AlertTriangle, Boxes, PackageCheck, PackageX } from 'lucide-react'

const cards = [
  { label: 'Catalogue items', value: 'Not connected', note: 'Awaiting product records', Icon: Boxes },
  { label: 'Items in stock', value: 'Not available', note: 'Requires stock ledger', Icon: PackageCheck },
  { label: 'Low stock items', value: 'Not available', note: 'Requires reorder levels', Icon: AlertTriangle },
  { label: 'Out of stock', value: 'Not available', note: 'Requires stock balances', Icon: PackageX },
]

export default function InventorySummaryCards() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, note, Icon }) => (
        <article key={label} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <Icon className="h-4 w-4 text-primary-700" />
          </div>
          <p className="mt-3 text-lg font-extrabold text-slate-800">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{note}</p>
        </article>
      ))}
    </div>
  )
}
