const CACHE_NAME = 'emerald-diary-v14';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './audio/voice/manifest.json',
  './audio/voice/body-scan-0.mp3',
  './audio/voice/body-scan-1.mp3',
  './audio/voice/body-scan-2.mp3',
  './audio/voice/body-scan-3.mp3',
  './audio/voice/body-scan-4.mp3',
  './audio/voice/body-scan-5.mp3',
  './audio/voice/body-scan-6.mp3',
  './audio/voice/body-scan-7.mp3',
  './audio/voice/breath-hold.mp3',
  './audio/voice/breath-in.mp3',
  './audio/voice/breath-out.mp3',
  './audio/voice/conf-0.mp3',
  './audio/voice/conf-1.mp3',
  './audio/voice/conf-2.mp3',
  './audio/voice/conf-3.mp3',
  './audio/voice/conf-4.mp3',
  './audio/voice/ev-0.mp3',
  './audio/voice/ev-1.mp3',
  './audio/voice/ev-2.mp3',
  './audio/voice/ev-3.mp3',
  './audio/voice/ev-4.mp3',
  './audio/voice/ev-bottom.mp3',
  './audio/voice/ev-feel.mp3',
  './audio/voice/ev-top.mp3',
  './audio/voice/hypno-0.mp3',
  './audio/voice/hypno-1.mp3',
  './audio/voice/hypno-2.mp3',
  './audio/voice/hypno-3.mp3',
  './audio/voice/hypno-4.mp3',
  './audio/voice/mantra-0.mp3',
  './audio/voice/mantra-1.mp3',
  './audio/voice/mantra-2.mp3',
  './audio/voice/mantra-3.mp3',
  './audio/voice/metta-0.mp3',
  './audio/voice/metta-1.mp3',
  './audio/voice/metta-2.mp3',
  './audio/voice/metta-3.mp3',
  './audio/voice/metta-4.mp3',
  './audio/voice/nsdr-0.mp3',
  './audio/voice/nsdr-1.mp3',
  './audio/voice/nsdr-2.mp3',
  './audio/voice/nsdr-3.mp3',
  './audio/voice/nsdr-4.mp3',
  './audio/voice/nsdr-5.mp3',
  './audio/voice/routine-0.mp3',
  './audio/voice/routine-1.mp3',
  './audio/voice/routine-2.mp3',
  './audio/voice/routine-3.mp3',
  './audio/voice/routine-4.mp3',
  './audio/voice/senso-0.mp3',
  './audio/voice/senso-1.mp3',
  './audio/voice/senso-2.mp3',
  './audio/voice/senso-3.mp3',
  './audio/voice/senso-4.mp3',
  './audio/voice/session-end.mp3',
  './audio/voice/session-start.mp3',
  './audio/voice/walk-0.mp3',
  './audio/voice/walk-1.mp3',
  './audio/voice/walk-2.mp3',
  './audio/voice/walk-3.mp3',
  './audio/voice/walk-4.mp3',
  './audio/voice/wim-done.mp3',
  './audio/voice/wim-hold.mp3',
  './audio/voice/wim-recover.mp3',
  './audio/voice/wim-start.mp3',
  './icons/emerald.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // Cache fonts lightly with stale-while-revalidate when online
    if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
      event.respondWith(
        caches.match(request).then((cached) => {
          const networkFetch = fetch(request)
            .then((response) => {
              if (response.ok) {
                const clone = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
              }
              return response;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      );
    }
    return;
  }

  // Navigation requests: network first with offline fallback to cached shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Same-origin assets: stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
