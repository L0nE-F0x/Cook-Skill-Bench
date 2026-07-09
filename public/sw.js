/* Cook Skill Bench SW — network-first for app shell so deploys are not sticky */
const CACHE = 'cook-skill-bench-v3';

self.addEventListener('install', (event) => {
  // Activate immediately on new deploy
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isAppShell(url) {
  const path = url.pathname;
  return (
    path.endsWith('.html') ||
    path.endsWith('/') ||
    path.endsWith('/sw.js') ||
    path.endsWith('manifest.webmanifest')
  );
}

function isHashedAsset(url) {
  return url.pathname.includes('/assets/');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // App shell + navigations: always try network first (prevents stale chunk maps)
  if (req.mode === 'navigate' || isAppShell(url)) {
    event.respondWith(
      fetch(req)
        .then((res) => res)
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Hashed build assets: cache-first is safe (filename changes each deploy)
  if (isHashedAsset(url)) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          });
        })
      )
    );
    return;
  }

  // Media / fonts: stale-while-revalidate
  if (url.pathname.includes('/media/') || url.pathname.includes('/fonts/')) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const network = fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          });
          return cached || network;
        })
      )
    );
    return;
  }

  // Default: network with cache fallback
  event.respondWith(
    fetch(req).catch(() => caches.match(req))
  );
});