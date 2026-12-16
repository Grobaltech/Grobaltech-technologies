import { ShieldCheck, Users } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import TeamSummaryCards from '../components/TeamSummaryCards'
import TeamDirectoryPanel from '../components/TeamDirectoryPanel'
import TeamInvitationsPanel from '../components/TeamInvitationsPanel'
import TeamRolesPanel from '../components/TeamRolesPanel'
import TeamAccessPanel from '../components/TeamAccessPanel'
interface TeamPageProps { workspace: BusinessSuiteTenantContext }
export default function TeamPage({workspace}:TeamPageProps) {
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">People & access</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Team management</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><ShieldCheck className="h-3.5 w-3.5"/> Workspace active</span></div>
    <TeamSummaryCards/><TeamDirectoryPanel/><TeamInvitationsPanel/><TeamRolesPanel/><TeamAccessPanel/>
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><Users className="mt-0.5 h-4 w-4 shrink-0"/><p><strong>Team actions are disabled.</strong> Member listing, invitation sending, role assignment, branch access, suspension and removal require verified tenant membership services, RLS policies and server-side permission checks.</p></div>
  </div>
}
