const name='clareza-financeira-2.0.0'
const assets=['./','./index.html','./style.css','./core.js','./agenda.js','./chat.js','./vault.js','./simulations.js','./investments.js','./storage.js','./ui.js','./features.js','./privacy.js','./icon.svg','./manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('clareza-financeira-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(!assets.some(a=>new URL(a,self.registration.scope).href===e.request.url))return
 e.respondWith((async()=>{const c=await caches.open(name)
 try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok){await c.put(e.request,r.clone());return r}return await c.match(e.request)||r}
 catch{return c.match(e.request)}})())
})

