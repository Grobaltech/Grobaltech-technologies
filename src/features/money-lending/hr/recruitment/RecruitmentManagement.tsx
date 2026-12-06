import type { FormEvent } from 'react'

type Props = {
  card: string
  input: string
  staffRoles: string[]
  jobForm: any
  jobApplications: any[]
  branches: any[]
  busy: any
  onJobFormChange: (value: any) => void
  onSaveJobApplication: (event: FormEvent<HTMLFormElement>) => void
  onUpdateJobStatus: (app: any, status: string) => void
  onHireApplicant: (app: any) => void
}

export default function RecruitmentManagement({ card, input, staffRoles, jobForm, jobApplications, branches, busy, onJobFormChange, onSaveJobApplication, onUpdateJobStatus, onHireApplicant }: Props) {
  const pipeline = jobApplications.filter(app => !['hired', 'rejected', 'withdrawn'].includes(app.status)).length
  return (
    <section className={card + ' mt-5'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="font-bold">Recruitment & job applicants</h3><p className="text-xs text-slate-500">Capture applicants, shortlist candidates, schedule interviews and record hiring decisions.</p></div>
        <span className="text-xs text-slate-500">{pipeline} in pipeline</span>
      </div>
      <form onSubmit={onSaveJobApplication} className="mt-4 rounded-xl bg-slate-50 p-4">
        <h4 className="font-semibold">Register a job applicant</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-bold">Applicant full name *<input required className={input} value={jobForm.full_name} onChange={e => onJobFormChange({...jobForm, full_name:e.target.value})}/></label>
          <label className="text-xs font-bold">Phone *<input required className={input} value={jobForm.phone} onChange={e => onJobFormChange({...jobForm, phone:e.target.value})}/></label>
          <label className="text-xs font-bold">Email<input type="email" className={input} value={jobForm.email} onChange={e => onJobFormChange({...jobForm, email:e.target.value})}/></label>
          <label className="text-xs font-bold">Position applied for *<select className={input} value={jobForm.position_applied} onChange={e => onJobFormChange({...jobForm, position_applied:e.target.value})}>{staffRoles.map(role => <option key={role} value={role}>{role.replaceAll('_',' ')}</option>)}</select></label>
          <label className="text-xs font-bold">Branch<select className={input} value={jobForm.branch_id} onChange={e => onJobFormChange({...jobForm, branch_id:e.target.value})}><option value="">Head office / not assigned</option>{branches.filter(branch => branch.active).map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
          <label className="text-xs font-bold">Experience (years)<input type="number" min="0" step="0.5" className={input} value={jobForm.experience_years} onChange={e => onJobFormChange({...jobForm, experience_years:e.target.value})}/></label>
          <label className="text-xs font-bold">Education level<input className={input} value={jobForm.education_level} onChange={e => onJobFormChange({...jobForm, education_level:e.target.value})}/></label>
          <label className="text-xs font-bold">District<input className={input} value={jobForm.district} onChange={e => onJobFormChange({...jobForm, district:e.target.value})}/></label>
          <label className="text-xs font-bold">CV / résumé URL<input type="url" className={input} value={jobForm.resume_url} onChange={e => onJobFormChange({...jobForm, resume_url:e.target.value})} placeholder="https://..."/></label>
        </div>
        <button disabled={Boolean(busy)} className="mt-3 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">Save applicant</button>
      </form>
      {jobApplications.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Applicant</th><th className="p-3">Position / branch</th><th className="p-3">Experience</th><th className="p-3">Applied</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>
        {jobApplications.map(app => <tr key={app.id} className="border-t align-top"><td className="p-3 font-semibold">{app.full_name}<div className="text-xs text-slate-500">{app.phone} · {app.email || 'No email'}</div>{app.resume_url && <a className="text-xs text-primary-700 underline" href={app.resume_url} target="_blank" rel="noreferrer">View CV / résumé</a>}</td><td className="p-3 capitalize">{String(app.position_applied).replaceAll('_',' ')}<div className="text-xs text-slate-500">{branches.find(branch => branch.id === app.branch_id)?.name || 'Head office'}</div></td><td className="p-3">{app.experience_years ?? '—'} yrs<div className="text-xs text-slate-500">{app.education_level || ''}</div></td><td className="p-3">{app.application_date}</td><td className="p-3 capitalize">{String(app.status).replaceAll('_',' ')}{app.interview_date && <div className="text-xs text-slate-500">{new Date(app.interview_date).toLocaleString()}</div>}</td><td className="p-3"><div className="flex flex-wrap gap-1">
          {app.status === 'received' && <button type="button" disabled={busy===app.id} onClick={() => onUpdateJobStatus(app,'shortlisted')} className="rounded-lg border px-2 py-1 text-xs">Shortlist</button>}
          {['shortlisted','interview_scheduled'].includes(app.status) && <button type="button" disabled={busy===app.id} onClick={() => onUpdateJobStatus(app,'interview_scheduled')} className="rounded-lg border px-2 py-1 text-xs">Schedule interview</button>}
          {app.status === 'interview_scheduled' && <button type="button" disabled={busy===app.id} onClick={() => onUpdateJobStatus(app,'interviewed')} className="rounded-lg border px-2 py-1 text-xs">Interviewed</button>}
          {['shortlisted','interview_scheduled','interviewed','offered'].includes(app.status) && <><button type="button" disabled={busy===app.id} onClick={() => onUpdateJobStatus(app,'offered')} className="rounded-lg border px-2 py-1 text-xs">Make offer</button><button type="button" disabled={busy===app.id} onClick={() => onHireApplicant(app)} className="rounded-lg bg-primary-600 px-2 py-1 text-xs font-semibold text-white">Hire</button></>}
          {!['hired','rejected','withdrawn'].includes(app.status) && <button type="button" disabled={busy===app.id} onClick={() => onUpdateJobStatus(app,'rejected')} className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700">Reject</button>}
        </div></td></tr>)}
      </tbody></table></div> : <p className="py-8 text-center text-sm text-slate-500">No recruitment applicants recorded yet.</p>}
    </section>
  )
}
