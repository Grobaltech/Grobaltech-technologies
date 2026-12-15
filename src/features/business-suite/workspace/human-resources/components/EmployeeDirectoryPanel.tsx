import { ContactRound } from 'lucide-react'

export default function EmployeeDirectoryPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><ContactRound className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Employee directory</h3><p className="text-xs text-slate-500">Employment profiles and personnel records</p></div></div>
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
      <div className="grid grid-cols-4 gap-2 bg-slate-50 px-3 py-3 text-xs font-bold uppercase tracking-wide text-slate-500"><span>Employee</span><span>Department</span><span>Employment</span><span>Status</span></div>
      <div className="border-t border-dashed border-slate-200 px-4 py-8 text-center"><p className="text-sm font-semibold text-slate-700">No employee records connected</p><p className="mt-1 text-xs text-slate-500">Employee profiles, contracts and emergency contacts will appear here when the tenant HR data model is ready.</p></div>
    </div>
  </section>
}
