import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, ArrowUp, BookOpen, BrainCircuit, ChartNoAxesCombined, GraduationCap, Lightbulb, LoaderCircle, ShieldCheck, Sparkles, Star, Users } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { loadSchoolOperationalConfig } from '../settings/operationalSettings.service'
import SchoolAIKnowledgeManager from './SchoolAIKnowledgeManager'

type Capability = {
  id: string
  title: string
  description: string
  prompt: string
  roles: string[]
  icon: typeof BrainCircuit
  examples: string[]
}

const leadership = ['owner','school_director','admin','headteacher']
const academicLeaders = [...leadership,'deputy_headteacher','director_of_studies','assistant_director_of_studies']
const teachers = [...academicLeaders,'class_teacher','subject_teacher','teacher','general_teacher']
const capabilities: Capability[] = [
  { id:'school-analyst', title:'School Analyst', description:'Interpret school indicators, identify trends and prepare management insights.', prompt:'Analyse the school information I provide. Separate facts from assumptions, show calculations where possible, and identify practical follow-up actions.', roles:leadership, icon:ChartNoAxesCombined, examples:['Help me interpret our term performance figures','What should a school management report include?'] },
  { id:'teaching-assistant', title:'Teaching Assistant', description:'Prepare lesson plans, schemes of work, assessments and marking guides.', prompt:'Act as a professional Ugandan school teaching assistant. Align suggestions to the class, subject, term and learning objectives I provide. Do not invent official curriculum requirements.', roles:teachers, icon:BookOpen, examples:['Prepare a lesson plan for P5 fractions','Create a revision exercise for Senior Two Biology'] },
  { id:'learning-assistant', title:'Learning Assistant', description:'Explain topics, create practice exercises and support independent revision.', prompt:'Act as a supportive tutor. Explain concepts step by step, check understanding, and encourage the learner to attempt questions before revealing solutions.', roles:['student','guardian',...teachers], icon:GraduationCap, examples:['Explain photosynthesis in simple terms','Give me five mathematics practice questions'] },
  { id:'administration-assistant', title:'Administration Assistant', description:'Draft school communications, organise administrative work and explain procedures.', prompt:'Assist with school administration. Draft clear professional documents and distinguish suggested wording from approved school policy.', roles:[...leadership,'secretary','assistant_secretary','registrar'], icon:Users, examples:['Draft a parent meeting notice','Create a checklist for opening a new term'] },
  { id:'early-warning', title:'Early Warning', description:'Review information supplied about attendance or performance and suggest human follow-up.', prompt:'Review the supplied, preferably de-identified indicators for possible attendance or academic concerns. Do not diagnose, label or make disciplinary decisions. Explain uncertainty and recommend supportive human review.', roles:academicLeaders, icon:ShieldCheck, examples:['What indicators can help identify learners needing support?','Help me review this anonymised attendance trend'] },
  { id:'o-level-subject-advisor', title:'O-Level Subject Advisor', description:'Help Senior Two learners compare subject choices for the ten-subject O-Level programme.', prompt:'Advise a learner choosing subjects after Senior Two in Uganda. Use only the school subject options and rules provided. Explore interests, strengths and future goals. Explain trade-offs; do not make the final choice for the learner.', roles:['student','guardian',...academicLeaders], icon:Lightbulb, examples:['How should I choose my ten subjects after S2?','Compare these subject options with my career interests'] },
  { id:'a-level-combination-assistant', title:'A-Level Combination Assistant', description:'Explain Senior Five combinations and compare them with learner interests and goals.', prompt:'Help a learner entering Senior Five understand A-Level combinations. Use only combinations and entry rules provided by the school. Explain subject pathways and uncertainties; do not guarantee university admission.', roles:['student','guardian',...academicLeaders], icon:Sparkles, examples:['What should I consider before choosing an A-Level combination?','Compare PCM and PCB using my interests'] },
]

type Message = { role:'user'|'assistant'; content:string }

export default function SchoolAIHub({ schoolId, schoolName, role, primaryColor }: { schoolId:string; schoolName:string; role:string; primaryColor:string }) {
  const [assistantConfig,setAssistantConfig] = useState<Record<string, any> | null>(null)
  const [schoolCategory,setSchoolCategory] = useState<string | null>(null)
  const [configuredLevels,setConfiguredLevels] = useState<string[]>([])
  useEffect(()=>{
    let live=true
    Promise.all([
      loadSchoolOperationalConfig(schoolId),
      supabase.from('schools').select('school_category').eq('id',schoolId).maybeSingle(),
      supabase.from('classes').select('level_code').eq('school_id',schoolId)
    ]).then(([config,schoolResult,classResult])=>{
      if(!live)return
      setAssistantConfig(config.ai?.assistants||{})
      setSchoolCategory(schoolResult.data?.school_category||null)
      setConfiguredLevels([...new Set((classResult.data||[]).map((row:any)=>String(row.level_code||'').toUpperCase()))])
    }).catch(()=>{if(live){setAssistantConfig({});setSchoolCategory(null)}})
    return()=>{live=false}
  },[schoolId])
  const allowed = useMemo(()=>capabilities.filter(item=>{
    if(!item.roles.includes(role))return false
    if(item.id==='o-level-subject-advisor' && (schoolCategory!=='secondary' || !configuredLevels.some(level=>['S3','S4'].includes(level))))return false
    if(item.id==='a-level-combination-assistant' && (schoolCategory!=='secondary' || !configuredLevels.some(level=>['S5','S6'].includes(level))))return false
    const setting=assistantConfig?.[item.id]
    if(setting===false||setting?.enabled===false)return false
    return true
  }),[role,assistantConfig,schoolCategory,configuredLevels])
  const [activeId,setActiveId] = useState(allowed[0]?.id || '')
  const [messages,setMessages] = useState<Message[]>([])
  const [input,setInput] = useState('')
  const [sending,setSending] = useState(false)
  const [error,setError] = useState('')
  const [feedbackSending,setFeedbackSending] = useState(false)
  const [feedbackGiven,setFeedbackGiven] = useState(false)
  const active = allowed.find(item=>item.id===activeId) || allowed[0]
  useEffect(()=>{if(!allowed.some(item=>item.id===activeId))setActiveId(allowed[0]?.id||'')},[allowed,activeId])

  async function rateLastAnswer(rating:number) {
    if(feedbackSending||feedbackGiven||!active)return
    setFeedbackSending(true);setError('')
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'feedback',scope_type:'school',school_id:schoolId,capability:active.id,rating}})
      if(invokeError)throw new Error(invokeError.message)
      if(data?.error)throw new Error(data.error)
      setFeedbackGiven(true)
    } catch(err) { setError(err instanceof Error?err.message:'Unable to save feedback.') }
    finally { setFeedbackSending(false) }
  }

  async function send(text = input) {
    const question=text.trim()
    if(!question||!active||sending)return
    setError('')
    const next=[...messages,{role:'user' as const,content:question}]
    setMessages(next);setInput('');setSending(true);setFeedbackGiven(false)
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-assistant',{body:{school_id:schoolId,capability:active.id,message:question,history:messages.slice(-8)}})
      if(invokeError)throw new Error(invokeError.message || 'The AI service could not be reached.')
      if(data?.error)throw new Error(data.error)
      if(typeof data?.reply!=='string'||!data.reply)throw new Error('The AI service returned an empty response.')
      setMessages(current=>[...current,{role:'assistant',content:data.reply}])
    } catch(err) {
      setError(err instanceof Error?err.message:'Unable to contact the AI assistant.')
    } finally { setSending(false) }
  }

  if(!allowed.length)return <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center"><ShieldCheck className="mx-auto text-slate-400" size={32}/><h2 className="mt-3 text-lg font-extrabold">AI access is not assigned to this role</h2><p className="mt-2 text-sm text-slate-500">Ask your School Director or Headteacher which AI capabilities are available for your responsibility.</p></section>

  return <div>{leadership.includes(role)&&<SchoolAIKnowledgeManager schoolId={schoolId} primaryColor={primaryColor}/>}<div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
    <aside className="rounded-3xl border border-slate-200 bg-white p-4">
      <div className="mb-4 flex items-center gap-3 px-2 py-2"><span className="grid h-11 w-11 place-items-center rounded-2xl text-white" style={{background:primaryColor}}><BrainCircuit size={22}/></span><div><h2 className="font-extrabold">School AI</h2><p className="text-xs text-slate-500">{schoolCategory==='secondary'?'Secondary school':schoolCategory==='nursery_primary'?'Nursery and Primary school':'Loading school category…'} · Assistive tools for {schoolName}</p></div></div>
      <div className="space-y-2">{allowed.map(item=>{const Icon=item.icon;return <button key={item.id} onClick={()=>{setActiveId(item.id);setMessages([]);setError('');setFeedbackGiven(false)}} className={'flex w-full items-start gap-3 rounded-2xl p-3 text-left transition '+(active?.id===item.id?'bg-slate-900 text-white':'text-slate-600 hover:bg-slate-50')}><Icon size={18} className="mt-0.5 shrink-0"/><span><strong className="block text-sm">{item.title}</strong><small className={'mt-1 block leading-5 '+(active?.id===item.id?'text-white/65':'text-slate-400')}>{item.description}</small></span></button>})}</div>
    </aside>
    <section className="flex min-h-[620px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl" style={{background:primaryColor+'18',color:primaryColor}}><Sparkles size={20}/></span><div><h2 className="text-lg font-extrabold">{active?.title}</h2><p className="text-xs text-slate-500">{active?.description}</p></div></div><p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">AI-generated guidance may be incomplete. Verify important information and retain human responsibility for school decisions.</p></header>
      <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">
        {!messages.length&&<div className="mx-auto max-w-xl py-10 text-center"><BrainCircuit className="mx-auto text-slate-300" size={42}/><h3 className="mt-4 text-xl font-extrabold text-slate-800">How can I help?</h3><p className="mt-2 text-sm text-slate-500">Ask a question or start with one of these suggestions.</p><div className="mt-6 grid gap-2 sm:grid-cols-2">{active?.examples.map(example=><button key={example} onClick={()=>void send(example)} className="rounded-2xl border border-slate-200 bg-white p-3 text-left text-sm font-semibold text-slate-600 transition hover:border-slate-400">{example}</button>)}</div></div>}
        {messages.map((message,index)=><div key={index} className={'flex '+(message.role==='user'?'justify-end':'justify-start')}><div className="max-w-[88%]"><div className={'whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-7 '+(message.role==='user'?'rounded-br-md text-white':'rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm')} style={message.role==='user'?{background:primaryColor}:undefined}>{message.content}</div>{message.role==='assistant'&&index===messages.length-1&&<div className="mt-2 flex items-center gap-2 px-1 text-[11px] text-slate-400"><span>{feedbackGiven?'Thanks for your feedback':feedbackSending?'Saving feedback…':'Rate this answer'}</span>{!feedbackGiven&&[1,2,3,4,5].map(rating=><button key={rating} type="button" disabled={feedbackSending} onClick={()=>void rateLastAnswer(rating)} className="rounded-md p-1 text-slate-400 transition hover:bg-amber-50 hover:text-amber-500 disabled:opacity-40" aria-label={'Rate answer '+rating+' out of 5'}><Star size={14}/></button>)}</div>}</div></div>)}
        {sending&&<div className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={16}/> Thinking…</div>}
        {error&&<div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>}
      </div>
      <form onSubmit={event=>{event.preventDefault();void send()}} className="border-t border-slate-100 bg-white p-4 sm:p-5"><div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-slate-400"><textarea value={input} onChange={event=>setInput(event.target.value)} rows={2} maxLength={5000} placeholder={'Ask '+(active?.title||'School AI')+'…'} className="max-h-36 min-h-12 flex-1 resize-y bg-transparent px-3 py-2 text-sm outline-none" onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();void send()}}}/><button type="submit" disabled={!input.trim()||sending} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white disabled:opacity-40" style={{background:primaryColor}} aria-label="Send message"><ArrowUp size={19}/></button></div><p className="mt-2 text-[10px] text-slate-400">Do not enter passwords, national identification numbers or unnecessary personal learner information.</p></form>
    </section>
  </div></div>
}
