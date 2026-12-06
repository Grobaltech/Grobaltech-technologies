import { useMemo, useState } from 'react'
import { Search, Users } from 'lucide-react'
import type { Borrower } from '../shared/types'

type BranchOption = { id: string; name: string }
type ReviewDecision = 'verified' | 'rejected'

type Props = {
  borrowers: Borrower[]
  branches: BranchOption[]
  search: string
  onSearchChange: (value: string) => void
  cardClass: string
  userRole: string
  busy: string | boolean
  onReview: (borrower: Borrower, decision: ReviewDecision) => void
}

const statusLabel: Record<string, string> = {
  pending: 'Pending review',
  submitted: 'Documents submitted',
  verified: 'Verified',
  rejected: 'Rejected',
}

export default function BorrowerList({ borrowers, branches, search, onSearchChange, cardClass, userRole, busy, onReview }: Props) {
  const [statusFilter, setStatusFilter] = useState('pending')
  const canReview = userRole === 'director'
  const visible = useMemo(() => borrowers.filter((borrower) => {
    const matchesSearch = (borrower.full_name + ' ' + borrower.phone + ' ' + (borrower.borrower_number || ''))
      .toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || borrower.kyc_status === statusFilter ||
      (statusFilter === 'pending' && borrower.kyc_status === 'submitted')
    return matchesSearch && matchesStatus
  }), [borrowers, search, statusFilter])

  return (
    <section className={cardClass + ' mt-5'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold">Registered borrowers</h3>
          <p className="mt-1 text-xs text-slate-500">Review borrower identity and KYC status separately from loan approvals.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
          <input className="rounded-xl border py-2 pl-9 pr-3 text-sm" placeholder="Search name or phone" value={search} onChange={(event) => onSearchChange(event.target.value)} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="Borrower status filter">
        {[
          ['pending', 'Pending review'],
          ['verified', 'Verified'],
          ['rejected', 'Rejected'],
          ['all', 'All borrowers'],
        ].map(([value, label]) => (
          <button key={value} type="button" onClick={() => setStatusFilter(value)}
            className={'rounded-full px-3 py-1.5 text-xs font-semibold ' + (statusFilter === value ? 'bg-primary-600 text-white' : 'border border-slate-200 bg-white text-slate-600')}>
            {label}
            {value === 'pending' ? ' (' + borrowers.filter((item) => ['pending', 'submitted'].includes(item.kyc_status)).length + ')' : ''}
          </button>
        ))}
      </div>

      {visible.length ? (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="p-3">Borrower no.</th><th className="p-3">Name</th><th className="p-3">Phone</th>
                <th className="p-3">District</th><th className="p-3">Branch</th><th className="p-3">KYC status</th>
                {canReview && <th className="p-3">Review</th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((borrower) => {
                const pending = ['pending', 'submitted'].includes(borrower.kyc_status)
                return (
                  <tr key={borrower.id} className="border-t">
                    <td className="p-3">{borrower.borrower_number || '—'}</td>
                    <td className="p-3 font-semibold">{borrower.full_name}</td>
                    <td className="p-3">{borrower.phone}</td>
                    <td className="p-3">{borrower.district || '—'}</td>
                    <td className="p-3">{branches.find((branch) => branch.id === borrower.branch_id)?.name || 'Head office'}</td>
                    <td className="p-3"><span className={'rounded-full px-2.5 py-1 text-xs font-semibold ' + (borrower.kyc_status === 'verified' ? 'bg-emerald-50 text-emerald-700' : borrower.kyc_status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>{statusLabel[borrower.kyc_status] || borrower.kyc_status}</span></td>
                    {canReview && <td className="p-3">
                      {pending ? <div className="flex gap-2">
                        <button type="button" disabled={busy === borrower.id} onClick={() => onReview(borrower, 'verified')} className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Approve</button>
                        <button type="button" disabled={busy === borrower.id} onClick={() => onReview(borrower, 'rejected')} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Reject</button>
                      </div> : <span className="text-xs text-slate-400">Reviewed</span>}
                    </td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-12 text-center">
          <Users className="mx-auto text-slate-300" size={34} />
          <p className="mt-3 font-semibold">{borrowers.length ? 'No borrowers match this filter' : 'No borrowers registered yet'}</p>
          <p className="mt-1 text-sm text-slate-500">{borrowers.length ? 'Try another status or search term.' : 'Register your first loan applicant to begin building the customer register.'}</p>
        </div>
      )}
    </section>
  )
}
