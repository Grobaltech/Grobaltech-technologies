type RoutingInput={slugOverride?:string;pathname:string;schoolSlug?:string;fallbackSlug:string}
export function resolveWebsiteRouting({slugOverride,pathname,schoolSlug,fallbackSlug}:RoutingInput){
 const pathParts=pathname.split('/').filter(Boolean)
 const shortSlugRoute=!slugOverride&&pathParts.length>0&&!['school','schools'].includes(pathParts[0])
 const activeSlug=slugOverride?(pathParts[0]||'home'):shortSlugRoute?(pathParts[1]||'home'):(pathParts[2]||'home')
 const pagePath=(pageSlug:string)=>slugOverride?'/'+pageSlug:shortSlugRoute?'/'+schoolSlug+'/'+pageSlug:(pathname.startsWith('/schools/')?'/schools/'+schoolSlug+'/'+pageSlug:'/school/'+schoolSlug+'/'+pageSlug)
 const homePath=slugOverride?'/':shortSlugRoute?'/'+schoolSlug:(pathname.startsWith('/schools/')?'/schools/'+schoolSlug:'/school/'+schoolSlug)
 const loginPath=slugOverride?'/login':'/'+(schoolSlug||fallbackSlug)+'/login'
 return {activeSlug,pagePath,homePath,loginPath}
}
