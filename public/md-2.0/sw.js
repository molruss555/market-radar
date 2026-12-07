const CACHE = 'md2-demo-shell-v1';
const FILES = ['./', './app.js', './market.js', './data.js', './strings.js', './styles.css',
  './manifest.webmanifest', '../assets/icon-192.png', '../assets/icon-512.png', '../assets/apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('md2-demo-shell-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const scope = self.registration.scope;
  if (request.method !== 'GET' ||
      !FILES.some(path => new URL(path, scope).href === request.url)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) return response;
    } catch {
      // The versioned shell remains available offline.
    }
    return (await (await caches.open(CACHE)).match(request)) || Response.error();
  })());
});
