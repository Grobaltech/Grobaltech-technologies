import { CalendarCheck, Clock3, Users, Wallet } from 'lucide-react'

const cards = [
  { label: 'Employees', value: 'Not connected', note: 'Employee records are not yet linked.', icon: Users },
  { label: 'Attendance today', value: 'Not available', note: 'No attendance totals are assumed.', icon: CalendarCheck },
  { label: 'Pending leave', value: 'Not available', note: 'Leave approval queue is not connected.', icon: Clock3 },
  { label: 'Payroll', value: 'Not connected', note: 'No payroll amounts or payslips are fabricated.', icon: Wallet },
]
export default function HRSummaryCards() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {cards.map(({ label, value, note, icon: Icon }) => <section key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-600">{label}</p><Icon className="h-5 w-5 text-primary-700" /></div>
      <p className="mt-3 text-xl font-extrabold text-slate-800">{value}</p><p className="mt-1 text-xs leading-5 text-slate-500">{note}</p>
    </section>)}
  </div>
}
