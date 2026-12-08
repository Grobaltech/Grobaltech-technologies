import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, EffectFade, EffectCube, EffectCoverflow, EffectFlip, EffectCreative, Navigation, Pagination } from 'swiper/modules'
import { ArrowRight, CalendarCheck, CheckCircle2, ChevronDown, ChevronRight, Clock3, LogIn, Mail, MapPin, Menu, Phone, Quote, Sparkles, X } from 'lucide-react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping, faBookOpen, faHeadset, faArrowUp, faGlobe } from '@fortawesome/free-solid-svg-icons'
import { faFacebookF, faInstagram, faXTwitter, faYoutube } from '@fortawesome/free-brands-svg-icons'
import { supabase } from '../../../lib/supabase'
import { WebsiteMotionRoot, OwlCarousel } from '../../../components/website/WebsiteEffects'
import PublicSchoolAIChat from '../ai/public-website-assistant/PublicSchoolAIChat'
import type { WebsiteItem, WebsiteSection } from '../../../components/website/WebsiteStudio'
import 'swiper/css'
import 'swiper/css/effect-fade'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

type School={id:string;name:string;slug:string;country:string;district:string|null;address:string|null;contact_phone:string|null;contact_email:string|null}
type Brand={logo_url:string|null;primary_color:string;secondary_color:string;accent_color:string;font_family:string;corner_style:string}
type Page={id:string;title?:string;published_title:string|null;slug?:string;published_slug:string|null;page_content?:{sections?:WebsiteSection[]}|null;published_content:{sections?:WebsiteSection[]}|null;sort_order:number}
type WebsiteSettings={theme_id:string;theme_settings:Record<string,unknown>}
const emptyBrand:Brand={logo_url:null,primary_color:'#E91E63',secondary_color:'#4B176E',accent_color:'#FFD600',font_family:'Nunito',corner_style:'rounded'}
function ActionLink({href,children,primaryColor,className=''}:{href:string;children:ReactNode;primaryColor:string;className?:string}){
 return <a href={href||'#contact'} className={'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 '+className} style={{background:primaryColor}}>{children}<ArrowRight size={16}/></a>
}
function SectionHeading({section,brand,dark=false}:{section:WebsiteSection;brand:Brand;dark?:boolean}){
 return <div className="mx-auto mb-9 max-w-3xl text-center"><p className="text-xs font-black uppercase tracking-[.22em]" style={{color:dark?brand.accent_color:brand.primary_color}}>{section.eyebrow}</p><h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl" style={{color:dark?'#fff':brand.secondary_color}}>{section.title}</h2><p className="mx-auto mt-4 max-w-2xl text-sm leading-7" style={{color:dark?'#ffffffbd':'#64748b'}}>{section.body}</p></div>
}
function GenericCards({items,brand,kind}:{items:WebsiteItem[];brand:Brand;kind:string}){
 return <div className={"grid gap-5 "+(items.length===1?"grid-cols-1":"sm:grid-cols-2 lg:grid-cols-3")}>{items.map((item,index)=><article key={item.id} className="group overflow-hidden rounded-[26px] border border-slate-100 bg-white shadow-[0_12px_40px_rgba(32,51,75,.07)] transition duration-300 hover:-translate-y-1.5 hover:shadow-xl">
  {item.imageUrl&&<div className="h-52 overflow-hidden bg-slate-100"><img src={item.imageUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"/></div>}
  <div className="p-6"><div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl text-xl" style={{background:brand.accent_color+'44',color:brand.secondary_color}}>{kind==='features'?['✦','♥','☀','✓'][index%4]:kind==='classes'?'🌈':kind==='teachers'?'✿':kind==='events'?'📅':'✧'}</div>
   {item.subtitle&&<p className="text-xs font-extrabold uppercase tracking-wider" style={{color:brand.primary_color}}>{item.subtitle}</p>}
   <h3 className="mt-2 text-xl font-black" style={{color:brand.secondary_color}}>{item.title}</h3>
   {item.body&&<p className="mt-3 text-sm leading-6 text-slate-500">{item.body}</p>}
   {item.meta&&<p className="mt-4 flex items-center gap-2 text-xs font-bold text-slate-500"><Clock3 size={14} style={{color:brand.primary_color}}/>{item.meta}</p>}
   {item.price&&<p className="mt-3 text-sm font-black" style={{color:brand.primary_color}}>{item.price}</p>}
   {item.buttonText&&<a href={item.buttonUrl||'#contact'} className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold" style={{color:brand.primary_color}}>{item.buttonText}<ArrowRight size={14}/></a>}
  </div>
 </article>)}</div>
}
function GalleryGrid({items}:{items:WebsiteItem[]}){
 return <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[230px] sm:grid-cols-3 lg:grid-cols-4">{items.map((item,index)=><figure key={item.id} className={'group relative overflow-hidden rounded-3xl bg-slate-200 '+(index===0?'col-span-2 row-span-2':'')}><img src={item.imageUrl||'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=900&q=80'} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110"/><figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent px-4 pb-4 pt-12 text-sm font-extrabold text-white">{item.title}</figcaption></figure>)}</div>
}
function SectionContent({section,brand,school}:{section:WebsiteSection;brand:Brand;school:School}){
 const items=section.items||[]
 const primary=section.background==='primary'
 const dark=section.background==='dark'||primary
 const soft=section.background==='soft'
 const accent=section.background==='accent'
 const background=primary?brand.primary_color:section.background==='dark'?brand.secondary_color:accent?brand.accent_color:soft?'#FFF7ED':'#FFFFFF'
 const textColor=dark?'#fff':brand.secondary_color
 const anchor=section.type==='classes'?'programmes':section.type==='teachers'?'teachers':section.type==='contact'?'contact':section.type
 const shell='relative overflow-hidden px-5 py-16 sm:px-8 sm:py-20'
 const cards=['classes','teachers','testimonials','features','events','blog'].includes(section.type)
 const useCarousel=section.layout==='carousel'||['classes','teachers','testimonials'].includes(section.type)
 return <section id={anchor} className={shell} style={{background,fontFamily:brand.font_family}}>
  {section.imageUrl&&<div className="pointer-events-none absolute inset-0 opacity-[.09]"><img src={section.imageUrl} alt="" className="h-full w-full object-cover"/></div>}
  <div className="relative mx-auto max-w-7xl">
   {section.type==='counters'?<><SectionHeading section={section} brand={brand} dark={dark}/><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{items.map((item,index)=><div key={item.id} className="rounded-3xl p-6 text-center" style={{background:dark?'#ffffff12':'#fff',boxShadow:dark?'none':'0 10px 30px #20334b0c'}}><div className="text-3xl font-black sm:text-4xl" style={{color:dark?brand.accent_color:brand.primary_color}}>{item.subtitle||['01','02','03','04'][index%4]}</div><h3 className="mt-2 font-extrabold" style={{color:textColor}}>{item.title}</h3><p className="mt-1 text-xs" style={{color:dark?'#ffffff99':'#94a3b8'}}>{item.meta||item.body}</p></div>)}</div></>
   :section.type==='faq'?<><SectionHeading section={section} brand={brand} dark={dark}/><div className="mx-auto max-w-3xl space-y-3">{items.map(item=><details key={item.id} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-extrabold" style={{color:brand.secondary_color}}>{item.title}<ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" style={{color:brand.primary_color}}/></summary><p className="mt-3 text-sm leading-7 text-slate-500">{item.body}</p></details>)}</div></>
   :section.type==='gallery'?<><SectionHeading section={section} brand={brand} dark={dark}/><GalleryGrid items={items}/></>
   :section.type==='testimonials'?<><SectionHeading section={section} brand={brand} dark={dark}/>{useCarousel?<OwlCarousel options={{loop:items.length>2,margin:18,nav:true,dots:true,autoplay:false,responsive:{0:{items:1},700:{items:2},1100:{items:3}}}}>{items.map(item=><article key={item.id} className="h-full rounded-3xl bg-white p-7 shadow-sm"><Quote size={26} style={{color:brand.accent_color}}/><p className="mt-4 text-sm leading-7 text-slate-600">“{item.body}”</p><div className="mt-6 border-t border-slate-100 pt-4"><strong className="block text-sm" style={{color:brand.secondary_color}}>{item.title}</strong><span className="text-xs text-slate-400">{item.subtitle}</span></div></article>)}</OwlCarousel>:<GenericCards items={items} brand={brand} kind={section.type}/>}</>
   :section.type==='about'?<div className="grid items-center gap-10 lg:grid-cols-2"><div>{section.imageUrl&&<img src={section.imageUrl} alt={section.title} loading="lazy" className="max-h-[480px] w-full rounded-[34px] object-cover shadow-xl"/>}</div><div><p className="text-xs font-black uppercase tracking-[.22em]" style={{color:brand.primary_color}}>{section.eyebrow}</p><h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl" style={{color:brand.secondary_color}}>{section.title}</h2><p className="mt-5 text-sm leading-8 text-slate-600">{section.body}</p>{items.length>0&&<ul className="mt-5 space-y-3">{items.map(item=><li key={item.id} className="flex gap-3 text-sm font-bold text-slate-700"><CheckCircle2 size={18} style={{color:brand.primary_color}}/>{item.title}</li>)}</ul>}{section.buttonText&&<div className="mt-7"><ActionLink href={section.buttonUrl||'#contact'} primaryColor={brand.primary_color}>{section.buttonText}</ActionLink></div>}</div></div>
   :section.type==='contact'?<><SectionHeading section={section} brand={brand} dark={dark}/><div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-3"><a href={school.contact_phone?'tel:'+school.contact_phone:'#'} className="rounded-3xl bg-white p-6 text-center shadow-sm"><Phone className="mx-auto" style={{color:brand.primary_color}}/><strong className="mt-3 block text-sm" style={{color:brand.secondary_color}}>Call our school</strong><span className="mt-1 block text-xs text-slate-500">{school.contact_phone||'Phone number coming soon'}</span></a><a href={school.contact_email?'mailto:'+school.contact_email:'#'} className="rounded-3xl bg-white p-6 text-center shadow-sm"><Mail className="mx-auto" style={{color:brand.primary_color}}/><strong className="mt-3 block text-sm" style={{color:brand.secondary_color}}>Email us</strong><span className="mt-1 block text-xs text-slate-500">{school.contact_email||'Email address coming soon'}</span></a><div className="rounded-3xl bg-white p-6 text-center shadow-sm"><MapPin className="mx-auto" style={{color:brand.primary_color}}/><strong className="mt-3 block text-sm" style={{color:brand.secondary_color}}>Visit us</strong><span className="mt-1 block text-xs text-slate-500">{school.address||[school.district,school.country].filter(Boolean).join(', ')||'Address coming soon'}</span></div></div>{section.buttonText&&<div className="mt-7 text-center"><ActionLink href={section.buttonUrl||('mailto:'+school.contact_email)} primaryColor={brand.primary_color}>{section.buttonText}</ActionLink></div>}</>
   :section.type==='admissions'?<div className="grid items-center gap-8 rounded-[34px] p-8 sm:p-12 lg:grid-cols-[1fr_auto]" style={{background:dark?brand.secondary_color:brand.primary_color,color:'#fff'}}><div><p className="text-xs font-black uppercase tracking-[.22em] text-white/70">{section.eyebrow}</p><h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight sm:text-4xl">{section.title}</h2><p className="mt-4 max-w-2xl text-sm leading-7 text-white/80">{section.body}</p></div>{section.buttonText&&<ActionLink href={section.buttonUrl||'#contact'} primaryColor={brand.accent_color} className="!text-slate-900">{section.buttonText}</ActionLink>}</div>
   :<><SectionHeading section={section} brand={brand} dark={dark}/>{cards&&items.length>0?(useCarousel?<OwlCarousel options={{loop:items.length>3,margin:18,nav:true,dots:true,autoplay:false,smartSpeed:650,responsive:{0:{items:1},640:{items:2},1024:{items:3}}}}>{items.map(item=><div key={item.id} className="h-full"><GenericCards items={[item]} brand={brand} kind={section.type}/></div>)}</OwlCarousel>:<GenericCards items={items} brand={brand} kind={section.type}/>):<div className="mx-auto max-w-3xl rounded-3xl bg-white/80 p-8 text-center text-sm leading-7 text-slate-500">{section.body}</div>}{section.buttonText&&<div className="mt-9 text-center"><ActionLink href={section.buttonUrl||'#contact'} primaryColor={brand.primary_color}>{section.buttonText}</ActionLink></div>}</>}
  </div>
 </section>
}
export default function SchoolWebsite({slugOverride}:{slugOverride?:string}={}){
 const {slug:routeSlug=''}=useParams()
 const slug=slugOverride||routeSlug
 const previewMode=new URLSearchParams(window.location.search).get('preview')==='1'
 const [school,setSchool]=useState<School|null>(null)
 const [brand,setBrand]=useState<Brand>(emptyBrand)
 const [pages,setPages]=useState<Page[]>([])
 const [websiteSettings,setWebsiteSettings]=useState<WebsiteSettings>({theme_id:'nursery-playful',theme_settings:{}})
 const [loading,setLoading]=useState(true)
 const [mobileOpen,setMobileOpen]=useState(false)
 const location=useLocation()
 const pathParts=location.pathname.split('/').filter(Boolean)
 const shortSlugRoute=!slugOverride&&pathParts.length>0&&!['school','schools'].includes(pathParts[0])
 const routePageSlug=slugOverride?(pathParts[0]||'home'):shortSlugRoute?(pathParts[1]||'home'):(pathParts[2]||'home')
 const activeSlug=routePageSlug
 useEffect(()=>{let alive=true;async function load(){
  setLoading(true)
  if(previewMode){
   const {data:auth}=await supabase.auth.getUser()
   if(!auth.user){if(alive){setSchool(null);setLoading(false)}return}
  }
  const found=await supabase.from('schools').select('id,name,slug,country,district,address,contact_phone,contact_email').eq('slug',slug).in('status',['active','pending_setup']).is('deleted_at',null).maybeSingle()
  if(!alive)return
  if(found.error||!found.data){setSchool(null);setLoading(false);return}
  setSchool(found.data as School)
  const [branding,websiteSettingsResult,websitePages]=await Promise.all([
   supabase.from('school_branding').select('logo_url,primary_color,secondary_color,accent_color,font_family,corner_style').eq('school_id',found.data.id).maybeSingle(),
   supabase.from('school_website_settings').select('theme_id,theme_settings').eq('school_id',found.data.id).maybeSingle(),
   (previewMode
    ? supabase.from('school_website_pages').select('id,title,slug,status,page_content,published_title,published_slug,published_content,sort_order').eq('school_id',found.data.id).order('sort_order')
    : supabase.from('school_website_pages').select('id,published_title,published_slug,published_content,sort_order').eq('school_id',found.data.id).eq('status','published').order('sort_order'))
  ])
  if(!alive)return
  if(branding.data)setBrand(branding.data as Brand)
  if(websiteSettingsResult.data)setWebsiteSettings(websiteSettingsResult.data as WebsiteSettings)
  if(websitePages.data){
   const rows=websitePages.data as Page[]
   setPages(previewMode?rows.map(page=>({...page,published_title:page.title||page.published_title,published_slug:page.slug||page.published_slug,published_content:page.page_content||page.published_content})):rows)
  }
  setLoading(false)
 }void load();return()=>{alive=false}},[slug,previewMode])
 const current=useMemo(()=>pages.find(page=>(page.published_slug||page.slug)===activeSlug)||pages.find(page=>(page.published_slug||page.slug)==='home')||pages[0],[pages,activeSlug])
 const sections=(current?.published_content?.sections||[]).filter(section=>section.visible)
 const hero=sections.find(section=>section.type==='hero')
 const topbar=sections.find(section=>section.type==='topbar')
 const headerSection=sections.find(section=>section.type==='header')
 const footer=sections.find(section=>section.type==='footer')
 const bodySections=sections.filter(section=>!['hero','header','topbar','footer'].includes(section.type))
 const navPages=pages.filter(page=>(page.published_slug||page.slug)!=='home')
 const pagePath=(pageSlug:string)=>slugOverride?'/'+pageSlug:shortSlugRoute?'/'+school?.slug+'/'+pageSlug:(location.pathname.startsWith('/schools/')?'/schools/'+school?.slug+'/'+pageSlug:'/school/'+school?.slug+'/'+pageSlug)
 const homePath=slugOverride?'/':shortSlugRoute?'/'+school?.slug:(location.pathname.startsWith('/schools/')?'/schools/'+school?.slug:'/school/'+school?.slug)
 const loginPath=slugOverride?'/login':'/'+(school?.slug||slug)+'/login'
 const currentTitle=current?.published_title||current?.title||school?.name||'School'
 if(loading)return <main className="grid min-h-screen place-items-center bg-orange-50 text-slate-500"><div className="text-center"><div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-orange-500"/><p className="text-sm font-bold">Preparing a little world of discovery…</p></div></main>
 if(!school)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-extrabold">School website unavailable</h1><p className="mt-2 text-sm text-slate-500">This school website is not published or is currently unavailable.</p><Link to="/" className="mt-5 inline-block font-bold text-blue-600">Visit Grobaltech Technologies</Link></div></main>
 const heroSlides:WebsiteItem[]=hero?.items?.length?hero.items:hero?[{id:hero.id,title:hero.title,subtitle:hero.eyebrow,body:hero.body,imageUrl:hero.imageUrl,meta:'',price:'',buttonText:hero.buttonText,buttonUrl:hero.buttonUrl}]:[]
 const schoolStyle={'--school-primary':brand.primary_color,'--school-secondary':brand.secondary_color,'--school-accent':brand.accent_color,fontFamily:brand.font_family} as CSSProperties
 const headerButton=headerSection?.buttonText||'Apply today'
 const headerIdentity=(websiteSettings.theme_settings.header_identity||{}) as {mode?:'full'|'custom'|'logo';displayName?:string;tagline?:string;fontSize?:number;maxWidth?:number}
 const displayedSchoolName=headerIdentity.mode==='logo'?'':headerIdentity.mode==='custom'?(headerIdentity.displayName?.trim()||school.name):school.name
 const schoolTagline=headerIdentity.tagline||'Learning • Growing • Thriving'
 const nameStyle={fontSize:headerIdentity.fontSize||19,maxWidth:headerIdentity.maxWidth||190,color:brand.secondary_color} as CSSProperties
 return <div data-school-theme={websiteSettings.theme_id} className="min-h-screen overflow-hidden bg-white text-slate-900" style={schoolStyle}>
  {previewMode&&<div className="sticky top-0 z-[60] flex flex-wrap items-center justify-between gap-3 bg-slate-950 px-4 py-2.5 text-xs text-white shadow-lg sm:px-6"><span><strong className="mr-2 rounded-full bg-amber-300 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-slate-950">Private preview</strong>Showing the latest saved website content. Only authorised school users can view this preview.</span><Link to={`/schools/dashboard?schoolId=${school.id}`} className="font-extrabold text-amber-300 hover:text-white">Back to website editor →</Link></div>}
  {topbar&&<div className="px-5 py-2.5 text-xs font-bold text-white sm:px-8" style={{background:brand.secondary_color}}><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2"><span>{topbar.title}</span><div className="flex flex-wrap gap-4"><span>{school.contact_phone}</span><span>{school.contact_email}</span><span>{topbar.body}</span></div></div></div>}
  <header className="sticky top-0 z-40 border-b border-orange-100/70 bg-white/95 shadow-[0_8px_28px_rgba(32,51,75,.06)] backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
   <Link to={homePath} className="flex min-w-0 items-center gap-3">{brand.logo_url?<img src={brand.logo_url} alt={school.name+' logo'} className="h-12 w-12 shrink-0 rounded-2xl object-contain"/>:<span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg font-black text-white" style={{background:brand.primary_color}}>{school.name.slice(0,1)}</span>}{headerIdentity.mode!=='logo'&&<span className="min-w-0"><strong className="block truncate font-black leading-tight" style={nameStyle}>{displayedSchoolName}</strong>{schoolTagline&&<small className="mt-0.5 block truncate text-[10px] font-black uppercase tracking-wider text-slate-400" style={{maxWidth:headerIdentity.maxWidth||190}}>{schoolTagline}</small>}</span>}</Link>
   <nav className="hidden items-center gap-6 lg:flex"><Link to={homePath} aria-current={activeSlug==='home'?'page':undefined} className={'text-sm font-extrabold transition '+(activeSlug==='home'?'':'text-slate-600 hover:text-slate-900')} style={activeSlug==='home'?{color:brand.primary_color}:undefined}>Home</Link>{navPages.map(page=>{const pageSlug=page.published_slug||page.slug||'';return <Link key={page.id} to={pagePath(pageSlug)} aria-current={activeSlug===pageSlug?'page':undefined} className={'text-sm font-bold transition '+(activeSlug===pageSlug?'':'text-slate-600 hover:text-slate-900')} style={activeSlug===pageSlug?{color:brand.primary_color}:undefined}>{page.published_title||page.title||'Page'}</Link>})}</nav>
   <div className="flex shrink-0 items-center gap-2"><Link to={loginPath} aria-label="Parent, student and staff portal login" title="Portal login" className="inline-flex h-11 items-center justify-center gap-2 rounded-full border px-3 text-xs font-extrabold transition hover:-translate-y-0.5 sm:px-4" style={{borderColor:brand.primary_color,color:brand.secondary_color}}><LogIn size={17}/><span className="hidden sm:inline">Portal login</span></Link><a href={headerSection?.buttonUrl||'#contact'} className="hidden rounded-full px-5 py-3 text-xs font-black text-white shadow-sm transition hover:-translate-y-0.5 lg:block" style={{background:brand.primary_color}}>{headerButton}</a></div><button onClick={()=>setMobileOpen(true)} className="grid h-11 w-11 place-items-center rounded-full text-white shadow-md transition hover:scale-105 lg:hidden" style={{background:brand.primary_color}} aria-label="Open navigation"><Menu size={22}/></button>
  </div></header>
  {mobileOpen&&<div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="School navigation">
   <button className="absolute inset-0 h-full w-full bg-slate-950/65 backdrop-blur-[2px]" onClick={()=>setMobileOpen(false)} aria-label="Close navigation overlay"/>
   <aside className="animate-panel-in absolute inset-y-0 left-0 flex w-[min(88vw,470px)] flex-col overflow-y-auto border-r-[5px] bg-white shadow-2xl" style={{borderColor:brand.primary_color}}>
    <div className="flex min-h-[190px] items-start justify-between gap-4 px-7 pb-8 pt-8">
     <Link to={homePath} onClick={()=>setMobileOpen(false)} className="flex min-w-0 items-center gap-4">{brand.logo_url?<img src={brand.logo_url} alt={school.name+' logo'} className="h-[76px] w-[76px] shrink-0 object-contain"/>:<span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-2xl text-3xl font-black text-white" style={{background:brand.primary_color}}>{school.name.slice(0,1)}</span>}{headerIdentity.mode!=='logo'&&<span className="min-w-0 flex-1 pt-2"><strong className="block break-words font-black leading-tight" style={{...nameStyle,fontSize:Math.min(headerIdentity.fontSize||19,25),maxWidth:'100%'}}>{displayedSchoolName}</strong>{schoolTagline&&<small className="mt-1 block break-words text-xs font-medium text-slate-500">{schoolTagline}</small>}</span>}</Link>
     <button onClick={()=>setMobileOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-md" style={{background:brand.primary_color}} aria-label="Close navigation"><X size={24}/></button>
    </div>
    <nav className="px-7 pb-10">
     <Link to={homePath} onClick={()=>setMobileOpen(false)} className="flex items-center gap-3 border-b border-slate-100 py-5 text-[18px] font-extrabold text-slate-950"><ChevronRight size={19} style={{color:brand.secondary_color}}/>Home</Link>
     {navPages.map(page=>{const pageSlug=page.published_slug||page.slug||'';return <Link key={page.id} to={pagePath(pageSlug)} onClick={()=>setMobileOpen(false)} className="flex items-center gap-3 border-b border-slate-100 py-5 text-[17px] font-bold text-slate-700"><ChevronRight size={18} style={{color:brand.secondary_color}}/>{page.published_title||page.title||'Page'}</Link>})}
     <Link to={loginPath} onClick={()=>setMobileOpen(false)} className="flex items-center gap-3 border-b border-slate-100 py-5 text-[17px] font-extrabold" style={{color:brand.primary_color}}><LogIn size={19}/>Parent, student & staff login</Link>
     <a href={headerSection?.buttonUrl||'#contact'} onClick={()=>setMobileOpen(false)} className="mt-7 flex items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-black text-white" style={{background:brand.primary_color}}>{headerButton}<ArrowRight size={17}/></a>
    </nav>
   </aside>
  </div>}
  {activeSlug!=='home'&&<div className="border-b border-orange-100 bg-orange-50/70 px-5 py-3 sm:px-8"><nav aria-label="Breadcrumb" className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 text-xs font-bold text-slate-500"><Link to={homePath} className="transition hover:text-slate-900" style={{color:brand.primary_color}}>Home</Link><span aria-hidden="true">/</span><span aria-current="page" className="text-slate-700">{currentTitle}</span></nav></div>}
  <WebsiteMotionRoot>
   {hero&&<Swiper modules={[Autoplay,EffectFade,EffectCube,EffectCoverflow,EffectFlip,EffectCreative,Navigation,Pagination]} effect={(hero.slider?.effect||"fade") as "slide"|"fade"|"cube"|"coverflow"|"flip"|"creative"} speed={hero.slider?.speed??800} loop={heroSlides.length>1} autoplay={heroSlides.length>1&&hero.slider?.autoplay!==false?{delay:hero.slider?.delay??5800,disableOnInteraction:false}:false} navigation={hero.slider?.navigation??true} pagination={hero.slider?.pagination===false?false:{clickable:true}} className="school-hero-swiper">
    {heroSlides.map((slide,index)=><SwiperSlide key={slide.id||index}><section className="relative flex min-h-[570px] items-center overflow-hidden bg-slate-100 sm:min-h-[690px]">
     {slide.imageUrl&&<img src={slide.imageUrl} alt="" fetchPriority={index===0?'high':'auto'} className={"hero-slide-image absolute inset-0 h-full w-full object-cover "+(slide.imageEffect!=="none"?"hero-image-"+(slide.imageEffect||"zoom"):"hero-image-static")}/>}
     <div className="absolute inset-0 bg-gradient-to-r from-slate-950/35 via-slate-950/10 to-transparent"/>
     <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border-[48px]" style={{borderColor:brand.accent_color+'88'}}/>
     <div className="relative mx-auto w-full max-w-7xl px-6 py-24 sm:px-10"><div data-text-animation={slide.textAnimation||"fadeInUp"} className="hero-slide-panel relative max-w-2xl rounded-[42px] px-7 py-9 text-white shadow-[0_24px_70px_rgba(30,10,55,.28)] sm:px-12 sm:py-12" style={{background:brand.secondary_color,borderBottomRightRadius:"76px",animationDelay:(slide.animationDelay??250)+"ms"}}>
      <span className="hero-slide-caption inline-flex items-center gap-2 rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-[.2em]" style={{background:brand.primary_color}}><Sparkles size={13} style={{color:brand.accent_color}}/>{slide.subtitle||hero.eyebrow}</span>
      <h1 className="hero-slide-caption mt-6 text-4xl font-black leading-[1.08] sm:text-5xl lg:text-6xl">{slide.title}</h1>
      <p className="hero-slide-caption mt-5 max-w-xl text-sm leading-7 text-white/80 sm:text-base">{slide.body||hero.body}</p>
      {slide.buttonText&&<div className="hero-slide-caption mt-8"><ActionLink href={slide.buttonUrl||'#contact'} primaryColor={brand.primary_color}>{slide.buttonText}</ActionLink></div>}
      <span className="pointer-events-none absolute -bottom-5 -right-5 h-16 w-16 rounded-full border-[9px]" style={{borderColor:brand.accent_color}}/>
     </div></div>
    </section></SwiperSlide>)}
   </Swiper>}
   {!hero&&activeSlug==='home'&&<section className="bg-orange-50 px-6 py-24"><div className="mx-auto max-w-7xl"><p className="text-xs font-black uppercase tracking-widest" style={{color:brand.primary_color}}>{school.name}</p><h1 className="mt-4 text-4xl font-black" style={{color:brand.secondary_color}}>Welcome to {school.name}</h1></div></section>}
   {!hero&&activeSlug!=='home'&&<section className="relative overflow-hidden px-6 py-16 sm:py-20" style={{background:brand.secondary_color}}><div className="mx-auto max-w-7xl"><p className="text-xs font-black uppercase tracking-[.2em]" style={{color:brand.accent_color}}>{school.name}</p><h1 className="mt-3 text-4xl font-black text-white sm:text-5xl">{currentTitle}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-white/75">Explore {currentTitle.toLowerCase()} at {school.name}.</p></div><span className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[36px]" style={{borderColor:brand.primary_color+'66'}}/></section>}
   <main>{bodySections.map((section,index)=><div key={section.id} className="wow animate__fadeInUp" data-wow-delay={Math.min(index*.08,.4)+'s'}><SectionContent section={section} brand={brand} school={school}/></div>)}</main>
  </WebsiteMotionRoot>
  {(()=>{const items=footer?.items?.length?footer.items:[
  {id:'default-gallery-1',title:'School life',subtitle:'',body:'',imageUrl:'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=500&q=80',meta:'gallery',price:'',buttonText:'',buttonUrl:''},
  {id:'default-gallery-2',title:'Learning together',subtitle:'',body:'',imageUrl:'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&w=500&q=80',meta:'gallery',price:'',buttonText:'',buttonUrl:''},
  {id:'default-gallery-3',title:'Our school',subtitle:'',body:'',imageUrl:'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=500&q=80',meta:'gallery',price:'',buttonText:'',buttonUrl:''},
  {id:'default-hours-1',title:'Monday to Friday',subtitle:'8:30am – 02:00pm',body:'',imageUrl:'',meta:'hours',price:'',buttonText:'',buttonUrl:''},
  {id:'default-hours-2',title:'Saturday, Sunday',subtitle:'Closed',body:'',imageUrl:'',meta:'hours',price:'',buttonText:'',buttonUrl:''},
  ...['Facebook','Instagram','Twitter','YouTube'].map(title=>({id:'default-social-'+title,title,subtitle:'',body:'',imageUrl:'',meta:'social',price:'',buttonText:'',buttonUrl:''}))
 ];const galleries=items.filter(item=>item.meta==='gallery'&&item.imageUrl);const hours=items.filter(item=>item.meta==='hours');const services=items.filter(item=>item.meta==='service');const socials=items.filter(item=>item.meta==='social');const address=footer?.eyebrow||school.address||[school.district,school.country].filter(Boolean).join(', ');const serviceLinks=services.length?services:navPages.slice(0,9).map(page=>({id:page.id,title:page.published_title||page.title||'Page',buttonUrl:pagePath(page.published_slug||page.slug||'')}));const socialIcons:Record<string,any>={Facebook:faFacebookF,Instagram:faInstagram,Twitter:faXTwitter,YouTube:faYoutube};return <footer className="text-white" style={{background:brand.secondary_color}}>
   <div className="mx-auto max-w-7xl px-5 pb-16 pt-14 sm:px-8 sm:pt-20">
    <div className="mb-10 flex flex-wrap items-center gap-5">{brand.logo_url?<img src={brand.logo_url} alt={school.name+' logo'} className="h-20 w-20 rounded-xl bg-white object-contain p-1"/>:<span className="grid h-20 w-20 place-items-center rounded-xl text-3xl font-black text-white" style={{background:brand.primary_color}}>{school.name.slice(0,1)}</span>}<div className="min-w-0"><strong className="block text-3xl font-black tracking-tight">{school.name}</strong><span className="mt-1 block text-sm tracking-wide text-white/75">Learning • Growing • Thriving</span></div></div>
    <div className="grid items-center gap-7 sm:grid-cols-[auto_1fr] sm:gap-8"><CalendarCheck size={52} strokeWidth={1.8} style={{color:brand.accent_color}}/><div><h2 className="text-2xl font-black leading-tight sm:text-3xl">{footer?.body||'Enrol your child and give them a wonderful start in life!'}</h2><a href={footer?.buttonUrl||pagePath('admissions')} className="mt-6 inline-flex min-h-14 items-center justify-center rounded-full px-9 text-sm font-black text-white shadow-lg transition hover:-translate-y-1" style={{background:brand.primary_color}}>{footer?.buttonText||'Start Registration'}<ArrowRight size={17} className="ml-2"/></a></div></div>
    <h2 className="mt-14 text-3xl font-black leading-tight sm:text-4xl">{footer?.title||'Giving your child the best start in life'}</h2>
    <div className="mt-5 flex items-start gap-4 text-sm leading-7 text-white/90 sm:text-base"><MapPin size={35} className="mt-1 shrink-0" style={{color:brand.accent_color}}/><span>{address||'Add your school address in the website editor.'}</span></div>
    {galleries.length>0&&<div className="mt-7 grid grid-cols-3 gap-3 sm:max-w-xl sm:gap-4">{galleries.slice(0,3).map(item=><img key={item.id} src={item.imageUrl} alt={item.title||'School life'} loading="lazy" className="aspect-square w-full rounded-[22px] object-cover shadow-lg"/>)}</div>}
    <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16">
     <section><h2 className="text-3xl font-black">Get In Touch</h2><span className="mt-3 block h-1.5 w-9 rounded-full" style={{background:brand.accent_color}}/><div className="mt-8 space-y-4 text-sm leading-7 sm:text-base">{hours.length?hours.map(item=><p key={item.id}>{item.title}: <strong className="font-extrabold">{item.subtitle||item.body}</strong></p>):<><p>Monday to Friday: <strong>8:30am – 02:00pm</strong></p><p>Saturday, Sunday: <strong>Closed</strong></p></>}</div>
      <div className="mt-8 space-y-4 text-sm sm:text-base">{school.contact_email&&<a href={'mailto:'+school.contact_email} className="flex items-center gap-4 break-all hover:text-white"><Mail size={21} className="shrink-0" style={{color:brand.accent_color}}/>{school.contact_email}</a>}{school.contact_phone&&<a href={'tel:'+school.contact_phone} className="flex items-center gap-4 hover:text-white"><Phone size={21} className="shrink-0" style={{color:brand.accent_color}}/>{school.contact_phone}</a>}</div>
     </section>
     <section><h2 className="text-3xl font-black">Useful Services</h2><span className="mt-3 block h-1.5 w-9 rounded-full" style={{background:brand.accent_color}}/><div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5">{serviceLinks.map(item=><a key={item.id} href={item.buttonUrl||'#contact'} className="flex min-w-0 items-start gap-3 text-sm leading-6 text-white/90 transition hover:translate-x-1 hover:text-white sm:text-base"><span className="mt-2 h-2.5 w-2.5 shrink-0 rotate-45 rounded-sm" style={{background:brand.accent_color}}/>{item.title}</a>)}</div></section>
    </div>
   </div>
   <div className="px-5 py-9 text-slate-950 sm:py-11" style={{background:brand.accent_color}}><div className="mx-auto flex max-w-7xl flex-col items-center gap-7 text-center">
    {socials.length>0&&<div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">{socials.map(item=>{const Icon=socialIcons[item.title]||faGlobe;return item.buttonUrl?<a key={item.id} href={item.buttonUrl} target="_blank" rel="noreferrer" aria-label={item.title} className="grid h-16 w-16 place-items-center rounded-full bg-white text-slate-950 shadow-sm transition hover:-translate-y-1" style={{color:brand.secondary_color}}><FontAwesomeIcon icon={Icon} size="lg"/></a>:<span key={item.id} title={'Add '+item.title+' URL in website editor'} className="grid h-16 w-16 place-items-center rounded-full bg-white/70 text-slate-500"><FontAwesomeIcon icon={Icon} size="lg"/></span>})}</div>}
    <p className="max-w-2xl text-sm font-extrabold leading-7 sm:text-base">Copyright © {new Date().getFullYear()} <span className="underline underline-offset-2">{school.name}</span>. All Rights Reserved.<span className="block sm:inline"> Website powered by Grobaltech Technologies.</span></p>
   </div></div>
  </footer>})()}
  <div className="fixed right-0 top-[42%] z-30 flex flex-col overflow-hidden rounded-l-xl bg-white shadow-[0_8px_35px_rgba(15,23,42,.22)]">
   <a href="#admissions" aria-label="Admissions and registration" title="Admissions" className="grid h-14 w-[54px] place-items-center sm:h-16 sm:w-[68px] text-slate-900 transition hover:bg-slate-50" ><FontAwesomeIcon icon={faCartShopping} size="lg"/></a>
   <Link to={pagePath(navPages.find(page=>(page.published_slug||page.slug||'').includes('programme'))?.published_slug||'programmes')} aria-label="Programmes" title="Programmes" className="grid h-16 w-[68px] place-items-center text-slate-900 transition hover:bg-slate-50"><FontAwesomeIcon icon={faBookOpen} size="lg"/></Link>
   <a href={school.contact_phone?'tel:'+school.contact_phone:'#contact'} aria-label="Contact the school" title="Contact" className="grid h-16 w-[68px] place-items-center text-slate-900 transition hover:bg-slate-50"><FontAwesomeIcon icon={faHeadset} size="lg"/></a>
  </div>
  <PublicSchoolAIChat schoolSlug={school.slug} schoolName={school.name} primaryColor={brand.primary_color}/>
  <button onClick={()=>window.scrollTo({top:0,behavior:'smooth'})} aria-label="Back to top" className="fixed bottom-6 right-6 z-30 grid h-14 w-14 place-items-center rounded-full border-[5px] border-white text-white shadow-xl transition hover:-translate-y-1" style={{background:brand.primary_color}}><FontAwesomeIcon icon={faArrowUp} size="lg"/></button>
 </div>
}
