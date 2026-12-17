// Service worker do Kakau Shape 90: guarda os arquivos para funcionar sem internet.
// Ao publicar uma versão nova, mude o número em VERSAO_CACHE.
const VERSAO_CACHE = 'kakau90-v1.0.0';
const ARQUIVOS = ['./', './index.html', './app.css', './data.js', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO_CACHE).then(c => c.addAll(ARQUIVOS)));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kakau90-') && k !== VERSAO_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', e => { if (e.data === 'pular') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(resp => {
      if (resp.ok) { const copia = resp.clone(); caches.open(VERSAO_CACHE).then(c => c.put(req, copia)); }
      return resp;
    }).catch(() => req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
  );
});
