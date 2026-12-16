import { useEffect, useState, type FormEvent } from 'react'
import { Building2, Save } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import type { CompanyProfileSettings } from '../types/settings'
import { getBusinessSuiteSetupData, saveBusinessSuiteSetting } from '../services/settingsService'

const fields: Array<{key:keyof CompanyProfileSettings;label:string;type?:string;required?:boolean}> = [
  {key:'legalName',label:'Legal business name',required:true},
  {key:'tradingName',label:'Trading name',required:true},
  {key:'registrationNumber',label:'Registration number'},
  {key:'taxIdentificationNumber',label:'Tax identification number'},
  {key:'email',label:'Business email',type:'email'},
  {key:'phone',label:'Phone number',type:'tel'},
  {key:'website',label:'Website',type:'url'},
  {key:'address',label:'Physical address'},
]
export default function CompanyProfilePanel({workspace,onSaved}:{workspace:BusinessSuiteTenantContext;onSaved?:()=>void}) {
  const [form,setForm]=useState<CompanyProfileSettings>({legalName:workspace.companyName,tradingName:workspace.companyName,registrationNumber:'',taxIdentificationNumber:'',email:'',phone:'',website:'',address:''})
  const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState(''); const [saved,setSaved]=useState(false)
  useEffect(()=>{let live=true;getBusinessSuiteSetupData(workspace).then(data=>{if(live)setForm(data.company)}).catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load company profile')}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[workspace.tenantId])
  const update=(key:keyof CompanyProfileSettings,value:string)=>{setForm(current=>({...current,[key]:value}));setSaved(false)}
  const submit=async(event:FormEvent)=>{event.preventDefault();setSaving(true);setError('');setSaved(false);try{if(!form.legalName.trim()||!form.tradingName.trim())throw new Error('Legal business name and trading name are required.');await saveBusinessSuiteSetting(workspace,'workspace.company_profile',form);setSaved(true);onSaved?.()}catch(e){setError(e instanceof Error?e.message:'Unable to save company profile')}finally{setSaving(false)}}
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary-700"/><div><h3 className="font-bold text-slate-900">Company profile</h3><p className="text-xs text-slate-500">Business identity and official contact information for {workspace.companyName}</p></div></div>
    {loading?<p className="mt-5 text-sm text-slate-500">Loading saved company details…</p>:<form onSubmit={submit} className="mt-5 space-y-4"><div className="grid gap-4 sm:grid-cols-2">{fields.map(field=><label key={field.key} className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">{field.label}{field.required?' *':''}</span><input type={field.type??'text'} required={field.required} value={form[field.key]} onChange={e=>update(field.key,e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"/></label>)}</div>
    {error&&<p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}{saved&&<p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Company profile saved to this workspace.</p>}
    <div className="flex justify-end"><button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"><Save className="h-4 w-4"/>{saving?'Saving…':'Save company profile'}</button></div></form>}</section>
}
