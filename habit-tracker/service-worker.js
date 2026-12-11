const CACHE_PREFIX = 'habitbit-';
const CACHE_NAME = CACHE_PREFIX + 'v5';
const BASE = new URL('./', self.location.href).pathname;
const ASSETS = [BASE, ...['index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'].map(path => BASE + path)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

// network-first：在线永远拿最新版，离线回退到最近一次成功加载的缓存
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin ||
      !ASSETS.includes(url.pathname + url.search) || e.request.headers.has('Authorization')) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(response => {
      if (response.ok) {
        const clone = response.clone();
        e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone)));
      }
      return response;
    }).catch(async () => (await (await caches.open(CACHE_NAME)).match(e.request)) || Response.error())
  );
});
