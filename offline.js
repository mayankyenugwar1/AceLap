// Each production build is cached as a unit, including dynamically loaded textures.
const key='acelap-production-'+version
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key)
 await cache.addAll(files.map(f=>new Request(f,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const k of await caches.keys())if(k.startsWith('acelap-production-')&&k!==key)await caches.delete(k)
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==self.location.origin||!files.includes(u.pathname))return
 e.respondWith((async()=>{
  const cached=await (await caches.open(key)).match(u.pathname)
  if(!cached)return fetch(e.request)
  if(u.pathname!=='/')return cached
  try{const res=await fetch(e.request,{signal:AbortSignal.timeout(4000)});if(res.ok)return res}catch{}
  return cached
 })())
})