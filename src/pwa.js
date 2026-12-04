// ───────────────────────────────────────────────────────────────
// pwa.js — rozhodování kolem „aplikace v telefonu“, bez rozhraní
//
// Odděleno od komponent, aby šlo otestovat v test/test.mjs:
// kdy nabídnout instalaci, jak poznat iPhone a jak sestavit
// zprávu pro sdílení. Komponenty jsou v src/instalace.jsx.
// ───────────────────────────────────────────────────────────────

/** Na jak dlouho se nabídka instalace po zavření schová. */
export const SKRYT_NA_DNI = 30;

/**
 * iPhone nebo iPad. iPadOS se od roku 2019 hlásí jako Mac, pozná se
 * podle dotykové obrazovky (Mac žádnou nemá).
 */
export function jeIos(ua = "", maxTouchPoints = 0) {
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return /Macintosh/i.test(ua) && maxTouchPoints > 1;
}

/**
 * Co nabídnout v proužku „Nainstalovat aplikaci“.
 *
 *   null       nic (už nainstalováno, zavřeno, nebo prohlížeč instalaci neumí)
 *   "prompt"   Chrome/Edge/Samsung: systémové okno přes beforeinstallprompt
 *   "ios"      iPhone/iPad: návod Sdílet → Přidat na plochu (Apple jiné API nemá)
 */
export function nabidkaInstalace({ standalone, ios, maPrompt, skrytoDo, ted = Date.now() }) {
  if (standalone) return null;
  if (skrytoDo && Number(skrytoDo) > ted) return null;
  if (maPrompt) return "prompt";
  if (ios) return "ios";
  return null;
}

/** Do kdy zůstane nabídka po zavření schovaná (ms od 1970). */
export const skrytDo = (ted = Date.now(), dni = SKRYT_NA_DNI) => ted + dni * 86400000;

/**
 * Text pro sdílení (navigator.share i zkopírování). Úspora se přidá
 * jen když je spočítaná ze skutečných dat, ať se nic nepřikrášluje.
 */
export function textSdileni(usporaMesicne) {
  const zaklad = "Kdy zapnout: kdy dnes pustit bojler, pračku nebo nabíjení auta, aby to vyšlo nejlevněji podle spotové ceny.";
  if (!Number.isFinite(usporaMesicne) || usporaMesicne < 10) return zaklad;
  return `${zaklad} Podle skutečných cen to domácnosti ušetří zhruba ${Math.round(usporaMesicne)} Kč měsíčně.`;
}

/** Kolik spotřebičů má právě teď běžet – číslo na ikoně nainstalované aplikace. */
export const pocetNaOdznak = (akce) => akce.filter((a) => a.kind === "now").length;

/** Převod veřejného klíče VAPID (base64url) pro pushManager.subscribe. */
export function klicNaBajty(b64url) {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64url.length % 4)) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
