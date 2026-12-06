type Attendance = { id: string; staff_id: string; attendance_date: string; status: string; check_in_at?: string | null; check_out_at?: string | null; notes?: string | null }
type Staff = { id: string; full_name: string; role?: string; branch_id?: string | null; active?: boolean; employment_status?: string }
type Props = {
  card: string; input: string; staff: Staff[]; branches: any[]; attendance: Attendance[]; date: string
  busy: string | boolean; onDateChange: (date: string) => void
  onMark: (person: Staff, status: string) => void; onCheckOut: (record: Attendance) => void
}
const statuses = ['present','late','absent','half_day','leave','off_day']
const time = (value?: string | null) => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'

export default function StaffAttendance({ card, input, staff, branches, attendance, date, busy, onDateChange, onMark, onCheckOut }: Props) {
  const activeStaff = staff.filter(person => (person.active !== false || person.employment_status === 'on_leave') && !['terminated','suspended'].includes(person.employment_status || ''))
  const marked = activeStaff.filter(person => attendance.some(row => row.staff_id === person.id && row.attendance_date === date)).length
  return <section className={card + ' mt-5'}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h3 className="font-bold">Staff attendance</h3><p className="text-xs text-slate-500">Record daily attendance, late arrivals, leave and check-out times.</p></div>
      <label className="text-xs font-bold">Attendance date<input type="date" className={input} value={date} onChange={e => onDateChange(e.target.value)} /></label>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Employees</p><p className="text-xl font-extrabold">{activeStaff.length}</p></div>
      <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Marked</p><p className="text-xl font-extrabold">{marked}</p></div>
      <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Not marked</p><p className="text-xl font-extrabold">{Math.max(0, activeStaff.length - marked)}</p></div>
      <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Present / late</p><p className="text-xl font-extrabold">{attendance.filter(row => row.attendance_date === date && ['present','late','half_day'].includes(row.status)).length}</p></div>
    </div>
    {activeStaff.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Employee</th><th className="p-3">Branch</th><th className="p-3">Status</th><th className="p-3">Check in</th><th className="p-3">Check out</th><th className="p-3">Update</th></tr></thead><tbody>{activeStaff.map(person => { const record = attendance.find(row => row.staff_id === person.id && row.attendance_date === date); return <tr key={person.id} className="border-t"><td className="p-3 font-semibold">{person.full_name}<div className="text-xs font-normal capitalize text-slate-500">{String(person.role || 'staff').replaceAll('_',' ')}</div></td><td className="p-3">{branches.find(branch => branch.id === person.branch_id)?.name || 'Head office'}</td><td className="p-3 capitalize">{record?.status?.replaceAll('_',' ') || 'Not marked'}</td><td className="p-3">{time(record?.check_in_at)}</td><td className="p-3">{time(record?.check_out_at)}</td><td className="p-3"><div className="flex flex-wrap items-center gap-2">{record ? <><select aria-label={'Attendance status for ' + person.full_name} className="rounded-lg border p-1.5 text-xs" value={record.status} onChange={e => onMark(person,e.target.value)}>{statuses.map(status => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</select>{record.check_in_at && !record.check_out_at && <button type="button" disabled={busy === record.id} onClick={() => onCheckOut(record)} className="rounded-lg bg-primary-600 px-2.5 py-1.5 text-xs font-semibold text-white">Check out</button>}</> : <select aria-label={'Mark attendance for ' + person.full_name} defaultValue="" disabled={busy === person.id} onChange={e => { if (e.target.value) onMark(person,e.target.value) }} className="rounded-lg border p-1.5 text-xs"><option value="">Mark attendance…</option>{statuses.map(status => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</select>}</div></td></tr> })}</tbody></table></div> : <p className="py-8 text-center text-sm text-slate-500">Add employees to begin recording attendance.</p>}
  </section>
}
