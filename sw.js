// The map's service worker: makes it an installable app that opens offline.
// Network first, past the browser's own cache (GitHub Pages lets it keep files for 10 minutes), so
// a new version shows as soon as it is published; every file of this site the
// page has loaded is kept, and used when there is no network. Other sites (photos, the feedback
// form) are left alone. Bump VERSION to drop the old copies.
const VERSION = 'v2';
const CACHE = `campus-map-${VERSION}`;
const SHELL = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('campus-map-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// the page's first visit is loaded before this worker runs: the page sends what it loaded (same site)
self.addEventListener('message', (ev) => {
  const urls = Array.isArray(ev.data?.keep) ? ev.data.keep.filter((u) => { try { return new URL(u).origin === location.origin; } catch { return false; } }) : [];
  if (urls.length) ev.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => {}))))));
});
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const page = req.mode === 'navigate';
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // revalidate: an unchanged file costs a 304
      const res = page ? await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : await fetch(req, { cache: 'no-cache' });
      if (res.ok && res.type === 'basic') cache.put(page ? 'index.html' : req, res.clone());
      return res;
    } catch (err) {
      const hit = page ? await cache.match('index.html') : await cache.match(req) || await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
