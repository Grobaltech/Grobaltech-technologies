import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, Settings2 } from 'lucide-react'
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
import EfrisSettingsPanel from '../../efris/components/EfrisSettingsPanel'
import { getBusinessSuiteSetupData } from '../services/settingsService'

interface SettingsPageProps { workspace: BusinessSuiteTenantContext }
export default function SettingsPage({workspace}:SettingsPageProps) {
  const [active,setActive]=useState<SettingsSectionKey>('company')
  const [category,setCategory]=useState('')
  const [savedKeys,setSavedKeys]=useState<string[]>([])
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState('')
  useEffect(()=>{
    let live=true
    setLoading(true);setLoadError('')
    getBusinessSuiteSetupData(workspace).then(data=>{
      if(!live)return
      setCategory(data.category)
      setSavedKeys(data.savedKeys)
    }).catch(error=>{
      if(live)setLoadError(error instanceof Error?error.message:'Unable to load workspace setup')
    }).finally(()=>{if(live)setLoading(false)})
    return()=>{live=false}
  },[workspace.tenantId])
  const requiredKeys=['workspace.company_profile','workspace.regional','workspace.receipts','workspace.tax','workspace.preferences']
  const completed=requiredKeys.filter(key=>savedKeys.includes(key)).length
  const refreshSetup=()=>{void getBusinessSuiteSetupData(workspace).then(data=>setSavedKeys(data.savedKeys))}
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Workspace configuration</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Business setup & settings</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><Settings2 className="h-3.5 w-3.5"/> Workspace active</span></div>
    <section className="rounded-2xl border border-primary-100 bg-primary-50 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-primary-950">Complete your business setup</h3><p className="mt-1 text-sm text-primary-800">Save the company identity, regional preferences, receipt layout, tax treatment and operational preferences.</p></div><p className="text-sm font-bold text-primary-900">{loading?'Checking…':`${completed} of 5 saved`}</p></div><div className="mt-4 grid gap-2 sm:grid-cols-2"><div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm">{savedKeys.includes('workspace.company_profile')?<CheckCircle2 className="h-4 w-4 text-emerald-600"/>:<Circle className="h-4 w-4 text-slate-400"/>}Company profile</div><div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm">{savedKeys.includes('workspace.regional')?<CheckCircle2 className="h-4 w-4 text-emerald-600"/>:<Circle className="h-4 w-4 text-slate-400"/>}Regional preferences</div><div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm">{savedKeys.includes('workspace.receipts')?<CheckCircle2 className="h-4 w-4 text-emerald-600"/>:<Circle className="h-4 w-4 text-slate-400"/>}Receipt layout</div><div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm">{savedKeys.includes('workspace.tax')?<CheckCircle2 className="h-4 w-4 text-emerald-600"/>:<Circle className="h-4 w-4 text-slate-400"/>}Tax configuration</div><div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm">{savedKeys.includes('workspace.preferences')?<CheckCircle2 className="h-4 w-4 text-emerald-600"/>:<Circle className="h-4 w-4 text-slate-400"/>}Workspace preferences</div></div>{loadError&&<p role="alert" className="mt-3 text-sm text-red-700">{loadError}</p>}</section>
    <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]"><SettingsSectionNavigation active={active} onSelect={setActive}/><div className="min-w-0">
      {active==='company'?<CompanyProfilePanel workspace={workspace} onSaved={refreshSetup}/>:active==='regional'?<RegionalSettingsPanel workspace={workspace} onSaved={refreshSetup}/>:active==='business'?<BusinessConfigurationPanel category={category}/>:active==='branches'?<BranchesSettingsPanel workspace={workspace}/>:active==='receipt'?<ReceiptSettingsPanel workspace={workspace} onSaved={refreshSetup}/>:active==='tax'?<TaxSettingsPanel workspace={workspace} onSaved={refreshSetup}/>:active==='efris'?<EfrisSettingsPanel workspace={workspace}/>:<WorkspacePreferencesPanel workspace={workspace} onSaved={refreshSetup}/>}
    </div></div>
  </div>
}
