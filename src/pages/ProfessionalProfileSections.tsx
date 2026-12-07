import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Row = Record<string, any> & { id: string }
const card = 'rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7'
const field = 'mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500'
const label = 'block text-sm font-semibold text-slate-700'

export default function ProfessionalProfileSections({ userId }: { userId: string }) {
  const [experience,setExperience]=useState<Row[]>([])
  const [education,setEducation]=useState<Row[]>([])
  const [skills,setSkills]=useState<Row[]>([])
  const [links,setLinks]=useState<Row[]>([])
  const [requests,setRequests]=useState<Row[]>([])
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)

  async function load() {
    if (!userId) return
    try {
    const results = await Promise.all([
      supabase.from('grobaltech_profile_experience').select('*').eq('user_id',userId).order('display_order'),
      supabase.from('grobaltech_profile_education').select('*').eq('user_id',userId).order('display_order'),
      supabase.from('grobaltech_profile_skills').select('*').eq('user_id',userId).order('display_order'),
      supabase.from('grobaltech_profile_links').select('*').eq('user_id',userId).order('display_order'),
      supabase.from('grobaltech_profile_verification_requests').select('id,verification_type,evidence_description,status,reviewer_notes,created_at').eq('user_id',userId).order('created_at',{ascending:false}),
    ])
    const failed=results.find(r=>r.error)
    if(failed?.error){setError(failed.error.message);return}
    setExperience((results[0].data||[]) as Row[])
    setEducation((results[1].data||[]) as Row[])
    setSkills((results[2].data||[]) as Row[])
    setLinks((results[3].data||[]) as Row[])
    setRequests((results[4].data||[]) as Row[])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load profile sections. Please refresh and try again.')
    }
  }
  useEffect(()=>{void load()},[userId])

  async function add(table:string,payload:Record<string,unknown>,event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError('');setNotice('')
    const {error:e}=await supabase.from(table).insert({...payload,user_id:userId})
    setBusy(false)
    if(e){setError(e.message);return}
    setNotice('Saved successfully.');await load()
  }
  async function remove(table:string,id:string) {
    setError('');const {error:e}=await supabase.from(table).delete().eq('id',id).eq('user_id',userId)
    if(e){setError(e.message);return} await load();setNotice('Entry removed.')
  }

  return <div className="mt-6 space-y-6">
    {(error||notice)&&<p role={error?'alert':'status'} className={'rounded-xl p-3 text-sm '+(error?'bg-rose-50 text-rose-700':'bg-emerald-50 text-emerald-700')}>{error||notice}</p>}
    <section className={card}>
      <h2 className="text-lg font-extrabold text-slate-900">Employment history</h2><p className="mt-1 text-sm text-slate-500">Add your current and previous positions.</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={e=>void add('grobaltech_profile_experience',{organization_name:(e.currentTarget.elements.namedItem('org') as HTMLInputElement).value,job_title:(e.currentTarget.elements.namedItem('job') as HTMLInputElement).value,employment_type:(e.currentTarget.elements.namedItem('type') as HTMLSelectElement).value,location:(e.currentTarget.elements.namedItem('location') as HTMLInputElement).value,start_date:(e.currentTarget.elements.namedItem('start') as HTMLInputElement).value||null,end_date:(e.currentTarget.elements.namedItem('end') as HTMLInputElement).value||null,is_current:(e.currentTarget.elements.namedItem('current') as HTMLInputElement).checked,description:(e.currentTarget.elements.namedItem('description') as HTMLTextAreaElement).value,display_order:experience.length},e)}>
        <label className={label}>Organisation<input name="org" required className={field}/></label><label className={label}>Job title<input name="job" required className={field}/></label>
        <label className={label}>Employment type<select name="type" className={field}><option value="">Select type</option>{['Full-time','Part-time','Contract','Self-employed','Internship','Volunteer'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Location<input name="location" className={field}/></label>
        <label className={label}>Start date<input name="start" type="date" className={field}/></label><label className={label}>End date<input name="end" type="date" className={field}/></label>
        <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2"><input name="current" type="checkbox"/> I currently work here</label>
        <label className={label+' sm:col-span-2'}>Description<textarea name="description" rows={2} className={field}/></label>
        <button disabled={busy} className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50 sm:col-span-2">Add employment</button>
      </form>
      <div className="mt-4 space-y-2">{experience.map(x=><div key={x.id} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3"><div><b className="text-sm text-slate-800">{x.job_title}</b><p className="text-xs text-slate-500">{x.organization_name} · {x.start_date||'Start date not set'} – {x.is_current?'Present':x.end_date||'—'}</p></div><button onClick={()=>void remove('grobaltech_profile_experience',x.id)} className="text-xs font-bold text-rose-600">Remove</button></div>)}</div>
    </section>
    <section className={card}>
      <h2 className="text-lg font-extrabold text-slate-900">Education and qualifications</h2><p className="mt-1 text-sm text-slate-500">Add schools, institutions, certificates and qualifications.</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={e=>void add('grobaltech_profile_education',{institution_name:(e.currentTarget.elements.namedItem('institution') as HTMLInputElement).value,qualification:(e.currentTarget.elements.namedItem('qualification') as HTMLInputElement).value,field_of_study:(e.currentTarget.elements.namedItem('field') as HTMLInputElement).value,location:(e.currentTarget.elements.namedItem('location') as HTMLInputElement).value,start_date:(e.currentTarget.elements.namedItem('start') as HTMLInputElement).value||null,end_date:(e.currentTarget.elements.namedItem('end') as HTMLInputElement).value||null,description:(e.currentTarget.elements.namedItem('description') as HTMLTextAreaElement).value,display_order:education.length},e)}>
        <label className={label}>Institution<input name="institution" required className={field}/></label><label className={label}>Qualification<input name="qualification" required className={field}/></label><label className={label}>Field of study<input name="field" className={field}/></label><label className={label}>Location<input name="location" className={field}/></label><label className={label}>Start date<input name="start" type="date" className={field}/></label><label className={label}>End date<input name="end" type="date" className={field}/></label><label className={label+' sm:col-span-2'}>Details<textarea name="description" rows={2} className={field}/></label><button disabled={busy} className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white sm:col-span-2">Add education</button>
      </form>
      <div className="mt-4 space-y-2">{education.map(x=><div key={x.id} className="flex justify-between gap-3 rounded-xl bg-slate-50 p-3"><div><b className="text-sm">{x.qualification}</b><p className="text-xs text-slate-500">{x.institution_name} · {x.field_of_study}</p></div><button onClick={()=>void remove('grobaltech_profile_education',x.id)} className="text-xs font-bold text-rose-600">Remove</button></div>)}</div>
    </section>
    <section className={card}>
      <h2 className="text-lg font-extrabold text-slate-900">Skills and expertise</h2><form className="mt-4 flex flex-wrap gap-3" onSubmit={e=>void add('grobaltech_profile_skills',{skill_name:(e.currentTarget.elements.namedItem('skill') as HTMLInputElement).value,proficiency:(e.currentTarget.elements.namedItem('level') as HTMLSelectElement).value||null,display_order:skills.length},e)}><input name="skill" required placeholder="e.g. Project management" className={field+' min-w-0 flex-1'}/><select name="level" className={field+' w-40'}><option value="">Level</option>{['beginner','intermediate','advanced','expert'].map(x=><option key={x} value={x}>{x}</option>)}</select><button disabled={busy} className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">Add skill</button></form>
      <div className="mt-4 flex flex-wrap gap-2">{skills.map(x=><span key={x.id} className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-2 text-xs font-bold text-primary-800">{x.skill_name}{x.proficiency?' · '+x.proficiency:''}<button aria-label={'Remove '+x.skill_name} onClick={()=>void remove('grobaltech_profile_skills',x.id)} className="text-rose-600">×</button></span>)}</div>
    </section>
    <section className={card}>
      <h2 className="text-lg font-extrabold text-slate-900">Portfolio and social links</h2><form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={e=>void add('grobaltech_profile_links',{link_type:(e.currentTarget.elements.namedItem('kind') as HTMLSelectElement).value,label:(e.currentTarget.elements.namedItem('label') as HTMLInputElement).value,url:(e.currentTarget.elements.namedItem('url') as HTMLInputElement).value,display_order:links.length},e)}><label className={label}>Platform<select name="kind" className={field}>{['linkedin','portfolio','github','facebook','instagram','youtube','x','other'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Label<input name="label" className={field} placeholder="Optional"/></label><label className={label}>URL<input name="url" required type="url" placeholder="https://" className={field}/></label><button disabled={busy} className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white sm:col-span-3">Add link</button></form>
      <div className="mt-4 space-y-2">{links.map(x=><div key={x.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><a href={x.url} target="_blank" rel="noreferrer" className="min-w-0 break-all text-sm font-semibold text-primary-700">{x.label||x.link_type}: {x.url}</a><button onClick={()=>void remove('grobaltech_profile_links',x.id)} className="text-xs font-bold text-rose-600">Remove</button></div>)}</div>
    </section>
    <section className={card}>
      <h2 className="text-lg font-extrabold text-slate-900">Professional verification</h2><p className="mt-1 text-sm text-slate-500">Request a Grobaltech review of your identity, education, employment or professional credential. Verification is not automatic.</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={e=>void add('grobaltech_profile_verification_requests',{verification_type:(e.currentTarget.elements.namedItem('kind') as HTMLSelectElement).value,evidence_description:(e.currentTarget.elements.namedItem('evidence') as HTMLTextAreaElement).value},e)}><label className={label}>What should be verified?<select name="kind" className={field}><option value="identity">Identity</option><option value="education">Education</option><option value="employment">Employment</option><option value="professional_credential">Professional credential</option></select></label><label className={label+' sm:col-span-2'}>Evidence and supporting details<textarea name="evidence" required rows={3} className={field} placeholder="Describe the document or evidence you can provide and how it can be checked."/></label><button disabled={busy} className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white sm:col-span-2">Submit verification request</button></form>
      <div className="mt-4 space-y-2">{requests.map(x=><div key={x.id} className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between gap-2"><b className="text-sm capitalize">{x.verification_type.replaceAll('_',' ')}</b><span className="text-xs font-bold capitalize text-primary-700">{x.status.replaceAll('_',' ')}</span></div><p className="mt-1 text-xs text-slate-500">{x.evidence_description}</p>{x.reviewer_notes&&<p className="mt-2 text-xs text-slate-600">Reviewer: {x.reviewer_notes}</p>}</div>)}</div>
    </section>
  </div>
}
