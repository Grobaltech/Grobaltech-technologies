import { useState, type FormEvent } from 'react'

type Department = { id: string; name: string; code?: string | null; description?: string | null; manager_staff_id?: string | null; active: boolean }
type Staff = { id: string; full_name: string; role?: string; active?: boolean }

type Props = {
  card: string; input: string; departments: Department[]; staff: Staff[]; busy: string | boolean
  onSave: (value: { name: string; code: string; description: string; manager_staff_id: string }) => void
  onToggle: (department: Department) => void
}

export default function DepartmentManagement({ card, input, departments, staff, busy, onSave, onToggle }: Props) {
  const [form, setForm] = useState({ name: '', code: '', description: '', manager_staff_id: '' })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.name.trim()) return
    onSave(form)
    setForm({ name: '', code: '', description: '', manager_staff_id: '' })
  }
  return <section className={card + ' mt-5'}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-bold">Departments & job structure</h3><p className="text-xs text-slate-500">Organise employees into operational teams and assign department leads.</p></div>
      <span className="text-xs text-slate-500">{departments.filter(x => x.active).length} active departments</span>
    </div>
    <form onSubmit={submit} className="mt-4 rounded-xl bg-slate-50 p-4">
      <h4 className="font-semibold">Create department</h4>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-bold">Department name *<input required className={input} value={form.name} onChange={e => setForm(v => ({ ...v, name: e.target.value }))} placeholder="Credit & Loans" /></label>
        <label className="text-xs font-bold">Department code<input className={input} value={form.code} onChange={e => setForm(v => ({ ...v, code: e.target.value.toUpperCase() }))} placeholder="CRD" /></label>
        <label className="text-xs font-bold">Department head<select className={input} value={form.manager_staff_id} onChange={e => setForm(v => ({ ...v, manager_staff_id: e.target.value }))}><option value="">Not assigned</option>{staff.filter(x => x.active !== false).map(person => <option key={person.id} value={person.id}>{person.full_name}</option>)}</select></label>
        <label className="text-xs font-bold">Description<input className={input} value={form.description} onChange={e => setForm(v => ({ ...v, description: e.target.value }))} placeholder="Team responsibilities" /></label>
      </div>
      <button disabled={Boolean(busy)} className="mt-3 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">Save department</button>
    </form>
    {departments.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Department</th><th className="p-3">Code</th><th className="p-3">Department head</th><th className="p-3">Employees</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody>{departments.map(department => <tr key={department.id} className="border-t"><td className="p-3 font-semibold">{department.name}<div className="text-xs font-normal text-slate-500">{department.description || ''}</div></td><td className="p-3">{department.code || '—'}</td><td className="p-3">{staff.find(x => x.id === department.manager_staff_id)?.full_name || 'Not assigned'}</td><td className="p-3">{staff.filter(x => (x as any).department_id === department.id).length}</td><td className="p-3"><span className={department.active ? 'text-emerald-700' : 'text-slate-500'}>{department.active ? 'Active' : 'Inactive'}</span></td><td className="p-3"><button type="button" disabled={busy === department.id} onClick={() => onToggle(department)} className="rounded-lg border px-3 py-1.5 text-xs">{department.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table></div> : <p className="py-8 text-center text-sm text-slate-500">No departments have been created yet.</p>}
  </section>
}
