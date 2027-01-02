/* =====================================================================
   Code Timer Tracker — Service Worker
   Guarantees 100% Offline Capability & Instant Cache-First Response
   ===================================================================== */

// Bump on every release: activate() deletes every older cache.
const CACHE_NAME = 'code-timer-tracker-v2.5.1';

const PRECACHE_URLS = [
    './',
    './index.html',
    './style.css?v=2.5.0',
    './script.js?v=2.5.0',
    './manifest.json',
    './vendor/chart.umd.min.js',
    './vendor/fontawesome/js/all.min.js',
    './vendor/fontawesome/css/all.min.css',
    './vendor/fontawesome/webfonts/fa-solid-900.woff2',
    './vendor/fontawesome/webfonts/fa-brands-400.woff2',
    './vendor/fontawesome/webfonts/fa-regular-400.woff2',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            // cache.addAll() is atomic: a single missing/renamed asset
            // (e.g. one webfont) rejects the whole install and the app
            // loses offline support entirely. Precache best-effort so
            // one bad URL cannot take the rest down with it.
            return Promise.allSettled(
                PRECACHE_URLS.map((url) => cache.add(url))
            );
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'skipWaiting') {
        self.skipWaiting();
    }
});

function isNavigationRequest(request) {
    return request.mode === 'navigate' ||
        (request.headers.get('accept') || '').includes('text/html');
}

self.addEventListener('fetch', (event) => {
    // Only intercept GET requests
    if (event.request.method !== 'GET') return;

    // HTML is network-first: cache-first HTML pinned users to the
    // first deployed index.html forever (its versioned script/style
    // URLs never changed), so shipped fixes never reached them.
    // Fresh HTML also refreshes the cached copy used offline.
    if (isNavigationRequest(event.request)) {
        event.respondWith(
            fetch(event.request).then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200 &&
                    networkResponse.type === 'basic') {
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put('./index.html', responseToCache);
                    });
                }
                return networkResponse;
            }).catch(() =>
                caches.match('./index.html')
                    .then((cached) => cached || caches.match(event.request))
            )
        );
        return;
    }

    event.respondWith(
        caches.match(event.request, { ignoreSearch: false }).then((cachedResponse) => {
            if (cachedResponse) {
                // Return cached asset immediately
                return cachedResponse;
            }

            return fetch(event.request).then((networkResponse) => {
                if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                    return networkResponse;
                }

                const responseToCache = networkResponse.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseToCache);
                });

                return networkResponse;
            });
        })
    );
});
