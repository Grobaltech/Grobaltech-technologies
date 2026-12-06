import { Search, Users } from 'lucide-react'
import type { Borrower } from '../shared/types'

type BranchOption = { id: string; name: string }

type Props = {
  borrowers: Borrower[]
  branches: BranchOption[]
  search: string
  onSearchChange: (value: string) => void
  cardClass: string
}

export default function BorrowerList({ borrowers, branches, search, onSearchChange, cardClass }: Props) {
  const visible = borrowers.filter((borrower) =>
    (borrower.full_name + ' ' + borrower.phone + ' ' + (borrower.borrower_number || ''))
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  return (
    <section className={cardClass + ' mt-5'}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-bold">Registered borrowers</h3>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
          <input
            className="rounded-xl border py-2 pl-9 pr-3 text-sm"
            placeholder="Search name or phone"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
      </div>
      {visible.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="p-3">Borrower no.</th>
                <th className="p-3">Name</th>
                <th className="p-3">Phone</th>
                <th className="p-3">District</th>
                <th className="p-3">Branch</th>
                <th className="p-3">KYC</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((borrower) => (
                <tr key={borrower.id} className="border-t">
                  <td className="p-3">{borrower.borrower_number || '—'}</td>
                  <td className="p-3 font-semibold">{borrower.full_name}</td>
                  <td className="p-3">{borrower.phone}</td>
                  <td className="p-3">{borrower.district || '—'}</td>
                  <td className="p-3">{branches.find((branch) => branch.id === borrower.branch_id)?.name || 'Head office'}</td>
                  <td className="p-3 capitalize">{borrower.kyc_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-12 text-center">
          <Users className="mx-auto text-slate-300" size={34} />
          <p className="mt-3 font-semibold">No borrowers registered yet</p>
          <p className="mt-1 text-sm text-slate-500">Register your first loan applicant to begin building the customer register.</p>
        </div>
      )}
    </section>
  )
}
