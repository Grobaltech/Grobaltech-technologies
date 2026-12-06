import { money } from '../shared/utils/format'

type Props = { borrowers: any[]; loans: any[]; installments: any[]; followups: any[]; monthlyCollected: any[]; cardClass: string }
export default function LendingDashboard({ borrowers, loans, installments, followups, monthlyCollected, cardClass }: Props) {
  const today = new Date().toISOString().slice(0,10)
  const activeLoans = loans.filter(loan => ['disbursed','partially_repaid','overdue'].includes(loan.status))
  const overdue = installments.filter(item => item.status !== 'paid' && item.due_date < today)
  const currencies = Array.from(new Set([...installments.map(item => item.loan?.currency_code || 'UGX'), ...monthlyCollected.map(item => item.loan?.currency_code || 'UGX')]))
  const start = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0,10)
  const end = new Date(new Date().getFullYear(), new Date().getMonth()+1, 1).toISOString().slice(0,10)
  return <>
    <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className={cardClass}><p className="text-xs font-semibold text-slate-500">Borrowers</p><p className="mt-2 text-2xl font-extrabold">{borrowers.length}</p></div>
      <div className={cardClass}><p className="text-xs font-semibold text-slate-500">Active loans</p><p className="mt-2 text-2xl font-extrabold">{activeLoans.length}</p></div>
      <div className={cardClass}><p className="text-xs font-semibold text-slate-500">Overdue instalments</p><p className="mt-2 text-2xl font-extrabold text-rose-600">{overdue.length}</p></div>
      <div className={cardClass}><p className="text-xs font-semibold text-slate-500">Pending follow-ups</p><p className="mt-2 text-2xl font-extrabold">{followups.filter(item => item.status === 'pending').length}</p></div>
    </section>
    <section className={cardClass + ' mt-4'}><h3 className="font-bold">Collections performance · {new Date().toLocaleString('en-UG',{month:'long',year:'numeric'})}</h3><p className="text-xs text-slate-500">Scheduled instalments compared with payments received this month</p>
      {currencies.map(currency => {
        const expected = installments.filter(item => item.due_date >= start && item.due_date < end && (item.loan?.currency_code || 'UGX') === currency).reduce((sum,item) => sum + Number(item.principal_due) + Number(item.interest_due) + Number(item.penalty_amount),0)
        const actual = monthlyCollected.filter(item => (item.loan?.currency_code || 'UGX') === currency).reduce((sum,item) => sum + Number(item.amount),0)
        return <div key={currency} className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Expected · {currency}</p><p className="mt-1 text-lg font-bold">{money(expected,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Collected · {currency}</p><p className="mt-1 text-lg font-bold">{money(actual,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Collection rate</p><p className="mt-1 text-lg font-bold">{expected > 0 ? Math.round(actual/expected*100)+'%' : '—'}</p></div></div>
      })}
    </section>
  </>
}
