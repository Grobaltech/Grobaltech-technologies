import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, EffectFade, Navigation, Pagination } from 'swiper/modules'
import { ArrowRight, MapPin, Menu, Phone, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { WebsiteMotionRoot, OwlCarousel } from '../components/website/WebsiteEffects'
import type { WebsiteSection } from '../components/website/WebsiteStudio'
import 'swiper/css'
import 'swiper/css/effect-fade'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

type School={id:string;name:string;slug:string;country:string;district:string|null;address:string|null;contact_phone:string|null;contact_email:string|null}
type Brand={logo_url:string|null;primary_color:string;secondary_color:string;accent_color:string;font_family:string;corner_style:string}
type Page={id:string;title:string;published_title:string|null;slug:string;published_slug:string|null;published_content:{sections?:WebsiteSection[]}|null;sort_order:number}
type WebsiteSettings={theme_id:string;theme_settings:Record<string,unknown>}
function Content({section,brand}:{section:WebsiteSection;brand:Brand}){
 const dark=['footer','admissions'].includes(section.type);const image=section.imageUrl
 return <section className="relative overflow-hidden px-5 py-16 sm:px-8 sm:py-20" style={{background:dark?brand.secondary_color:'#fff',fontFamily:brand.font_family}}>
  {image&&<div className="absolute inset-0"><img src={image} alt="" className="h-full w-full object-cover"/><div className="absolute inset-0" style={{background:dark?'#10233bd9':'#ffffffdf'}}/></div>}
  <div className="relative mx-auto max-w-7xl"><p className="text-xs font-extrabold uppercase tracking-[.2em]" style={{color:dark?'#f7d66b':brand.primary_color}}>{section.eyebrow}</p><h2 className="mt-3 max-w-3xl text-3xl font-extrabold leading-tight sm:text-4xl" style={{color:dark?'#fff':brand.secondary_color}}>{section.title}</h2><p className="mt-4 max-w-2xl text-sm leading-7" style={{color:dark?'#ffffffbd':'#64748b'}}>{section.body}</p>{section.buttonText&&<a href={section.buttonUrl||'#'} className="mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white" style={{background:brand.primary_color}}>{section.buttonText}<ArrowRight size={16}/></a>}</div>
 </section>
}
export default function SchoolWebsite(){
 const {slug=''}=useParams()
 const [school,setSchool]=useState<School|null>(null)
 const [brand,setBrand]=useState<Brand>({logo_url:null,primary_color:'#3157D5',secondary_color:'#13213C',accent_color:'#F4B740',font_family:'Plus Jakarta Sans',corner_style:'rounded'})
 const [pages,setPages]=useState<Page[]>([])
 const [websiteSettings,setWebsiteSettings]=useState<WebsiteSettings>({theme_id:'nursery-playful',theme_settings:{}})
 const [loading,setLoading]=useState(true)
 const [mobileOpen,setMobileOpen]=useState(false)
 const [activeSlug,setActiveSlug]=useState('home')
 useEffect(()=>{let alive=true;async function load(){
  setLoading(true)
  const found=await supabase.from('schools').select('id,name,slug,country,district,address,contact_phone,contact_email').eq('slug',slug).eq('status','active').is('deleted_at',null).maybeSingle()
  if(!alive)return
  if(found.error||!found.data){setSchool(null);setLoading(false);return}
  setSchool(found.data as School)
  const [branding,websiteSettingsResult,websitePages]=await Promise.all([
   supabase.from('school_branding').select('logo_url,primary_color,secondary_color,accent_color,font_family,corner_style').eq('school_id',found.data.id).maybeSingle(),
   supabase.from('school_website_settings').select('theme_id,theme_settings').eq('school_id',found.data.id).maybeSingle(),
   supabase.from('school_website_pages').select('id,title,published_title,slug,published_slug,published_content,sort_order').eq('school_id',found.data.id).eq('status','published').order('sort_order')
  ])
  if(!alive)return
  if(branding.data)setBrand(branding.data as Brand)
  if(websiteSettingsResult.data)setWebsiteSettings(websiteSettingsResult.data as WebsiteSettings)
  if(websitePages.data)setPages(websitePages.data as Page[])
  setLoading(false)
 }void load();return()=>{alive=false}},[slug])
 const current=useMemo(()=>pages.find(page=>(page.published_slug||page.slug)===activeSlug)||pages.find(page=>(page.published_slug||page.slug)==='home')||pages[0],[pages,activeSlug])
 const sections=(current?.published_content?.sections||[]).filter(section=>section.visible)
 const hero=sections.filter(section=>section.type==='hero')
 const topbar=sections.find(section=>section.type==='topbar')
 const headerSection=sections.find(section=>section.type==='header')
 const footer=sections.find(section=>section.type==='footer')
 const bodySections=sections.filter(section=>!['hero','header','topbar','footer'].includes(section.type))
 const carouselSections=bodySections.filter(section=>['classes','teachers','testimonials'].includes(section.type))
 const ordinary=bodySections.filter(section=>!['classes','teachers','testimonials'].includes(section.type))
 const navPages=pages.filter(page=>(page.published_slug||page.slug)!=='home')
 if(loading)return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-500">Loading school website…</main>
 if(!school)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-extrabold">School website unavailable</h1><p className="mt-2 text-sm text-slate-500">This school website is not published or is currently unavailable.</p><Link to="/" className="mt-5 inline-block font-bold text-blue-600">Visit Grobaltech Technologies</Link></div></main>
 return <div data-school-theme={websiteSettings.theme_id} className="min-h-screen bg-white text-slate-900" style={{'--school-primary':brand.primary_color,'--school-secondary':brand.secondary_color,'--school-accent':brand.accent_color,fontFamily:brand.font_family} as CSSProperties}>
  {topbar&&<div className="px-5 py-2 text-xs font-semibold text-white sm:px-8" style={{background:brand.secondary_color}}><div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2"><span>{topbar.title}</span><span>{topbar.body}</span></div></div>}
  <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
   <Link to={'/school/'+school.slug} onClick={()=>setActiveSlug('home')} className="flex min-w-0 items-center gap-3">{brand.logo_url?<img src={brand.logo_url} alt={school.name+' logo'} className="h-12 w-12 rounded-xl object-contain"/>:<span className="grid h-12 w-12 place-items-center rounded-2xl text-lg font-black text-white" style={{background:brand.primary_color}}>{school.name.slice(0,1)}</span>}<span className="min-w-0"><strong className="block truncate text-base">{school.name}</strong><small className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Official school website</small></span></Link>
   <nav className="hidden items-center gap-6 lg:flex"><button onClick={()=>setActiveSlug('home')} className="text-sm font-semibold">Home</button>{navPages.map(page=><button key={page.id} onClick={()=>setActiveSlug(page.published_slug||page.slug)} className="text-sm font-semibold text-slate-600">{page.published_title||page.title}</button>)}</nav>
   <a href={headerSection?.buttonUrl||"/admissions"} className="hidden rounded-full px-5 py-3 text-xs font-extrabold text-white lg:block" style={{background:brand.primary_color}}>{headerSection?.buttonText||"Apply today"}</a><button onClick={()=>setMobileOpen(value=>!value)} className="rounded-xl border border-slate-200 p-2.5 lg:hidden" aria-label="Toggle navigation">{mobileOpen?<X size={20}/>:<Menu size={20}/>}</button>
  </div>{mobileOpen&&<nav className="grid gap-1 border-t border-slate-100 bg-white p-4 lg:hidden"><button onClick={()=>{setActiveSlug('home');setMobileOpen(false)}} className="rounded-lg p-3 text-left text-sm font-semibold">Home</button>{navPages.map(page=><button key={page.id} onClick={()=>{setActiveSlug(page.published_slug||page.slug);setMobileOpen(false)}} className="rounded-lg p-3 text-left text-sm font-semibold">{page.published_title||page.title}</button>)}</nav>}</header>
  <WebsiteMotionRoot>
   {hero.length>0?<Swiper modules={[Autoplay,EffectFade,Navigation,Pagination]} effect="fade" loop={hero.length>1} autoplay={hero.length>1?{delay:5500,disableOnInteraction:false}:false} navigation pagination={{clickable:true}} className="school-hero-swiper">{hero.map(section=><SwiperSlide key={section.id}><div className="relative min-h-[520px] bg-slate-900 sm:min-h-[650px]">{section.imageUrl&&<img src={section.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55"/>}<div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/40 to-transparent"/><div className="relative mx-auto flex min-h-[520px] max-w-7xl items-center px-6 py-20 sm:min-h-[650px] sm:px-10"><div className="max-w-3xl text-white"><p className="text-xs font-extrabold uppercase tracking-[.25em] text-amber-300">{section.eyebrow}</p><h1 className="mt-5 text-4xl font-black leading-tight sm:text-6xl">{section.title}</h1><p className="mt-5 max-w-2xl text-base leading-8 text-white/80">{section.body}</p>{section.buttonText&&<a href={section.buttonUrl||'#'} className="mt-8 inline-flex items-center gap-2 rounded-full px-7 py-4 text-sm font-extrabold text-white" style={{background:brand.primary_color}}>{section.buttonText}<ArrowRight size={17}/></a>}</div></div></div></SwiperSlide>)}</Swiper>:<section className="bg-slate-900 px-6 py-28 text-white"><div className="mx-auto max-w-7xl"><p className="text-xs font-bold uppercase tracking-widest text-amber-300">{school.name}</p><h1 className="mt-4 text-4xl font-black">Welcome to {school.name}</h1><p className="mt-3 text-white/70">Our school website is being prepared. Please check back soon.</p></div></section>}
   <main>{ordinary.map(section=><div key={section.id} className="wow animate__fadeInUp"><Content section={section} brand={brand}/></div>)}</main>
   {carouselSections.length>0&&<section className="bg-slate-50 px-5 py-12 sm:px-8"><div className="mx-auto max-w-7xl"><OwlCarousel options={{loop:true,margin:18,nav:true,dots:true,responsive:{0:{items:1},640:{items:2},1024:{items:3}}}}>{carouselSections.map(section=><article key={section.id} className="rounded-2xl bg-white p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider" style={{color:brand.primary_color}}>{section.eyebrow}</p><h3 className="mt-2 text-xl font-extrabold">{section.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{section.body}</p></article>)}</OwlCarousel></div></section>}
  </WebsiteMotionRoot>
  {footer?<Content section={footer} brand={brand}/>:<footer className="px-5 py-12 text-white sm:px-8" style={{background:brand.secondary_color}}><div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-6"><div><strong>{school.name}</strong><p className="mt-2 text-sm text-white/60">{school.address||school.district||school.country}</p></div><div className="space-y-2 text-sm text-white/75">{school.contact_phone&&<p className="flex items-center gap-2"><Phone size={14}/>{school.contact_phone}</p>}{school.address&&<p className="flex items-center gap-2"><MapPin size={14}/>{school.address}</p>}{school.contact_email&&<p>{school.contact_email}</p>}</div></div><p className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-5 text-xs text-white/40">© {new Date().getFullYear()} {school.name}. All rights reserved.</p></footer>}
 </div>
}
