// 数据结构与算法 · 动画刷题助手 PWA 离线缓存服务（零外部依赖，断网也能完整运行）
const CACHE_NAME = 'ds-anim-pwa-v9';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './algorithms.js',
  './questions.js',
  './questions_v2.js',
  './templates.js',
  './cloud_sync.js',
  './app.js',
  './remote_bank_sample.json',
  './manifest.json',
  './app_icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ds-anim-pwa-v') && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then(resp => {
          if (resp && resp.status === 200) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return resp;
        })
        .catch(() => caches.match(req).then(c => c || caches.match('./index.html')))
    );
  }
});
