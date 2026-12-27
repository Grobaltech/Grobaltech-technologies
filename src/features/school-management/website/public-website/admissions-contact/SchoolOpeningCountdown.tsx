import { useEffect, useState } from 'react'

const OPENING_DATE = new Date('2027-01-04T00:00:00+03:00')

type Countdown = { days:number; hours:number; minutes:number; seconds:number; opened:boolean }

function getCountdown(now:number):Countdown {
 const remaining=Math.max(0,OPENING_DATE.getTime()-now)
 return {
  days:Math.floor(remaining/86400000),
  hours:Math.floor((remaining%86400000)/3600000),
  minutes:Math.floor((remaining%3600000)/60000),
  seconds:Math.floor((remaining%60000)/1000),
  opened:remaining===0
 }
}

export default function SchoolOpeningCountdown({primaryColor,secondaryColor}:{primaryColor:string;secondaryColor:string}) {
 const [countdown,setCountdown]=useState<Countdown>(()=>getCountdown(Date.now()))
 useEffect(()=>{
  const timer=window.setInterval(()=>setCountdown(getCountdown(Date.now())),1000)
  return ()=>window.clearInterval(timer)
 },[])
 const units=[['Days',countdown.days],['Hours',countdown.hours],['Minutes',countdown.minutes],['Seconds',countdown.seconds]] as const
 return <section className="mb-8 overflow-hidden rounded-3xl px-5 py-7 text-center text-white shadow-lg sm:px-8" style={{background:`linear-gradient(120deg,${secondaryColor},${primaryColor})`}}>
  <p className="text-xs font-black uppercase tracking-[.22em] text-white/80">The new school year is approaching</p>
  <h2 className="mt-2 text-2xl font-black sm:text-3xl">{countdown.opened?'School is now open!':'Dotcom Nursery and Primary School opens in'}</h2>
  <p className="mt-2 text-sm text-white/85">Monday, 4 January 2027</p>
  {countdown.opened
   ? <p className="mt-5 text-sm font-semibold">We look forward to welcoming our learners and families.</p>
   : <div className="mx-auto mt-6 grid max-w-xl grid-cols-4 gap-2 sm:gap-4">{units.map(([label,value])=><div key={label} className="rounded-2xl border border-white/20 bg-white/15 px-2 py-4 backdrop-blur-sm"><strong className="block text-3xl font-black tabular-nums sm:text-4xl">{String(value).padStart(2,'0')}</strong><span className="mt-1 block text-[10px] font-extrabold uppercase tracking-wider text-white/80 sm:text-xs">{label}</span></div>)}</div>}
  <p className="mt-5 text-xs font-medium text-white/80">Admissions are open — submit your application below.</p>
 </section>
}
