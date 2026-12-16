import { useEffect, useState } from 'react'
import { ArrowUp, BookOpen, GraduationCap, Lightbulb, LoaderCircle, Sparkles, Star } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Capability = 'learning-assistant'|'o-level-subject-advisor'|'a-level-combination-assistant'
type Message = { role:'user'|'assistant'; content:string }
const tools: {id:Capability;title:string;description:string;icon:typeof BookOpen}[] = [
  {id:'learning-assistant',title:'Learning Assistant',description:'Understand topics and practise questions.',icon:BookOpen},
  {id:'o-level-subject-advisor',title:'O-Level Subject Advisor',description:'Explore your ten subjects for Senior Three and Four.',icon:Lightbulb},
  {id:'a-level-combination-assistant',title:'A-Level Combination Assistant',description:'Explore Senior Five subject combinations.',icon:GraduationCap},
]

export default function StudentAIChat({schoolId,schoolName,studentName,primaryColor}:{schoolId:string;schoolName:string;studentName:string;primaryColor:string}){
 const [capability,setCapability]=useState<Capability>('learning-assistant')
 const [schoolCategory,setSchoolCategory]=useState<string|null>(null)
 const [configuredLevels,setConfiguredLevels]=useState<string[]>([])
 useEffect(()=>{
  let live=true
  Promise.all([
   supabase.from('schools').select('school_category').eq('id',schoolId).maybeSingle(),
   supabase.from('classes').select('level_code').eq('school_id',schoolId)
  ]).then(([schoolResult,classResult])=>{
   if(!live)return
   setSchoolCategory(schoolResult.data?.school_category||null)
   setConfiguredLevels([...new Set((classResult.data||[]).map((row:any)=>String(row.level_code||'').toUpperCase()))])
  }).catch(()=>{if(live)setSchoolCategory(null)})
  return()=>{live=false}
 },[schoolId])
 const availableTools=tools.filter(tool=>
  tool.id==='learning-assistant' ||
  (schoolCategory==='secondary' && tool.id==='o-level-subject-advisor' && configuredLevels.some(level=>['S3','S4'].includes(level))) ||
  (schoolCategory==='secondary' && tool.id==='a-level-combination-assistant' && configuredLevels.some(level=>['S5','S6'].includes(level)))
 )
 useEffect(()=>{
  if(!availableTools.some(tool=>tool.id===capability))setCapability('learning-assistant')
 },[availableTools,capability])
 const [messages,setMessages]=useState<Message[]>([])
 const [input,setInput]=useState('')
 const [sending,setSending]=useState(false)
 const [error,setError]=useState('')
 const [feedbackGiven,setFeedbackGiven]=useState(false)
 const [feedbackSending,setFeedbackSending]=useState(false)
 async function rateLastAnswer(rating:number){
  if(feedbackGiven||feedbackSending)return
  setFeedbackSending(true);setError('')
  try{
   const {data,error:invokeError}=await supabase.functions.invoke('school-ai-knowledge',{body:{action:'feedback',scope_type:'school',school_id:schoolId,capability,rating}})
   if(invokeError)throw new Error(invokeError.message)
   if(data?.error)throw new Error(data.error)
   setFeedbackGiven(true)
  }catch(err){setError(err instanceof Error?err.message:'Unable to save feedback.')}
  finally{setFeedbackSending(false)}
 }
 async function send(text=input){
  const message=text.trim()
  if(!message||sending)return
  setMessages(current=>[...current,{role:'user',content:message}]);setInput('');setSending(true);setError('');setFeedbackGiven(false)
  try{
   const history=messages.slice(-6)
   const {data,error:invokeError}=await supabase.functions.invoke('school-ai-assistant',{body:{school_id:schoolId,capability,message,history}})
   if(invokeError)throw new Error(invokeError.message||'The learning assistant is unavailable.')
   if(data?.error)throw new Error(data.error)
   if(typeof data?.reply!=='string'||!data.reply)throw new Error('The assistant returned no answer.')
   setMessages(current=>[...current,{role:'assistant',content:data.reply}])
  }catch(err){setError(err instanceof Error?err.message:'Unable to contact the assistant.')}
  finally{setSending(false)}
 }
 return <section className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-widest text-indigo-700">Grobaltech School AI</p><h4 className="mt-1 text-base font-extrabold">Your learning and subject guidance</h4><p className="mt-1 text-xs text-slate-500">{studentName} · {schoolName}</p></div><Sparkles size={20} className="text-indigo-600"/></div>
  <div className="mt-4 grid gap-2 sm:grid-cols-3">{availableTools.map(tool=>{const Icon=tool.icon;return <button key={tool.id} type="button" onClick={()=>{setCapability(tool.id);setMessages([]);setError('');setFeedbackGiven(false)}} className={'rounded-xl border p-3 text-left '+(capability===tool.id?'border-indigo-400 bg-white shadow-sm':'border-white bg-white/60')}><Icon size={18} className="text-indigo-700"/><strong className="mt-2 block text-xs text-slate-800">{tool.title}</strong><span className="mt-1 block text-[10px] leading-4 text-slate-500">{tool.description}</span></button>})}</div>
  <div className="mt-4 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-white p-3">
   {!messages.length&&<div className="py-4 text-center"><p className="text-sm font-bold text-slate-700">Ask {availableTools.find(x=>x.id===capability)?.title}</p><p className="mt-1 text-xs text-slate-500">Try: {capability==='learning-assistant'?'Explain a topic I am studying.':capability==='o-level-subject-advisor'?'How do I choose subjects after Senior Two?':'What should I consider when choosing an A-Level combination?'}</p></div>}
   {messages.map((item,index)=><div key={index} className={'flex '+(item.role==='user'?'justify-end':'justify-start')}><div className="max-w-[90%]"><p className={'whitespace-pre-wrap rounded-xl px-3 py-2 text-xs leading-6 '+(item.role==='user'?'text-white':'bg-slate-50 text-slate-700')} style={item.role==='user'?{background:primaryColor}:undefined}>{item.content}</p>{item.role==='assistant'&&index===messages.length-1&&<div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><span>{feedbackGiven?'Thank you':feedbackSending?'Saving…':'Rate answer'}</span>{!feedbackGiven&&[1,2,3,4,5].map(rating=><button key={rating} type="button" disabled={feedbackSending} onClick={()=>void rateLastAnswer(rating)} className="rounded p-1 hover:bg-amber-50 hover:text-amber-500 disabled:opacity-40" aria-label={'Rate answer '+rating+' out of 5'}><Star size={12}/></button>)}</div>}</div></div>)}
   {sending&&<p className="flex items-center gap-2 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin"/> Thinking…</p>}
   {error&&<p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-700">{error}</p>}
  </div>
  <form onSubmit={event=>{event.preventDefault();void send()}} className="mt-3 flex items-center gap-2"><input value={input} onChange={event=>setInput(event.target.value)} maxLength={3000} placeholder="Ask your question…" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs outline-none focus:border-indigo-400"/><button disabled={!input.trim()||sending} aria-label="Send question" className="grid h-11 w-11 place-items-center rounded-xl text-white disabled:opacity-40" style={{background:primaryColor}}><ArrowUp size={18}/></button></form>
  <p className="mt-2 text-[10px] text-slate-400">AI suggestions are guidance, not official school decisions. Confirm subject choices with your school.</p>
 </section>
}
