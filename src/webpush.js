// ───────────────────────────────────────────────────────────────
// webpush.js — odeslání upozornění do telefonu (Web Push) bez knihoven
//
// Běží ve Workeru na Cloudflaru (a v Node kvůli testům), stačí mu
// WebCrypto. Dvě části podle standardů:
//  - VAPID (RFC 8292): podepsaný token, kterým se server prokáže
//    push službě (Google, Apple, Mozilla, Microsoft),
//  - šifrování obsahu aes128gcm (RFC 8291 + RFC 8188): text zprávy
//    přečte jen prohlížeč, kterému patří odběr, push služba ne.
// Knihovna web-push z npm ve Workeru nefunguje (potřebuje Node crypto).
// ───────────────────────────────────────────────────────────────

const enc = new TextEncoder();

export const b64url = {
  /** @param {Uint8Array|ArrayBuffer} buf */
  zakoduj(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let s = "";
    for (const x of b) s += String.fromCharCode(x);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  dekoduj(text) {
    const t = String(text).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  },
};

const spoj = (...casti) => {
  const out = new Uint8Array(casti.reduce((n, c) => n + c.length, 0));
  let i = 0;
  for (const c of casti) { out.set(c, i); i += c.length; }
  return out;
};

/** Push služby, na které Worker smí posílat (ochrana, aby nešel zneužít k dotazům na cizí adresy). */
const POVOLENE = [/^fcm\.googleapis\.com$/, /^(updates\.)?push\.services\.mozilla\.com$/,
  /(^|\.)push\.apple\.com$/, /\.notify\.windows\.com$/];

/** Zkontroluje odběr z prohlížeče. Vrací vyčištěný odběr, nebo vyhodí chybu s vysvětlením. */
export function overOdber(sub) {
  if (!sub || typeof sub !== "object") throw new Error("chybí odběr");
  let u;
  try { u = new URL(sub.endpoint); } catch { throw new Error("neplatná adresa odběru"); }
  if (u.protocol !== "https:" || !POVOLENE.some((r) => r.test(u.hostname))) throw new Error("neznámá push služba");
  if (sub.endpoint.length > 1000) throw new Error("příliš dlouhá adresa odběru");
  const p256dh = String(sub.keys?.p256dh ?? ""), auth = String(sub.keys?.auth ?? "");
  let k, a;
  try { k = b64url.dekoduj(p256dh); a = b64url.dekoduj(auth); } catch { throw new Error("poškozené klíče odběru"); }
  if (k.length !== 65 || k[0] !== 4 || a.length !== 16) throw new Error("poškozené klíče odběru");
  return { endpoint: sub.endpoint, keys: { p256dh, auth } };
}

/** Pár klíčů VAPID (base64url): veřejný jde do src/nastaveni.js, soukromý do tajemství Workeru. */
export async function novyVapid() {
  const par = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const verejny = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", par.privateKey);
  return { verejny: b64url.zakoduj(verejny), soukromy: jwk.d };
}

async function vapidKlic(verejny, soukromy) {
  const pub = b64url.dekoduj(verejny);
  if (pub.length !== 65 || pub[0] !== 4) throw new Error("neplatný veřejný klíč VAPID");
  const jwk = { kty: "EC", crv: "P-256", d: soukromy, x: b64url.zakoduj(pub.slice(1, 33)), y: b64url.zakoduj(pub.slice(33, 65)), ext: true };
  return crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
}

/** Hlavička Authorization pro push službu (platí 12 hodin). */
export async function vapidHlavicka(endpoint, { verejny, soukromy, kontakt }, ted = Date.now()) {
  const json = (o) => b64url.zakoduj(enc.encode(JSON.stringify(o)));
  const telo = `${json({ typ: "JWT", alg: "ES256" })}.${json({
    aud: new URL(endpoint).origin, exp: Math.floor(ted / 1000) + 12 * 3600, sub: kontakt,
  })}`;
  const klic = await vapidKlic(verejny, soukromy);
  const podpis = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, klic, enc.encode(telo));
  return `vapid t=${telo}.${b64url.zakoduj(podpis)}, k=${verejny}`;
}

async function hkdf(salt, ikm, info, bajtu) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bajtu * 8));
}

/**
 * Zašifruje zprávu pro jeden odběr (aes128gcm, jeden záznam).
 * `nahoda` jde podstrčit kvůli testům (sůl a dočasný klíč).
 */
export async function zasifruj(sub, zprava, nahoda = {}) {
  const uaPub = b64url.dekoduj(sub.keys.p256dh);
  const auth = b64url.dekoduj(sub.keys.auth);
  const docasny = nahoda.par ?? await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", docasny.publicKey));
  const uaKlic = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const sdilene = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKlic }, docasny.privateKey, 256));

  const ikm = await hkdf(auth, sdilene, spoj(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const sul = nahoda.sul ?? crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sul, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sul, ikm, enc.encode("Content-Encoding: nonce\0"), 12);

  const data = spoj(enc.encode(zprava), new Uint8Array([2]));           // 2 = poslední (jediný) záznam
  if (data.length > 3993) throw new Error("zpráva je na upozornění příliš dlouhá");
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const sifra = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, data));

  const rs = new Uint8Array([0, 0, 16, 0]);                               // velikost záznamu 4096
  return spoj(sul, rs, new Uint8Array([asPub.length]), asPub, sifra);
}

/**
 * Pošle jedno upozornění. Vrací { ok, stav, zrusit }: zrusit = odběr už
 * neplatí (uživatel upozornění vypnul nebo odinstaloval), patří smazat.
 */
export async function posliPush(sub, obsah, vapid, { ttl = 3600, urgence = "high", fetchFn = fetch } = {}) {
  const telo = await zasifruj(sub, typeof obsah === "string" ? obsah : JSON.stringify(obsah));
  const r = await fetchFn(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidHlavicka(sub.endpoint, vapid),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(ttl),
      Urgency: urgence,
    },
    body: telo,
  });
  return { ok: r.ok, stav: r.status, zrusit: r.status === 404 || r.status === 410 };
}
