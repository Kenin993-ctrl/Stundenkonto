// Lädt zuerst die neueste Fassung. Ohne Internet oder bei schlechtem Empfang (über 3 Sekunden) die zuletzt gespeicherte
const CACHE = 'stundenkonto-1';
const FILES = ['./', 'konfig.js', 'daten.js', 'manifest.webmanifest', 'symbol-180.png', 'symbol-192.png', 'symbol-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const saved = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }));
  const net = fetch(e.request).then(async r => {
    if (r.ok) { const copy = r.clone(); await (await caches.open(CACHE)).put(e.request, copy); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const late = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, late]).catch(async () => await saved() || Response.error()));
});
