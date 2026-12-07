import { CalendarDays } from 'lucide-react'

const workflows = [
  ['Attendance capture', 'Daily registers, shifts, check-in and check-out'],
  ['Timesheets', 'Hours worked, overtime and supervisor review'],
  ['Leave requests', 'Annual, sick, maternity, paternity and other leave'],
  ['Leave approvals', 'Approval routing and balance adjustment'],
]
export default function AttendanceLeavePanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Attendance & leave</h3><p className="text-xs text-slate-500">Time records and employee leave workflow</p></div></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2">
      {workflows.map(([name, detail]) => <div key={name} className="rounded-xl border border-slate-200 p-3"><p className="text-sm font-semibold text-slate-800">{name}</p><p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p><p className="mt-2 text-[11px] font-semibold text-slate-400">Not connected</p></div>)}
    </div>
  </section>
}
