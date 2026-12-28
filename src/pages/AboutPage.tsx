import { useState } from 'react'
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BarChart3, BookOpen, Building2,
  Check, ChevronDown, Code2, GraduationCap, HeartPulse, Lightbulb,
  Network, ShieldCheck, Smartphone, Target, Users, Workflow,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const capabilities = [
  'Custom web applications and digital platforms',
  'Business, school and healthcare management systems',
  'Systems integration, automation and digital transformation',
  'Technology consulting, implementation and support',
]

const features = [
  { icon: BadgeCheck, title: 'Purpose-built solutions', text: 'Technology shaped around each organisation’s real workflows and priorities.' },
  { icon: Lightbulb, title: 'Practical innovation', text: 'Thoughtful use of modern tools to solve everyday operational challenges.' },
  { icon: BarChart3, title: 'Connected operations', text: 'Platforms that bring information, people and processes into one clear view.' },
  { icon: Network, title: 'Integrated systems', text: 'Digital services designed to work together and support future growth.' },
  { icon: Smartphone, title: 'Accessible experiences', text: 'Responsive, user-centred interfaces for the devices people already use.' },
  { icon: ShieldCheck, title: 'Responsible delivery', text: 'Careful implementation, dependable support and attention to data protection.' },
]

const faqs = [
  { q: 'What does Grobaltech Technologies do?', a: 'We develop software, digital platforms and IT solutions for businesses, schools, healthcare providers and other organisations. Our work includes custom applications, management systems, integrations and technology support.' },
  { q: 'Can you build a solution for the way our organisation works?', a: 'Yes. We begin by understanding your processes and requirements, then recommend whether a tailored application, an existing Grobaltech platform or an integration is the most suitable approach.' },
  { q: 'Do you provide support after implementation?', a: 'Yes. We can assist with onboarding, configuration, training, maintenance and ongoing technical support according to the agreed project or service arrangement.' },
  { q: 'How do we start a project with Grobaltech?', a: 'Contact our team with a short description of your organisation and the challenge you want to address. We can then discuss requirements, scope and the next steps.' },
]

const expertise = [
  { icon: Code2, title: 'Software & application development', text: 'Web applications, portals and tailored digital products.' },
  { icon: Building2, title: 'Business systems', text: 'Tools for sales, inventory, finance and day-to-day operations.' },
  { icon: GraduationCap, title: 'Education technology', text: 'School administration, learning operations and parent communication.' },
  { icon: HeartPulse, title: 'Digital services & integration', text: 'Connected workflows, automation and sector-focused platforms.' },
]

const approach = [
  { n: '01', title: 'Understand the need', text: 'We listen to users, map the challenge and agree on the outcome.' },
  { n: '02', title: 'Design the solution', text: 'We shape the experience, workflows and technical approach.' },
  { n: '03', title: 'Build and implement', text: 'We develop, test and configure the solution for real use.' },
  { n: '04', title: 'Support and improve', text: 'We help teams adopt the system and identify what should improve next.' },
]

export default function AboutPage() {
  const [openFaq, setOpenFaq] = useState(0)

  return (
    <main className="overflow-hidden bg-white text-slate-800">
      <section className="relative isolate overflow-hidden bg-[#071329] text-white">
        <div className="absolute inset-0 -z-10">
          <img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=2000&q=85" alt="" className="h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071329] via-[#0b1b35]/95 to-[#102b50]/70" />
        </div>
        <div className="absolute -right-24 -top-32 -z-0 h-96 w-96 rounded-full border border-white/10" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 lg:px-8 lg:pb-32 lg:pt-28">
          <div className="mb-8 flex items-center gap-2 text-sm font-medium text-slate-300"><Link to="/" className="hover:text-white">Home</Link><span className="text-cyan-300">/</span><span className="text-white">About Us</span></div>
          <div className="max-w-3xl">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-xs font-bold uppercase tracking-[.2em] text-cyan-200">About Grobaltech</span>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-7xl">Technology that moves <span className="text-cyan-300">people forward.</span></h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">We create practical digital solutions that help businesses, institutions and communities work smarter, connect better and grow with confidence.</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/contact" className="inline-flex items-center gap-3 rounded-full bg-primary-500 px-7 py-4 text-sm font-bold text-white shadow-xl transition hover:-translate-y-1 hover:bg-primary-400">Talk to our team <ArrowRight size={17}/></Link>
              <Link to="/features" className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/5 px-7 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10">Explore our platforms <ArrowRight size={17}/></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-20 lg:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -left-5 -top-5 h-32 w-32 rounded-3xl bg-primary-100" />
            <div className="relative grid grid-cols-5 gap-3">
              <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=85" alt="Team collaborating on a project" className="col-span-3 mt-10 h-64 w-full rounded-2xl object-cover shadow-xl sm:h-80" />
              <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=700&q=85" alt="Team planning a digital solution" className="col-span-2 h-52 w-full rounded-2xl object-cover shadow-xl sm:h-64" />
              <div className="col-span-2 flex min-h-28 flex-col justify-center rounded-2xl bg-[#0b1b35] p-5 text-white"><span className="text-3xl font-black text-cyan-300">Ideas</span><span className="mt-1 text-sm text-slate-300">made useful</span></div>
              <div className="col-span-3 flex min-h-28 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Workflow size={25}/></div><p className="text-sm font-bold leading-6 text-slate-800">Technology designed around real work.</p></div>
            </div>
          </div>
          <div>
            <span className="mb-5 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.2em] text-primary-600"><span className="h-px w-8 bg-primary-500"/> Get to know us</span>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">Innovative digital solutions for <span className="text-primary-600">real-world needs.</span></h2>
            <p className="mt-7 text-base leading-8 text-slate-600">Grobaltech Technologies is a technology company focused on developing and delivering digital products, software platforms and IT services. We bring business understanding and technology together to help organisations improve the way they operate and serve people.</p>
            <div className="mt-7 space-y-4">{capabilities.map(item => <div key={item} className="flex items-start gap-3"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600"><Check size={13}/></span><span className="text-sm font-semibold leading-6 text-slate-700">{item}</span></div>)}</div>
            <p className="mt-7 text-sm leading-7 text-slate-600">We focus on making technology useful, approachable and dependable—from the first conversation through implementation and ongoing improvement.</p>
            <Link to="/contact" className="mt-8 inline-flex items-center gap-2 border-b-2 border-primary-500 pb-2 text-sm font-extrabold text-slate-900 transition hover:gap-4">Let’s discuss your needs <ArrowUpRight size={17} className="text-primary-600"/></Link>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#071329] bg-[url('https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center py-20 text-white before:absolute before:inset-0 before:bg-[#071329]/95 lg:py-24">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center"><span className="text-xs font-extrabold uppercase tracking-[.2em] text-cyan-300">Core features</span><h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">Technology services built around your goals</h2><p className="mt-4 leading-7 text-slate-300">A thoughtful combination of people, processes and technology to help organisations move forward.</p></div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{features.map(({icon: Icon,title,text}, i) => <article key={title} className="group rounded-2xl border border-white/10 bg-white/[.06] p-7 backdrop-blur transition duration-300 hover:-translate-y-2 hover:border-cyan-300/40 hover:bg-white/[.1]"><div className="mb-6 flex items-center justify-between"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-300/10 text-cyan-300 transition group-hover:bg-cyan-300 group-hover:text-[#071329]"><Icon size={26}/></div><span className="text-sm font-bold text-white/30">0{i + 1}</span></div><h3 className="text-lg font-extrabold">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-300">{text}</p></article>)}</div>
        </div>
      </section>

      <section className="bg-[#0b1b35] py-20 text-white lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div><span className="text-xs font-extrabold uppercase tracking-[.2em] text-cyan-300">Frequently asked questions</span><h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">Have questions about working with us?</h2><p className="mt-5 max-w-lg leading-7 text-slate-300">Here are a few useful answers about our services and how we work with organisations.</p>
            <div className="mt-9 space-y-3">{faqs.map((faq, i) => <div key={faq.q} className="overflow-hidden rounded-xl border border-white/10 bg-white/[.04]"><button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 p-5 text-left text-sm font-bold sm:text-base"><span>{faq.q}</span><ChevronDown size={19} className={`shrink-0 text-cyan-300 transition-transform ${openFaq === i ? 'rotate-180' : ''}`}/></button>{openFaq === i && <p className="px-5 pb-5 text-sm leading-7 text-slate-300">{faq.a}</p>}</div>)}</div>
          </div>
          <div className="relative min-h-[420px] overflow-hidden rounded-3xl"><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85" alt="People working together" className="absolute inset-0 h-full w-full object-cover"/><div className="absolute inset-0 bg-gradient-to-t from-[#071329] via-[#071329]/25 to-transparent"/><div className="absolute bottom-0 p-8 sm:p-10"><span className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">People and purpose</span><h3 className="mt-3 max-w-md text-2xl font-extrabold sm:text-3xl">Good technology starts with understanding people.</h3><p className="mt-3 max-w-md text-sm leading-7 text-slate-200">We work to make digital tools clear, useful and accessible to the people who depend on them.</p></div></div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-slate-100 p-5 sm:p-8"><img src="https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1100&q=85" alt="Digital strategy and collaboration" className="h-[390px] w-full rounded-2xl object-cover"/><div className="absolute bottom-9 left-9 rounded-2xl bg-white p-5 shadow-xl"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Target size={25}/></div><p className="mt-3 text-sm font-extrabold text-slate-900">Purpose-led technology</p></div></div>
          <div><span className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">Our expertise</span><h2 className="mt-4 text-3xl font-extrabold leading-tight text-slate-950 sm:text-4xl">Our purpose is to make work simpler through technology.</h2><p className="mt-5 leading-8 text-slate-600">We bring together software engineering, sector knowledge and practical implementation to create solutions that fit the way organisations operate.</p><div className="mt-8 space-y-6">{expertise.map(({icon: Icon,title,text}) => <div key={title} className="flex gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Icon size={23}/></div><div><h3 className="font-extrabold text-slate-900">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p></div></div>)}</div></div>
        </div>
      </section>

      <section className="bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center"><span className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">What matters to us</span><h2 className="mt-4 text-3xl font-extrabold text-slate-950 sm:text-4xl">The principles behind our work</h2><p className="mt-4 leading-7 text-slate-500">We measure our work by the usefulness, clarity and responsibility of the solutions we deliver.</p></div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[
            {icon:Lightbulb,title:'Innovation',text:'We explore better ways to solve meaningful problems.'},
            {icon:ShieldCheck,title:'Trust',text:'We value responsibility, transparency and dependable systems.'},
            {icon:Users,title:'People first',text:'We design with the needs of users and communities in mind.'},
            {icon:Workflow,title:'Practical impact',text:'We focus on outcomes that improve everyday work.'},
          ].map(({icon: Icon,title,text}) => <article key={title} className="group rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-2 hover:shadow-xl"><div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 transition group-hover:bg-primary-600 group-hover:text-white"><Icon size={26}/></div><h3 className="text-lg font-extrabold text-slate-900">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-500">{text}</p></article>)}</div>
        </div>
      </section>

      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center"><span className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">How we work</span><h2 className="mt-4 text-3xl font-extrabold text-slate-950 sm:text-4xl">From the first idea to lasting value</h2><p className="mt-4 leading-7 text-slate-500">A clear, collaborative process keeps each project focused on the people who will use it.</p></div>
          <div className="relative grid gap-6 md:grid-cols-2 lg:grid-cols-4">{approach.map((item, i) => <article key={item.n} className="relative rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><span className="text-4xl font-black text-primary-100">{item.n}</span><div className="my-5 h-1 w-12 rounded-full bg-primary-500"/><h3 className="text-lg font-extrabold text-slate-900">{item.title}</h3><p className="mt-3 text-sm leading-7 text-slate-500">{item.text}</p>{i < approach.length - 1 && <ArrowRight className="absolute -right-4 top-10 z-10 hidden text-primary-400 lg:block" size={22}/>}</article>)}</div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-[2rem] bg-gradient-to-r from-primary-700 via-primary-600 to-[#0c4777] p-8 text-white shadow-2xl sm:p-12 lg:flex-row lg:items-center lg:p-16">
          <div className="max-w-2xl"><span className="text-xs font-bold uppercase tracking-[.2em] text-white/70">We are here</span><h2 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Tell us about your organisation. Let’s find the right solution.</h2><p className="mt-4 leading-7 text-white/80">Share the challenge you want to solve and our team will help you explore the next step.</p></div>
          <Link to="/contact" className="inline-flex shrink-0 items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-extrabold text-primary-700 shadow-lg transition hover:-translate-y-1 hover:bg-slate-100">Contact us <ArrowRight size={17}/></Link>
        </div>
      </section>
    </main>
  )
}
