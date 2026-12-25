/* Offline-Speicher. Erzeugt von bauen.mjs aus sw-vorlage.js, nicht von Hand ändern. */
const VERSION = 'skonto-494121beb5', DATEIEN = ["./","bilder/ergebnis.jpg","bilder/fehler.jpg","bilder/koppeln.jpg","bilder/lf-1.jpg","bilder/lf-10.jpg","bilder/lf-11.jpg","bilder/lf-12.jpg","bilder/lf-2.jpg","bilder/lf-3.jpg","bilder/lf-4.jpg","bilder/lf-5.jpg","bilder/lf-6.jpg","bilder/lf-7.jpg","bilder/lf-8.jpg","bilder/lf-9.jpg","bilder/stadt-an.jpg","bilder/stadt-aus.jpg","bilder/stand.jpg","bilder/symbol-180.png","bilder/symbol-192.png","bilder/symbol-32.png","bilder/symbol-512.png","daten/fragen.js","index.html","js/abgleich.js","js/app.js","js/lern.js","js/stadt.js","js/ton.js","manifest.webmanifest","schrift/LIZENZ.txt","schrift/bebas.woff2","schrift/dm.woff2","schrift/mono-400.woff2","stil/app.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('skonto-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'jetzt') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSION).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
