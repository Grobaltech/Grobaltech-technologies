import type { FormEvent } from 'react'
import LocationPicker, { type UgandaLocationValue } from '../../../components/LocationPicker'

type Branch = { id: string; name: string; branch_code?: string | null; district?: string | null; address?: string | null; phone?: string | null; email?: string | null; active: boolean; manager_staff_id?: string | null }
type Staff = { id: string; full_name: string; role: string; active: boolean }
export type BranchForm = { name: string; branch_code: string; district: string; address: string; location_details: UgandaLocationValue; phone: string; email: string; opened_on: string; manager_staff_id: string }
type Props = {
  branches: Branch[]
  staff: Staff[]
  branchForm: BranchForm
  busy: string | boolean
  inputClass: string
  cardClass: string
  onFormChange: (value: BranchForm) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onToggle: (branch: Branch) => void
}

export default function BranchManagement({ branches, staff, branchForm, busy, inputClass, cardClass, onFormChange, onSubmit, onToggle }: Props) {
  const update = (key: keyof BranchForm, value: string) => onFormChange({ ...branchForm, [key]: value })
  return (
    <section className={cardClass + ' mt-5'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="font-bold">Branch register</h3><p className="text-xs text-slate-500">Manage locations and assign branch managers for this lending institution.</p></div>
        <span className="text-xs text-slate-500">{branches.filter((branch) => branch.active).length} active branches</span>
      </div>
      <form onSubmit={onSubmit} className="mt-4 rounded-xl bg-slate-50 p-4">
        <h4 className="font-semibold">Add a branch</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-bold">Branch name *<input required className={inputClass} value={branchForm.name} onChange={(e) => update('name', e.target.value)} /></label>
          <label className="text-xs font-bold">Branch code<input className={inputClass} value={branchForm.branch_code} onChange={(e) => update('branch_code', e.target.value)} /></label>
          
          <label className="text-xs font-bold">Phone<input className={inputClass} value={branchForm.phone} onChange={(e) => update('phone', e.target.value)} /></label>
          <label className="text-xs font-bold">Email<input type="email" className={inputClass} value={branchForm.email} onChange={(e) => update('email', e.target.value)} /></label>
          <label className="text-xs font-bold">Opening date<input type="date" className={inputClass} value={branchForm.opened_on} onChange={(e) => update('opened_on', e.target.value)} /></label>
          <label className="text-xs font-bold">Branch manager<select className={inputClass} value={branchForm.manager_staff_id} onChange={(e) => update('manager_staff_id', e.target.value)}><option value="">Not assigned</option>{staff.filter((person) => person.active && ['branch_manager', 'manager'].includes(String(person.role).toLowerCase())).map((person) => <option key={person.id} value={person.id}>{person.full_name}</option>)}</select></label>
        </div>
        <div className="mt-4"><LocationPicker title="Branch physical location" value={branchForm.location_details} onChange={(location) => onFormChange({...branchForm,location_details:location,district:location.district,address:location.address_line})}/></div>
        <button disabled={Boolean(busy)} className="mt-3 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">Save branch</button>
      </form>
      {branches.length ? (
        <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="p-3">Branch</th><th className="p-3">Location</th><th className="p-3">Manager</th><th className="p-3">Contact</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead>
          <tbody>{branches.map((branch) => <tr key={branch.id} className="border-t">
            <td className="p-3 font-semibold">{branch.name}<div className="text-xs text-slate-500">{branch.branch_code || 'No code'}</div></td>
            <td className="p-3">{[branch.district, branch.address].filter(Boolean).join(' · ') || '—'}</td>
            <td className="p-3">{staff.find((person) => person.id === branch.manager_staff_id)?.full_name || 'Unassigned'}</td>
            <td className="p-3">{branch.phone || branch.email || '—'}</td><td className="p-3">{branch.active ? 'Active' : 'Inactive'}</td>
            <td className="p-3"><button disabled={busy === branch.id} onClick={() => onToggle(branch)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">{branch.active ? 'Deactivate' : 'Activate'}</button></td>
          </tr>)}</tbody>
        </table></div>
      ) : <p className="py-8 text-center text-sm text-slate-500">No branches created yet. Add your first operating branch above.</p>}
    </section>
  )
}
