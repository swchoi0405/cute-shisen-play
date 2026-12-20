// 네트워크 우선, 오프라인이면 캐시. 버전 올리면 옛 캐시 정리.
const CACHE = 'cute-shisen-v5';
const FILES = ['./', 'index.html', 'style.css', 'src/main.js', 'src/logic.js', 'src/skins.js', 'src/sound.js', 'src/haptics.js', 'src/music.js', 'src/nature.js', 'src/title.js', 'fonts/jua-subset.woff2', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('cute-shisen-') && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
