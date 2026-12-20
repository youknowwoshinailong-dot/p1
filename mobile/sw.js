const version="a0fb7e7abbce366b4818",manifest=[["index.html","sha256-CLu4WgYi6O/izq4w60R7CxPDPHcZZbhkdusWzHnk7n0="],["drive-8b84b1f2fb252b33a63d.html","sha256-i4Sx8vslKzOmPdGsMAJMA+E90vObOwlIhDgin2bS47A="],["assets/9cab2d3951b22931001b.js","sha256-nKstOVGyKTEAG7AlKm4zoi5niZ+SddZptlH+amLZ4u0="],["mqtt.js","sha256-OohpZdOcQt7A8k0kpntoZ+NAPWvt0SwOzPzD7qdmL8Y="],["assets/215a93c696f442034a46.woff2","sha256-IVqTxpb0QgNKRvuzgpWPdT/aYOMEkGg67qayNfy7K2Y="],["assets/59b48100622b2dea5b10.woff2","sha256-WbSBAGIrLepbELv56Y0C7s8g6orgAIIYd/LUcOwW7lU="],["manifest.webmanifest","sha256-Ty9yLF6t5YD9ezyW2fFkqBoT0NdEb8b1/npWHvMH/sg="],["pwa/mc-180.png","sha256-WHsFNFGapCC81alANIpvyMfAkwlBWPU6c4+0HvDI62I="],["pwa/mc-192.png","sha256-W1OOh/k0eUCLmZ3OYaUU+brMh4iBUc8EugVTFv5iuCs="],["pwa/mc-512.png","sha256-VkbUkZUUMLFVnTz9CTfeYqAvxBTXhCssrRdPsTHdIUQ="]];
// Only the P1 launch page and its program/fonts. The data loader handles
// the circuit, car and textures separately, including Range retries.
const root=self.registration.scope;
const route=name=>new URL(name,root).href;
const key='p1-mobile117-shell-'+version;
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
 for(const name of await caches.keys())if(name.startsWith('p1-mobile117-shell-')&&name!==key)await caches.delete(name);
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
  // The installed worker owns a complete verified version. Registration checks
  // for a newer worker in the background, including when the shell is cached.
  event.respondWith(caches.match(route('index.html'),{cacheName:key}).then(r=>r||fetch(req)));
 }else if(entries.has(url.href)&&url.href!==route('index.html')){
  event.respondWith(caches.match(url.href,{cacheName:key}).then(r=>r||fetch(req)));
 }
});
