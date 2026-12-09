// ───────────────────────────────────────────────────────────────
// push.js — co a kdy poslat do telefonu (bez sítě, kvůli testům)
//
// Worker se každou hodinu v :55 zeptá: komu za pět minut začíná
// spotřebič? Plán se počítá stejně jako na stránce (planDne v logika.js)
// z nastavení, které si uživatel s odběrem uložil.
//
// Noční klid (výchozí zapnutý, 22–7): v noci nic nepípá. Co v noci
// poběží, přijde ve 21:55 jedním souhrnem, ať si uživatel nastaví
// odložený start nebo časovač.
//
// Přehled zítřka (volitelný, výchozí vypnutý): v 17:55 nejlevnější
// tři hodiny zítřka, nejdražší hodina a plán spotřebičů.
// ───────────────────────────────────────────────────────────────
import { planDne, blokyHodin, cheapestWindow } from "./logika.js";

export const KLID_OD = 22;
export const KLID_DO = 7;
/** Večerní přehled zítřka (volitelný) chodí v 17:55 – zítřejší ceny OTE zveřejňuje kolem 13. hodiny. */
export const PREHLED_ZITRA = 18;

const vKlidu = (h) => h >= KLID_OD || h < KLID_DO;
const cas = (h) => `${h % 24}:00`;
const kc = (x) => `${Math.round(x)} Kč`;
const kcKwh = (x) => `${x.toFixed(2).replace(".", ",")} Kč/kWh`;
const vycet = (j) => (j.length <= 1 ? (j[0] ?? "") : `${j.slice(0, -1).join(", ")} a ${j[j.length - 1]}`);

/** Bloky spotřebičů z plánu: [{ nazev, od, do, cena|null }]. */
function bloky(plan) {
  const out = [];
  for (const p of plan) {
    if (p.infeasible || !p.hours?.length) continue;
    const b = blokyHodin(p.hours);
    for (const [od, d] of b) out.push({ nazev: p.name, od, do: d, cena: b.length === 1 ? p.cost : null });
  }
  return out.sort((a, b) => a.od - b.od);
}

const radek = (b) => `${b.nazev} ${cas(b.od)}–${cas(b.do)}${b.cena != null ? `, asi ${kc(b.cena)}` : ""}`;

/**
 * Upozornění pro jeden odběr v daném běhu.
 *
 * @param {object} o
 * @param {number} o.hodina      hodina (český čas), která za 5 minut začne
 * @param {object} o.dnes        den z latest.json pro datum té hodiny ({eur, eurCzk, pv})
 * @param {object|null} o.zitra  následující den (kvůli nočnímu souhrnu)
 * @param {object} o.nastaveni   { cfg, appliances } z dekodujNastaveni
 * @param {boolean} o.nerusit    noční klid
 * @param {boolean} o.prehledZitra  večerní přehled zítřka
 * @param {Array} o.dodavatele   DODAVATELE z nastaveni.js
 * @returns {Array<{title, body, tag}>}
 */
export function upozorneniProHodinu({ hodina, dnes, zitra = null, nastaveni, nerusit = true, prehledZitra = false, dodavatele = [] }) {
  if (!dnes?.eur?.length) return [];
  const { cfg, appliances } = nastaveni;
  const out = [];
  const dnesBloky = bloky(planDne(dnes, cfg, appliances, dodavatele).plan);

  if (!nerusit || !vKlidu(hodina)) {
    const ted = dnesBloky.filter((b) => b.od === hodina);
    if (ted.length) {
      out.push({
        title: `Za 5 minut zapni: ${vycet([...new Set(ted.map((b) => b.nazev))])}`,
        body: `${ted.map(radek).join(" · ")}. Takhle to vychází podle tvého plánu nejlevněji.`,
        tag: `start-${hodina}`,
      });
    }
  }

  if (nerusit && hodina === KLID_OD) {
    const noc = [
      ...dnesBloky.filter((b) => b.od >= KLID_OD),
      ...(zitra?.eur?.length ? bloky(planDne(zitra, cfg, appliances, dodavatele).plan).filter((b) => b.od < KLID_DO) : []),
    ];
    if (noc.length) {
      out.push({
        title: `V noci je levno: ${vycet([...new Set(noc.map((b) => b.nazev))])}`,
        body: `${noc.map(radek).join(" · ")}. Nastav odložený start nebo časovač, v noci už upozornění nepošlu.`,
        tag: "noc",
      });
    }
  }
  if (prehledZitra && hodina === PREHLED_ZITRA && zitra?.eur?.length) {
    const z = planDne(zitra, cfg, appliances, dodavatele);
    const okno = cheapestWindow(z.prices, null, 0, 3);
    const nejdraz = z.prices.reduce((m, x, h) => (x.price > m.price ? { h, price: x.price } : m), { h: 0, price: -Infinity });
    const plan = bloky(z.plan).map((b) => `${b.nazev} ${cas(b.od)}–${cas(b.do)}`);
    if (okno) {
      out.push({
        title: `Zítra nejlevněji ${cas(okno.start.h)}–${cas(okno.end.h + 1)}`,
        body: `V průměru ${kcKwh(okno.avg)}, nejdráž v ${cas(nejdraz.h)} (${kcKwh(nejdraz.price)}).`
          + (plan.length ? ` Plán: ${plan.join(" · ")}.` : ""),
        tag: "zitra",
      });
    }
  }
  return out;
}
