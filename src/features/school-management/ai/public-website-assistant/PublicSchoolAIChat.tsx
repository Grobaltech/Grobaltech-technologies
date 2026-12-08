import { useState } from 'react'
import { ArrowUp, Bot, LoaderCircle, MessageCircle, Send, X } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Message = { role:'user'|'assistant'; content:string }

export default function PublicSchoolAIChat({ schoolSlug, schoolName, primaryColor }: { schoolSlug:string; schoolName:string; primaryColor:string }) {
  const [open,setOpen] = useState(false)
  const [messages,setMessages] = useState<Message[]>([])
  const [input,setInput] = useState('')
  const [sending,setSending] = useState(false)
  const [error,setError] = useState('')

  async function send(text=input) {
    const question=text.trim()
    if(!question||sending)return
    const next=[...messages,{role:'user' as const,content:question}]
    setMessages(next);setInput('');setSending(true);setError('')
    try {
      const {data,error:invokeError}=await supabase.functions.invoke('school-ai-assistant',{body:{capability:'public-website-assistant',school_slug:schoolSlug,message:question,history:messages.slice(-6)}})
      if(invokeError)throw new Error(invokeError.message||'The assistant is temporarily unavailable.')
      if(data?.error)throw new Error(data.error)
      if(typeof data?.reply!=='string'||!data.reply)throw new Error('The assistant returned no answer.')
      setMessages(current=>[...current,{role:'assistant',content:data.reply}])
    } catch(err) {setError(err instanceof Error?err.message:'Unable to contact the school assistant.')}
    finally {setSending(false)}
  }

  return <>
    {open&&<section role="dialog" aria-label={schoolName+' website assistant'} className="fixed bottom-24 right-4 z-[90] flex h-[min(620px,75vh)] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl sm:right-7">
      <header className="flex items-center gap-3 px-4 py-4 text-white" style={{background:primaryColor}}><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><Bot size={22}/></span><div className="min-w-0 flex-1"><strong className="block truncate text-sm">{schoolName} Assistant</strong><span className="text-[11px] text-white/75">Ask us about our school</span></div><button onClick={()=>setOpen(false)} aria-label="Close assistant" className="rounded-full p-2 hover:bg-white/15"><X size={18}/></button></header>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3">
        {!messages.length&&<div className="py-8 text-center"><Bot size={34} className="mx-auto text-slate-300"/><h3 className="mt-3 font-extrabold text-slate-800">Welcome!</h3><p className="mx-auto mt-1 max-w-[260px] text-xs leading-5 text-slate-500">I can help you find information about {schoolName}, admissions, programmes and school life.</p><div className="mt-5 space-y-2">{['How do I apply for admission?','What programmes does the school offer?','How can I contact the school?'].map(q=><button key={q} onClick={()=>void send(q)} className="block w-full rounded-xl border border-slate-200 bg-white p-3 text-left text-xs font-semibold text-slate-600">{q}</button>)}</div></div>}
        {messages.map((message,index)=><div key={index} className={'flex '+(message.role==='user'?'justify-end':'justify-start')}><div className={'max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2.5 text-xs leading-6 '+(message.role==='user'?'rounded-br-sm text-white':'rounded-bl-sm border border-slate-200 bg-white text-slate-700')} style={message.role==='user'?{background:primaryColor}:undefined}>{message.content}</div></div>)}
        {sending&&<div className="flex items-center gap-2 text-xs text-slate-500"><LoaderCircle className="animate-spin" size={14}/> Finding an answer…</div>}
        {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      </div>
      <form onSubmit={event=>{event.preventDefault();void send()}} className="border-t border-slate-100 p-3"><div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5"><input value={input} onChange={event=>setInput(event.target.value)} maxLength={2000} placeholder="Ask a question…" className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs outline-none"/><button type="submit" disabled={!input.trim()||sending} aria-label="Send question" className="grid h-9 w-9 place-items-center rounded-lg text-white disabled:opacity-40" style={{background:primaryColor}}><ArrowUp size={17}/></button></div><p className="mt-2 text-[9px] text-slate-400">Automated assistant. For confirmation, contact the school directly.</p></form>
    </section>}
    <button onClick={()=>setOpen(value=>!value)} aria-label={open?'Close school assistant':'Ask the school assistant'} className="fixed bottom-6 right-24 z-[85] flex h-14 items-center gap-2 rounded-full px-4 text-sm font-extrabold text-white shadow-xl transition hover:-translate-y-1 sm:right-28" style={{background:primaryColor}}><MessageCircle size={19}/><span className="hidden sm:inline">Ask us</span></button>
  </>
}
