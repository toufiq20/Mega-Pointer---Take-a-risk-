// Offline cache: network first, falls back to the cache (so updates show up when online).
const CACHE = 'mega-pointer-2.7.0';
const FILES = ['./','index.html','style.css','mobile.css','mobile.js','three.bundle.js','sound.js','maps.js','board3d.js','settings.js','game.js','ai.js','peerjs.min.js','net.js','chat.js','about.js','scenery.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
