// Service worker: keeps the app usable offline and, on hosts that cannot set
// HTTP headers (GitHub Pages), adds the cross-origin isolation headers that
// let the AI use every processor core. Generated into dist/sw.js at build.

const VERSION = 'c6ca07d39da2';
const FILES = [
  "./",
  "./THIRD_PARTY_NOTICES.txt",
  "./assets/index-DAQDbWOO.css",
  "./assets/index-DfU2AL2x.js",
  "./assets/ort.wasm.min-DW7J2PLU.js",
  "./assets/ort.webgpu.min-BRp3l7Jv.js",
  "./assets/worker-DxCc7feP.js",
  "./icon-192.png",
  "./icon-512.png",
  "./icon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./ort/ort-wasm-simd-threaded.asyncify.mjs",
  "./ort/ort-wasm-simd-threaded.mjs"
];
const CACHE = `cutout-app-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('cutout-app-') && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

function isolate(response) {
  if (!response || response.status === 0 || response.type === 'opaque') return response;
  const headers = new Headers(response.headers);
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // AI models from Hugging Face are cached by the app itself; the API is live only.
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (request.mode === 'navigate') {
        try {
          const fresh = await fetch(request);
          return isolate(fresh);
        } catch {
          const offline = (await cache.match('./')) || (await cache.match('./index.html'));
          if (offline) return isolate(offline);
          throw new Error('Offline and the app is not cached yet');
        }
      }
      const hit = await cache.match(request, { ignoreSearch: true });
      if (hit) return isolate(hit);
      const fresh = await fetch(request);
      if (fresh.ok) cache.put(request, fresh.clone());
      return isolate(fresh);
    })(),
  );
});
