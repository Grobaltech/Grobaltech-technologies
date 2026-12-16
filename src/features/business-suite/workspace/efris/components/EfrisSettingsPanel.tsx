import { useEffect, useState, type FormEvent } from 'react'
import { ShieldCheck, Save, PlugZap, AlertTriangle, KeyRound } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import type { EfrisConnectionInput, EfrisProviderKey, EfrisEnvironment } from '../types/efris'
import { getEfrisConnection, saveEfrisConnection, saveEfrisCredentials } from '../services/efrisService'
import { efrisProviders } from '../adapters/registry'

const initial:EfrisConnectionInput={branchId:null,providerKey:'ura_direct',providerName:'',environment:'sandbox',tin:'',deviceNumber:'',providerBaseUrl:''}
export default function EfrisSettingsPanel({workspace}:{workspace:BusinessSuiteTenantContext}){
 const [form,setForm]=useState<EfrisConnectionInput>(initial)
 const [connectionId,setConnectionId]=useState('')
 const [status,setStatus]=useState('not_configured')
 const [credentialsConfiguredAt,setCredentialsConfiguredAt]=useState<string|null>(null)
 const [credentialJson,setCredentialJson]=useState('')
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [savingCredentials,setSavingCredentials]=useState(false)
 const [error,setError]=useState('')
 const [credentialError,setCredentialError]=useState('')
 const [saved,setSaved]=useState(false)
 const [credentialsSaved,setCredentialsSaved]=useState(false)
 useEffect(()=>{
  let live=true
  getEfrisConnection(workspace).then(connection=>{
   if(!live||!connection)return
   setConnectionId(connection.id)
   setForm({branchId:connection.branch_id,providerKey:connection.provider_key,providerName:connection.provider_name??'',environment:connection.environment,tin:connection.tin,deviceNumber:connection.device_number??'',providerBaseUrl:connection.provider_base_url??''})
   setStatus(connection.status)
   setCredentialsConfiguredAt(connection.credentials_configured_at)
  }).catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load EFRIS configuration')}).finally(()=>{if(live)setLoading(false)})
  return()=>{live=false}
 },[workspace.tenantId])
 const selectedProvider=efrisProviders.find(p=>p.providerKey===form.providerKey)
 const update=<K extends keyof EfrisConnectionInput>(key:K,value:EfrisConnectionInput[K])=>setForm(current=>({...current,[key]:value}))
 const submit=async(event:FormEvent)=>{
  event.preventDefault();setSaving(true);setError('');setSaved(false)
  try{const result=await saveEfrisConnection(workspace,form);setConnectionId(result.id);setStatus('pending_authorisation');setSaved(true)}
  catch(e){setError(e instanceof Error?e.message:'Unable to save EFRIS configuration')}
  finally{setSaving(false)}
 }
 const submitCredentials=async(event:FormEvent)=>{
  event.preventDefault();setSavingCredentials(true);setCredentialError('');setCredentialsSaved(false)
  try{
   if(!connectionId)throw new Error('Save the taxpayer connection profile first.')
   const parsed=JSON.parse(credentialJson) as unknown
   if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Enter a JSON object containing the credential fields supplied by URA or the selected provider.')
   const values=parsed as Record<string,unknown>
   if(!Object.keys(values).length||Object.values(values).some(value=>typeof value!=='string'||!value.trim()))throw new Error('Each credential value must be non-empty text.')
   await saveEfrisCredentials(workspace,connectionId,values as Record<string,string>)
   setCredentialsConfiguredAt(new Date().toISOString());setCredentialJson('');setCredentialsSaved(true)
  }catch(e){setCredentialError(e instanceof Error?e.message:'Unable to store credentials securely')}
  finally{setSavingCredentials(false)}
 }
 return <section className="space-y-5">
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
   <div className="flex items-start gap-3"><span className="rounded-xl bg-primary-50 p-2 text-primary-700"><ShieldCheck className="h-5 w-5"/></span><div><h3 className="font-bold text-slate-900">URA EFRIS connection</h3><p className="mt-1 text-sm leading-6 text-slate-600">Configure the taxpayer connection for this workspace. Saving this profile does not submit fiscal documents. Live transmission stays locked until the provider adapter and URA authorisation are verified.</p></div></div>
   <div className="mt-4 flex flex-wrap items-center gap-2"><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{status.replace(/_/g,' ')}</span><span className="text-xs text-slate-500">Fiscal submissions disabled pending UAT and approval.</span></div>
   {loading?<p className="mt-5 text-sm text-slate-500">Loading EFRIS settings…</p>:<form onSubmit={submit} className="mt-5 space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">
     <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">Integration route</span><select className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" value={form.providerKey} onChange={e=>update('providerKey',e.target.value as EfrisProviderKey)}><option value="ura_direct">Direct URA system-to-system</option><option value="accredited_provider">Accredited EFRIS provider</option></select></label>
     <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">Environment</span><select className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" value={form.environment} onChange={e=>update('environment',e.target.value as EfrisEnvironment)}><option value="sandbox">Sandbox / UAT</option><option value="production">Production (locked pending approval)</option></select></label>
     <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">Business TIN</span><input required inputMode="numeric" maxLength={12} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" value={form.tin} onChange={e=>update('tin',e.target.value.replace(/\D/g,''))} placeholder="URA registered TIN"/></label>
     <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">EFRIS device number (if issued)</span><input className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" value={form.deviceNumber} onChange={e=>update('deviceNumber',e.target.value)} placeholder="Device number"/></label>
     {form.providerKey==='accredited_provider'&&<><label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">Provider name</span><input required className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" value={form.providerName} onChange={e=>update('providerName',e.target.value)} placeholder="Verified provider name"/></label><label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">Provider HTTPS endpoint</span><input type="url" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" value={form.providerBaseUrl} onChange={e=>update('providerBaseUrl',e.target.value)} placeholder="https://…"/></label></>}
    </div>
    {selectedProvider&&<div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><PlugZap className="h-4 w-4"/>{selectedProvider.label}</div><p className="mt-1 text-xs leading-5 text-slate-600">{selectedProvider.readinessNote}</p></div>}
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{saved&&<p role="status" className="text-sm text-emerald-700">Connection profile saved. It is pending authorisation and has not connected to URA.</p>}
    <div className="flex justify-end"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Save className="h-4 w-4"/>{saving?'Saving…':'Save connection profile'}</button></div>
   </form>}
  </div>
  {connectionId&&<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
   <div className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-primary-700"/><div><h3 className="font-bold text-slate-900">Secure provider credentials</h3><p className="text-xs text-slate-500">Encrypted with Supabase Vault and isolated to this tenant.</p></div></div>
   <p className="mt-3 text-xs leading-5 text-slate-600">Enter the credential fields supplied through your URA system-to-system onboarding or by a verified accredited provider. Use a JSON object with text values. Credentials are sent over HTTPS, encrypted in Vault and never returned to the browser.</p>
   {credentialsConfiguredAt&&<p className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Credentials stored securely · {new Date(credentialsConfiguredAt).toLocaleString()}</p>}
   <form onSubmit={submitCredentials} className="mt-4 space-y-3"><label className="block text-xs font-semibold text-slate-700">Provider credential object (JSON)<textarea rows={5} value={credentialJson} onChange={e=>setCredentialJson(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-xs" placeholder={'{\n  "credential_field_from_provider": "value"\n}'} /></label>
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/><p>Only enter credentials issued for this taxpayer and selected integration. Do not enter your URA portal password or OTP. Saving credentials does not activate EFRIS transmission.</p></div>
    {credentialError&&<p role="alert" className="text-sm text-red-700">{credentialError}</p>}{credentialsSaved&&<p role="status" className="text-sm text-emerald-700">Credentials encrypted and stored. They are not displayed again.</p>}
    <div className="flex justify-end"><button type="submit" disabled={savingCredentials||!credentialJson.trim()} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><KeyRound className="h-4 w-4"/>{savingCredentials?'Encrypting…':'Store credentials securely'}</button></div>
   </form>
  </div>}
  <div className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold text-slate-900">Integration readiness</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{efrisProviders.map(provider=><div key={provider.providerKey} className="rounded-xl border border-slate-200 p-3"><p className="text-sm font-semibold text-slate-800">{provider.label}</p><p className="mt-1 text-xs text-slate-500">{provider.implementationReady?'Adapter available':'Adapter under implementation'}</p><p className="mt-2 text-xs leading-5 text-slate-600">{provider.readinessNote}</p></div>)}</div></div>
 </section>
}
