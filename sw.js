const version="27453a101d7553a5a855",manifest=[["index.html","sha256-j3OAWw90vkwEzYMV8kpL0NWWFukhKXpNvruEGHDj6eI="],["assets/7135609d9c2ef7631738.js","sha256-cTVgnZwu92MXOEgw1l1eWkVzOx2m8FGXnc5S7yiOx+s="],["assets/215a93c696f442034a46.woff2","sha256-IVqTxpb0QgNKRvuzgpWPdT/aYOMEkGg67qayNfy7K2Y="],["assets/59b48100622b2dea5b10.woff2","sha256-WbSBAGIrLepbELv56Y0C7s8g6orgAIIYd/LUcOwW7lU="],["manifest.webmanifest","sha256-Dl4px04M4MiEoOIZY0SDHca/MEFhIaBfRinF4HA+qqs="],["pwa/p1-180.png","sha256-FqbydvXrHatk3Vew0op7N7PXksYFgEncnWqGUGymP+4="],["pwa/p1-192.png","sha256-yU6mb0bZ350OxRrc+pgHrAVVzJeuas4dnXJqm+UpyKI="],["pwa/p1-512.png","sha256-/rYi8jcmMsIyBqphI0YikaGtZLPoEvxsM+WaVLTclZc="]];
// Only the P1 launch page and its program/fonts. The data loader handles
// the circuit, car and textures separately, including Range retries.
const root=self.registration.scope;
const route=name=>new URL(name,root).href;
const key='p1-kr41-shell-'+version;
const entries=new Map(manifest.map(([path,integrity])=>[route(path),integrity]));
const pages=new Set(['./','index.html','pad','pad.html'].map(route));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key);
 await cache.addAll([...entries].map(([url,integrity])=>new Request(url,{integrity,cache:url===route('index.html')?'reload':'default'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('p1-kr41-shell-')&&name!==key)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);url.search='';url.hash='';
 if(req.mode==='navigate'&&pages.has(url.href)){
  event.respondWith((async()=>{
   const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),10000);
   try{
    const r=await fetch(req,{signal:ctrl.signal});
    if(r.ok)return r;
    return await caches.match(route('index.html'),{cacheName:key})||r;
   }catch{
    return await caches.match(route('index.html'),{cacheName:key})||Response.error();
   }finally{clearTimeout(t)}
  })());
 }else if(entries.has(url.href)&&url.href!==route('index.html')){
  event.respondWith(caches.match(url.href,{cacheName:key}).then(r=>r||fetch(req)));
 }
});
