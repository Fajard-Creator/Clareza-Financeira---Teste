const name='clareza-financeira-beta1'
const assets=['./','./index.html','./style.css','./core.js','./storage.js','./ui.js','./features.js','./icon.svg','./manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(!assets.some(a=>new URL(a,self.registration.scope).href===e.request.url))return
 e.respondWith((async()=>{const c=await caches.open(name)
 try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok){await c.put(e.request,r.clone());return r}return await c.match(e.request)||r}
 catch{return c.match(e.request)}})())
})
