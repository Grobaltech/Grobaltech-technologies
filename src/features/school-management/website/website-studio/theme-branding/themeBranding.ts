import type { CSSProperties } from 'react'
export type HeaderIdentity={mode?:'full'|'custom'|'logo';displayName?:string;tagline?:string;fontSize?:number;maxWidth?:number}
type Brand={logo_url:string|null;primary_color:string;secondary_color:string;accent_color:string;font_family:string;corner_style:string}
export function buildSchoolThemeStyle(brand:Brand):CSSProperties {
 return {'--school-primary':brand.primary_color,'--school-secondary':brand.secondary_color,'--school-accent':brand.accent_color,fontFamily:brand.font_family} as CSSProperties
}
export function resolveHeaderIdentity(themeSettings:Record<string,unknown>):HeaderIdentity {
 return (themeSettings.header_identity||{}) as HeaderIdentity
}
export function resolveDisplayedSchoolName(identity:HeaderIdentity,schoolName:string):string {
 return identity.mode==='logo'?'':identity.mode==='custom'?(identity.displayName?.trim()||schoolName):schoolName
}
export function buildSchoolNameStyle(identity:HeaderIdentity,brand:Brand):CSSProperties {
 return {fontSize:identity.fontSize||19,maxWidth:identity.maxWidth||190,color:brand.secondary_color} as CSSProperties
}
