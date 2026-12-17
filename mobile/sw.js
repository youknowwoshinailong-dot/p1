const version="f571e81fc9c48a48b3b9",manifest=[["index.html","sha256-ovmWJK23TvAkogtTzcCUk6uqusnJOq7QoysI1GJTDeU="],["drive-1e474a7c5279df583089.html","sha256-HkdKfFJ531gwiYPRnt1sg1GC+4WsCxrVcviafkRb4R4="],["assets/070672a2b234eaed7175.js","sha256-BwZyorI06u1xdYoTPjHGCtWKEqMsJEC2FgADhfrtPy4="],["assets/215a93c696f442034a46.woff2","sha256-IVqTxpb0QgNKRvuzgpWPdT/aYOMEkGg67qayNfy7K2Y="],["assets/59b48100622b2dea5b10.woff2","sha256-WbSBAGIrLepbELv56Y0C7s8g6orgAIIYd/LUcOwW7lU="],["manifest.webmanifest","sha256-P5L/bTYH5svpkbjp7X70zM1n6CNOXSTM4IxPj8qB+Mw="],["pwa/p1-180.png","sha256-FqbydvXrHatk3Vew0op7N7PXksYFgEncnWqGUGymP+4="],["pwa/p1-192.png","sha256-yU6mb0bZ350OxRrc+pgHrAVVzJeuas4dnXJqm+UpyKI="],["pwa/p1-512.png","sha256-/rYi8jcmMsIyBqphI0YikaGtZLPoEvxsM+WaVLTclZc="]];
// Only the P1 launch page and its program/fonts. The data loader handles
// the circuit, car and textures separately, including Range retries.
const root=self.registration.scope;
const route=name=>new URL(name,root).href;
const key='p1-mobile105-shell-'+version;
const entries=new Map(manifest.map(([path,integrity])=>[route(path),integrity]));
const pages=new Set(['./','index.html','pad','pad.html'].map(route));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key);
 // An edge may serve an older index briefly after a rollout. Keep serving
 // the previous complete build until all new resources pass their hashes.
 for(let attempt=0;;attempt++){
  try{
   if(!attempt)await cache.addAll([...entries].map(([url,integrity])=>new Request(url,{integrity,cache:url===route('index.html')?'reload':'default'})));
   else for(const [url,integrity] of entries){
    if(await cache.match(url))continue;
    const r=await fetch(url+'?install='+version+'-'+attempt,{integrity,cache:'reload',redirect:'error'});
    if(!r.ok)throw Error('shell fetch failed');
    await cache.put(url,r)
   }
   break;
  }catch(error){
   if(attempt>=3){await caches.delete(key);throw error}
   await new Promise(done=>setTimeout(done,1100*2**attempt));
  }
 }
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('p1-mobile105-shell-')&&name!==key)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data==='p1.activeShell')event.ports[0]?.postMessage(key)
});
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
