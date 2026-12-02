// ───────────────────────────────────────────────────────────────
// e2e.mjs — kouřový test hotového webu v prohlížeči (Playwright)
//
// Běží proti `wrangler dev` (stejný Worker a stejné hlavičky jako na
// Cloudflaru): desktop i mobil, světlý i tmavý vzhled, všechny části
// stránky, bez chyb v konzoli (i porušení CSP), bez přetékání do šířky.
//
//   npm run build && npx wrangler dev --port 8787 &   (nebo: make e2e)
//   BASE=http://localhost:8787 npm run e2e
// Stejný přístup jako e2e testy ve fotbal-ai a akcni-kuchar.
// ───────────────────────────────────────────────────────────────
import { chromium, devices } from 'playwright';

const BASE = (process.env.BASE || 'http://localhost:8787').replace(/\/$/, '');
let chyby = 0;
const check = (ok, nazev) => { console.log(`${ok ? '✓' : '✗'} ${nazev}`); if (!ok) chyby++; };

const prohlizec = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});

// hlavičky a data (jednou, nezávisle na zařízení)
{
  const ctx = await prohlizec.newContext();
  const r = await ctx.request.get(`${BASE}/`);
  const h = r.headers();
  check(r.status() === 200, 'hlavní stránka vrací 200');
  check((h['content-security-policy'] || '').includes("default-src 'self'"), 'Content-Security-Policy');
  check(h['x-frame-options'] === 'DENY' && h['x-content-type-options'] === 'nosniff', 'X-Frame-Options a nosniff');
  const d = await ctx.request.get(`${BASE}/data/latest.json`);
  const data = d.ok() ? await d.json() : null;
  check(!!data && typeof data.days === 'object' && Object.keys(data.days).length > 0, 'data/latest.json obsahuje dny');
  const m = await ctx.request.get(`${BASE}/manifest.webmanifest`);
  check(m.ok(), 'manifest aplikace');
  await ctx.close();
}

const zarizeni = [
  ['desktop', { viewport: { width: 1366, height: 900 } }],
  ['mobil', devices['iPhone 13']],
];
for (const [nazev, nastaveni] of zarizeni) {
  for (const motiv of ['light', 'dark']) {
    const ctx = await prohlizec.newContext({ ...nastaveni, locale: 'cs-CZ', colorScheme: motiv, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const konzole = [];
    page.on('pageerror', (e) => konzole.push(String(e)));
    page.on('console', (m) => {
      // měření návštěvnosti z localhostu nic neposílá a v CI může chybět síť – to není chyba webu
      if (m.type() === 'error' && !/gc\.zgo\.at|goatcounter|ERR_TUNNEL|ERR_NAME_NOT_RESOLVED/.test(m.text())) konzole.push(m.text());
    });
    const p = `[${nazev}, ${motiv}]`;

    const r = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    check(r?.status() === 200, `${p} stránka se načetla`);
    check(await page.locator('h1').first().isVisible(), `${p} nadpis je vidět`);

    const navigace = page.locator(nazev === 'mobil' ? 'nav.botNav a' : 'nav.topNav a');
    const pocet = await navigace.count();
    check(pocet === 5, `${p} navigace má 5 částí`);
    for (let i = 0; i < pocet; i++) {
      await navigace.nth(i).click();
      await page.waitForTimeout(250);
    }
    const sirka = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(sirka <= 1, `${p} nepřetéká do šířky (${sirka} px)`);

    const pred = await page.evaluate(() => document.querySelector('.app')?.dataset.theme || '');
    await page.getByRole('button', { name: 'Přepnout světlý nebo tmavý vzhled' }).click();
    const po = await page.evaluate(() => document.querySelector('.app')?.dataset.theme || '');
    check(pred !== po, `${p} přepnutí vzhledu`);

    check(konzole.length === 0, `${p} bez chyb v konzoli${konzole.length ? `: ${konzole.slice(0, 3).map((t) => t.slice(0, 200)).join(' | ')}` : ''}`);
    await ctx.close();
  }
}

await prohlizec.close();
console.log(chyby ? `\n${chyby} kontrol selhalo` : '\nVše v pořádku');
process.exit(chyby ? 1 : 0);
