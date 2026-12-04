// ───────────────────────────────────────────────────────────────
// vapid.mjs — klíče pro upozornění do telefonu (Web Push)
//
// Spusť jednou:  node scripts/vapid.mjs
//  - veřejný klíč vlož do src/nastaveni.js (PUSH_KLIC),
//  - soukromý klíč ulož jen jako tajemství Workeru VAPID_SOUKROMY
//    (Cloudflare → kdyzapnout → Settings → Variables and Secrets → Secret),
//    nikam jinam ho nepiš ani necommituj.
// Když klíče změníš, všechny dosavadní odběry přestanou fungovat
// a lidé si upozornění musí zapnout znovu.
// ───────────────────────────────────────────────────────────────
import { novyVapid } from '../src/webpush.js';

const { verejny, soukromy } = await novyVapid();
console.log(`
Veřejný klíč  → src/nastaveni.js, PUSH_KLIC:
  ${verejny}

Soukromý klíč → Cloudflare, tajemství VAPID_SOUKROMY (typ Secret, ne Text):
  ${soukromy}
`);
