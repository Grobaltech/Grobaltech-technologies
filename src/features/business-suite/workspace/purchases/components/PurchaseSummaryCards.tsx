import { ClipboardList, FileCheck2, PackageCheck, ReceiptText } from 'lucide-react'

const cards = [
  { label: 'Purchase orders', detail: 'Order pipeline', Icon: ClipboardList },
  { label: 'Awaiting approval', detail: 'Approval queue', Icon: FileCheck2 },
  { label: 'Goods received', detail: 'Receiving records', Icon: PackageCheck },
  { label: 'Supplier invoices', detail: 'Invoice register', Icon: ReceiptText },
]

export default function PurchaseSummaryCards() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, detail, Icon }) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2 text-primary-700"><Icon className="h-4 w-4" /><span className="text-xs font-semibold uppercase tracking-wide">{label}</span></div><p className="mt-3 text-2xl font-extrabold text-slate-400">—</p><p className="text-xs text-slate-500">{detail} · Not connected</p></div>)}</div>
}
