import { useState } from 'react'
import { Mail, Phone, MessageCircle, MapPin, Smartphone, Clock3, ArrowUpRight, Send, MapPinned, Headphones } from 'lucide-react'

export default function Contact() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // TODO: connect this form to the Grobaltech enquiries workflow.
    setSubmitted(true)
  }

  return (
    <main className="bg-white">
      {/* Contact information */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-16 sm:py-20">
        <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-primary-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -right-28 bottom-0 h-80 w-80 rounded-full bg-sky-100/60 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-16 max-w-3xl text-center">
            <span className="inline-flex rounded-full border border-primary-100 bg-primary-50 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[.16em] text-primary-700">Get in touch</span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">Don't Hesitate to Contact Us</h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Have a question, need a technology solution, or want to discuss a project? Our team is ready to hear from you.</p>
          </div>

          <div className="grid gap-7 md:grid-cols-3">
            <article className="tech-glass-card group relative mt-5 rounded-2xl px-6 pb-7 pt-12 text-center sm:px-8">
              <span className="absolute -top-7 left-1/2 grid h-16 w-16 -translate-x-1/2 place-items-center rounded-2xl border border-white/80 bg-slate-100 text-primary-800 shadow-lg shadow-slate-900/5 transition duration-300 group-hover:-translate-y-1 group-hover:bg-primary-600 group-hover:text-white"><MapPin size={29}/></span>
              <h2 className="text-xl font-extrabold text-slate-900">Location</h2>
              <p className="mt-2 text-sm font-bold text-primary-700">Where to find us</p>
              <p className="mt-4 text-sm leading-7 text-slate-600">Kampala, Uganda</p>
              <p className="mt-1 text-xs leading-6 text-slate-500">Serving organisations across Uganda and beyond.</p>
            </article>

            <article className="tech-glass-card group relative mt-5 rounded-2xl px-6 pb-7 pt-12 text-center sm:px-8">
              <span className="absolute -top-7 left-1/2 grid h-16 w-16 -translate-x-1/2 place-items-center rounded-2xl border border-white/80 bg-slate-100 text-primary-800 shadow-lg shadow-slate-900/5 transition duration-300 group-hover:-translate-y-1 group-hover:bg-primary-600 group-hover:text-white"><Smartphone size={29}/></span>
              <h2 className="text-xl font-extrabold text-slate-900">Quick Contact</h2>
              <p className="mt-2 text-sm font-bold text-primary-700">Reach our team directly</p>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p>Call: <a href="tel:+256707836076" className="font-extrabold text-slate-800 hover:text-primary-700">+256 707 836 076</a></p>
                <p>Call: <a href="tel:+256767336205" className="font-extrabold text-slate-800 hover:text-primary-700">+256 767 336 205</a></p>
                <p className="break-all">Email: <a href="mailto:grobaltechtechnologies@gmail.com" className="font-extrabold text-slate-800 hover:text-primary-700">grobaltechtechnologies@gmail.com</a></p>
              </div>
            </article>

            <article className="tech-glass-card group relative mt-5 rounded-2xl px-6 pb-7 pt-12 text-center sm:px-8">
              <span className="absolute -top-7 left-1/2 grid h-16 w-16 -translate-x-1/2 place-items-center rounded-2xl border border-white/80 bg-slate-100 text-primary-800 shadow-lg shadow-slate-900/5 transition duration-300 group-hover:-translate-y-1 group-hover:bg-primary-600 group-hover:text-white"><Clock3 size={29}/></span>
              <h2 className="text-xl font-extrabold text-slate-900">Office Hours</h2>
              <p className="mt-2 text-sm font-bold text-primary-700">We're here to help</p>
              <p className="mt-4 text-sm leading-7 text-slate-600">Contact us by phone, email or WhatsApp to arrange a conversation with our team.</p>
              <a href="https://wa.me/2556707836076" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary-700 hover:text-primary-800">Chat on WhatsApp <ArrowUpRight size={15}/></a>
            </article>
          </div>
          <p className="mt-9 text-center text-sm text-slate-600">Connect with our team to find the right technology solution. <a href="https://wa.me/2556707836076" target="_blank" rel="noopener noreferrer" className="font-extrabold text-slate-900 underline decoration-primary-400 underline-offset-4">Start a WhatsApp chat</a></p>
        </div>
      </section>

      {/* Contact form */}
      <section className="relative overflow-hidden bg-slate-50 py-16 sm:py-20">
        <div className="pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-primary-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="relative flex min-h-[390px] items-center justify-center">
            <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary-200/80" />
            <div className="absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-sky-300/80" />
            <div className="relative grid h-64 w-64 place-items-center rounded-[2.5rem] border border-white/80 bg-gradient-to-br from-white via-primary-50 to-sky-100 shadow-[0_25px_80px_rgba(76,29,149,.13)]">
              <div className="absolute inset-4 rounded-[2rem] border border-white/80" />
              <div className="relative grid h-28 w-28 place-items-center rounded-[2rem] bg-gradient-to-br from-primary-600 to-indigo-800 text-white shadow-xl shadow-primary-700/25"><Headphones size={54} strokeWidth={1.5}/></div>
              <span className="absolute -right-10 top-7 rounded-full border border-primary-200 bg-white/90 px-4 py-3 text-center text-xs font-bold leading-5 text-slate-800 shadow-lg">Say hello!<br/><span className="font-medium text-primary-700">Our team is listening</span></span>
              <span className="absolute -bottom-5 -left-7 rounded-2xl border border-white bg-white/90 p-3 text-primary-700 shadow-lg"><MessageCircle size={25}/></span>
              <span className="absolute -top-5 left-7 rounded-xl border border-white bg-white/90 p-3 text-primary-700 shadow-lg"><Mail size={22}/></span>
            </div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-extrabold uppercase tracking-[.2em] text-slate-400">Let's build something great</div>
          </div>

          <div className="tech-glass-card rounded-3xl p-6 sm:p-9 lg:p-10">
            <span className="inline-flex rounded-full bg-primary-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[.15em] text-primary-700">Get in touch</span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Don't Hesitate to Contact Us</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Tell us a little about what you need. We'll be glad to discuss how Grobaltech can help.</p>

            {submitted ? (
              <div className="mt-7 rounded-2xl border border-primary-200 bg-primary-50 p-6 text-center">
                <h3 className="text-lg font-extrabold text-primary-800">Thank you!</h3>
                <p className="mt-2 text-sm text-primary-700">Your message has been received. We'll get back to you shortly.</p>
                <button onClick={() => setSubmitted(false)} className="mt-5 text-sm font-bold text-primary-700 underline underline-offset-4">Send another message</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-slate-700">Your name<input required name="name" className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/80 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10" placeholder="Your name"/></label>
                  <label className="block text-xs font-bold text-slate-700">Your email<input required type="email" name="email" className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/80 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10" placeholder="you@example.com"/></label>
                </div>
                <label className="block text-xs font-bold text-slate-700">Your phone<input type="tel" name="phone" className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/80 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10" placeholder="+256..."/></label>
                <label className="block text-xs font-bold text-slate-700">Your subject<input required name="subject" className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/80 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10" placeholder="How can we help?"/></label>
                <label className="block text-xs font-bold text-slate-700">Your message <span className="font-normal text-slate-400">(optional)</span><textarea name="message" rows={4} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200/90 bg-white/80 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10" placeholder="Tell us a little about your project..."/></label>
                <button type="submit" className="inline-flex items-center gap-3 rounded-full bg-primary-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-primary-600/20 transition hover:-translate-y-0.5 hover:bg-primary-700">Send Message <Send size={16}/></button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><span className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-700">Find us</span><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">Our Location</h2><p className="mt-2 text-sm text-slate-600">Kampala, Uganda</p></div>
            <a href="https://www.google.com/maps/search/?api=1&query=Kampala%2C%20Uganda" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-primary-700 hover:text-primary-800">Open map in Google Maps <MapPinned size={17}/></a>
          </div>
          <div className="tech-glass-card overflow-hidden rounded-3xl p-2">
            <iframe title="Map showing Kampala, Uganda" src="https://www.google.com/maps?q=Kampala%2C%20Uganda&output=embed" className="h-[340px] w-full rounded-2xl border-0 sm:h-[440px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </div>
      </section>
    </main>
  )
}
