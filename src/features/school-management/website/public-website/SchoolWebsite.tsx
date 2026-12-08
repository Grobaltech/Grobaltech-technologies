import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping, faBookOpen, faHeadset, faArrowUp, faGlobe } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../../../lib/supabase'
import { WebsiteMotionRoot } from '../../../../components/website/WebsiteEffects'
import PublicSchoolAIChat from '../../ai/public-website-assistant/PublicSchoolAIChat'
import type { WebsiteItem, WebsiteSection } from '../website-studio/section-builder/sectionModel'
import SectionContent from './page-sections/SectionContent'
import HeaderNavigation from './header-navigation/HeaderNavigation'
import Hero from './hero/Hero'
import Footer from './footer/Footer'

type School={id:string;name:string;slug:string;country:string;district:string|null;address:string|null;contact_phone:string|null;contact_email:string|null}
type Brand={logo_url:string|null;primary_color:string;secondary_color:string;accent_color:string;font_family:string;corner_style:string}
type Page={id:string;title?:string;published_title:string|null;slug?:string;published_slug:string|null;page_content?:{sections?:WebsiteSection[]}|null;published_content:{sections?:WebsiteSection[]}|null;sort_order:number}
type WebsiteSettings={theme_id:string;theme_settings:Record<string,unknown>}
const emptyBrand:Brand={logo_url:null,primary_color:'#E91E63',secondary_color:'#4B176E',accent_color:'#FFD600',font_family:'Nunito',corner_style:'rounded'}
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
  <HeaderNavigation school={school} brand={brand} navPages={navPages} activeSlug={activeSlug} homePath={homePath} loginPath={loginPath} pagePath={pagePath} headerSection={headerSection} headerButton={headerButton} headerIdentity={headerIdentity} displayedSchoolName={displayedSchoolName} schoolTagline={schoolTagline} nameStyle={nameStyle} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} currentTitle={currentTitle}/>
  {activeSlug!=='home'&&<div className="border-b border-orange-100 bg-orange-50/70 px-5 py-3 sm:px-8"><nav aria-label="Breadcrumb" className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 text-xs font-bold text-slate-500"><Link to={homePath} className="transition hover:text-slate-900" style={{color:brand.primary_color}}>Home</Link><span aria-hidden="true">/</span><span aria-current="page" className="text-slate-700">{currentTitle}</span></nav></div>}
  <WebsiteMotionRoot>
   <Hero hero={hero} activeSlug={activeSlug} currentTitle={currentTitle} school={school} brand={brand} heroSlides={heroSlides}/>
   <main>{bodySections.map((section,index)=><div key={section.id} className="wow animate__fadeInUp" data-wow-delay={Math.min(index*.08,.4)+'s'}><SectionContent section={section} brand={brand} school={school}/></div>)}</main>
  </WebsiteMotionRoot>
  <Footer school={school} brand={brand} footer={footer} navPages={navPages} pagePath={pagePath}/>
  <div className="fixed right-0 top-[42%] z-30 flex flex-col overflow-hidden rounded-l-xl bg-white shadow-[0_8px_35px_rgba(15,23,42,.22)]">
   <a href="#admissions" aria-label="Admissions and registration" title="Admissions" className="grid h-14 w-[54px] place-items-center sm:h-16 sm:w-[68px] text-slate-900 transition hover:bg-slate-50" ><FontAwesomeIcon icon={faCartShopping} size="lg"/></a>
   <Link to={pagePath(navPages.find(page=>(page.published_slug||page.slug||'').includes('programme'))?.published_slug||'programmes')} aria-label="Programmes" title="Programmes" className="grid h-16 w-[68px] place-items-center text-slate-900 transition hover:bg-slate-50"><FontAwesomeIcon icon={faBookOpen} size="lg"/></Link>
   <a href={school.contact_phone?'tel:'+school.contact_phone:'#contact'} aria-label="Contact the school" title="Contact" className="grid h-16 w-[68px] place-items-center text-slate-900 transition hover:bg-slate-50"><FontAwesomeIcon icon={faHeadset} size="lg"/></a>
  </div>
  <PublicSchoolAIChat schoolSlug={school.slug} schoolName={school.name} primaryColor={brand.primary_color}/>
  <button onClick={()=>window.scrollTo({top:0,behavior:'smooth'})} aria-label="Back to top" className="fixed bottom-6 right-6 z-30 grid h-14 w-14 place-items-center rounded-full border-[5px] border-white text-white shadow-xl transition hover:-translate-y-1" style={{background:brand.primary_color}}><FontAwesomeIcon icon={faArrowUp} size="lg"/></button>
 </div>
}
