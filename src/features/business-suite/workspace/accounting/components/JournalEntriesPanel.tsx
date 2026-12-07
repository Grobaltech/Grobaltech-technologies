import { BookMarked } from 'lucide-react'

export default function JournalEntriesPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><BookMarked className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Journal entries</h3><p className="text-xs text-slate-500">Double-entry posting and approval workflow</p></div></div>
    <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
      <p className="text-sm font-semibold text-slate-800">General ledger not connected</p>
      <p className="mt-1 text-sm leading-6 text-slate-500">Journal lines must balance debits and credits, use tenant-owned accounts, retain an audit trail and follow approval permissions before posting.</p>
    </div>
  </section>
}
