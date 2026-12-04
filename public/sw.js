// ───────────────────────────────────────────────────────────────
// sw.js — aby stránka fungovala jako aplikace v telefonu
//
// Vždy se nejdřív zkouší internet, takže uživatel vidí čerstvé ceny.
// Jen když spojení není, ukáže se poslední uložená verze. Díky tomu
// se nikdy "nezasekne" na starých datech po nasazení nové verze.
//
// Při instalaci si rovnou uloží stránku, její skripty, styly a ikony,
// takže bez signálu funguje i napoprvé po přidání na plochu.
// Navíc přijímá upozornění (Web Push) a po klepnutí otevře aplikaci.
// ───────────────────────────────────────────────────────────────
const CACHE = 'kdy-zapnout-v2';
const ZAKLAD = ['./', './manifest.webmanifest', './ikona-192.png', './ikona-512.png', './data/latest.json'];

/** Stránku a všechno, co odkazuje ze složky assets (názvy mají otisk, proto se zjišťují z HTML). */
async function ulozZaklad() {
  const c = await caches.open(CACHE);
  await Promise.all(ZAKLAD.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
  try {
    const html = await (await fetch('./', { cache: 'reload' })).text();
    const assets = [...new Set([...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)].map((m) => `./${m[1]}`))];
    await Promise.all(assets.map((u) => c.add(u).catch(() => {})));
  } catch { /* bez signálu – uloží se při další návštěvě */ }
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(ulozZaklad());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith((async () => {
    // data mají v adrese čas proti cache prohlížeče, ukládáme je pod čistou adresou
    const klic = req.url.includes('latest.json') || req.url.includes('version.json') ? req.url.split('?')[0] : req;
    try {
      const odpoved = await fetch(req);
      if (odpoved.ok) {
        const c = await caches.open(CACHE);
        c.put(klic, odpoved.clone());
      }
      return odpoved;
    } catch {
      const c = await caches.open(CACHE);
      const ulozeno = await c.match(klic, { ignoreSearch: req.mode === 'navigate' });
      if (ulozeno) return ulozeno;
      if (req.mode === 'navigate') return (await c.match(self.registration.scope)) || (await c.match('./')) || Response.error();
      return Response.error();
    }
  })());
});

// ── upozornění ────────────────────────────────────────────────
self.addEventListener('push', (e) => {
  let z = {};
  try { z = e.data ? e.data.json() : {}; } catch { z = { body: e.data?.text() }; }
  e.waitUntil((async () => {
    await self.registration.showNotification(z.title || 'Kdy zapnout', {
      body: z.body || 'Podívej se na dnešní plán.',
      tag: z.tag || 'plan',
      icon: './ikona-192.png',
      badge: './ikona-192.png',
      lang: 'cs',
      data: { url: z.url || './' },
    });
    try { await self.navigator.setAppBadge?.(1); } catch { /* nevadí */ }
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const cil = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    try { await self.navigator.clearAppBadge?.(); } catch { /* nevadí */ }
    const okna = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const okno = okna.find((o) => o.url.startsWith(self.registration.scope));
    if (okno) { await okno.focus(); return; }
    await self.clients.openWindow(cil);
  })());
});
