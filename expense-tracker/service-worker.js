const VERSION = '34';
const CACHE_NAME = 'spendex-v' + VERSION;
const BASE = new URL('./', self.location.href).pathname;
const ASSETS = [BASE, ...['index.html', 'manifest.json', 'owl.png', 'icon-192.png', 'apple-touch-icon.png', 'data-backup.png'].map(path => BASE + path),
  ...['expense-csv.js', 'amount-math.js', 'travel-core.js', 'travel.js', 'subscription-core.js', 'subscriptions.js', 'sync-core.js', 'cloud-sync.js']
    .map(path => BASE + path + '?v=' + VERSION), new URL('../shared/cloud-sync-ui.js', self.location.href).pathname + '?v=2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(ASSETS.map(path => new Request(new URL(path, self.location.href), { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith('spendex-') && k !== CACHE_NAME).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

// network-first：在线永远拿最新版，离线回退到最近一次成功加载的缓存
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Sync traffic must always reach the server, never an offline cache.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin ||
      !ASSETS.includes(url.pathname + url.search) || e.request.headers.has('Authorization')) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) {
        const clone = r.clone();
        e.waitUntil(caches.open(CACHE_NAME).then(c => c.put(e.request, clone)));
      }
      return r;
    }).catch(async () => (await caches.match(e.request)) || Response.error())
  );
});
