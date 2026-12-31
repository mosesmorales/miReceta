/*
 * Only gives the installed app a page to show without a connection. It keeps nothing else on the
 * phone, on purpose: the site always comes from the network, so a new version is never held back and
 * no recipe or account stays behind after signing out.
 *
 * Change the name of the cache whenever offline.html changes.
 */
const CACHE = 'offline-1';
const OFFLINE_PAGE = '/offline.html';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE_PAGE, { cache: 'reload' }))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      // The page is requested while this worker wakes up, so opening the app does not get slower.
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(openPage(event));
  }
});

async function openPage(event) {
  try {
    return (await event.preloadResponse) ?? (await fetch(event.request));
  } catch {
    return (await caches.match(OFFLINE_PAGE)) ?? Response.error();
  }
}
