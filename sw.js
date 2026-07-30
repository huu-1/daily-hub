// Service Worker - Daily Hub PWA
const CACHE_NAME = 'daily-hub-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

// 安装时缓存核心资源
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

// 激活时清理旧缓存
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 请求拦截：缓存优先，网络兜底（新闻API不走缓存）
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // 外部API请求不缓存，直接走网络
  if (url.origin !== location.origin) {
    e.respondWith(fetch(e.request).catch(() => new Response('网络不可用', {status: 503})));
    return;
  }
  // 同源资源：缓存优先
  e.respondWith(
    caches.match(e.request).then(cached => {
      return cached || fetch(e.request).then(resp => {
        // 缓存新资源
        if (resp.ok && e.request.method === 'GET') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return resp;
      }).catch(() => cached || caches.match('./index.html'));
    })
  );
});
