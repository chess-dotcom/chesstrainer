// Šahovski trener: rad bez interneta. Stranica se otvara odmah iz spremljene kopije, a nova verzija se skida u pozadini.
const C = 'sah-v2', FONTS = 'sah-fontovi-v1';
const PAGE = new URL('./', self.registration.scope).href;
const FILES = ['fonts/sofia-sans-latin-wght-normal.woff2', 'fonts/sofia-sans-latin-ext-wght-normal.woff2', 'fonts/sofia-sans-extra-condensed-latin-wght-normal.woff2', 'fonts/sofia-sans-extra-condensed-latin-ext-wght-normal.woff2', 'manifest.webmanifest', 'engine/stockfish.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const tag = (r) => r.headers.get('etag') || r.headers.get('last-modified') || '';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(C);
    const r = await fetch(PAGE, { cache: 'no-cache' });
    if (!r.ok) throw new Error('stranica');
    await c.put(PAGE, r);
    await c.addAll(FILES);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('sah-') && k !== C && k !== FONTS) await caches.delete(k);
    await self.clients.claim();
  })());
});
// stranica pita ima li nove verzije
self.addEventListener('message', (e) => {
  if (e.data !== 'provjeri') return;
  e.waitUntil((async () => {
    try {
      const c = await caches.open(C), old = await c.match(PAGE), r = await fetch(PAGE, { cache: 'no-cache' });
      if (!r.ok || (old && tag(old) && tag(old) === tag(r))) return;
      const oldT = old ? await old.text() : '', newT = await r.clone().text();
      if (!/<\/html>\s*$/.test(newT)) return;
      await c.put(PAGE, r);
      if (oldT && oldT !== newT && e.source) e.source.postMessage('nova-verzija');
    } catch (err) { /* nema interneta */ }
  })());
});
self.addEventListener('fetch', (e) => {
  const q = e.request;
  if (q.method !== 'GET') return;
  const u = new URL(q.url);
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(FONTS), h = await c.match(q);
      if (h) return h;
      const r = await fetch(q);
      if (r.ok || r.type === 'opaque') c.put(q, r.clone());
      return r;
    })());
    return;
  }
  if (!q.url.startsWith(PAGE)) return; // chess.com i ostalo ide ravno na internet
  const page = q.mode === 'navigate' && (u.pathname === new URL(PAGE).pathname || u.pathname.endsWith('/index.html'));
  e.respondWith((async () => {
    const h = await (await caches.open(C)).match(page ? PAGE : q, { ignoreSearch: page });
    return h || fetch(q);
  })());
});
