const prefix = 'jhon-portfolio-';
const cacheName = prefix + '__VERSION__';
const files = new Set(/* ASSETS */);
const portraits = new Set(/* PORTRAITS */);
const fallbackPortrait = /* FALLBACK_PORTRAIT */ '';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...files])));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const portrait = portraits.has(url.pathname);
  if (request.method !== 'GET' || url.origin !== self.location.origin || (!files.has(url.pathname) && !portrait)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (portrait) {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch { /* The bundled portrait is available offline. */ }
      return (await cache.match(fallbackPortrait)) || Response.error();
    }
    if (url.pathname.startsWith('/_astro/')) {
      return (await cache.match(url.pathname)) || fetch(request);
    }
    try {
      const response = await fetch(request);
      if (response.status < 500) return response;
      return (await cache.match(url.pathname)) || response;
    } catch {
      return (await cache.match(url.pathname)) || Response.error();
    }
  })());
});
