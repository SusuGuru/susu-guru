const cache='susuguru-offline-v1'
self.addEventListener('install',event=>event.waitUntil(caches.open(cache).then(c=>c.add('/offline.html')).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
const req=event.request
if(req.mode==='navigate'&&req.method==='GET'&&new URL(req.url).origin===self.location.origin&&!new URL(req.url).pathname.startsWith('/api'))event.respondWith(fetch(req).catch(()=>caches.match('/offline.html')))
})
