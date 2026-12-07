import { ChartNoAxesCombined } from 'lucide-react'

export default function SupplierPerformancePanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><ChartNoAxesCombined className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Supplier performance</h3></div><p className="mt-2 text-sm leading-6 text-slate-500">Once purchase history is connected, this section can report delivery reliability, order fulfilment, price movement, returns and quality issues.</p><div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-7 text-center text-xs text-slate-500">No supplier performance history connected</div></section>
}
