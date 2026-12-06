import { useState } from 'react'

type Props = {
  card: string; input: string; staff: any[]; branches: any[]; departments: any[]
  onUpdateStaffStatus: (person: any, status: string) => void
  onAssignDepartment: (person: any, departmentId: string) => void
  onSaveEmployee: (person: any, form: any) => void
}

export default function EmployeeRegister({ card, input, staff, branches, departments, onUpdateStaffStatus, onAssignDepartment, onSaveEmployee }: Props) {
  const [editingId,setEditingId] = useState('')
  const [form,setForm] = useState<any>({})
  function edit(person:any) {
    setEditingId(person.id)
    setForm({employee_number:person.employee_number||'',job_title:person.job_title||'',salary_amount:person.salary_amount??'',salary_currency:person.salary_currency||'UGX',salary_frequency:person.salary_frequency||'monthly',employment_type:person.employment_type||'full_time',start_date:person.start_date||'',contract_start_date:person.contract_start_date||'',contract_end_date:person.contract_end_date||''})
  }
  return (
    <section className={card + ' mt-5'}>
      <div className="flex items-center justify-between"><h3 className="font-bold">Employee register</h3><span className="text-xs text-slate-500">{staff.filter(x => x.active).length} active profiles</span></div>
      {staff.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Employee</th><th className="p-3">Role / department</th><th className="p-3">Branch</th><th className="p-3">Salary</th><th className="p-3">Employment</th><th className="p-3">System access</th><th className="p-3">Profile</th></tr></thead><tbody>{staff.map(person => <tr key={person.id} className="border-t align-top"><td className="p-3 font-semibold">{person.full_name}<div className="text-xs font-normal text-slate-500">{person.employee_number || 'No employee number'} · {person.phone || 'No phone'}</div><div className="text-xs font-normal text-slate-500">{person.email || 'No email'}</div></td><td className="p-3 capitalize">{String(person.job_title || person.role || 'staff').replaceAll('_', ' ')}<div className="mt-1"><select aria-label={'Department for ' + person.full_name} className="max-w-40 rounded-lg border p-1.5 text-xs" value={person.department_id || ''} onChange={e => onAssignDepartment(person,e.target.value)}><option value="">Unassigned</option>{departments.filter(x => x.active).map(department => <option key={department.id} value={department.id}>{department.name}</option>)}</select></div></td><td className="p-3">{branches.find(x => x.id === person.branch_id)?.name || 'Head office'}</td><td className="p-3">{person.salary_amount ? Number(person.salary_amount).toLocaleString() + ' ' + (person.salary_currency || 'UGX') : 'Not set'}<div className="text-xs text-slate-500">{person.salary_frequency || 'monthly'}</div></td><td className="p-3 capitalize"><select aria-label={'Employment status for ' + person.full_name} className="rounded-lg border p-1.5 text-xs" value={person.employment_status || 'active'} onChange={e => onUpdateStaffStatus(person, e.target.value)}><option value="active">Active</option><option value="probation">Probation</option><option value="on_leave">On leave</option><option value="suspended">Suspended</option><option value="terminated">Terminated</option></select><div className="mt-1 text-xs text-slate-500">{person.employment_type || 'Full time'} · Started {person.start_date || '—'}</div></td><td className="p-3">{person.user_id ? 'Account linked' : 'Not linked'}</td><td className="p-3"><button type="button" onClick={() => editingId===person.id ? setEditingId('') : edit(person)} className="rounded-lg border px-2.5 py-1.5 text-xs">{editingId===person.id?'Close':'Edit profile'}</button></td></tr>)}</tbody></table>
      {staff.filter(person=>person.id===editingId).map(person=><form key={person.id} onSubmit={e=>{e.preventDefault();onSaveEmployee(person,form);setEditingId('')}} className="mt-3 rounded-xl bg-slate-50 p-4"><h4 className="font-semibold">Employment details — {person.full_name}</h4><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-bold">Employee number<input className={input} value={form.employee_number} onChange={e=>setForm((v:any)=>({...v,employee_number:e.target.value}))}/></label>
        <label className="text-xs font-bold">Job title<input className={input} value={form.job_title} onChange={e=>setForm((v:any)=>({...v,job_title:e.target.value}))}/></label>
        <label className="text-xs font-bold">Salary amount<input required type="number" min="0" step="0.01" className={input} value={form.salary_amount} onChange={e=>setForm((v:any)=>({...v,salary_amount:e.target.value}))}/></label>
        <label className="text-xs font-bold">Salary currency<select className={input} value={form.salary_currency} onChange={e=>setForm((v:any)=>({...v,salary_currency:e.target.value}))}><option>UGX</option><option>USD</option><option>KES</option><option>TZS</option></select></label>
        <label className="text-xs font-bold">Salary frequency<select className={input} value={form.salary_frequency} onChange={e=>setForm((v:any)=>({...v,salary_frequency:e.target.value}))}><option value="monthly">Monthly</option><option value="weekly">Weekly</option><option value="daily">Daily</option></select></label>
        <label className="text-xs font-bold">Employment type<select className={input} value={form.employment_type} onChange={e=>setForm((v:any)=>({...v,employment_type:e.target.value}))}><option value="full_time">Full time</option><option value="part_time">Part time</option><option value="contract">Contract</option><option value="temporary">Temporary</option></select></label>
        <label className="text-xs font-bold">Start date<input type="date" className={input} value={form.start_date} onChange={e=>setForm((v:any)=>({...v,start_date:e.target.value}))}/></label>
        <label className="text-xs font-bold">Contract start<input type="date" className={input} value={form.contract_start_date} onChange={e=>setForm((v:any)=>({...v,contract_start_date:e.target.value}))}/></label>
        <label className="text-xs font-bold">Contract end<input type="date" className={input} value={form.contract_end_date} onChange={e=>setForm((v:any)=>({...v,contract_end_date:e.target.value}))}/></label>
      </div><div className="mt-3 flex gap-2"><button className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white">Save employment details</button><button type="button" onClick={()=>setEditingId('')} className="rounded-xl border px-4 py-2 text-xs">Cancel</button></div></form>)}
      </div> : <p className="py-8 text-center text-sm text-slate-500">Hired employees will appear here.</p>}
      <p className="mt-3 text-xs text-slate-500">Employee records are separate from login accounts. A hired employee must be linked to an existing authenticated user and assigned a lending role before accessing the system.</p>
    </section>
  )
}
