// ───────────────────────────────────────────────────────────────
// hlavicky.mjs — bezpečnostní hlavičky webu na Cloudflaru
//
// Při sestavení vznikne dist/_headers. Cloudflare ho čte a ke každé
// stránce přidá hlavičky, které prohlížeči řeknou, odkud smí web
// načítat skripty a data (obrana proti podvrženému kódu), že se nesmí
// vkládat do cizích stránek a že jde jen přes HTTPS.
// Adresy měření (GoatCounter) a Projekt manageru se berou z src/nastaveni.js, takže změna
// kódu měření nic nerozbije. Stejné hlavičky mají fotbal-ai a akcni-kuchar.
// ───────────────────────────────────────────────────────────────
import { GOATCOUNTER_KOD, PM_URL } from '../src/nastaveni.js';

export function csp(kod = GOATCOUNTER_KOD, manager = PM_URL) {
  const gc = kod ? `https://${kod}.goatcounter.com` : '';
  const v = manager ? ` ${new URL(manager).origin}` : '';             // hlášení chyb do Projekt manageru
  return [
    "default-src 'self'",
    `script-src 'self'${gc ? ' https://gc.zgo.at' : ''}`,
    "style-src 'self' 'unsafe-inline'",            // vzhled aplikace je ve <style> přímo v JavaScriptu
    `img-src 'self' data: blob:${gc ? ` ${gc}` : ''}`,
    "font-src 'self' data:",                       // malá písma Vite vkládá přímo do CSS
    `connect-src 'self'${gc ? ` ${gc}` : ''}${v}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

export const HLAVICKY = (kod) => ({
  'Content-Security-Policy': csp(kod),
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
});

/** Obsah souboru _headers (formát Cloudflare). */
export function bezpecnostniHlavicky(kod = GOATCOUNTER_KOD) {
  const radky = Object.entries(HLAVICKY(kod)).map(([k, v]) => `  ${k}: ${v}`);
  return [
    '/*', ...radky,
    // písma a sestavené soubory mají otisk v názvu → prohlížeč je smí držet rok
    '/assets/*', '  Cache-Control: public, max-age=31536000, immutable',
    '/data/*', '  Cache-Control: no-cache',
    '',
  ].join('\n');
}
