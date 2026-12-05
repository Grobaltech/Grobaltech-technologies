import {useCallback,useEffect,useState} from 'react'
import {Link,useParams} from 'react-router-dom'
import {ArrowLeft,RefreshCw,Plus,PackageCheck,ShieldCheck,Truck} from 'lucide-react'
import {supabase} from '../../../lib/supabase'
type Hospital={id:string;name:string}
type SetRow={id:string;set_code:string;set_name:string;department:string|null;instrument_count:number;active:boolean}
type Sterilizer={id:string;equipment_code:string;equipment_name:string;method:string;active:boolean}
type Batch={id:string;batch_number:string;set_id:string;sterilizer_id:string;status:string;received_at:string;cycle_result:string;temperature_c:number|null;chemical_indicator:string|null;biological_indicator:string|null;expiry_at:string|null;storage_location:string|null}
const field='w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm'
const btn='inline-flex items-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const pretty=(v:string)=>v.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())
export default function HospitalCSSD(){
 const {slug=''}=useParams()
 const [hospital,setHospital]=useState<Hospital|null>(null),[role,setRole]=useState('')
 const [sets,setSets]=useState<SetRow[]>([]),[sterilizers,setSterilizers]=useState<Sterilizer[]>([]),[batches,setBatches]=useState<Batch[]>([])
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [setForm,setSetForm]=useState({set_code:'',set_name:'',department:'',instrument_count:'1'})
 const [sterForm,setSterForm]=useState({equipment_code:'',equipment_name:'',method:'steam',location:''})
 const [batchForm,setBatchForm]=useState({batch_number:'',set_id:'',sterilizer_id:'',received_from:'',expiry_at:'',storage_location:''})
 const [cycle,setCycle]=useState({temperature_c:'134',pressure_kpa:'',exposure_minutes:'4',chemical_indicator:'pass',biological_indicator:'pending',cycle_result:'pass'})
 const canWrite=['hospital_owner','hospital_admin','cssd_technician'].includes(role)
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  const {data:u}=await supabase.auth.getUser()
  if(!u.user){setError('Sign in through your hospital account.');setLoading(false);return}
  const {data:h,error:he}=await supabase.from('hospitals').select('id,name').eq('slug',slug).maybeSingle()
  if(he||!h){setError(he?.message||'Hospital not found.');setLoading(false);return}
  const {data:m,error:me}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',u.user.id).eq('active',true).maybeSingle()
  if(me||!m){setError(me?.message||'No active hospital membership.');setLoading(false);return}
  setHospital(h);setRole(m.role)
  const [s,e,b]=await Promise.all([
   supabase.from('hospital_cssd_sets').select('*').eq('hospital_id',h.id).order('set_code'),
   supabase.from('hospital_cssd_sterilizers').select('*').eq('hospital_id',h.id).order('equipment_code'),
   supabase.from('hospital_cssd_batches').select('*').eq('hospital_id',h.id).order('received_at',{ascending:false}).limit(500)
  ])
  const err=s.error||e.error||b.error
  if(err)setError(err.message);else{setSets(s.data||[]);setSterilizers(e.data||[]);setBatches(b.data||[])}
  setLoading(false)
 },[slug])
 useEffect(()=>{void load()},[load])
 const insert=async(table:string,payload:Record<string,unknown>,message:string)=>{
  if(!hospital||!canWrite)return
  setBusy(true);setError('');setNotice('')
  const {error:e}=await supabase.from(table).insert({...payload,hospital_id:hospital.id})
  setBusy(false);if(e)setError(e.message);else{setNotice(message);await load()}
 }
 const advance=async(batch:Batch,action:string,payload:Record<string,unknown>={})=>{
  if(!hospital||!canWrite)return
  setBusy(true);setError('');setNotice('')
  const {error:e}=await supabase.rpc('hospital_cssd_advance_batch',{p_hospital_id:hospital.id,p_batch_id:batch.id,p_action:action,p_payload:payload})
  setBusy(false);if(e)setError(e.message);else{setNotice('CSSD batch updated.');await load()}
 }
 const submitCycle=async(batch:Batch)=>advance(batch,'record_cycle',cycle)
 if(loading)return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm text-stone-500">Loading CSSD…</main>
 if(!hospital)return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">CSSD unavailable</h1><p className="mt-3 text-sm text-rose-700">{error}</p><Link to="/hospital-access" className="mt-5 inline-block text-sm font-bold">Hospital access</Link></main>
 const counts=['received','cleaning','packed','sterilizing','quarantined','released','issued'].map(status=>({status,count:batches.filter(b=>b.status===status).length}))
 return <main className="min-h-screen bg-[#f8f6f2] px-4 py-6 text-stone-800 sm:px-7"><div className="mx-auto max-w-7xl">
  <Link to={'/hospital/'+slug} className="inline-flex items-center gap-2 text-xs font-bold text-[#79583e]"><ArrowLeft size={14}/> Hospital dashboard</Link>
  <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9b7654]">{hospital.name}</p><h1 className="mt-1 text-3xl font-extrabold">Central Sterile Services (CSSD)</h1><p className="mt-1 text-xs text-stone-500">{pretty(role)} · Decontamination, packaging, sterilisation and sterile supply traceability</p></div><button onClick={()=>void load()} className="rounded-xl border border-stone-200 bg-white p-2.5"><RefreshCw size={16}/></button></div>
  {error&&<p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice&&<p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">{counts.map(x=><article key={x.status} className="rounded-2xl border border-stone-200 bg-white p-3"><p className="text-[10px] text-stone-500">{pretty(x.status)}</p><p className="mt-1 text-2xl font-extrabold">{x.count}</p></article>)}</div>
  {canWrite&&<div className="mt-6 grid gap-4 lg:grid-cols-3">
   <form onSubmit={e=>{e.preventDefault();void insert('hospital_cssd_sets',{...setForm,instrument_count:Number(setForm.instrument_count),department:setForm.department||null},'Instrument set registered.')}} className="grid gap-2 rounded-2xl border border-stone-200 bg-white p-4"><h2 className="font-extrabold">Instrument sets</h2><input required className={field} placeholder="Set code" value={setForm.set_code} onChange={e=>setSetForm({...setForm,set_code:e.target.value})}/><input required className={field} placeholder="Set name" value={setForm.set_name} onChange={e=>setSetForm({...setForm,set_name:e.target.value})}/><input className={field} placeholder="Owning department" value={setForm.department} onChange={e=>setSetForm({...setForm,department:e.target.value})}/><input required type="number" min="1" className={field} placeholder="Instrument count" value={setForm.instrument_count} onChange={e=>setSetForm({...setForm,instrument_count:e.target.value})}/><button disabled={busy} className={btn}><Plus size={14}/> Add set</button></form>
   <form onSubmit={e=>{e.preventDefault();void insert('hospital_cssd_sterilizers',{...sterForm,location:sterForm.location||null,active:true},'Sterilizer registered.')}} className="grid gap-2 rounded-2xl border border-stone-200 bg-white p-4"><h2 className="font-extrabold">Sterilisation equipment</h2><input required className={field} placeholder="Equipment code" value={sterForm.equipment_code} onChange={e=>setSterForm({...sterForm,equipment_code:e.target.value})}/><input required className={field} placeholder="Equipment name" value={sterForm.equipment_name} onChange={e=>setSterForm({...sterForm,equipment_name:e.target.value})}/><select className={field} value={sterForm.method} onChange={e=>setSterForm({...sterForm,method:e.target.value})}><option value="steam">Steam / autoclave</option><option value="low_temperature">Low temperature</option><option value="dry_heat">Dry heat</option><option value="chemical">Chemical</option></select><input className={field} placeholder="Location" value={sterForm.location} onChange={e=>setSterForm({...sterForm,location:e.target.value})}/><button disabled={busy} className={btn}><Plus size={14}/> Add equipment</button></form>
   <form onSubmit={e=>{e.preventDefault();void insert('hospital_cssd_batches',{...batchForm,expiry_at:batchForm.expiry_at?new Date(batchForm.expiry_at).toISOString():null,received_from:batchForm.received_from||null,storage_location:batchForm.storage_location||null},'Dirty instrument batch received.')}} className="grid gap-2 rounded-2xl border border-stone-200 bg-white p-4"><h2 className="font-extrabold">Receive used instruments</h2><input required className={field} placeholder="Batch / tracking number" value={batchForm.batch_number} onChange={e=>setBatchForm({...batchForm,batch_number:e.target.value})}/><select required className={field} value={batchForm.set_id} onChange={e=>setBatchForm({...batchForm,set_id:e.target.value})}><option value="">Select instrument set</option>{sets.map(s=><option key={s.id} value={s.id}>{s.set_code} · {s.set_name}</option>)}</select><select required className={field} value={batchForm.sterilizer_id} onChange={e=>setBatchForm({...batchForm,sterilizer_id:e.target.value})}><option value="">Select sterilizer</option>{sterilizers.map(s=><option key={s.id} value={s.id}>{s.equipment_code} · {s.equipment_name}</option>)}</select><input className={field} placeholder="Received from (theatre / ward)" value={batchForm.received_from} onChange={e=>setBatchForm({...batchForm,received_from:e.target.value})}/><input type="datetime-local" className={field} value={batchForm.expiry_at} onChange={e=>setBatchForm({...batchForm,expiry_at:e.target.value})} aria-label="Sterile expiry date"/><input className={field} placeholder="Storage location" value={batchForm.storage_location} onChange={e=>setBatchForm({...batchForm,storage_location:e.target.value})}/><button disabled={busy||!sets.length||!sterilizers.length} className={btn}><Plus size={14}/> Receive batch</button></form>
  </div>}
  <section className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><h2 className="font-extrabold">Instrument batch tracking</h2><p className="mt-1 text-xs text-stone-500">Every stage is recorded against the batch, instrument set, equipment and operator</p></div><div className="divide-y divide-stone-100">{batches.map(b=>{const s=sets.find(x=>x.id===b.set_id),eq=sterilizers.find(x=>x.id===b.sterilizer_id);return <article key={b.id} className="grid gap-3 p-4 lg:grid-cols-[1fr_auto]"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{b.batch_number}</h3><span className="rounded-full bg-stone-100 px-2 py-1 text-[10px] font-bold">{pretty(b.status)}</span><span className="text-[10px] text-stone-400">{new Date(b.received_at).toLocaleString()}</span></div><p className="mt-1 text-xs text-stone-600">{s?.set_code} · {s?.set_name} · {eq?.equipment_name}</p><p className="mt-1 text-[10px] text-stone-500">Cycle: {pretty(b.cycle_result)} · Chemical: {b.chemical_indicator||'—'} · Biological: {b.biological_indicator||'—'} · {b.temperature_c??'—'}°C · Expires {b.expiry_at?new Date(b.expiry_at).toLocaleDateString():'not set'}</p></div>{canWrite&&<div className="flex flex-wrap items-center gap-2">
 {b.status==='received'&&<button disabled={busy} onClick={()=>void advance(b,'start_cleaning')} className={btn}>Start cleaning</button>}
 {b.status==='cleaning'&&<button disabled={busy} onClick={()=>void advance(b,'complete_cleaning',{inspection_notes:'Cleaned and visually inspected'})} className={btn}>Complete cleaning</button>}
 {b.status==='inspected'&&<button disabled={busy} onClick={()=>void advance(b,'pack')} className={btn}>Pack set</button>}
 {b.status==='packed'&&<button disabled={busy} onClick={()=>void advance(b,'start_cycle')} className={btn}>Start cycle</button>}
 {b.status==='sterilizing'&&<form onSubmit={e=>{e.preventDefault();void submitCycle(b)}} className="flex flex-wrap items-center gap-1"><input aria-label="Temperature Celsius" className="w-16 rounded-lg border p-2 text-xs" value={cycle.temperature_c} onChange={e=>setCycle({...cycle,temperature_c:e.target.value})}/><input aria-label="Pressure kPa" className="w-16 rounded-lg border p-2 text-xs" placeholder="kPa" value={cycle.pressure_kpa} onChange={e=>setCycle({...cycle,pressure_kpa:e.target.value})}/><input aria-label="Exposure minutes" className="w-14 rounded-lg border p-2 text-xs" value={cycle.exposure_minutes} onChange={e=>setCycle({...cycle,exposure_minutes:e.target.value})}/><select className="rounded-lg border p-2 text-xs" value={cycle.chemical_indicator} onChange={e=>setCycle({...cycle,chemical_indicator:e.target.value})}><option value="pass">Chemical pass</option><option value="fail">Chemical fail</option></select><select className="rounded-lg border p-2 text-xs" value={cycle.biological_indicator} onChange={e=>setCycle({...cycle,biological_indicator:e.target.value})}><option value="pending">Biological pending</option><option value="pass">Biological pass</option><option value="not_required">Not required</option><option value="fail">Biological fail</option></select><button className={btn}>Record cycle</button></form>}
 {b.status==='quarantined'&&b.cycle_result==='pass'&&b.chemical_indicator==='pass'&&['pass','not_required'].includes(b.biological_indicator||'')&&<button disabled={busy} onClick={()=>void advance(b,'release')} className={btn}><ShieldCheck size={13}/> Release batch</button>}
 {b.status==='released'&&<button disabled={busy} onClick={()=>void advance(b,'issue',{destination:'Theatre / ward'})} className={btn}><Truck size={13}/> Issue</button>}
 {b.status==='issued'&&<button disabled={busy} onClick={()=>void advance(b,'return',{destination:'CSSD return'})} className={btn}>Record return</button>}
 </div>}</article>})}{!batches.length&&<p className="p-8 text-center text-sm text-stone-400">No CSSD batches recorded yet.</p>}</div></section>
  <div className="mt-5 grid gap-3 sm:grid-cols-2"><article className="rounded-2xl border border-stone-200 bg-white p-4"><h2 className="font-extrabold">Registered instrument sets</h2>{sets.map(s=><p key={s.id} className="mt-2 text-xs">{s.set_code} · {s.set_name} <span className="text-stone-400">({s.instrument_count} instruments)</span></p>)}</article><article className="rounded-2xl border border-stone-200 bg-white p-4"><h2 className="font-extrabold">Sterilisation equipment</h2>{sterilizers.map(s=><p key={s.id} className="mt-2 text-xs">{s.equipment_code} · {s.equipment_name} <span className="text-stone-400">({pretty(s.method)})</span></p>)}</article></div>
  <p className="mt-5 text-[10px] text-stone-400">Sterile release is blocked unless the recorded cycle and required indicators pass. Follow the hospital's validated sterilisation protocols and equipment instructions.</p>
 </div></main>
}
