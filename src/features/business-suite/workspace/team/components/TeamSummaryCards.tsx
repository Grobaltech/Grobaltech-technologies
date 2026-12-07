import { UserRound, UserPlus, ShieldCheck, GitBranch } from 'lucide-react'
const items = [
  { label: 'Team members', value: 'Not connected', note: 'No member records loaded', icon: UserRound },
  { label: 'Pending invitations', value: 'Not connected', note: 'Invitation service not configured', icon: UserPlus },
  { label: 'Roles', value: '7 defined', note: 'Role catalogue prepared', icon: ShieldCheck },
  { label: 'Branch access', value: 'Not connected', note: 'Branch assignments require verification', icon: GitBranch },
]
export default function TeamSummaryCards() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{items.map(({label,value,note,icon:Icon})=><section key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-600">{label}</p><Icon className="h-5 w-5 text-primary-700"/></div><p className="mt-3 text-lg font-extrabold text-slate-800">{value}</p><p className="mt-1 text-xs text-slate-500">{note}</p></section>)}</div>
}
