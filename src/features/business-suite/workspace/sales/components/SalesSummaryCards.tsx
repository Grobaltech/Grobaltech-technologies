import { BadgeDollarSign, FileText, PackageCheck, Wallet } from 'lucide-react'

const cards = [
  { label: 'Sales documents', detail: 'Quotes, orders and invoices', Icon: FileText },
  { label: 'Fulfilment queue', detail: 'Orders awaiting dispatch', Icon: PackageCheck },
  { label: 'Collected revenue', detail: 'Reconciled receipts', Icon: Wallet },
  { label: 'Outstanding invoices', detail: 'Customer balances', Icon: BadgeDollarSign },
]

export default function SalesSummaryCards() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, detail, Icon }) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2 text-primary-700"><Icon className="h-4 w-4" /><span className="text-xs font-semibold uppercase tracking-wide">{label}</span></div><p className="mt-3 text-2xl font-extrabold text-slate-400">—</p><p className="text-xs text-slate-500">{detail} · Not connected</p></div>)}</div>
}
