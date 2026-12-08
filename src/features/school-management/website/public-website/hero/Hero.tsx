import { Sparkles } from 'lucide-react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, EffectFade, EffectCube, EffectCoverflow, EffectFlip, EffectCreative, Navigation, Pagination } from 'swiper/modules'
import type { WebsiteItem, WebsiteSection } from '../../website-studio/section-builder/sectionModel'
import type { CSSProperties } from 'react'
import { ActionLink } from '../page-sections/SectionContent'

type Brand={primary_color:string;secondary_color:string;accent_color:string}
type School={name:string}
export default function Hero({hero,activeSlug,currentTitle,school,brand,heroSlides}:{hero?:WebsiteSection;activeSlug:string;currentTitle:string;school:School;brand:Brand;heroSlides:WebsiteItem[]}){
 return <>
 {hero&&<Swiper modules={[Autoplay,EffectFade,EffectCube,EffectCoverflow,EffectFlip,EffectCreative,Navigation,Pagination]} effect={(hero.slider?.effect||'fade') as 'slide'|'fade'|'cube'|'coverflow'|'flip'|'creative'} speed={hero.slider?.speed??800} loop={heroSlides.length>1} autoplay={heroSlides.length>1&&hero.slider?.autoplay!==false?{delay:hero.slider?.delay??5800,disableOnInteraction:false}:false} navigation={hero.slider?.navigation??true} pagination={hero.slider?.pagination===false?false:{clickable:true}} className="school-hero-swiper">
 {heroSlides.map((slide,index)=><SwiperSlide key={slide.id||index}><section className="relative flex min-h-[570px] items-center overflow-hidden bg-slate-100 sm:min-h-[690px]">{slide.imageUrl&&<img src={slide.imageUrl} alt="" fetchPriority={index===0?'high':'auto'} className={'hero-slide-image absolute inset-0 h-full w-full object-cover '+(slide.imageEffect!=='none'?'hero-image-'+(slide.imageEffect||'zoom'):'hero-image-static')}/>}<div className="absolute inset-0 bg-gradient-to-r from-slate-950/35 via-slate-950/10 to-transparent"/><div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border-[48px]" style={{borderColor:brand.accent_color+'88'}}/><div className="relative mx-auto w-full max-w-7xl px-6 py-24 sm:px-10"><div data-text-animation={slide.textAnimation||'fadeInUp'} className="hero-slide-panel relative max-w-2xl rounded-[42px] px-7 py-9 text-white shadow-[0_24px_70px_rgba(30,10,55,.28)] sm:px-12 sm:py-12" style={{background:brand.secondary_color,borderBottomRightRadius:'76px',animationDelay:(slide.animationDelay??250)+'ms'}}><span className="hero-slide-caption inline-flex items-center gap-2 rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-[.2em]" style={{background:brand.primary_color}}><Sparkles size={13} style={{color:brand.accent_color}}/>{slide.subtitle||hero.eyebrow}</span><h1 className="hero-slide-caption mt-6 text-4xl font-black leading-[1.08] sm:text-5xl lg:text-6xl">{slide.title}</h1><p className="hero-slide-caption mt-5 max-w-xl text-sm leading-7 text-white/80 sm:text-base">{slide.body||hero.body}</p>{slide.buttonText&&<div className="hero-slide-caption mt-8"><ActionLink href={slide.buttonUrl||'#contact'} primaryColor={brand.primary_color}>{slide.buttonText}</ActionLink></div>}<span className="pointer-events-none absolute -bottom-5 -right-5 h-16 w-16 rounded-full border-[9px]" style={{borderColor:brand.accent_color}}/></div></div></section></SwiperSlide>)}
 </Swiper>}
 {!hero&&activeSlug==='home'&&<section className="bg-orange-50 px-6 py-24"><div className="mx-auto max-w-7xl"><p className="text-xs font-black uppercase tracking-widest" style={{color:brand.primary_color}}>{school.name}</p><h1 className="mt-4 text-4xl font-black" style={{color:brand.secondary_color}}>Welcome to {school.name}</h1></div></section>}
 {!hero&&activeSlug!=='home'&&<section className="relative overflow-hidden px-6 py-16 sm:py-20" style={{background:brand.secondary_color}}><div className="mx-auto max-w-7xl"><p className="text-xs font-black uppercase tracking-[.2em]" style={{color:brand.accent_color}}>{school.name}</p><h1 className="mt-3 text-4xl font-black text-white sm:text-5xl">{currentTitle}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-white/75">Explore {currentTitle.toLowerCase()} at {school.name}.</p></div><span className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[36px]" style={{borderColor:brand.primary_color+'66'}}/></section>}
 </>
}

import 'swiper/css'
import 'swiper/css/effect-fade'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
