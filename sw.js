const CACHE = 'hr-personal-sop-v13';

// 不要缓存 './index.html'，只缓存 './'（Netlify 会重定向前者）
const FILES = ['./', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  // 导航请求：直接用缓存的首页（离线优先）
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('./').then(cached =>
        cached || fetch(e.request).then(r => {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put('./', copy));
          return r;
        }).catch(() => caches.match('./'))
      )
    );
    return;
  }

  // 其他资源：缓存优先，未命中回源并写入
  e.respondWith(
    caches.match(e.request).then(cached =>
      cached || fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => cached)
    )
  );
});
