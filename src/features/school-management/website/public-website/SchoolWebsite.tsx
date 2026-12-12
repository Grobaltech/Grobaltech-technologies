import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUp } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../../../lib/supabase'
import { WebsiteMotionRoot } from '../../../../components/website/WebsiteEffects'
import PublicSchoolAIChat from '../../ai/public-website-assistant/PublicSchoolAIChat'
import type { WebsiteItem, WebsiteSection } from '../website-studio/section-builder/sectionModel'
import SectionContent from './page-sections/SectionContent'
import HeaderNavigation from './header-navigation/HeaderNavigation'
import Hero from './hero/Hero'
import Footer from './footer/Footer'
import { resolveWebsiteRouting } from './routing-data/websiteRouting'
import SchoolWebsiteShell from './site-shell/SchoolWebsiteShell'
import SchoolQuickActions from './admissions-contact/SchoolQuickActions'
import LearnerAdmissions from '../../admissions/LearnerAdmissions'
import PublicSchoolLeadership from './leadership/PublicSchoolLeadership'
import PublicSchoolClasses from './classes/PublicSchoolClasses'
import { buildSchoolNameStyle, buildSchoolThemeStyle, resolveDisplayedSchoolName, resolveHeaderIdentity } from '../website-studio/theme-branding/themeBranding'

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
 const [publicEnabled,setPublicEnabled]=useState(true)
 const [loading,setLoading]=useState(true)
 const [mobileOpen,setMobileOpen]=useState(false)
 const location=useLocation()
 const {activeSlug,pagePath,homePath,loginPath}=resolveWebsiteRouting({slugOverride,pathname:location.pathname,schoolSlug:school?.slug,fallbackSlug:slug})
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
  const [branding,websiteSettingsResult,websitePages,operationalSettings]=await Promise.all([
   supabase.from('school_branding').select('logo_url,primary_color,secondary_color,accent_color,font_family,corner_style').eq('school_id',found.data.id).maybeSingle(),
   supabase.from('school_website_settings').select('theme_id,theme_settings').eq('school_id',found.data.id).maybeSingle(),
   (previewMode
    ? supabase.from('school_website_pages').select('id,title,slug,status,page_content,published_title,published_slug,published_content,sort_order').eq('school_id',found.data.id).order('sort_order')
    : supabase.from('school_website_pages').select('id,published_title,published_slug,published_content,sort_order').eq('school_id',found.data.id).eq('status','published').order('sort_order')),
   supabase.from('school_operational_settings').select('settings').eq('school_id',found.data.id).maybeSingle()
  ])
  if(!alive)return
  if(branding.data)setBrand(branding.data as Brand)
  if(websiteSettingsResult.data)setWebsiteSettings(websiteSettingsResult.data as WebsiteSettings)
  setPublicEnabled(operationalSettings.data?.settings?.website?.publishing?.public_enabled !== false)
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
 const leadershipSlugs=['leadership','teaching-staff','prefects','school-bodies']
 const isLeadershipPage=leadershipSlugs.includes(activeSlug)
 const isClassPage=activeSlug==='classes'||activeSlug.startsWith('class-')
 const currentTitle=isLeadershipPage?(activeSlug==='prefects'?'Prefect Council':activeSlug==='teaching-staff'?'Teaching Staff':activeSlug==='school-bodies'?'School Community':'Leadership & Governance'):isClassPage?(activeSlug==='classes'?'Our Classes':activeSlug.replace(/^class-/,'').replace(/-/g,' ').replace(/\b\w/g,letter=>letter.toUpperCase())):activeSlug==='admissions'?'Admissions':(current?.published_title||current?.title||school?.name||'School')
 if(loading)return <main className="grid min-h-screen place-items-center bg-orange-50 text-slate-500"><div className="text-center"><div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-orange-500"/><p className="text-sm font-bold">Preparing a little world of discovery…</p></div></main>
 if(!school||(!previewMode&&!publicEnabled))return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-extrabold">School website unavailable</h1><p className="mt-2 text-sm text-slate-500">This school website is not published, has been disabled by the school, or is currently unavailable.</p><Link to="/" className="mt-5 inline-block font-bold text-blue-600">Visit Grobaltech Technologies</Link></div></main>
 const heroSlides:WebsiteItem[]=hero?.items?.length?hero.items:hero?[{id:hero.id,title:hero.title,subtitle:hero.eyebrow,body:hero.body,imageUrl:hero.imageUrl,meta:'',price:'',buttonText:hero.buttonText,buttonUrl:hero.buttonUrl}]:[]
 const schoolStyle=buildSchoolThemeStyle(brand)
 const headerButton=headerSection?.buttonText||'Apply today'
 const admissionPath=slugOverride?'/admissions':(homePath.replace(/\/$/,'')+'/admissions')
 const headerIdentity=resolveHeaderIdentity(websiteSettings.theme_settings)
 const displayedSchoolName=resolveDisplayedSchoolName(headerIdentity,school.name)
 const schoolTagline=headerIdentity.tagline||'Learning • Growing • Thriving'
 const nameStyle=buildSchoolNameStyle(headerIdentity,brand)
 return <SchoolWebsiteShell themeId={websiteSettings.theme_id} style={schoolStyle}>
  {previewMode&&<div className="sticky top-0 z-[60] flex flex-wrap items-center justify-between gap-3 bg-slate-950 px-4 py-2.5 text-xs text-white shadow-lg sm:px-6"><span><strong className="mr-2 rounded-full bg-amber-300 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-slate-950">Private preview</strong>Showing the latest saved website content. Only authorised school users can view this preview.</span><Link to={`/schools/dashboard?schoolId=${school.id}`} className="font-extrabold text-amber-300 hover:text-white">Back to website editor →</Link></div>}
  {topbar&&<div className="px-5 py-2.5 text-xs font-bold text-white sm:px-8" style={{background:brand.secondary_color}}><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2"><span>{topbar.title}</span><div className="flex flex-wrap gap-4"><span>{school.contact_phone}</span><span>{school.contact_email}</span><span>{topbar.body}</span></div></div></div>}
  <HeaderNavigation school={school} brand={brand} navPages={navPages} activeSlug={activeSlug} homePath={homePath} admissionPath={admissionPath} loginPath={loginPath} pagePath={pagePath} headerSection={headerSection} headerButton={headerButton} headerIdentity={headerIdentity} displayedSchoolName={displayedSchoolName} schoolTagline={schoolTagline} nameStyle={nameStyle} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} currentTitle={currentTitle}/>
  <WebsiteMotionRoot>
   {activeSlug!=='admissions'&&!isLeadershipPage&&!isClassPage&&<Hero hero={hero} activeSlug={activeSlug} currentTitle={currentTitle} school={school} brand={brand} heroSlides={heroSlides}/>}
   <main>{isLeadershipPage?<PublicSchoolLeadership school={school} activeSlug={activeSlug} pagePath={pagePath}/>:isClassPage?<PublicSchoolClasses school={school} activeSlug={activeSlug} pagePath={pagePath}/>:activeSlug==='admissions'?<section className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14"><div className="mb-7 text-center"><p className="text-xs font-black uppercase tracking-[.2em]" style={{color:brand.secondary_color}}>Join our school community</p><h1 className="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Apply for admission</h1><p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600">Complete the application below. Our admissions team will review your details and contact your family.</p></div><LearnerAdmissions schoolId={school.id} schoolSlug={school.slug} loginPath={loginPath} primaryColor={brand.primary_color} mode="apply"/></section>:bodySections.map((section,index)=><div key={section.id} className="wow animate__fadeInUp" data-wow-delay={Math.min(index*.08,.4)+'s'}><SectionContent section={section} brand={brand} school={school}/></div>)}</main>
  </WebsiteMotionRoot>
  <Footer school={school} brand={brand} footer={footer} navPages={navPages} pagePath={pagePath}/>
  <SchoolQuickActions schoolPhone={school.contact_phone} navPages={navPages} pagePath={pagePath}/>
  <PublicSchoolAIChat schoolSlug={school.slug} schoolName={school.name} primaryColor={brand.primary_color}/>
  <button onClick={()=>window.scrollTo({top:0,behavior:'smooth'})} aria-label="Back to top" className="fixed bottom-6 right-6 z-30 grid h-14 w-14 place-items-center rounded-full border-[5px] border-white text-white shadow-xl transition hover:-translate-y-1" style={{background:brand.primary_color}}><FontAwesomeIcon icon={faArrowUp} size="lg"/></button>
 </SchoolWebsiteShell>
}
