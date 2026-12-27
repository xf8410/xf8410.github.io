/* 赛道3D Service Worker：防浏览器缓存爆炸
   - 页面骨架：stale-while-revalidate（缓存秒开、后台更新，不把旧版页面钉死）
   - Three.js CDN：stale-while-revalidate
   - GLB 模型：只留最近 3 条（LRU 淘汰），18 条全缓存约 35MB 不允许无上限堆积
   GitHub Pages 不能自定义 Cache-Control（默认 max-age=600），靠 SW 补长缓存。 */
const VERSION = 'track3d-v1';
const SHELL = VERSION + '-shell';
const MODELS = VERSION + '-models';
const MAX_MODELS = 3;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(['./', './index.html'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

async function trimModels() {
  const cache = await caches.open(MODELS);
  const keys = await cache.keys(); // 插入顺序即 LRU 近似（命中时重新 put 刷新顺序）
  while (keys.length > MAX_MODELS) await cache.delete(keys.shift());
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  if (url.pathname.endsWith('.glb')) {
    e.respondWith((async () => {
      const cache = await caches.open(MODELS);
      const hit = await cache.match(e.request);
      if (hit) { // 刷新 LRU 顺序
        const clone = hit.clone();
        cache.delete(e.request).then(() => cache.put(e.request, clone)).then(trimModels);
        return hit;
      }
      const res = await fetch(e.request);
      if (res.ok) cache.put(e.request, res.clone()).then(trimModels);
      return res;
    })());
    return;
  }

  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith((async () => {
      const cache = await caches.open(SHELL);
      const hit = await cache.match(e.request);
      const net = fetch(e.request).then(res => {
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      }).catch(() => hit);
      return hit || net;
    })());
    return;
  }

  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const cache = await caches.open(SHELL);
      const hit = await cache.match(e.request);
      const net = fetch(e.request).then(res => {
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      }).catch(() => hit);
      return hit || net;
    })());
  }
});
