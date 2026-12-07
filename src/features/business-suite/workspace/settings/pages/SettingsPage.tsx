import { useState } from 'react'
import { Settings2, LockKeyhole } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import type { SettingsSectionKey } from '../types/settings'
import SettingsSectionNavigation from '../components/SettingsSectionNavigation'
import CompanyProfilePanel from '../components/CompanyProfilePanel'
import RegionalSettingsPanel from '../components/RegionalSettingsPanel'
import BusinessConfigurationPanel from '../components/BusinessConfigurationPanel'
import BranchesSettingsPanel from '../components/BranchesSettingsPanel'
import ReceiptSettingsPanel from '../components/ReceiptSettingsPanel'
import TaxSettingsPanel from '../components/TaxSettingsPanel'
import WorkspacePreferencesPanel from '../components/WorkspacePreferencesPanel'
interface SettingsPageProps { workspace: BusinessSuiteTenantContext }
export default function SettingsPage({workspace}:SettingsPageProps) {
  const [active,setActive]=useState<SettingsSectionKey>('company')
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Workspace configuration</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Business settings</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"><Settings2 className="h-3.5 w-3.5"/> Setup in progress</span></div>
    <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]"><SettingsSectionNavigation active={active} onSelect={setActive}/><div className="min-w-0">
      {active==='company'?<CompanyProfilePanel/>:active==='regional'?<RegionalSettingsPanel/>:active==='business'?<BusinessConfigurationPanel category="retail"/>:active==='branches'?<BranchesSettingsPanel/>:active==='receipt'?<ReceiptSettingsPanel/>:active==='tax'?<TaxSettingsPanel/>:<WorkspacePreferencesPanel/>}
    </div></div>
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0"/><p><strong>Settings changes are disabled.</strong> The page is a configuration foundation only. Saving requires tenant-scoped settings storage, permission checks, validation, audit history and integration testing with affected modules.</p></div>
  </div>
}
