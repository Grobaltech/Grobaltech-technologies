import { money } from '../shared/utils/format'

type Props = {
  loans: any[]
  busy: any
  userRole: string
  cardClass: string
  onDecide: (loan: any, decision: 'approved' | 'rejected') => void
  onInspect: (loan: any) => void
  onDisburse: (loan: any) => void
  onRecordRepayment: (loan: any) => void
  onPrintStatement: (loan: any) => void
}

export default function LoanApplicationRegister({ loans, busy, userRole, cardClass: card, onDecide, onInspect, onDisburse, onRecordRepayment, onPrintStatement }: Props) {
  return (
<section className={card+' mt-5'}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Loan application register</h3><span className="text-xs text-slate-500">{loans.length} total · {loans.filter(x=>x.status==='pending').length} awaiting review</span></div>{loans.length?<div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Application</th><th className="p-3">Borrower</th><th className="p-3">Product</th><th className="p-3">Requested</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Action</th><th className="p-3">Statement</th></tr></thead><tbody>{loans.map(x=><tr key={x.id} className="border-t align-top"><td className="p-3 font-semibold">{x.application_number||x.id.slice(0,8)}</td><td className="p-3">{x.borrower?.full_name||'Borrower'}<div className="text-xs text-slate-500">{x.borrower?.phone}</div></td><td className="p-3">{x.product?.name||'—'}</td><td className="p-3">{money(Number(x.principal),x.currency_code)}</td><td className="p-3">{x.applied_on}</td><td className="p-3 capitalize">{(['disbursed','partially_repaid'].includes(x.status)&&x.due_date<new Date().toISOString().slice(0,10)?'overdue':x.status).replaceAll('_',' ')}<div className="text-xs text-slate-500">{['disbursed','partially_repaid','overdue'].includes(x.status)?'Outstanding: '+money(Number(x.outstanding_balance),x.currency_code):''}</div></td><td className="p-3"><div className="flex flex-wrap gap-1">{(x.status==='pending'||x.status==='inspected')&&<><button disabled={busy===x.id} onClick={()=>onDecide(x,'approved')} className="rounded-lg border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-700">Approve</button><button disabled={busy===x.id} onClick={()=>void decideLoan(x,'rejected')} className="rounded-lg border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700">Reject</button><button onClick={()=>{onInspect(x)}} className="rounded-lg border px-2 py-1 text-xs font-semibold">Inspect</button></>}{x.status==='approved'&&['director','branch_manager'].includes(userRole)&&<button disabled={busy===x.id} onClick={()=>onDisburse(x)} className="rounded-lg border border-primary-200 px-2 py-1 text-xs font-semibold text-primary-700">Disburse</button>}{['disbursed','partially_repaid','overdue'].includes(x.status)&&<button disabled={busy===x.id} onClick={()=>onRecordRepayment(x)} className="rounded-lg border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-700">Record repayment</button>}</div></td><td className="p-3"><button onClick={()=>onPrintStatement(x)} className="rounded-lg border px-2 py-1 text-xs font-semibold">Print statement</button></td></tr>)}</tbody></table></div>:<div className="py-10 text-center"><p className="font-semibold">No loan applications yet</p><p className="mt-1 text-sm text-slate-500">Register a borrower, create a loan product and submit an application.</p></div>}</section>
  )
}
