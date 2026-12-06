import { money } from '../shared/utils/format'
type Props = { loans: any[]; installments: any[]; cardClass: string }
export default function LendingReports({ loans, installments, cardClass }: Props) {
 const currencies = Array.from(new Set(loans.map(loan => loan.currency_code || 'UGX')))
 const outstanding = ['disbursed','partially_repaid','overdue']
 return <section className={cardClass + ' mt-5'}><div><h3 className="font-bold">Loan portfolio reports</h3><p className="text-xs text-slate-500">Portfolio position by currency and repayment schedule status</p></div>{currencies.length ? currencies.map(currency => {
  const rows = loans.filter(loan => (loan.currency_code || 'UGX') === currency)
  const principal = rows.filter(loan => outstanding.includes(loan.status)).reduce((sum,loan) => sum + Number(loan.principal || 0),0)
  const balance = rows.filter(loan => outstanding.includes(loan.status)).reduce((sum,loan) => sum + Number(loan.outstanding_balance || 0),0)
  const disbursed = rows.filter(loan => outstanding.includes(loan.status)).length
  const due = installments.filter(item => (item.loan?.currency_code || 'UGX') === currency && item.status !== 'paid').reduce((sum,item) => sum + Math.max(0,Number(item.principal_due || 0)+Number(item.interest_due || 0)+Number(item.penalty_amount || 0)-Number(item.amount_paid || 0)),0)
  const overdueCount = installments.filter(item => (item.loan?.currency_code || 'UGX') === currency && item.status !== 'paid' && item.due_date < new Date().toISOString().slice(0,10)).length
  return <div key={currency} className="mt-4"><h4 className="font-semibold">{currency} portfolio</h4><div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Loans disbursed</p><p className="mt-1 text-lg font-bold">{disbursed}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Original principal</p><p className="mt-1 text-lg font-bold">{money(principal,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Outstanding balance</p><p className="mt-1 text-lg font-bold">{money(balance,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Unpaid scheduled amount</p><p className="mt-1 text-lg font-bold">{money(due,currency)}</p><p className="text-xs text-rose-600">{overdueCount} overdue instalments</p></div></div></div>
 }) : <p className="py-8 text-center text-sm text-slate-500">No loan portfolio data is available yet.</p>}</section>
}
