// ───────────────────────────────────────────────────────────────
// worker.js — malý kousek serveru na Cloudflaru
//
// Proč: plánované běhy GitHub Actions chodí s velkým zpožděním
// (místo 13:40 často až ve 21–23 h), takže zítřejší ceny se na web
// dostávaly až večer. Tenhle Worker obsluhuje jen data/latest.json:
// když v něm zítřek (nebo dnešek) chybí a OTE už ceny zveřejnilo,
// stáhne je rovnou z OTE a do odpovědi je přidá. Všechno ostatní
// (stránka, obrázky, kalendáře) jde dál přímo ze složky dist.
//
// Výsledek se ukládá do mezipaměti Cloudflaru, takže OTE dostane
// nanejvýš pár dotazů denně, ne jeden za každou návštěvu.
// Když cokoli selže nebo OTE do 9 s neodpoví, vrátí se původní latest.json.
//
// Upozornění do telefonu (Web Push, volitelné – docs/POSTUP.md v1.3.0):
//   POST /api/push/odber     uloží odběr a nastavení uživatele (KV ODBERY)
//   POST /api/push/odhlasit  odběr smaže
//   cron každou hodinu v :55 pošle, komu za 5 minut začíná spotřebič (v 17:55 i přehled zítřka, kdo chce)
// Bez KV ODBERY nebo tajemství VAPID_SOUKROMY se nic nezapne a web jede dál.
// ───────────────────────────────────────────────────────────────

import { prahaDatum, stahniOte, stahniSlunce, ziskejKurz, posledniZnamyKurz } from '../scripts/zdroje.mjs';
import { dekodujNastaveni } from './logika.js';
import { DODAVATELE, PUSH_KLIC, WEB_ADRESA } from './nastaveni.js';
import { upozorneniProHodinu } from './push.js';
import { overOdber, posliPush } from './webpush.js';

const CESTA = '/data/latest.json';
const OK_TTL = 6 * 3600;  // stažené ceny se už nemění
const CHYBA_TTL = 10 * 60; // ceny ještě nejsou → zkusit znovu za 10 min
const OTE_OD_HODINY = 13; // OTE zveřejňuje zítřek kolem 13:00 českého času
const LIMIT_DOTAZU_MS = 6000;   // jeden dotaz na OTE / ČNB / Open-Meteo
const LIMIT_ODPOVEDI_MS = 9000; // nejdéle, co návštěvník čeká na latest.json (pak dostane uložená data)

/** Hodina v českém čase (0–23). */
export function prahaHodina(ted = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(ted));
}

/** Stáhne jeden den ve stejném tvaru, jaký má latest.json. */
export async function stahniDen(datum, z = {}) {
  const {
    ote = (d) => stahniOte(d, { limitMs: LIMIT_DOTAZU_MS }),
    // ČNB → ECB → Frankfurter → poslední známý kurz z latest.json (z.posledniKurz)
    kurz = async () => (await ziskejKurz({ limitMs: LIMIT_DOTAZU_MS, posledni: z.posledniKurz ?? null })).kurz,
    slunce = (d) => stahniSlunce(d, undefined, undefined, undefined, { limitMs: LIMIT_DOTAZU_MS }),
  } = z;
  const [hodiny, eurCzk, pv] = await Promise.all([ote(datum), kurz(), slunce(datum).catch(() => [])]);
  if (hodiny.length < 23 || hodiny.length > 25) throw new Error(`nečekaný počet hodin (${hodiny.length})`);
  return {
    eurCzk: Math.round(eurCzk * 1000) / 1000,
    eur: hodiny.map((h) => Math.round(h.eurMwh * 100) / 100),
    pv: hodiny.map((h) => Math.round((pv[h.hour] ?? 0) * 100) / 100),
    src: 'OTE',
  };
}

/**
 * Doplnění, ale nejdéle `limitMs`: když OTE nestihne odpovědět, vrátí se uložená data
 * a stahování doběhne na pozadí (výsledek se uloží do mezipaměti pro další návštěvu).
 */
export async function doplnSLimitem(latest, { ziskej, ctx, ted, limitMs = LIMIT_ODPOVEDI_MS } = {}) {
  const prace = doplnLatest(latest, { ziskej, ted }).catch(() => latest);
  ctx?.waitUntil?.(prace);
  let casovac;
  const limit = new Promise((resolve) => { casovac = setTimeout(() => resolve(latest), limitMs); });
  try { return await Promise.race([prace, limit]); } finally { clearTimeout(casovac); }
}

/** Den z mezipaměti, nebo čerstvě z OTE. Vrací null, když ceny ještě nejsou. */
async function denSMezipameti(datum, ctx, z) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const klic = new Request(`https://kdyzapnout.cache/den/${datum}`);
  const ulozeno = cache && await cache.match(klic);
  if (ulozeno) return ulozeno.json();

  let den = null;
  try { den = { ...(await stahniDen(datum, z)), collectedAt: new Date().toISOString() }; } catch { /* zatím nic */ }
  if (cache) {
    const odp = new Response(JSON.stringify(den), {
      headers: { 'content-type': 'application/json', 'cache-control': `max-age=${den ? OK_TTL : CHYBA_TTL}` },
    });
    const zapis = cache.put(klic, odp);
    ctx?.waitUntil ? ctx.waitUntil(zapis) : await zapis;
  }
  return den;
}

/**
 * Doplní do latest.json chybějící dnešek a (odpoledne) zítřek.
 * Čistá funkce kvůli testům: stahování se dá podstrčit.
 */
export async function doplnLatest(latest, { ted = new Date(), ziskej } = {}) {
  const dnes = prahaDatum(0, ted);
  const zitra = prahaDatum(1, ted);
  const chybi = [];
  if (!latest.days?.[dnes]) chybi.push(dnes);
  if (!latest.days?.[zitra] && prahaHodina(ted) >= OTE_OD_HODINY) chybi.push(zitra);
  if (!chybi.length) return latest;

  const vysledky = await Promise.all(chybi.map((d) => ziskej(d).catch(() => null)));
  const days = { ...latest.days };
  let updatedAt = latest.updatedAt;
  chybi.forEach((d, i) => {
    const v = vysledky[i];
    if (!v) return;
    const { collectedAt, ...den } = v;
    days[d] = den;
    if (collectedAt && (!updatedAt || collectedAt > updatedAt)) updatedAt = collectedAt;
  });
  return { ...latest, updatedAt, days };
}

// ═══ Upozornění do telefonu ════════════════════════════════════
const ODBER_TTL = 90 * 86400;   // odběr bez otevření stránky vyprší za 90 dní (stránka ho při návštěvě obnoví)
const MAX_TELO = 8000;
const MAX_ODESLANI = 40;        // bezplatný Worker smí v jednom běhu ~50 dotazů ven

const json = (data, status = 200) => new Response(data == null ? null : JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});

// veřejný klíč z nastaveni.js (potřebuje ho i stránka); env.PUSH_KLIC jen pro testy
const verejnyKlic = (env) => env?.PUSH_KLIC || PUSH_KLIC;
export const pushZapnuty = (env) => Boolean(env?.ODBERY && env?.VAPID_SOUKROMY && verejnyKlic(env));
const vapid = (env) => ({ verejny: verejnyKlic(env), soukromy: env.VAPID_SOUKROMY, kontakt: WEB_ADRESA || 'https://kdyzapnout.tachynous.workers.dev/' });

/** Klíč v KV podle adresy odběru (adresa sama se jako klíč nehodí – je dlouhá a citlivá). */
export async function klicOdberu(endpoint) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)));
  return `o:${[...h.slice(0, 20)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/** /api/push/* – vrací Response, nebo null, když cesta nepatří sem. */
export async function apiPush(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/push/')) return null;
  if (request.method !== 'POST') return json({ chyba: 'jen POST' }, 405);
  if (!pushZapnuty(env)) return json({ chyba: 'Upozornění zatím nejsou zapnutá.' }, 503);
  // jen z vlastní stránky (ne z cizích webů)
  if (request.headers.get('origin') !== url.origin) return json({ chyba: 'cizí původ' }, 403);
  const text = await request.text();
  if (text.length > MAX_TELO) return json({ chyba: 'příliš velký požadavek' }, 413);
  let telo;
  try { telo = JSON.parse(text); } catch { return json({ chyba: 'neplatný JSON' }, 400); }

  if (url.pathname === '/api/push/odhlasit') {
    if (typeof telo?.endpoint !== 'string') return json({ chyba: 'chybí endpoint' }, 400);
    await env.ODBERY.delete(await klicOdberu(telo.endpoint));
    return json(null, 204);
  }
  if (url.pathname !== '/api/push/odber') return json({ chyba: 'neznámá cesta' }, 404);

  let sub;
  try { sub = overOdber(telo?.sub); dekodujNastaveni(telo?.nastaveni); }
  catch (e) { return json({ chyba: e.message }, 400); }
  const zaznam = { sub, nastaveni: String(telo.nastaveni), nerusit: telo.nerusit !== false, zitra: telo.zitra === true, od: new Date().toISOString() };
  if (telo.uvitani) {
    const r = await posliPush(sub, { title: 'Upozornění jsou zapnutá', body: 'Pět minut před startem spotřebiče ti sem přijde zpráva.', tag: 'uvitani' }, vapid(env), { ttl: 600 });
    if (!r.ok) return json({ chyba: `push služba odmítla zprávu (${r.stav})` }, 502);
  }
  await env.ODBERY.put(await klicOdberu(sub.endpoint), JSON.stringify(zaznam), { expirationTtl: ODBER_TTL });
  return json(null, 204);
}

/** Hodinový běh: komu za 5 minut začíná spotřebič. Vrací počty kvůli logu a testům. */
export async function rozesli(env, { ted = new Date(), latest, ziskej, posli = posliPush } = {}) {
  const vysledek = { odberu: 0, odeslano: 0, smazano: 0, chyb: 0 };
  if (!pushZapnuty(env)) return vysledek;
  const cil = new Date(ted.getTime() + 5 * 60000);
  const hodina = prahaHodina(cil);
  const doplneno = await doplnLatest(latest, { ted: cil, ziskej });
  const dnes = doplneno.days?.[prahaDatum(0, cil)];
  const zitra = doplneno.days?.[prahaDatum(1, cil)] ?? null;
  if (!dnes) return vysledek;

  let cursor;
  do {
    const seznam = await env.ODBERY.list({ prefix: 'o:', cursor });
    cursor = seznam.list_complete ? undefined : seznam.cursor;
    for (const { name } of seznam.keys) {
      vysledek.odberu++;
      const z = await env.ODBERY.get(name, 'json');
      if (!z) continue;
      let zpravy;
      try {
        zpravy = upozorneniProHodinu({ hodina, dnes, zitra, nastaveni: dekodujNastaveni(z.nastaveni), nerusit: z.nerusit,
          prehledZitra: z.zitra === true, dodavatele: DODAVATELE });
      } catch (e) { vysledek.chyb++; console.warn('upozornění: chybné nastavení odběru', e?.message); continue; }
      for (const zprava of zpravy) {
        if (vysledek.odeslano >= MAX_ODESLANI) { vysledek.chyb++; continue; }
        try {
          const r = await posli(z.sub, { ...zprava, url: './' }, vapid(env), { ttl: 1800 });
          if (r.ok) vysledek.odeslano++;
          else if (r.zrusit) { await env.ODBERY.delete(name); vysledek.smazano++; break; }
          else { vysledek.chyb++; console.warn('push služba odmítla', r.stav); }
        } catch (e) { vysledek.chyb++; console.warn('push se nepodařilo odeslat', e?.message); }
      }
    }
  } while (cursor);
  return vysledek;
}

export default {
  async scheduled(controller, env, ctx) {
    if (!pushZapnuty(env)) return;
    ctx.waitUntil((async () => {
      try {
        const r = await env.ASSETS.fetch(new Request(`https://assets.local${CESTA}`));
        const latest = await r.json();
        const posledniKurz = posledniZnamyKurz(latest.days);
        const v = await rozesli(env, { ted: new Date(controller.scheduledTime), latest, ziskej: (d) => denSMezipameti(d, ctx, { posledniKurz }) });
        console.log('upozornění', JSON.stringify(v));
      } catch (e) { console.error('upozornění selhala', e?.message); }
    })());
  },

  async fetch(request, env, ctx) {
    const api = await apiPush(request, env).catch(() => json({ chyba: 'chyba serveru' }, 500));
    if (api) return api;
    const url = new URL(request.url);
    const statika = await env.ASSETS.fetch(request);
    if (url.pathname !== CESTA || request.method !== 'GET' || !statika.ok) return statika;

    try {
      const latest = await statika.clone().json();
      const posledniKurz = posledniZnamyKurz(latest.days);
      const doplneno = await doplnSLimitem(latest, { ziskej: (d) => denSMezipameti(d, ctx, { posledniKurz }), ctx });
      if (doplneno === latest) return statika;
      return new Response(JSON.stringify(doplneno), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
          'x-content-type-options': 'nosniff' },
      });
    } catch {
      return statika; // radši starší data než žádná
    }
  },
};
