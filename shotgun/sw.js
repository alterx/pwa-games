// Lives at /pwa-games/shotgun/, so its scope is this game only. It shares the origin's
// cache storage with the shelf and the other games, so it only ever deletes its own caches.
const V='shotgun-v10';
const SHELL=['./','index.html','words.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('shotgun-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// The game's own files: network first so the page and its word lists always update together,
// cache when offline. Fonts from other hosts: cache first.
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const own=new URL(r.url).origin===location.origin;
  const put=res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(x=>x.put(r.mode==='navigate'?'index.html':r,c))}return res};
  if(own||r.mode==='navigate'){
    e.respondWith(fetch(r).then(put).catch(()=>caches.match(r.mode==='navigate'?'index.html':r,{ignoreSearch:true})));
    return;
  }
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(put)));
});
