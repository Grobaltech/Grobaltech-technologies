import { ArrowRight, Award, CheckCircle2, Compass, Eye, Lightbulb, ShieldCheck, Target, Users, Workflow } from 'lucide-react'
import { Link } from 'react-router-dom'

const values = [
  { icon: Lightbulb, title: 'Innovation with purpose', text: 'We build technology around real needs, making complex work simpler and opening new possibilities for people and organisations.' },
  { icon: ShieldCheck, title: 'Trust and responsibility', text: 'We value dependable systems, thoughtful security and clear communication throughout every engagement.' },
  { icon: Users, title: 'People first', text: 'We listen, collaborate and design accessible experiences for the people who use our solutions every day.' },
  { icon: Workflow, title: 'Practical impact', text: 'We focus on useful outcomes: better workflows, clearer information and tools that support sustainable growth.' },
]

const capabilities = [
  'Custom web and application development',
  'Business, school and healthcare management platforms',
  'Digital transformation and systems integration',
  'Technology consulting, support and training',
]

export default function AboutPage() {
  return (
    <div className="bg-white text-slate-800">
      <section className="relative isolate overflow-hidden bg-[#071329] text-white">
        <div className="absolute inset-0 -z-10">
          <img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=2000&q=85" alt="" className="h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071329] via-[#0b1b35]/95 to-[#102b50]/70" />
        </div>
        <div className="absolute -right-24 -top-32 -z-0 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-8 -top-16 -z-0 h-64 w-64 rounded-full border border-cyan-300/15" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 lg:px-8 lg:pb-32 lg:pt-28">
          <div className="mb-8 flex items-center gap-2 text-sm font-medium text-slate-300"><Link to="/" className="hover:text-white">Home</Link><span className="text-primary-300">/</span><span className="text-white">About Us</span></div>
          <div className="max-w-3xl">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-xs font-bold uppercase tracking-[.2em] text-cyan-200"><span className="h-2 w-2 rounded-full bg-cyan-300" /> Who we are</span>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-7xl">Technology built around <span className="text-cyan-300">people and progress.</span></h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">Grobaltech Technologies creates practical digital solutions that help businesses, institutions and communities work smarter, connect better and grow with confidence.</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/contact" className="inline-flex items-center gap-3 rounded-full bg-primary-500 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-primary-950/30 transition hover:-translate-y-1 hover:bg-primary-400">Talk to our team <ArrowRight size={17}/></Link>
              <Link to="/features" className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/5 px-7 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10">Explore our platforms <ArrowRight size={17}/></Link>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white/10 to-transparent" />
      </section>

      <section className="relative z-10 mx-auto -mt-8 grid max-w-7xl gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
        {[
          { n: '01', title: 'Understand', text: 'We start by listening to the people and the problem.' },
          { n: '02', title: 'Build', text: 'We shape the right solution with care and purpose.' },
          { n: '03', title: 'Support', text: 'We stay focused on adoption, reliability and growth.' },
        ].map(item => <div key={item.n} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,.09)] sm:p-7"><div className="mb-5 flex items-center justify-between"><span className="text-3xl font-extrabold text-primary-100">{item.n}</span><span className="h-px w-16 bg-gradient-to-r from-primary-300 to-transparent"/></div><h2 className="text-xl font-bold text-slate-900">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{item.text}</p></div>)}
      </section>

      <section className="py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1.02fr_.98fr] lg:px-8">
          <div className="relative">
            <div className="absolute -left-5 -top-5 h-32 w-32 rounded-3xl bg-primary-100"/>
            <div className="relative overflow-hidden rounded-[2rem] shadow-2xl"><img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1100&q=85" alt="A team collaborating around a table" className="h-[430px] w-full object-cover sm:h-[540px]"/></div>
            <div className="absolute -bottom-7 -right-2 max-w-[245px] rounded-2xl border border-white/60 bg-white/95 p-6 shadow-xl backdrop-blur sm:-right-7"><div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Award size={23}/></div><p className="text-lg font-extrabold text-slate-900">Solutions that make a difference</p><p className="mt-2 text-sm leading-6 text-slate-500">Designed for real teams, real operations and real progress.</p></div>
          </div>
          <div>
            <span className="mb-5 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.2em] text-primary-600"><span className="h-px w-8 bg-primary-500"/> About Grobaltech</span>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">We turn technology challenges into <span className="text-primary-600">clear opportunities.</span></h2>
            <p className="mt-7 text-base leading-8 text-slate-600">Grobaltech Technologies is a technology company focused on developing and delivering digital products, software platforms and IT services. We bring business understanding and technology together to help organisations improve the way they operate and serve people.</p>
            <p className="mt-4 text-base leading-8 text-slate-600">Our work spans tailored software, connected management systems and digital experiences. Whether an organisation is taking its first steps online or improving established operations, we aim to make technology useful, approachable and dependable.</p>
            <div className="mt-8 space-y-4">{capabilities.map(item => <div key={item} className="flex items-start gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary-600"/><span className="text-sm font-semibold leading-6 text-slate-700">{item}</span></div>)}</div>
            <Link to="/contact" className="mt-9 inline-flex items-center gap-3 border-b-2 border-primary-500 pb-2 text-sm font-extrabold text-slate-900 transition hover:gap-5">Let’s build something useful <ArrowRight size={17} className="text-primary-600"/></Link>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#071329] py-20 text-white lg:py-24">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10"/><div className="absolute -right-8 -top-8 h-48 w-48 rounded-full border border-cyan-300/15"/>
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
          <div><span className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-cyan-300"><Target size={16}/> Our direction</span><h2 className="text-3xl font-extrabold leading-tight sm:text-4xl">A clear purpose. A practical vision.</h2><p className="mt-5 max-w-md leading-7 text-slate-300">We believe technology should remove friction, create opportunity and make essential services work better.</p></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <article className="rounded-2xl border border-white/10 bg-white/[.06] p-7 backdrop-blur"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-300"><Compass size={24}/></div><h3 className="text-xl font-bold">Our mission</h3><p className="mt-3 text-sm leading-7 text-slate-300">To deliver accessible, reliable and impactful technology solutions that empower organisations and the people they serve.</p></article>
            <article className="rounded-2xl border border-white/10 bg-white/[.06] p-7 backdrop-blur"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-400/10 text-primary-300"><Eye size={24}/></div><h3 className="text-xl font-bold">Our vision</h3><p className="mt-3 text-sm leading-7 text-slate-300">To be a trusted technology partner enabling a more connected, capable and digitally empowered future.</p></article>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center"><span className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">What guides us</span><h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">The values behind every solution</h2><p className="mt-4 leading-7 text-slate-500">The way we work matters just as much as what we build.</p></div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{values.map(({icon: Icon,title,text}) => <article key={title} className="group rounded-2xl border border-slate-200/70 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-primary-200 hover:shadow-xl"><div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 transition group-hover:bg-primary-600 group-hover:text-white"><Icon size={26}/></div><h3 className="text-lg font-extrabold text-slate-900">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-500">{text}</p></article>)}</div>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-[2rem] bg-gradient-to-r from-primary-700 via-primary-600 to-[#0c4777] p-8 text-white shadow-2xl sm:p-12 lg:flex-row lg:items-center lg:p-16">
          <div className="max-w-2xl"><span className="text-xs font-bold uppercase tracking-[.2em] text-white/70">Let’s move forward</span><h2 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Have a challenge we can help solve?</h2><p className="mt-4 leading-7 text-white/80">Tell us what you are working towards. We’ll help you explore the right technology path.</p></div>
          <Link to="/contact" className="inline-flex shrink-0 items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-extrabold text-primary-700 shadow-lg transition hover:-translate-y-1 hover:bg-slate-100">Contact Grobaltech <ArrowRight size={17}/></Link>
        </div>
      </section>
    </div>
  )
}
