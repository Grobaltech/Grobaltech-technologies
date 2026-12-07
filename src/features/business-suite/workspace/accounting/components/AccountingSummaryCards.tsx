import { BookOpen, Landmark, ReceiptText, Scale } from 'lucide-react'

const cards = [
  { label: 'Chart of accounts', icon: BookOpen, detail: 'Not connected', note: 'Account balances will appear after ledger setup.' },
  { label: 'Cash & bank', icon: Landmark, detail: 'Not connected', note: 'No financial account balances are being assumed.' },
  { label: 'Pending journals', icon: Scale, detail: 'Not available', note: 'Approval queue requires journal permissions.' },
  { label: 'Expenses', icon: ReceiptText, detail: 'Not connected', note: 'No expense totals have been fabricated.' },
]

export default function AccountingSummaryCards() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {cards.map(({ label, icon: Icon, detail, note }) => <section key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-600">{label}</p><Icon className="h-5 w-5 text-primary-700" /></div>
      <p className="mt-3 text-xl font-extrabold text-slate-800">{detail}</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">{note}</p>
    </section>)}
  </div>
}
