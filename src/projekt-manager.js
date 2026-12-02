// ───────────────────────────────────────────────────────────────
// projekt-manager.js — chyby JavaScriptu z prohlížečů návštěvníků do Projekt manageru
//
// Stejné hlášení mají fotbal-ai a akcni-kuchar. Posílá se jen text
// chyby, soubor a stránka (žádné osobní údaje); max. 5 hlášení na
// načtení stránky. Projekt manager stejné chyby slučuje a pošle upozornění.
// ───────────────────────────────────────────────────────────────
import { PM_URL } from './nastaveni.js';

const PROJEKT = 'kdy-zapnout';
let zbyva = 5;

export function nahlasChybu(zprava, zdroj = '') {
  if (!PM_URL || zbyva <= 0 || !navigator.sendBeacon) return;
  zbyva--;
  const telo = JSON.stringify({ projekt: PROJEKT, zprava: String(zprava).slice(0, 500), zdroj: String(zdroj).slice(0, 300), stranka: location.pathname });
  try { navigator.sendBeacon(`${PM_URL}/api/chyba`, telo); } catch { /* nevadí */ }
}

export function hlidejChyby() {
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;     // vývoj a e2e testy nehlásit
  window.addEventListener('error', (e) => {
    if (!e.message) return;                                                                 // chyba načtení obrázku apod.
    nahlasChybu(e.message, e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : '');
  });
  window.addEventListener('unhandledrejection', (e) => nahlasChybu(`Promise: ${e.reason?.message || e.reason}`, e.reason?.stack?.split('\n')[1]?.trim() || ''));
}
