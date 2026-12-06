import { useState } from 'react'
import { money } from '../shared/utils/format'

type Props = {
  cardClass: string
  installments: any[]
  followups: any[]
  loans: any[]
  busy: string | boolean
  userRole: string
  onAssessLateFee: (item: any) => void
  onCreateFollowup: (loan: any) => void
  onSendReminder: (item: any, channel: 'sms' | 'whatsapp') => void
  onCompleteFollowup: (item: any) => void
}

type CollectionView = 'schedule' | 'overdue' | 'followups'

export default function CollectionsManagement({ cardClass: card, installments, followups, loans, busy, userRole, onAssessLateFee, onCreateFollowup, onSendReminder, onCompleteFollowup }: Props) {
  const [view, setView] = useState<CollectionView>('schedule')
  const today = new Date().toISOString().slice(0, 10)
  const overdue = installments.filter((item) => item.status !== 'paid' && item.due_date < today)
  const rows = view === 'overdue' ? overdue : installments
  const pendingFollowups = followups.filter((item) => item.status === 'pending').length
  const canAssessFee = ['director', 'branch_manager', 'loans_officer'].includes(userRole)

  const tabClass = (active: boolean) => 'rounded-xl px-3 py-2 text-sm font-semibold ' + (active ? 'bg-primary-600 text-white' : 'border border-slate-200 bg-white text-slate-600')

  return (
    <section className={card + ' mt-5'}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">Collections</h3>
          <p className="mt-1 text-sm text-slate-500">Repayment schedules, overdue accounts and follow-up work.</p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{overdue.length} overdue instalments</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Collections sections">
        <button type="button" role="tab" aria-selected={view === 'schedule'} className={tabClass(view === 'schedule')} onClick={() => setView('schedule')}>
          Repayment schedule <span className="ml-1 opacity-80">({installments.length})</span>
        </button>
        <button type="button" role="tab" aria-selected={view === 'overdue'} className={tabClass(view === 'overdue')} onClick={() => setView('overdue')}>
          Overdue <span className="ml-1 opacity-80">({overdue.length})</span>
        </button>
        <button type="button" role="tab" aria-selected={view === 'followups'} className={tabClass(view === 'followups')} onClick={() => setView('followups')}>
          Follow-ups <span className="ml-1 opacity-80">({pendingFollowups} pending)</span>
        </button>
      </div>

      {view !== 'followups' ? (
        rows.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr><th className="p-3">Borrower / loan</th><th className="p-3">Due</th><th className="p-3">Instalment</th><th className="p-3">Balance</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const due = Number(item.principal_due) + Number(item.interest_due) + Number(item.penalty_amount)
                  const balance = Math.max(0, due - Number(item.amount_paid))
                  const late = item.status !== 'paid' && item.due_date < today
                  const loan = loans.find((entry) => entry.id === item.loan_id)
                  return (
                    <tr key={item.id} className="border-t">
                      <td className="p-3 font-semibold">{item.loan?.borrower?.full_name || 'Borrower'}<div className="text-xs font-normal text-slate-500">{item.loan?.application_number || loan?.application_number || 'Loan account'}</div></td>
                      <td className="p-3 whitespace-nowrap">{item.due_date}</td>
                      <td className="p-3">#{item.installment_no}</td>
                      <td className="p-3 font-semibold whitespace-nowrap">{money(balance, item.loan?.currency_code || 'UGX')}</td>
                      <td className="p-3"><span className={'rounded-full px-2.5 py-1 text-xs font-semibold ' + (late ? 'bg-rose-50 text-rose-700' : item.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>{late ? 'Overdue' : String(item.status).replaceAll('_', ' ')}</span>{Number(item.penalty_amount) > 0 && <div className="mt-1 text-xs text-rose-600">Penalty: {money(Number(item.penalty_amount), item.loan?.currency_code || 'UGX')}</div>}</td>
                      <td className="p-3">
                        <details className="relative">
                          <summary className="cursor-pointer list-none whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Actions ▾</summary>
                          <div className="absolute right-0 z-10 mt-1 flex min-w-40 flex-col gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                            {late && canAssessFee && <button type="button" disabled={busy === item.id} onClick={() => onAssessLateFee(item)} className="rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50">Assess late fee</button>}
                            {loan && <button type="button" onClick={() => onCreateFollowup(loan)} className="rounded-lg px-3 py-2 text-left text-xs font-semibold hover:bg-slate-50">Schedule follow-up</button>}
                            {item.loan?.borrower?.phone && <>
                              <button type="button" onClick={() => onSendReminder(item, 'sms')} className="rounded-lg px-3 py-2 text-left text-xs font-semibold text-primary-700 hover:bg-primary-50">Prepare SMS reminder</button>
                              <button type="button" onClick={() => onSendReminder(item, 'whatsapp')} className="rounded-lg px-3 py-2 text-left text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Prepare WhatsApp reminder</button>
                            </>}
                          </div>
                        </details>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <div className="py-10 text-center text-sm text-slate-500">{view === 'overdue' ? 'There are no overdue instalments.' : 'Repayment schedules appear after an approved loan is disbursed.'}</div>
      ) : (
        followups.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500"><tr><th className="p-3">Follow-up date</th><th className="p-3">Borrower / loan</th><th className="p-3">Channel</th><th className="p-3">Outcome</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead>
              <tbody>{followups.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="p-3 whitespace-nowrap">{item.followup_date}</td>
                  <td className="p-3 font-semibold">{item.loan?.borrower?.full_name || 'Borrower'}<div className="text-xs font-normal text-slate-500">{item.loan?.application_number || ''}</div></td>
                  <td className="p-3 capitalize">{item.channel}</td>
                  <td className="p-3">{item.outcome ? item.outcome.replaceAll('_', ' ') : '—'}{item.notes && <div className="max-w-xs truncate text-xs text-slate-500">{item.notes}</div>}</td>
                  <td className="p-3 capitalize">{item.status.replaceAll('_', ' ')}</td>
                  <td className="p-3">{item.status === 'pending' ? <button type="button" disabled={busy === item.id} onClick={() => onCompleteFollowup(item)} className="rounded-lg border px-3 py-2 text-xs font-semibold">Complete</button> : <span className="text-xs text-slate-400">Closed</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="py-10 text-center text-sm text-slate-500">No collection follow-ups have been scheduled.</div>
      )}
    </section>
  )
}
