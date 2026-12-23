const VERSION="1.1.2";const CACHE="casa-em-dia-v"+VERSION;
const CORE=["./","./index.html","./privacidade.html","./excluir-conta.html","./css/styles.css","./js/config.js","./js/app.js","./manifest.webmanifest","./version.json","./icons/icon.svg","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/apple-touch-icon.png"];
const CDN=["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled([...CORE,...CDN].map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
if(CDN.includes(u.href)){e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request)));return}
if(u.origin!==self.location.origin)return;
if(u.pathname.endsWith("version.json")){e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));return}
e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(cache=>cache.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(h=>h||caches.match("./index.html"))))});
