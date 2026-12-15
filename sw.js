// CONVEX_TRACKER service worker: keeps the app itself on the device so it opens with no internet.
// Data never passes through here — records live in IndexedDB and sync calls go straight to the network.
const VERSION = 'convex-tracker-443d6f44e6';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './xlsx.full.min.js',
  './qrcode.js',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  // the brand's own fonts, kept on the device: the app looks the same with no internet, and a printed page too
  './inter-400.woff2',
  './inter-500.woff2',
  './inter-600.woff2',
  './inter-700.woff2',
  './notosansgujarati.woff2',
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      // straight from the server (not the browser's copy), and only when the page really is this version: right after
      // an upload GitHub can serve the new sw.js before the new index.html for a few minutes. A failed install is tried
      // again the next time the app opens; the old version keeps working meanwhile.
      const got = await Promise.all(
        ASSETS.map(async (u) => {
          const r = await fetch(new Request(u, { cache: 'reload' }));
          if (!r.ok) throw new Error(u + ' ' + r.status);
          return [u, r];
        }),
      );
      for (const [u, r] of got) if ((u === './' || u === './index.html') && !(await r.clone().text()).includes(VERSION)) throw new Error(u + ' is not ' + VERSION + ' yet');
      const c = await caches.open(VERSION);
      await Promise.all(got.map(([u, r]) => c.put(u, r)));
    })(),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
});
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // sync calls and fonts are not ours to answer
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).catch(() => (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    }),
  );
});
