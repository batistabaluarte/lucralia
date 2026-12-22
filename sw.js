const CACHE = 'lucralia-v5';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'calc.js', 'ajuda.js', 'app.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'logo.svg', 'favicon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
