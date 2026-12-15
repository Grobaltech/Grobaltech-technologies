import { GitBranch, LockKeyhole, UserCog } from 'lucide-react'
const controls = [
  ['Tenant membership', 'Only active members of this Business Suite tenant can access its workspace.'],
  ['Branch restrictions', 'Members should only see records for branches assigned to them.'],
  ['Role changes', 'Role changes and suspension must be authorised and audited.'],
  ['Owner protection', 'The workspace owner cannot be removed through ordinary staff management.'],
  ['Invitation acceptance', 'An invitation must be bound to the intended verified account and tenant.'],
]
export default function TeamAccessPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><UserCog className="h-5 w-5 text-primary-700"/><div><h3 className="font-bold text-slate-900">Access management safeguards</h3><p className="text-xs text-slate-500">Requirements for safe team administration</p></div></div><div className="mt-4 space-y-2">{controls.map(([title,description],index)=><div key={title} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3"><span className="mt-0.5 rounded-lg bg-white p-2 text-primary-700">{index===1?<GitBranch className="h-4 w-4"/>:<LockKeyhole className="h-4 w-4"/>}</span><div><p className="text-sm font-semibold text-slate-800">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div></div>)}</div></section>
}
