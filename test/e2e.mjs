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
  const manifest = m.ok() ? await m.json() : { screenshots: [] };
  const obrazky = await Promise.all((manifest.screenshots || []).map((s) => ctx.request.get(`${BASE}/${s.src}`)));
  check(obrazky.length >= 2 && obrazky.every((r) => r.ok()), 'screenshoty z manifestu existují');
  check((await ctx.request.get(`${BASE}/version.json`)).ok(), 'version.json (kontrola nové verze)');
  const api = await ctx.request.post(`${BASE}/api/push/odber`, { data: {}, headers: { origin: BASE } });
  check([403, 503, 400].includes(api.status()), `API upozornění odpovídá (${api.status()}), ne stránkou`);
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
    await page.locator('.motiv').click();
    const po = await page.evaluate(() => document.querySelector('.app')?.dataset.theme || '');
    check(pred !== po, `${p} přepnutí vzhledu`);

    if (nazev === 'mobil' && motiv === 'light') {
      // iPhone při druhé návštěvě: proužek „Přidej si na plochu“ s návodem, po zavření zmizí
      await page.evaluate(() => localStorage.setItem('kdyzapnout:navstevy', '5'));
      await page.reload({ waitUntil: 'networkidle' });
      const prouzek = page.locator('.pwaBar');
      check(await prouzek.isVisible(), `${p} nabídka přidání na plochu`);
      await page.getByRole('button', { name: 'Jak na to' }).click();
      check(await page.locator('.pwaNavod').isVisible(), `${p} návod pro iPhone`);
      await page.getByRole('button', { name: 'Teď ne' }).click();
      check(await prouzek.count() === 0, `${p} nabídka po zavření zmizí`);

      // detaily: barva stavové lišty podle vzhledu, ikona přepínače, graf historie z klávesnice, stav bez připojení
      const lista = () => page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content));
      for (let k = 0; k < 2; k++) {
        await page.locator('.motiv').click();
        const tmavy = await page.evaluate(() => document.querySelector('.app')?.dataset.theme === 'dark');
        check((await lista()).every((c) => c === (tmavy ? '#0B111E' : '#F2F5F9')), `${p} stavová lišta podle vzhledu (${tmavy ? 'tmavý' : 'světlý'})`);
        check((await page.locator('.motiv').getAttribute('aria-label')).includes(tmavy ? 'světlý' : 'tmavý'), `${p} přepínač nabízí opačný vzhled`);
      }
      const graf = page.locator('.sparkPlocha');
      if (await graf.count()) {
        await graf.focus(); await page.keyboard.press('End');
        check(/Kč za kWh/.test(await page.locator('.sparkPopis').innerText()), `${p} graf historie ukáže den z klávesnice`);
      }
      await page.context().setOffline(true);
      await page.waitForTimeout(200);
      check(/Bez připojení/.test(await page.locator('.live').innerText()), `${p} stav bez připojení`);
      await page.context().setOffline(false);
    }

    check(konzole.length === 0, `${p} bez chyb v konzoli${konzole.length ? `: ${konzole.slice(0, 3).map((t) => t.slice(0, 200)).join(' | ')}` : ''}`);
    await ctx.close();
  }
}

await prohlizec.close();
console.log(chyby ? `\n${chyby} kontrol selhalo` : '\nVše v pořádku');
process.exit(chyby ? 1 : 0);
