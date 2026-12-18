// Ved hver udgivelse: hæv tallet tre steder, ellers kan en telefon få gammel HTML med ny JS
//   1. VERSION her   2. sound.js?v=   3. app.js?v=   (de to sidste nederst i index.html)
const VERSION = 'ammetid-v38';
const V = VERSION.split('-v')[1];
// Skriptene gemmes med samme ?v= som index.html beder om, så siden og dens JS altid hører sammen
const SHELL = ['./', 'index.html', `app.js?v=${V}`, `sound.js?v=${V}`, 'manifest.json',
  'icons/icon.svg', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/cormorant-garamond.woff2', 'fonts/cormorant-garamond-italic.woff2', 'fonts/inter.woff2'];
const PATIENCE = 1500;   // så længe venter appen på et langsomt net, før den bruger det gemte

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const wait = ms => new Promise(r => setTimeout(r, ms));
const fresh = req => fetch(req, { cache: 'no-cache' });   // spørg altid serveren om en nyere version

// En ny side gemmes kun sammen med de ?v=-skripter, den beder om. Ellers kunne en senere åbning
// uden net få ny HTML med gamle skripter, og det får appen til at gå ned.
async function keepPage(req, res) {
  const html = await res.clone().text();
  const scripts = [...html.matchAll(/src="([^"]+\?v=[^"]+)"/g)].map(m => new URL(m[1], req.url).href);
  const c = await caches.open(VERSION);
  await c.addAll(scripts);          // fejler hele vejen, hvis ét skript mangler, og så gemmes siden ikke
  await c.put(req, res);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Selve siden: højst 1,5 s på et langsomt net, ellers den gemte side med det samme.
  // Det nye svar gemmes i baggrunden (med sine skripter) og bruges ved næste åbning.
  if (req.mode === 'navigate') {
    const net = fresh(req);
    e.waitUntil(net.then(res => res.ok && keepPage(req, res.clone())).catch(() => {}));
    e.respondWith(
      Promise.race([net.catch(() => null), wait(PATIENCE)])
        .then(res => res || caches.match(req, { ignoreSearch: true }).then(r => r || net))
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  // Skripter, skrifter og ikoner: samme tidsgrænse. Et ?v=-skript må kun erstattes af præcis
  // samme version fra cachen, aldrig af en anden, så HTML og JS altid passer sammen.
  const versioned = url.searchParams.has('v');
  const saved = () => caches.match(req, { ignoreSearch: !versioned });
  const net = fresh(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  });
  e.respondWith(
    Promise.race([net.catch(() => null), wait(PATIENCE)])
      .then(res => res || saved().then(r => r || net))
      .catch(saved)
  );
});

// ---------- Notifikationer (fra push/worker.js) ----------
self.addEventListener('push', e => {
  let msg = {};
  try { msg = e.data ? e.data.json() : {}; } catch {}
  const title = msg.title || 'Ammetid';
  e.waitUntil((async () => {
    // Er appen åben på skærmen, spiller den selv lyden – så vis beskeden lydløst og fjern den igen
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const seen = wins.some(w => w.visibilityState === 'visible');
    await self.registration.showNotification(title, {
      body: msg.body || '',
      tag: msg.tag || 'ammetid',
      renotify: true,
      silent: seen,
      requireInteraction: !!msg.alarm && !seen,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
    });
    if (seen) {
      await new Promise(r => setTimeout(r, 1500));
      (await self.registration.getNotifications({ tag: msg.tag || 'ammetid' })).forEach(n => n.close());
    }
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.length) return wins[0].focus();
    return self.clients.openWindow('./');
  })());
});
