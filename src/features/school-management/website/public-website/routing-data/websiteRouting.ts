type RoutingInput={slugOverride?:string;pathname:string;schoolSlug?:string;fallbackSlug:string}
export function resolveWebsiteRouting({slugOverride,pathname,schoolSlug,fallbackSlug}:RoutingInput){
 const pathParts=pathname.split('/').filter(Boolean)
 const platformSchoolRoute=pathParts[0]==='features'&&pathParts[1]==='schools'
 const shortSlugRoute=!slugOverride&&(platformSchoolRoute||(pathParts.length>0&&!['school','schools'].includes(pathParts[0])))
 const activeSlug=slugOverride?(pathParts[0]||'home'):platformSchoolRoute?(pathParts[3]||'home'):shortSlugRoute?(pathParts[1]||'home'):(pathParts[2]||'home')
 const pagePath=(pageSlug:string)=>slugOverride?'/'+pageSlug:platformSchoolRoute?'/features/schools/'+schoolSlug+'/'+pageSlug:shortSlugRoute?'/'+schoolSlug+'/'+pageSlug:(pathname.startsWith('/schools/')?'/schools/'+schoolSlug+'/'+pageSlug:'/school/'+schoolSlug+'/'+pageSlug)
 const homePath=slugOverride?'/':platformSchoolRoute?'/features/schools/'+schoolSlug:shortSlugRoute?'/'+schoolSlug:(pathname.startsWith('/schools/')?'/schools/'+schoolSlug:'/school/'+schoolSlug)
 const loginPath=slugOverride?'/login':platformSchoolRoute?'/features/schools/'+(schoolSlug||fallbackSlug)+'/login':'/'+(schoolSlug||fallbackSlug)+'/login'
 return {activeSlug,pagePath,homePath,loginPath}
}
