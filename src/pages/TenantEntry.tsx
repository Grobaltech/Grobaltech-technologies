import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Building2, ArrowRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
type Tenant = { id: string; company_name: string; slug: string; feature_key: string; status: string }
const destinations: Record<string,string> = { school_management:'/schools/dashboard', hospital_management:'/hospital-access', money_lending:'/features/money-lending/workspace', social_publisher:'/features/social-publisher/workspace/' }
export default function TenantEntry({slugOverride}:{slugOverride?:string}={}) {
 const params=useParams(); const slug=slugOverride||params.slug||''
 const [tenant,setTenant]=useState<Tenant|null>(null); const [loading,setLoading]=useState(true); const [error,setError]=useState('')
 useEffect(()=>{let live=true; void (async()=>{const {data,error}=await supabase.from('grobaltech_public_tenants').select('id,company_name,slug,feature_key,status').eq('slug',slug).maybeSingle();if(!live)return;if(error)setError(error.message);if(data)setTenant(data as Tenant);setLoading(false)})();return()=>{live=false}},[slug])
 if(loading)return <main className="grid min-h-screen place-items-center">Loading company workspace…</main>
 if(error||!tenant)return <main className="grid min-h-screen place-items-center p-6"><section className="rounded-2xl bg-white p-8"><h1 className="text-xl font-bold">Company workspace not found</h1><p className="mt-2 text-sm">{error||'This company link is unavailable.'}</p><Link to="/">Return to Grobaltech</Link></section></main>
 if(tenant.status!=='active')return <main className="grid min-h-screen place-items-center">This workspace is temporarily unavailable.</main>
 if(tenant.feature_key==='money_lending')return <Navigate to="/features/money-lending/workspace" replace />
 if(tenant.feature_key==='business_suite')return <Navigate to={`/features/business-suite/${tenant.slug}/dashboard`} replace />
 return <main className="grid min-h-[75vh] place-items-center bg-slate-50 p-6"><section className="w-full max-w-xl rounded-3xl bg-white p-8 shadow-sm"><Building2 size={30}/><p className="mt-4 text-xs font-bold uppercase tracking-widest text-primary-700">Grobaltech company workspace</p><h1 className="mt-2 text-3xl font-black">{tenant.company_name}</h1><p className="mt-3 text-sm text-slate-600">This organisation keeps the same tenant identity, workspace and records when a public domain is connected later.</p><p className="mt-5 break-all font-mono text-xs text-slate-500">Tenant ID: {tenant.id}</p>{destinations[tenant.feature_key]?<Link className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-600 px-5 py-3 font-bold text-white" to={destinations[tenant.feature_key]}>Continue to service <ArrowRight size={16}/></Link>:<p className="mt-5 text-sm">Workspace setup is pending.</p>}</section></main>
}