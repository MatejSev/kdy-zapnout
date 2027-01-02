// ───────────────────────────────────────────────────────────────
// test.mjs — spouští je GitHub před každým nasazením
//
// Když cokoli selže, nová verze se na web nedostane a zůstane tam
// poslední funkční. Spuštění ručně: npm test
// ───────────────────────────────────────────────────────────────

import assert from 'node:assert';
import { DISTRIBUTORS, SYSTEM_FEES, PRICES_YEAR, DEFAULT_NT_HOURS } from '../src/tarify.js';
import {
  toFinalPrices, optimize, backtest, actionFor, odpocet, cheapestWindow, oknoPopis,
  buildIcs, hoursLabel, dni, dayCharacter, tier, PROFILY, VYCHOZI_PROFIL,
} from '../src/logika.js';
import { naHodiny, prahaDatum, vyberDen, zpracujEntsoe, prazskaPulnocUtc, dalsiDen, stahniCeny, radaCen, zpracujOte, stahniOte, stahni, OTE_ADRESY, ziskejKurz, zpracujEcb, posledniZnamyKurz, kurzDavaSmysl } from '../scripts/zdroje.mjs';
import { buildFeedIcs, mesicniPrehled, csvHodiny, csvDny, srovnaniSFixem, zakodujNastaveni, dekodujNastaveni, vHodin, pocetSpotrebicu, SABLONY, novySpotrebic, doplnSpotrebice, prepniKonflikt, odeberSpotrebic } from '../src/logika.js';
import { PREMIUM_REZIM, PLATBA_URL, DODAVATELE } from '../src/nastaveni.js';
import { FUNKCE, jePremium } from '../src/premium.js';
import { zpravaNaDen, posliZpravu, nejlevnejsiOkno } from '../scripts/telegram.mjs';
import { adresaWebu } from '../scripts/adresa.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { planDne, blokyHodin, efektivniMarze, VYCHOZI_NASTAVENI, oknoOdTed, cenaPriStartuTed, DELKY_OKNA } from '../src/logika.js';
import { jeIos, nabidkaInstalace, skrytDo, textSdileni, pocetNaOdznak, klicNaBajty } from '../src/pwa.js';
import { upozorneniProHodinu } from '../src/push.js';
import { b64url, overOdber, novyVapid, vapidHlavicka, zasifruj, posliPush } from '../src/webpush.js';
import { apiPush, rozesli, klicOdberu, doplnSLimitem } from '../src/worker.js';
import { createECDH, createDecipheriv, hkdfSync, createPublicKey, verify as overPodpis } from 'node:crypto';


let ok = 0, chyby = 0;
const cekajici = [];
const pass = (n) => { console.log(`  ✓ ${n}`); ok++; };
const fail = (n, e) => { console.log(`  ✗ ${n}\n      ${e.message}`); chyby++; };
// Podporuje i asynchronní testy: jinak by jejich selhání prošlo bez povšimnutí.
const t = (nazev, fn) => {
  try {
    const r = fn();
    if (r && typeof r.then === 'function') { cekajici.push(r.then(() => pass(nazev), (e) => fail(nazev, e))); return; }
    pass(nazev);
  } catch (e) { fail(nazev, e); }
};
const cfg = { distributor: 'CEZ', rate: 'D02d', margin: 0, marginPct: 0, systemFees: SYSTEM_FEES,
  kwp: 0, feedIn: 0, baseLoadPerHour: 0, eurCzk: 25 };

console.log('\nceny a tarify:');
// (2 500 spot + 2 179,47 distribuce ČEZ D02d + 121,44 systémové služby + 28,30 daň) × 1,21 = 5 843,34 Kč/MWh
t('kontrolní příklad z cenových výměrů ERÚ 2027: ČEZ D02d, 100 EUR/MWh, kurz 25 = 5,84 Kč', () => {
  const p = toFinalPrices([100], cfg)[0];
  assert.strictEqual(Math.round(p.price * 100) / 100, 5.84);
});
t('systémové složky 0,1497 Kč (ČEPS 121,44 + daň 28,30 Kč/MWh, POZE nula)', () =>
  assert.strictEqual(Math.round(SYSTEM_FEES * 10000) / 10000, 0.1497));
t('ceny distribuce 2027 sedí s cenovým výměrem ERÚ č. 12/2026 (Kč/MWh bez DPH)', () => {
  const mwh = (d, r, k = 'vt') => Math.round(DISTRIBUTORS[d].rates[r][k] * 100000) / 100;
  assert.deepStrictEqual([mwh('CEZ', 'D02d'), mwh('EGD', 'D02d'), mwh('PRE', 'D02d')], [2179.47, 2369.16, 1573.7]);
  assert.deepStrictEqual([mwh('CEZ', 'D57d'), mwh('EGD', 'D57d'), mwh('PRE', 'D57d')], [881.36, 771.08, 558.54]);
  assert.deepStrictEqual([mwh('CEZ', 'D25d', 'nt'), mwh('EGD', 'D25d', 'nt'), mwh('PRE', 'D25d', 'nt')], [137.31, 209.34, 216.41]);
  for (const d of Object.keys(DISTRIBUTORS)) assert.deepStrictEqual(DISTRIBUTORS[d].rates.D27d.vt, DISTRIBUTORS[d].rates.D25d.vt);
});
t('všichni distributoři mají vyplněné sazby', () => {
  for (const [k, d] of Object.entries(DISTRIBUTORS))
    for (const [rk, r] of Object.entries(d.rates)) {
      assert.ok(r.vt > 0, `${k}/${rk} VT`);
      if (r.nt != null) assert.ok(r.nt > 0, `${k}/${rk} NT`);
    }
});
t('rok cen je číslo', () => assert.ok(Number.isInteger(PRICES_YEAR) && PRICES_YEAR >= 2026));
t('dvoutarif: NT levnější než VT', () => {
  const p = toFinalPrices(new Array(24).fill(100), { ...cfg, rate: 'D25d' });
  const nt = DEFAULT_NT_HOURS[8][0];
  const vt = [...Array(24).keys()].find((h) => !DEFAULT_NT_HOURS[8].includes(h));
  assert.ok(p[nt].price < p[vt].price);
});
t('záporný spot cenu sníží', () => {
  const [z, n] = toFinalPrices([-50, 0], cfg);
  assert.ok(z.price < n.price);
});

console.log('\nplánování:');
const eur = [40,35,32,30,31,38,70,95,88,70,55,40,25,20,22,35,60,105,120,110,85,65,55,45];
const ceny = toFinalPrices(eur, cfg);
const nula = new Array(24).fill(0);
t('dělitelná zátěž dostane nejlevnější hodiny', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0,
    appliances: [{ id: 'b', name: 'B', kwh: 6, hours: 3, contiguous: false, priority: 1, enabled: true }] });
  assert.deepStrictEqual(r.plan[0].hours, [12, 13, 14]);
});
t('pračka dostane souvislý blok', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0,
    appliances: [{ id: 'w', name: 'W', kwh: 1.2, hours: 2, contiguous: true, priority: 1, enabled: true }] });
  const h = r.plan[0].hours;
  assert.strictEqual(h[1] - h[0], 1);
});
t('respektuje "hotovo do"', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0,
    appliances: [{ id: 'a', name: 'A', kwh: 8, hours: 4, contiguous: false, latest: 7, priority: 1, enabled: true }] });
  assert.ok(Math.max(...r.plan[0].hours) < 7);
});
t('přebytek z panelů se nezapočítá dvakrát', () => {
  const pv = [...nula]; pv[12] = 3;
  const r = optimize({ prices: ceny, pv, baseLoad: nula, feedIn: 0, appliances: [
    { id: 'a', name: 'A', kwh: 3, hours: 1, contiguous: false, priority: 1, enabled: true },
    { id: 'b', name: 'B', kwh: 3, hours: 1, contiguous: false, priority: 2, enabled: true }] });
  const zdarma = r.plan.filter((p) => p.cost === 0).length;
  assert.strictEqual(zdarma, 1);
});

console.log('\núspory ze skutečných cen:');
const historie = Array.from({ length: 20 }, (_, d) => ({
  date: `2026-09-${String(d + 1).padStart(2, '0')}`, eurCzk: 24.5,
  eur: eur.map((e) => e * (1 + Math.sin(d) * 0.2)), pv: nula,
}));
const apps = PROFILY.bojler.appliances;
t('backtest spočítá všechny dny', () => assert.strictEqual(backtest(historie, cfg, apps).dayCount, 20));
t('úspora je kladná a konečná', () => {
  const b = backtest(historie, cfg, apps);
  assert.ok(b.perMonth > 0 && Number.isFinite(b.perMonth));
});
t('měsíc = denní průměr × 30', () => {
  const b = backtest(historie, cfg, apps);
  assert.ok(Math.abs(b.perMonth - b.perDay * 30) < 1e-9);
});
t('prázdná historie nespadne a nedá NaN', () => {
  const b = backtest([], cfg, apps);
  assert.strictEqual(b.dayCount, 0);
  assert.ok(Number.isFinite(b.perMonth) && Number.isFinite(b.projectedYear));
});
t('neúplný den se přeskočí', () =>
  assert.strictEqual(backtest([{ date: 'x', eurCzk: 25, eur: [1, 2, 3] }], cfg, apps).dayCount, 0));
t('všechny předvolby mají spotřebiče a spočítají se', () => {
  assert.ok(PROFILY[VYCHOZI_PROFIL]);
  for (const [k, p] of Object.entries(PROFILY)) {
    assert.ok(p.appliances.length > 0, k);
    assert.ok(backtest(historie, cfg, p.appliances).perMonth >= 0, k);
  }
});

console.log('\nco zapnout teď:');
const bojler = { id: 'b', name: 'Bojler', hours: [12, 13, 14] };
t('ve 13:20 zapni teď, levně do 15:00', () => {
  const a = actionFor(bojler, 13, 20, true);
  assert.strictEqual(a.kind, 'now'); assert.strictEqual(a.until, 15);
});
t('v 9:30 odpočet za 2 h 30 min', () =>
  assert.strictEqual(odpocet(actionFor(bojler, 9, 30, true).mins), 'za 2 h 30 min'));
t('večer už hotovo', () => assert.strictEqual(actionFor(bojler, 20, 0, true).kind, 'done'));

console.log('\nnejlevnější okno a kalendář:');
const d0 = toFinalPrices(Array.from({ length: 24 }, (_, h) => (h === 23 ? 1 : 150)), cfg);
const d1 = toFinalPrices(Array.from({ length: 24 }, (_, h) => (h < 2 ? 1 : 150)), cfg);
t('okno přes půlnoc', () => assert.strictEqual(oknoPopis(cheapestWindow(d0, d1, 20, 3)), 'dnes 23:00 až zítra 02:00'));
t('bez zítřka pozdě večer nic nevymýšlí', () => assert.strictEqual(cheapestWindow(d0, null, 23, 3), null));
t('kalendář: blok do půlnoci nekončí neplatným 24:00', () => {
  const ics = buildIcs([{ id: 'x', name: 'X', hours: [22, 23] }], '2026-09-25');
  assert.ok(ics.includes('T235900') && !ics.includes('T240000'));
});
t('časy se sloučí do bloků', () => assert.strictEqual(hoursLabel([0, 1, 22, 23]), '00:00–02:00, 22:00–24:00'));

console.log('\nsběr dat:');
t('96 čtvrthodin → 24 hodin, průměr', () => {
  const h = naHodiny(Array.from({ length: 96 }, (_, i) => ({ eurMwh: 100 + (i % 4) * 10 })));
  assert.strictEqual(h.length, 24); assert.strictEqual(h[0].eurMwh, 115);
});
t('změna času: 92 → 23 a 100 → 25 hodin', () => {
  assert.strictEqual(naHodiny(Array.from({ length: 92 }, () => ({ eurMwh: 1 }))).length, 23);
  assert.strictEqual(naHodiny(Array.from({ length: 100 }, () => ({ eurMwh: 1 }))).length, 25);
});
t('hodinová data zůstanou beze změny', () => assert.strictEqual(naHodiny(Array.from({ length: 24 }, () => ({ eurMwh: 1 }))).length, 24));
t('český čas po půlnoci UTC (léto)', () => assert.strictEqual(prahaDatum(0, new Date('2026-09-25T22:30:00Z')), '2026-09-26'));
t('český čas v zimě', () => assert.strictEqual(prahaDatum(0, new Date('2026-01-15T22:30:00Z')), '2026-01-15'));
t('předpověď slunce se bere pro správný den, ne prvních 24 hodin', () => {
  const casy = ['2026-09-24T23:00', '2026-09-25T00:00', '2026-09-25T01:00', '2026-09-26T00:00'];
  assert.deepStrictEqual(vyberDen(casy, [9, 1, 2, 7], '2026-09-25'), [1, 2]);
});

console.log('\nrůzné:');
t('české skloňování dnů', () => { assert.strictEqual(dni(1), '1 den'); assert.strictEqual(dni(3), '3 dny'); assert.strictEqual(dni(7), '7 dní'); });
t('barevné stupně bez dělení nulou', () => assert.strictEqual(tier(3, 3, 3), 2));
t('výjimečný den se pozná jen s dost historií', () => {
  const h = Array.from({ length: 20 }, () => ({ spread: 3 }));
  assert.strictEqual(dayCharacter([{ price: 1 }, { price: 10 }], h).kind, 'big');
  assert.strictEqual(dayCharacter([{ price: 1 }, { price: 10 }], h.slice(0, 3)).kind, 'unknown');
});


console.log('\nzáložní zdroj ENTSO-E:');
const od = prazskaPulnocUtc('2026-09-25'), doC = prazskaPulnocUtc('2026-09-26');
t('česká půlnoc v UTC v létě i v zimě', () => {
  assert.strictEqual(new Date(od).toISOString(), '2026-09-24T22:00:00.000Z');
  assert.strictEqual(new Date(prazskaPulnocUtc('2026-01-15')).toISOString(), '2026-01-14T23:00:00.000Z');
});
t('den změny času má 23 a 25 hodin', () => {
  assert.strictEqual((prazskaPulnocUtc(dalsiDen('2026-03-29')) - prazskaPulnocUtc('2026-03-29')) / 36e5, 23);
  assert.strictEqual((prazskaPulnocUtc(dalsiDen('2026-10-25')) - prazskaPulnocUtc('2026-10-25')) / 36e5, 25);
});
const entsoeXml = (() => {
  let p = '';
  for (let i = 1; i <= 96; i++) if (i % 4 === 1) p += `<Point><position>${i}</position><price.amount>${100 + Math.floor((i - 1) / 4)}</price.amount></Point>`;
  return `<Publication_MarketDocument><TimeSeries><curveType>A03</curveType><Period><timeInterval><start>2026-09-24T22:00Z</start><end>2026-09-25T22:00Z</end></timeInterval><resolution>PT15M</resolution>${p}</Period></TimeSeries></Publication_MarketDocument>`;
})();
t('vynechané body doplní předchozí cenou (křivka A03)', () => {
  const h = zpracujEntsoe(entsoeXml, od, doC);
  assert.strictEqual(h.length, 24);
  assert.ok(h.every((x, i) => x.eurMwh === 100 + i));
});
t('prázdná odpověď ENTSO-E je chyba, ne nuly', () =>
  assert.throws(() => zpracujEntsoe('<Acknowledgement_MarketDocument><text>No matching data found</text></Acknowledgement_MarketDocument>', od, doC), /No matching/));
t('když OTE jede, záloha se nevolá', async () => {
  const r = await stahniCeny('2026-09-25', { token: 'x', ote: async () => [{ hour: 0, eurMwh: 1 }], entsoe: async () => { throw new Error('nevolat'); } });
  assert.strictEqual(r.zdroj, 'OTE');
});

console.log('\nkalendář k odběru:');
const dnyFeed = [
  { date: '2026-09-25', prices: toFinalPrices(eur, cfg) },
  { date: '2026-09-26', prices: toFinalPrices(eur.map((e) => e * 1.1), cfg) },
];
const feed = buildFeedIcs({ nazev: 'Dům s bojlerem', dny: dnyFeed, appliances: PROFILY.bojler.appliances, cfg });
t('platný kalendář s řádky CRLF', () => {
  assert.ok(feed.startsWith('BEGIN:VCALENDAR\r\n') && feed.trimEnd().endsWith('END:VCALENDAR'));
  assert.ok(!/[^\r]\n/.test(feed), 'řádek bez CR');
});
t('žádný řádek nemá přes 75 bajtů', () => {
  const enc = new TextEncoder();
  for (const r of feed.split('\r\n')) assert.ok(enc.encode(r).length <= 75, `dlouhý řádek: ${r}`);
});
t('obsahuje oba dny a stálé identifikátory událostí', () => {
  assert.ok(feed.includes('UID:bojler-20260925-0@kdy-zapnout'));
  assert.ok(feed.includes('UID:bojler-20260926-0@kdy-zapnout'));
});
t('čárky v textu jsou ošetřené', () => assert.ok(/DESCRIPTION:[^\r]*\\,/.test(feed)));
t('výjimečný den přidá celodenní upozornění', () => {
  const klid = Array.from({ length: 20 }, () => ({ spread: 1.2 }));
  const f = buildFeedIcs({ nazev: 'X', dny: dnyFeed.slice(0, 1), appliances: PROFILY.bojler.appliances, historie: klid, cfg });
  assert.ok(f.includes('DTSTART;VALUE=DATE:20260925'));
});
t('bez historie žádné upozornění nevymýšlí', () => assert.ok(!feed.includes('VALUE=DATE')));

console.log('\npřehledy a export:');
t('měsíční přehled seskupí dny podle měsíců', () => {
  const m = mesicniPrehled([
    { date: '2026-08-30', savedVsAverage: 10 }, { date: '2026-08-31', savedVsAverage: 5 },
    { date: '2026-09-01', savedVsAverage: 7 }], { '2026-08-30': 4, '2026-08-31': 6, '2026-09-01': 5 });
  assert.strictEqual(m.length, 2);
  assert.strictEqual(m[0].usetreno, 15); assert.strictEqual(m[0].prumerCen, 5);
});
t('CSV pro český Excel: BOM, středník, desetinná čárka', () => {
  const c = csvHodiny([{ date: '2026-09-25', prices: toFinalPrices([100], cfg) }]);
  assert.ok(c.startsWith('\uFEFF'));
  assert.ok(c.includes(';') && /5,84/.test(c));
});
t('CSV úspor má hlavičku a řádek za každý den', () =>
  assert.strictEqual(csvDny(backtest(historie, cfg, apps).days).split('\r\n').length, 21));

console.log('\npremium a nastavení:');
t('režim premium je platná hodnota', () => assert.ok(['zdarma', 'placene'].includes(PREMIUM_REZIM)));
t('placený režim nesmí jít ven bez odkazu na platbu', () => {
  if (PREMIUM_REZIM === 'placene') assert.ok(PLATBA_URL.startsWith('https://'), 'chybí PLATBA_URL, funkce by nešly odemknout');
});
t('v režimu zdarma je premium odemčené', () => { if (PREMIUM_REZIM === 'zdarma') assert.strictEqual(jePremium(), true); });
t('seznam funkcí má bezplatné i premium', () => {
  assert.ok(FUNKCE.some((f) => f.premium) && FUNKCE.some((f) => !f.premium));
  assert.strictEqual(new Set(FUNKCE.map((f) => f.id)).size, FUNKCE.length);
});
t('dodavatelé mají platnou přirážku a zdroj', () => {
  for (const d of DODAVATELE) {
    assert.ok(d.id && d.nazev, 'chybí id nebo název');
    assert.ok(Number.isFinite(d.marze) && d.marze >= 0 && d.marze < 5, `${d.nazev}: podezřelá přirážka ${d.marze}`);
    assert.ok(d.zdroj, `${d.nazev}: chybí zdroj, odkud je cena`);
  }
});

console.log('\nsouběh a limit příkonu:');
const pr = { ...SABLONY.pracka, id: 'pracka', conflicts: ['mycka'], enabled: true, earliest: 0, latest: 24 };
const my = { ...SABLONY.mycka, id: 'mycka', conflicts: ['pracka'], enabled: true };
const prekryv = (a, b) => a.hours.some((h) => b.hours.includes(h));
t('bez zákazu pračka a myčka klidně poběží naráz (stejné levné hodiny)', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0,
    appliances: [{ ...pr, conflicts: [] }, { ...my, conflicts: [] }] });
  assert.ok(prekryv(r.plan[0], r.plan[1]));
});
t('se zákazem souběhu se nepřekryjí', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0, appliances: [pr, my] });
  assert.ok(!prekryv(r.plan[0], r.plan[1]), `${r.plan[0].hours} × ${r.plan[1].hours}`);
});
t('zákaz platí, i když ho má zapsaný jen jeden z nich', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0, appliances: [pr, { ...my, conflicts: [] }] });
  assert.ok(!prekryv(r.plan[0], r.plan[1]));
});
t('posunutý spotřebič ví proč a kolik to stojí navíc', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0, appliances: [pr, my] });
  const pos = r.plan.find((p) => p.posunuto);
  assert.ok(pos, 'nikdo nebyl posunut');
  assert.ok(pos.posunuto.soubeh.length === 1 && pos.priplatek > 0);
});
t('limit příkonu: dva spotřebiče po 2 kW se při limitu 3,5 kW nepotkají', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: new Array(24).fill(0.3), feedIn: 0, maxKw: 3.5,
    appliances: [{ ...pr, conflicts: [] }, { ...my, conflicts: [] }] });
  assert.ok(!prekryv(r.plan[0], r.plan[1]));
  assert.ok(r.spicka <= 3.5 + 1e-9, `špička ${r.spicka}`);
});
t('posun kvůli limitu se označí jako limit', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0, maxKw: 3,
    appliances: [{ ...pr, conflicts: [] }, { ...my, conflicts: [] }] });
  assert.ok(r.plan.some((p) => p.posunuto?.limit));
});
t('spotřebič silnější než limit je nesplnitelný s důvodem', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0, maxKw: 3,
    appliances: [{ ...SABLONY.auto, id: 'auto', conflicts: [], enabled: true }] });
  assert.strictEqual(r.plan[0].infeasible, true); assert.strictEqual(r.plan[0].duvod, 'prikon');
});
t('když se kvůli souběhu nevejde do okna, řekne to', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0, appliances: [
    { ...pr, earliest: 10, latest: 12, priority: 1 }, { ...my, earliest: 10, latest: 12, priority: 2 }] });
  const x = r.plan.find((p) => p.infeasible);
  assert.ok(x && x.duvod === 'omezeni' && x.omezeni.soubeh.length === 1);
});
t('bez omezení se plán nezměnil proti dřívějšku', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0,
    appliances: [{ id: 'b', name: 'B', kwh: 6, hours: 3, contiguous: false, priority: 1, enabled: true }] });
  assert.deepStrictEqual(r.plan[0].hours, [12, 13, 14]);
  assert.strictEqual(r.plan[0].posunuto, null);
});
t('den se 23 hodinami (změna času) nedá NaN', () => {
  const c23 = toFinalPrices(eur.slice(0, 23), cfg);
  const r = optimize({ prices: c23, pv: nula, baseLoad: nula, feedIn: 0,
    appliances: [{ ...SABLONY.bojler, id: 'b', enabled: true, latest: 24 }] });
  assert.ok(Number.isFinite(r.plan[0].cost) && r.plan[0].hours.every((h) => h < 23));
});
t('příkon menší než spotřeba za hodinu se opraví', () => {
  const r = optimize({ prices: ceny, pv: nula, baseLoad: nula, feedIn: 0,
    appliances: [{ id: 'x', name: 'X', kwh: 6, hours: 2, kw: 1, contiguous: false, priority: 1, enabled: true }] });
  assert.strictEqual(r.plan[0].kw, 3);
});
t('úspora s limitem není větší než bez něj', () => {
  const a = [{ ...pr, conflicts: [] }, { ...my, conflicts: [] }, { ...SABLONY.bojler, id: 'b', conflicts: [], enabled: true }];
  const bez = backtest(historie, cfg, a).perMonth;
  const s = backtest(historie, { ...cfg, maxKw: 3.5 }, a).perMonth;
  assert.ok(s <= bez + 1e-9, `${s} > ${bez}`);
});

t('rozpis výroby z panelů po hodinách sedí s celkovým součtem', () => {
  const pv = [...nula]; pv[12] = 1.5; pv[13] = 0.2;
  const r = optimize({ prices: ceny, pv, baseLoad: nula, feedIn: 0,
    appliances: [{ ...SABLONY.bojler, id: 'b', conflicts: [], enabled: true }] });
  const p = r.plan[0];
  const soucet = Object.values(p.pvPoHodinach).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(soucet - p.pvUsed) < 1e-9);
  assert.ok(p.pvPoHodinach[12] >= p.naHodinu * 0.5 && p.pvPoHodinach[13] < p.naHodinu * 0.5);
});

console.log('\nsrovnání s fixním tarifem:');
t('drahý fix: spot vyjde levněji, kladný rozdíl', () => {
  const b = backtest(historie, cfg, apps);
  const sr = srovnaniSFixem(b, 9);
  assert.ok(sr.rozdil > 0 && Math.abs(sr.fixMesicne - 9 * b.kwhPerMonth) < 1e-9);
});
t('levný fix: spot vyjde dráž, záporný rozdíl', () => assert.ok(srovnaniSFixem(backtest(historie, cfg, apps), 1).rozdil < 0));
t('bez zadaného fixu žádné srovnání nevymýšlí', () => {
  const b = backtest(historie, cfg, apps);
  assert.strictEqual(srovnaniSFixem(b, null), null); assert.strictEqual(srovnaniSFixem(b, 0), null);
});

console.log('\núpravy seznamu spotřebičů:');
t('zákaz souběhu se nastaví i zruší na obou stranách', () => {
  let l = [{ id: 'a', conflicts: [] }, { id: 'b', conflicts: [] }];
  l = prepniKonflikt(l, 'a', 'b');
  assert.deepStrictEqual([l[0].conflicts, l[1].conflicts], [['b'], ['a']]);
  l = prepniKonflikt(l, 'b', 'a');
  assert.deepStrictEqual([l[0].conflicts, l[1].conflicts], [[], []]);
});
t('odebraný spotřebič zmizí i ze zákazů ostatních', () => {
  const l = odeberSpotrebic([{ id: 'a', conflicts: ['b'] }, { id: 'b', conflicts: ['a'] }], 'b');
  assert.deepStrictEqual(l, [{ id: 'a', conflicts: [] }]);
});
t('nový spotřebič ze šablony má jedinečné id', () => {
  const s1 = novySpotrebic('susicka', []);
  const s2 = novySpotrebic('susicka', [s1]);
  assert.strictEqual(s1.id, 'susicka'); assert.strictEqual(s2.id, 'susicka2'); assert.strictEqual(s2.kw, 2.5);
});
t('staré uložené spotřebiče dostanou příkon podle šablony', () => {
  const [x] = doplnSpotrebice([{ id: 'bojler', name: 'Bojler', kwh: 6, hours: 3 }]);
  assert.strictEqual(x.kw, 2); assert.deepStrictEqual(x.conflicts, []);
});
t('neplatné odkazy v zákazech se při načtení vyčistí', () => {
  const [x] = doplnSpotrebice([{ id: 'a', kwh: 1, hours: 1, conflicts: ['neexistuje'] }]);
  assert.deepStrictEqual(x.conflicts, []);
});
t('všechny šablony jsou fyzikálně možné (příkon ≥ spotřeba za hodinu)', () => {
  for (const [k, v] of Object.entries(SABLONY)) assert.ok(v.kw >= v.kwh / v.hours - 1e-9, k);
});

console.log('\nTelegram:');
const zitraCeny = toFinalPrices(eur, cfg);
t('nejlevnější okno 3 hodin', () => { const o = nejlevnejsiOkno(zitraCeny, 3); assert.strictEqual(o.od, 12); assert.strictEqual(o.do, 15); });
t('zpráva má den v týdnu, okno, nejdražší hodinu a odkaz', () => {
  const z = zpravaNaDen('2026-10-06', zitraCeny, { kind: 'normal' }, 'https://x.github.io/kdy-zapnout/');
  assert.ok(z.includes('úterý 6. 10.') && z.includes('12:00–15:00') && z.includes('Nejdráž v 18:00') && z.includes('https://x.github.io'));
});
t('výjimečný den se ve zprávě zmíní', () =>
  assert.ok(zpravaNaDen('2026-10-06', zitraCeny, { kind: 'big', today: 6.2, median: 3 }, '').includes('Výjimečně rozkolísaný')));
t('bez nastavení se nic neposílá', async () => {
  const r = await posliZpravu('x', { token: '', chat: '' });
  assert.strictEqual(r.odeslano, false);
});
t('odeslání volá Telegram se správnými údaji', async () => {
  let volano;
  const r = await posliZpravu('ahoj', { token: 'T', chat: '@kanal', fetchFn: async (u, o) => { volano = { u, o }; return { ok: true, json: async () => ({ ok: true }) }; } });
  assert.ok(r.odeslano && volano.u.endsWith('/botT/sendMessage'));
  assert.deepStrictEqual(JSON.parse(volano.o.body).chat_id, '@kanal');
});
t('odmítnutí Telegramem je chyba s vysvětlením', async () => {
  await assert.rejects(posliZpravu('x', { token: 'T', chat: 'c', fetchFn: async () => ({ ok: false, status: 400, json: async () => ({ ok: false, description: 'chat not found' }) }) }), /chat not found/);
});

console.log('\nadresa webu a instalace do telefonu:');
t('adresa z repozitáře, vlastník malými písmeny', () =>
  assert.strictEqual(adresaWebu({ GITHUB_REPOSITORY: 'Jakub/kdy-zapnout' }, ''), 'https://jakub.github.io/kdy-zapnout/'));
t('vlastní doména má přednost a dostane lomítko', () =>
  assert.strictEqual(adresaWebu({ SITE_URL: 'https://kdyzapnout.cz', GITHUB_REPOSITORY: 'a/b' }, 'https://jina.cz/'), 'https://kdyzapnout.cz/'));
t('repozitář jmeno.github.io leží na kořeni domény', () =>
  assert.strictEqual(adresaWebu({ GITHUB_REPOSITORY: 'Jakub/jakub.github.io' }, ''), 'https://jakub.github.io/'));
t('bez proměnných a bez výchozí adresy prázdná adresa', () => assert.strictEqual(adresaWebu({}, ''), ''));
t('bez proměnných platí adresa z nastavení (Cloudflare build)', () => {
  assert.strictEqual(adresaWebu({ GITHUB_REPOSITORY: 'a/b' }, 'https://kdyzapnout.example.workers.dev'), 'https://kdyzapnout.example.workers.dev/');
  assert.ok(adresaWebu({}).startsWith('https://'), 'WEB_ADRESA v nastaveni.js má být plná https adresa');
});
t('manifest aplikace je platný a ikony existují', () => {
  const m = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.ok(m.name && m.start_url && m.display === 'standalone');
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(existsSync(new URL(`../public/${i.src}`, import.meta.url)), `chybí ${i.src}`);
});
t('obrázek pro sdílení a ikona pro iPhone existují', () => {
  for (const f of ['og.png', 'apple-touch-icon.png', 'sw.js']) assert.ok(existsSync(new URL(`../public/${f}`, import.meta.url)), f);
});

console.log('\npřenos nastavení odkazem:');
const vzor = {
  profil: 'vlastni',
  cfg: { distributor: 'PRE', rate: 'D25d', margin: 0.35, kwp: 5, feedIn: 0.6, flatPrice: 7.5, baseLoadPerHour: 0.3, ntHours: [0, 1, 2, 13], dodavatel: 'vlastni', maxKw: 3.5 },
  appliances: [
    { id: 'pracka', name: 'Pračka v koupelně', kwh: 1.2, hours: 2, kw: 2, contiguous: true, earliest: 6, latest: 22, priority: 30, enabled: true, conflicts: ['susicka'] },
    { id: 'susicka', name: 'Sušička', kwh: 2.5, hours: 2, kw: 2.5, contiguous: true, earliest: 6, latest: 22, priority: 35, enabled: false, conflicts: ['pracka'] },
  ],
};
t('nastavení projde odkazem tam a zpět beze ztráty (i s diakritikou)', () => {
  const z = zakodujNastaveni(vzor);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(z), 'v odkazu jsou nepovolené znaky');
  assert.deepStrictEqual(dekodujNastaveni(z), vzor);
});
t('odkaz je dost krátký na QR kód', () => assert.ok(zakodujNastaveni(vzor).length < 600, `${zakodujNastaveni(vzor).length} znaků`));
t('poškozený odkaz je srozumitelná chyba', () => assert.throws(() => dekodujNastaveni('nesmysl!!'), /poškozený/));
t('podvržené hodnoty se omezí na rozumné meze', () => {
  const zly = btoa(JSON.stringify([1, 'x', ['XXX', 'ZZZ', 999, -5, 1, 1e9, 1, [99, -1, 3], 'a', 0.01],
    [['a b<script>', 'x'.repeat(500), -1, 99, 0, 1, -3, 99, 0, 1, ['neni', 'a b<script>']]]])).replace(/=+$/, '');
  const d = dekodujNastaveni(zly);
  assert.strictEqual(d.cfg.distributor, 'CEZ'); assert.strictEqual(d.cfg.rate, 'D02d');
  assert.strictEqual(d.cfg.margin, 5); assert.strictEqual(d.cfg.kwp, 0); assert.deepStrictEqual(d.cfg.ntHours, [3]);
  assert.strictEqual(d.cfg.maxKw, 0.5);
  const s = d.appliances[0];
  assert.strictEqual(s.id, 'abscript'); assert.strictEqual(s.name.length, 60); assert.strictEqual(s.hours, 24);
  assert.deepStrictEqual(s.conflicts, []);
});
t('nejvýš 20 spotřebičů, i když jich odkaz nese víc', () => {
  const mnoho = { ...vzor, appliances: Array.from({ length: 40 }, (_, i) => ({ ...vzor.appliances[0], id: `s${i}`, conflicts: [] })) };
  assert.strictEqual(dekodujNastaveni(zakodujNastaveni(mnoho)).appliances.length, 20);
});


console.log('\nplán: časové okno spotřebiče:');
const ceny24 = (fn) => toFinalPrices(Array.from({ length: 24 }, (_, h) => fn(h)), cfg);
t('pračka 6–22: plán řekne, že v noci by vyšla levněji a kolik', () => {
  const c = ceny24((h) => (h < 5 ? 50 : h >= 20 ? 120 : 200));
  const { plan } = optimize({ prices: c, pv: nula, baseLoad: nula, feedIn: 0, appliances: [{ ...SABLONY.pracka, id: 'p', enabled: true }] });
  assert.deepStrictEqual(plan[0].hours, [20, 21]);
  assert.ok(plan[0].oknoOmezilo, 'chybí vysvětlení');
  assert.strictEqual(plan[0].oknoOmezilo.od, 6); assert.strictEqual(plan[0].oknoOmezilo.do, 22);
  assert.ok(plan[0].oknoOmezilo.priplatek > 0.5);
  assert.deepStrictEqual(plan[0].oknoOmezilo.hodiny, [0, 1]);
});
t('okno nic nestojí → žádné vysvětlení', () => {
  const c = ceny24((h) => (h === 12 || h === 13 ? 10 : 200));
  const { plan } = optimize({ prices: c, pv: nula, baseLoad: nula, feedIn: 0, appliances: [{ ...SABLONY.pracka, id: 'p', enabled: true }] });
  assert.strictEqual(plan[0].oknoOmezilo, null);
});
t('spotřebič bez okna (0–24) vysvětlení nemá', () => {
  const { plan } = optimize({ prices: ceny24((h) => h * 10), pv: nula, baseLoad: nula, feedIn: 0, appliances: [{ ...SABLONY.mycka, id: 'm', enabled: true }] });
  assert.strictEqual(plan[0].oknoOmezilo, null);
});
t('planDne počítá stejně jako stránka (výchozí D02d, přirážka dodavatele)', () => {
  const den = { eur: Array.from({ length: 24 }, (_, h) => 100 + h), eurCzk: 25, pv: nula };
  const a = [{ ...SABLONY.bojler, id: 'b', conflicts: [], enabled: true }];
  const p = planDne(den, {}, a);
  const ruc = optimize({ prices: toFinalPrices(den.eur, { ...VYCHOZI_NASTAVENI, eurCzk: 25 }), pv: nula,
    baseLoad: new Array(24).fill(VYCHOZI_NASTAVENI.baseLoadPerHour), feedIn: VYCHOZI_NASTAVENI.feedIn, appliances: a });
  assert.deepStrictEqual(p.plan[0].hours, ruc.plan[0].hours);
  assert.strictEqual(efektivniMarze({ dodavatel: 'x' }, [{ id: 'x', marze: 0.4 }]), 0.4);
  assert.strictEqual(efektivniMarze({ dodavatel: 'vlastni', margin: '0.3' }), 0.3);
});
t('bloky hodin: [3,4,23] → 3–5 a 23–24', () => assert.deepStrictEqual(blokyHodin([23, 3, 4]), [[3, 5], [23, 24]]));

console.log('\naplikace v telefonu:');
t('iPhone, iPad (hlásí se jako Mac s dotykem) a ne Mac', () => {
  assert.ok(jeIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'));
  assert.ok(jeIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5));
  assert.ok(!jeIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0));
  assert.ok(!jeIos('Mozilla/5.0 (Linux; Android 15)', 5));
});
t('nabídka instalace: nainstalováno/zavřeno nic, Chrome okno, iPhone návod', () => {
  const ted = 1e12;
  assert.strictEqual(nabidkaInstalace({ standalone: true, maPrompt: true, ted }), null);
  assert.strictEqual(nabidkaInstalace({ maPrompt: true, skrytoDo: String(skrytDo(ted)), ted }), null);
  assert.strictEqual(nabidkaInstalace({ maPrompt: true, skrytoDo: String(ted - 1), ted }), 'prompt');
  assert.strictEqual(nabidkaInstalace({ ios: true, ted }), 'ios');
  assert.strictEqual(nabidkaInstalace({ ted }), null);
  assert.strictEqual(skrytDo(0, 30), 30 * 86400000);
});
t('sdílení: úspora jen když je spočítaná', () => {
  assert.ok(!textSdileni(undefined).includes('Kč měsíčně'));
  assert.ok(!textSdileni(3).includes('Kč měsíčně'));
  assert.ok(textSdileni(468.4).includes('468 Kč měsíčně'));
});
t('odznak = kolik spotřebičů běží teď', () =>
  assert.strictEqual(pocetNaOdznak([{ kind: 'now' }, { kind: 'later' }, { kind: 'now' }, { kind: 'done' }]), 2));
t('manifest: id, zkratky a screenshoty, které opravdu existují', () => {
  const m = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.ok(m.id && m.display === 'standalone');
  assert.ok(m.shortcuts.length >= 2 && m.shortcuts.every((s) => s.url.startsWith('./')));
  for (const s of [...m.icons, ...m.screenshots]) assert.ok(existsSync(new URL(`../public/${s.src}`, import.meta.url)), `chybí ${s.src}`);
  assert.ok(m.screenshots.some((s) => s.form_factor === 'narrow') && m.screenshots.some((s) => s.form_factor === 'wide'));
});
t('service worker: nová mezipaměť, upozornění a klepnutí', () => {
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  for (const k of ["'push'", "'notificationclick'", 'showNotification', "startsWith('/api/')"]) assert.ok(sw.includes(k), `sw.js: ${k}`);
});

console.log('\nupozornění: co a kdy poslat:');
const denPush = { eurCzk: 25, pv: nula, eur: Array.from({ length: 24 }, (_, h) => (h >= 2 && h < 5 ? 20 : h === 20 || h === 21 ? 60 : 200)) };
const nastPush = { cfg: {}, appliances: [{ ...SABLONY.bojler, id: 'b', conflicts: [], enabled: true }, { ...SABLONY.pracka, id: 'p', conflicts: [], enabled: true }] };
t('pět minut před startem pračky (20:00)', () => {
  const z = upozorneniProHodinu({ hodina: 20, dnes: denPush, nastaveni: nastPush });
  assert.strictEqual(z.length, 1);
  assert.ok(z[0].title.includes('Pračka') && z[0].body.includes('20:00–22:00'), JSON.stringify(z));
});
t('v hodině, kdy nic nezačíná, nic', () => assert.deepStrictEqual(upozorneniProHodinu({ hodina: 15, dnes: denPush, nastaveni: nastPush }), []));
t('noční klid: ve 2:00 nic, ve 21:55 souhrn noci (i ze zítřka)', () => {
  assert.deepStrictEqual(upozorneniProHodinu({ hodina: 2, dnes: denPush, nastaveni: nastPush }), []);
  const z = upozorneniProHodinu({ hodina: 22, dnes: denPush, zitra: denPush, nastaveni: nastPush });
  assert.strictEqual(z.length, 1);
  assert.strictEqual(z[0].tag, 'noc');
  assert.ok(z[0].body.includes('Bojler 2:00–5:00'), z[0].body);
});
t('bez nočního klidu přijde zpráva i ve 2:00', () => {
  const z = upozorneniProHodinu({ hodina: 2, dnes: denPush, nastaveni: nastPush, nerusit: false });
  assert.ok(z[0]?.title.includes('Bojler'));
});
t('vypnutý spotřebič se nehlásí', () => {
  const n = { ...nastPush, appliances: nastPush.appliances.map((a) => ({ ...a, enabled: a.id !== 'p' })) };
  assert.deepStrictEqual(upozorneniProHodinu({ hodina: 20, dnes: denPush, nastaveni: n }), []);
});

console.log('\nupozornění: šifrování a podpis (Web Push):');
const uaKlic = createECDH('prime256v1'); uaKlic.generateKeys();
const uaAuth = Buffer.from('0123456789abcdef');
const subTest = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: b64url.zakoduj(uaKlic.getPublicKey()), auth: b64url.zakoduj(uaAuth) } };
/** Dešifrování aes128gcm nezávisle přes node:crypto – tak, jak to dělá prohlížeč. */
function desifruj(telo) {
  const b = Buffer.from(telo);
  const sul = b.subarray(0, 16), idlen = b[20], asPub = b.subarray(21, 21 + idlen), sifra = b.subarray(21 + idlen);
  const sdilene = uaKlic.computeSecret(asPub);
  const ikm = Buffer.from(hkdfSync('sha256', sdilene, uaAuth, Buffer.concat([Buffer.from('WebPush: info\0'), uaKlic.getPublicKey(), asPub]), 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, sul, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, sul, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(sifra.subarray(-16));
  const otevreno = Buffer.concat([d.update(sifra.subarray(0, -16)), d.final()]);
  assert.strictEqual(otevreno[otevreno.length - 1], 2, 'chybí oddělovač posledního záznamu');
  return otevreno.subarray(0, -1).toString('utf8');
}
t('zpráva jde rozšifrovat jen klíčem prohlížeče (RFC 8291)', async () => {
  const telo = await zasifruj(subTest, 'Za 5 minut zapni: Pračka 🧺');
  assert.strictEqual(desifruj(telo), 'Za 5 minut zapni: Pračka 🧺');
});
t('VAPID: platný podpis ES256, publikum = push služba', async () => {
  const v = await novyVapid();
  const h = await vapidHlavicka(subTest.endpoint, { ...v, kontakt: 'https://kdyzapnout.example/' }, 1e12);
  const [hlav, telo, podpis] = h.match(/t=([^,]+)/)[1].split('.');
  const pub = b64url.dekoduj(v.verejny);
  const klic = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64url.zakoduj(pub.slice(1, 33)), y: b64url.zakoduj(pub.slice(33)) }, format: 'jwk' });
  assert.ok(overPodpis('sha256', Buffer.from(`${hlav}.${telo}`), { key: klic, dsaEncoding: 'ieee-p1363' }, Buffer.from(b64url.dekoduj(podpis))));
  const c = JSON.parse(Buffer.from(b64url.dekoduj(telo)).toString());
  assert.strictEqual(c.aud, 'https://fcm.googleapis.com'); assert.strictEqual(c.exp, 1e9 + 12 * 3600);
  assert.ok(h.endsWith(`k=${v.verejny}`));
  assert.strictEqual(klicNaBajty(v.verejny).length, 65);
});
t('odběr jen od známých push služeb a s platnými klíči', () => {
  assert.strictEqual(overOdber(subTest).endpoint, subTest.endpoint);
  assert.ok(overOdber({ ...subTest, endpoint: 'https://web.push.apple.com/QG' }));
  for (const endpoint of ['https://evil.example/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.cz/x', 'nic'])
    assert.throws(() => overOdber({ ...subTest, endpoint }), endpoint);
  assert.throws(() => overOdber({ ...subTest, keys: { ...subTest.keys, auth: 'AAAA' } }));
});
t('neplatný odběr (410) se má smazat', async () => {
  const v = await novyVapid();
  const r = await posliPush(subTest, { title: 'x' }, { ...v, kontakt: 'https://x/' }, { fetchFn: async () => new Response(null, { status: 410 }) });
  assert.deepStrictEqual([r.ok, r.zrusit], [false, true]);
});

console.log('\nupozornění: Worker (KV v paměti):');
function kvPamet() {
  const m = new Map();
  return { m,
    async get(k, typ) { const v = m.get(k); return v == null ? null : typ === 'json' ? JSON.parse(v) : v; },
    async put(k, v) { m.set(k, v); }, async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; } };
}
const envTest = async () => ({ ODBERY: kvPamet(), VAPID_SOUKROMY: (await novyVapid()).soukromy, PUSH_KLIC: (await novyVapid()).verejny });
const pozadavek = (cesta, telo, origin = 'https://kdyzapnout.example') => new Request(`https://kdyzapnout.example/api/push/${cesta}`,
  { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(telo) });
const nastText = zakodujNastaveni({ profil: 'vlastni', cfg: VYCHOZI_NASTAVENI, appliances: nastPush.appliances });
t('bez KV a klíčů je API vypnuté (503) a web jede dál', async () => {
  const r = await apiPush(pozadavek('odber', {}), {});
  assert.strictEqual(r.status, 503);
  assert.strictEqual(await apiPush(new Request('https://kdyzapnout.example/data/latest.json'), {}), null);
});
t('odběr: uloží se, cizí web a nesmysly se odmítnou, odhlášení smaže', async () => {
  const env = await envTest();
  assert.strictEqual((await apiPush(pozadavek('odber', { sub: subTest, nastaveni: nastText }), env)).status, 204);
  const ulozeno = JSON.parse(env.ODBERY.m.get(await klicOdberu(subTest.endpoint)));
  assert.strictEqual(ulozeno.nerusit, true); assert.strictEqual(ulozeno.sub.endpoint, subTest.endpoint);
  assert.strictEqual((await apiPush(pozadavek('odber', { sub: subTest, nastaveni: nastText }, 'https://evil.example'), env)).status, 403);
  assert.strictEqual((await apiPush(pozadavek('odber', { sub: { ...subTest, endpoint: 'https://evil.example/' }, nastaveni: nastText }), env)).status, 400);
  assert.strictEqual((await apiPush(pozadavek('odber', { sub: subTest, nastaveni: '%%%' }), env)).status, 400);
  assert.strictEqual((await apiPush(pozadavek('odber', { sub: subTest, nastaveni: 'x'.repeat(9000) }), env)).status, 413);
  assert.strictEqual((await apiPush(pozadavek('odhlasit', { endpoint: subTest.endpoint }), env)).status, 204);
  assert.strictEqual(env.ODBERY.m.size, 0);
});
t('hodinový běh: v 19:55 pošle pračku, mrtvý odběr smaže', async () => {
  const env = await envTest();
  await apiPush(pozadavek('odber', { sub: subTest, nastaveni: nastText }), env);
  const mrtvy = { ...subTest, endpoint: 'https://fcm.googleapis.com/fcm/send/mrtvy' };
  await apiPush(pozadavek('odber', { sub: mrtvy, nastaveni: nastText }), env);
  const ted = new Date('2026-12-04T18:55:00Z');                    // 19:55 v Praze
  const poslane = [];
  const v = await rozesli(env, { ted, latest: { days: { '2026-12-04': denPush } }, ziskej: async () => null,
    posli: async (sub, zprava) => { poslane.push([sub.endpoint, zprava]); return { ok: !sub.endpoint.endsWith('mrtvy'), zrusit: sub.endpoint.endsWith('mrtvy') }; } });
  assert.deepStrictEqual(v, { odberu: 2, odeslano: 1, smazano: 1, chyb: 0 });
  assert.ok(poslane[0][1].title.includes('Pračka'));
  assert.strictEqual(env.ODBERY.m.size, 1);
});
t('hodinový běh bez dnešních cen nic nepošle', async () => {
  const env = await envTest();
  await apiPush(pozadavek('odber', { sub: subTest, nastaveni: nastText }), env);
  const v = await rozesli(env, { ted: new Date('2026-12-04T18:55:00Z'), latest: { days: {} }, ziskej: async () => null, posli: async () => assert.fail('nemá posílat') });
  assert.strictEqual(v.odeslano, 0);
});


console.log('\nnejlevnější okno na míru a „hned teď“:');
const cenyP = (arr) => arr.map((price, h) => ({ h, price }));
t('okno libovolné délky z nabídky, přes půlnoc na zítřek', () => {
  const dnes = cenyP(Array.from({ length: 24 }, (_, h) => (h >= 22 ? 2 : 10)));
  const zitra = cenyP(Array.from({ length: 24 }, (_, h) => (h < 2 ? 2 : 10)));
  assert.deepStrictEqual(DELKY_OKNA, [1, 2, 3, 4, 6]);
  const w = cheapestWindow(dnes, zitra, 20, 4);
  assert.deepStrictEqual([w.start.day, w.start.h, w.end.day, w.end.h, w.avg], [0, 22, 1, 1, 2]);
  assert.strictEqual(oknoOdTed(dnes, zitra, 20, 4), (10 + 10 + 2 + 2) / 4);
  assert.strictEqual(oknoOdTed(dnes, null, 22, 4), null, 'bez zítřka se 4 h od 22:00 nevejdou');
});
t('cena při startu hned: souvisle od teď, bez panelů', () => {
  const dnes = cenyP(Array.from({ length: 24 }, (_, h) => h));
  const p = { hours: [3, 4], naHodinu: 0.6, pvUsed: 0, cost: 0.6 * 7 };
  assert.ok(Math.abs(cenaPriStartuTed(p, dnes, null, 20) - 0.6 * (20 + 21)) < 1e-9);
  assert.strictEqual(cenaPriStartuTed({ ...p, pvUsed: 1 }, dnes, null, 20), null, 'se sluncem nesrovnávat');
  assert.strictEqual(cenaPriStartuTed(p, dnes, null, 23), null, 'po 23:00 bez zítřka nelze');
});
t('přehled zítřka v 17:55 jen pro ty, kdo ho chtějí', () => {
  const zitraD = { ...denPush, eur: denPush.eur.map((x, h) => (h >= 13 && h < 16 ? 5 : x)) };
  assert.deepStrictEqual(upozorneniProHodinu({ hodina: 18, dnes: denPush, zitra: zitraD, nastaveni: nastPush }), []);
  const z = upozorneniProHodinu({ hodina: 18, dnes: denPush, zitra: zitraD, nastaveni: nastPush, prehledZitra: true });
  assert.strictEqual(z.length, 1);
  assert.strictEqual(z[0].tag, 'zitra');
  assert.ok(z[0].title.includes('13:00–16:00'), z[0].title);
  assert.ok(z[0].body.includes('Kč/kWh') && z[0].body.includes('Plán:'), z[0].body);
  assert.deepStrictEqual(upozorneniProHodinu({ hodina: 18, dnes: denPush, zitra: null, nastaveni: nastPush, prehledZitra: true }), [], 'bez zítřejších cen nic');
});
t('Worker si přehled zítřka pamatuje u odběru a v 17:55 ho pošle', async () => {
  const env = await envTest();
  await apiPush(pozadavek('odber', { sub: subTest, nastaveni: nastText, zitra: true }), env);
  assert.strictEqual(JSON.parse([...env.ODBERY.m.values()][0]).zitra, true);
  const poslane = [];
  await rozesli(env, { ted: new Date('2026-12-04T16:55:00Z'), latest: { days: { '2026-12-04': denPush, '2026-12-05': denPush } },
    ziskej: async () => null, posli: async (sub, zprava) => { poslane.push(zprava); return { ok: true }; } });
  assert.ok(poslane.some((z) => z.tag === 'zitra'), JSON.stringify(poslane));
});


console.log('\nOTE (adresa od 12/2026, tři řady, časové limity):');
// zkrácená skutečná odpověď /pw-data/chart-data/01 z 13. 12. 2026 (96 čtvrthodin)
const oteOdpoved = (n = 96) => ({ data: { dataLine: [
  { title: 'Množství (MWh)', point: Array.from({ length: n }, (_, i) => ({ x: String(i + 1), y: 900 + i })) },
  { title: '15min cena (EUR/MWh)', point: Array.from({ length: n }, (_, i) => ({ x: String(i + 1), y: 100 + Math.floor(i / 4) })) },
  { title: '60min cena (EUR/MWh)', point: Array.from({ length: n }, (_, i) => ({ x: String(i + 1), y: 999 })) },
] } });
t('bere čtvrthodinovou cenu, nikdy množství (to je teď první řada)', () => {
  assert.strictEqual(radaCen(oteOdpoved().data.dataLine).title, '15min cena (EUR/MWh)');
  assert.strictEqual(radaCen([{ title: 'Množství (MWh)', point: [] }]), null);
  assert.strictEqual(radaCen([{ title: 'Množství (MWh)' }, { title: '60min cena (EUR/MWh)' }]).title, '60min cena (EUR/MWh)');
  const h = zpracujOte(oteOdpoved(), '2026-12-13');
  assert.strictEqual(h.length, 24);
  assert.deepStrictEqual([h[0].eurMwh, h[23].eurMwh], [100, 123]);
});
t('nová adresa OTE je první, stará jako záloha', () => {
  assert.ok(OTE_ADRESY[0]('2026-12-13').includes('/pw-data/chart-data/01?language=cs&report_date=2026-12-13'));
  assert.ok(OTE_ADRESY[1]('2026-12-13').includes('@@chart-data?report_date=2026-12-13'));
});
t('když nová adresa selže, zkusí starou', async () => {
  const volano = [];
  const fetchFn = async (url) => { volano.push(url); return url.includes('pw-data') ? new Response('x', { status: 503 }) : Response.json(oteOdpoved()); };
  const h = await stahniOte('2026-12-13', { fetchFn });
  assert.strictEqual(h.length, 24);
  assert.strictEqual(volano.length, 2);
});
t('„ceny ještě nejsou“ se nezkouší dvakrát a chyba to řekne', async () => {
  let n = 0;
  const fetchFn = async () => { n++; return Response.json({ data: { dataLine: [{ title: 'Množství (MWh)', point: [] }] } }); };
  await assert.rejects(stahniOte('2026-12-14', { fetchFn }), /nevrátilo ceny/);
  assert.strictEqual(n, 1);
});
t('zaseknutý server: chyba po limitu, ne čekání donekonečna', async () => {
  const visi = (url, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(signal.reason)));
  const t0 = Date.now();
  await assert.rejects(stahni('https://www.ote-cr.cz/x', { limitMs: 50, nazev: 'OTE', fetchFn: visi }), /OTE neodpovědělo do 0 s/);
  assert.ok(Date.now() - t0 < 1000);
});
t('Worker: když OTE nestihne odpovědět, vrátí uložená data do limitu', async () => {
  const latest = { updatedAt: 'x', days: {} };
  let naPozadi;
  const ctx = { waitUntil: (p) => { naPozadi = p; } };
  const t0 = Date.now();
  const v = await doplnSLimitem(latest, { ctx, limitMs: 50, ted: new Date('2026-12-13T10:00:00Z'),
    ziskej: () => new Promise((r) => setTimeout(() => r({ eur: [1], eurCzk: 25, pv: [0] }), 300)) });
  assert.strictEqual(v, latest);
  assert.ok(Date.now() - t0 < 250, 'čekalo se na OTE');
  assert.ok(naPozadi, 'stahování má doběhnout na pozadí (mezipaměť)');
  await naPozadi;
});
t('Worker exportuje jen funkce (jinak Cloudflare odmítne nasazení)', async () => {
  const m = await import('../src/worker.js');
  for (const [k, v] of Object.entries(m)) assert.ok(typeof v === 'function' || (k === 'default' && typeof v === 'object'), `export ${k} není funkce`);
});
t('Worker: rychlá odpověď OTE se do latest.json doplní', async () => {
  const v = await doplnSLimitem({ days: {} }, { limitMs: 1000, ted: new Date('2026-12-13T10:00:00Z'),
    ziskej: async () => ({ eur: [1], eurCzk: 25, pv: [0] }) });
  assert.ok(v.days['2026-12-13']);
});


console.log('\nkurz EUR/CZK (ČNB → ECB → Frankfurter → poslední známý):');
const zdroj = (nazev, v) => [nazev, async () => { if (v instanceof Error) throw v; return v; }];
const padne = (nazev) => zdroj(nazev, new Error(`${nazev}: UND_ERR_CONNECT_TIMEOUT`));
t('ČNB funguje → ČNB', async () => {
  const v = await ziskejKurz({ zdroje: [zdroj('ČNB', 24.3), zdroj('ECB', 24.4)] });
  assert.deepStrictEqual([v.kurz, v.zdroj, v.chyby.length], [24.3, 'ČNB', 0]);
});
t('ČNB neodpovídá (12/2026) → ECB, pak Frankfurter', async () => {
  const v = await ziskejKurz({ zdroje: [padne('ČNB'), zdroj('ECB', 24.31)] });
  assert.deepStrictEqual([v.kurz, v.zdroj], [24.31, 'ECB']);
  assert.match(v.chyby[0], /ČNB: UND_ERR_CONNECT_TIMEOUT/);
  const w = await ziskejKurz({ zdroje: [padne('ČNB'), padne('ECB'), zdroj('Frankfurter', 24.32)] });
  assert.strictEqual(w.zdroj, 'Frankfurter');
});
t('nesmyslný kurz se přeskočí', async () => {
  const v = await ziskejKurz({ zdroje: [zdroj('ČNB', 0.041), zdroj('ECB', 24.3)] });
  assert.strictEqual(v.zdroj, 'ECB');
  assert.ok(!kurzDavaSmysl(NaN) && kurzDavaSmysl(25));
});
t('všechno spadne → poslední známý kurz (nejvýš 14 dní), jinak chyba', async () => {
  const vse = [padne('ČNB'), padne('ECB'), padne('Frankfurter')];
  const v = await ziskejKurz({ zdroje: vse, posledni: { kurz: 24.29, datum: '2026-12-11' }, dnes: '2026-12-13' });
  assert.deepStrictEqual([v.kurz, v.zdroj], [24.29, 'poslední známý (2026-12-11)']);
  await assert.rejects(ziskejKurz({ zdroje: vse, posledni: { kurz: 24.29, datum: '2026-11-01' }, dnes: '2026-12-13' }), /příliš starý/);
  await assert.rejects(ziskejKurz({ zdroje: vse }), /kurz EUR\/CZK nedostupný.*ČNB.*ECB.*Frankfurter/);
});
t('poslední známý kurz z latest.json', () => {
  assert.deepStrictEqual(posledniZnamyKurz({ '2026-12-10': { eurCzk: 24.2 }, '2026-12-11': { eurCzk: 24.29 }, '2026-12-12': {} }), { kurz: 24.29, datum: '2026-12-11' });
  assert.strictEqual(posledniZnamyKurz({}), null);
});
t('sběr: kurz jednou za běh pro dnešek i zítřek, zdroj se uloží, výpadek ČNB sběr nezastaví', async () => {
  const fs = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const dir = fs.mkdtempSync(`${tmpdir()}/kz-`);
  process.env.DATA_DIR = dir;
  const { sberDne, kurzProBeh } = await import(`../scripts/sber.mjs?t=${Date.now()}`);
  delete process.env.DATA_DIR;
  let volani = 0;
  const kurz = kurzProBeh({ nactiPosledni: async () => null,
    ziskej: (o) => { volani++; return ziskejKurz({ ...o, zdroje: [padne('ČNB'), zdroj('ECB', 24.31)] }); } });
  const ceny = async () => ({ zdroj: 'OTE', hodiny: Array.from({ length: 24 }, (_, hour) => ({ hour, eurMwh: 100 })) });
  const slunce = async () => [];
  const puvodni = console.log; console.log = () => {};
  try {
    await sberDne('2026-12-13', { ceny, kurz, slunce });
    await sberDne('2026-12-14', { ceny, kurz, slunce });
  } finally { console.log = puvodni; }
  assert.strictEqual(volani, 1, 'kurz se má stahovat jednou');
  const z = JSON.parse(fs.readFileSync(`${dir}/prices/2026-12-14.json`, 'utf8'));
  assert.deepStrictEqual([z.eurCzk, z.eurCzkSource, z.source], [24.31, 'ECB', 'OTE']);
});
t('ECB XML', () => {
  const xml = "<Cube time='2026-12-12'><Cube currency='USD' rate='1.05'/><Cube currency='CZK' rate='24.335'/></Cube>";
  assert.strictEqual(zpracujEcb(xml), 24.335);
  assert.throws(() => zpracujEcb('<Cube/>'), /ECB/);
});

console.log('\nčeština:');
t('v 9:00, ale ve 12:00 a ve 20:00', () => {
  assert.deepStrictEqual([0, 1, 2, 5, 9, 12, 13, 15, 19, 20, 23].map(vHodin),
    ['v', 'v', 've', 'v', 'v', 've', 've', 'v', 'v', 've', 've']);
});
t('1 spotřebič, 3 spotřebiče, 5 spotřebičů', () =>
  assert.deepStrictEqual([1, 3, 5].map(pocetSpotrebicu), ['1 spotřebič', '3 spotřebiče', '5 spotřebičů']));
t('Telegram: "ve 20:00" u večerní špičky', () => {
  const c = toFinalPrices(Array.from({ length: 24 }, (_, h) => (h === 20 ? 300 : 100)), cfg);
  assert.ok(zpravaNaDen('2026-10-06', c, { kind: 'normal' }, '').includes('Nejdráž ve 20:00'));
});

await Promise.all(cekajici);
console.log(`\n${ok} testů prošlo${chyby ? `, ${chyby} SELHALO` : ''}\n`);
if (chyby) process.exit(1);
