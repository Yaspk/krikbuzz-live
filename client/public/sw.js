// Service worker: keeps the app usable offline and shows wicket notifications.
const CACHE = 'krikbuzz-v1';
const SHELL = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];

// Save the page and the script and style files it names, on the first visit.
async function precache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL);
  const html = await (await cache.match('/')).text();
  await cache.addAll([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function remember(key, response) {
  if (response.ok) await (await caches.open(CACHE)).put(key, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // The API is never cached here: a fan must not be shown an old answer as new.
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api')) return;

  if (request.mode === 'navigate') {
    // Newest page when online, saved page when not.
    event.respondWith(
      fetch(request).then((res) => remember('/', res)).catch(() => caches.match('/')),
    );
  } else {
    event.respondWith(
      caches.match(request).then((hit) => hit ?? fetch(request).then((res) => remember(request, res))),
    );
  }
});

// The push carries no data, so we ask the server which wicket it was.
async function showWicket() {
  const wicket = await fetch('/api/matches/demo/wicket')
    .then((res) => res.json())
    .then((data) => data.wicket)
    .catch(() => null);
  await self.registration.showNotification(wicket?.title ?? 'Wicket!', {
    body: wicket?.body ?? 'Open Krikbuzz Live for the score.',
    icon: '/icon-192.png',
    tag: 'wicket', // a new wicket replaces the last one
    renotify: true,
  });
}

self.addEventListener('push', (event) => event.waitUntil(showWicket()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((open) =>
      open[0] ? open[0].focus() : self.clients.openWindow('/#live')),
  );
});
