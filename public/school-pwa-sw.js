const CACHE_NAME='grobaltech-school-app-v1';
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('grobaltech-school-app-')&&key!==CACHE_NAME).map(key=>caches.delete(key)));await self.clients.claim()})())});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 const url=new URL(request.url);
 // Never cache HTML, portal pages, API responses, or authenticated school records.
 if(url.pathname.startsWith('/rest/')||url.pathname.startsWith('/auth/')||url.pathname.startsWith('/functions/')||url.pathname.includes('/portal'))return;
 if(!/\.(?:js|css|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE_NAME);const cached=await cache.match(request);try{const response=await fetch(request);if(response.ok&&response.type==='basic')await cache.put(request,response.clone());return response}catch{return cached||Response.error()}})());
});
