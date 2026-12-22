// Opens /workout without a signal. The page is always fetched fresh when there is one; hashed files and pictures come
// from the cache. Workout data never passes through here: it lives in IndexedDB and syncs by itself.
const CACHE = 'workout-v1';
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE), page = await fetch('/workout', { cache: 'no-store' });
  if (!page.ok) throw new Error('page unavailable');
  const html = await page.clone().text();
  await cache.put('/workout', page);
  await cache.addAll([...new Set(['/img/mark.svg', '/fonts/geist.woff2', ...html.match(/\/_next\/static\/[^"\\\s]+?\.(?:js|css)/g) ?? []])]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('workout-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/workout/api')) return;
  if (request.mode === 'navigate') {
    if (url.pathname !== '/workout') return;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const page = await fetch(request, { signal: AbortSignal.timeout(5000) });
        if (page.ok && !page.redirected) event.waitUntil(cache.put('/workout', page.clone()));
        return page;
      } catch { return await cache.match('/workout') ?? Response.error(); }
    })());
  } else if (/^\/(_next\/static|workout|img|fonts)\//.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE), hit = await cache.match(request);
      if (hit) return hit;
      const response = await fetch(request);
      if (response.status === 200) event.waitUntil(cache.put(request, response.clone()));
      return response;
    })());
  }
});
