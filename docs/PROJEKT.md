# Kdy zapnout: kompletní přehled projektu (předávací dokument)

> **Pro AI v novém chatu:** stav k **2. 12. 2026**, verze **v1.2.2** (`VERSION`), standard repozitářů **S2**. Repozitář je veřejný:
> <https://github.com/MatejSev/kdy-zapnout>. Má stejnou strukturu a pravidla jako projekty fotbal-ai a akcni-kuchar
> (`docs/REPO-STANDARD.md`). Kapitola 9 říká, jak navázat.

## 1. Shrnutí

- **Co to je:** český plánovač spotřeby podle spotové ceny elektřiny. Ukáže, kdy dnes a zítra zapnout bojler,
  pračku, myčku, tepelné čerpadlo nebo nabít auto, kolik to ušetří, a pošle plán do kalendáře.
- **Živá adresa:** <https://kdyzapnout.tachynous.workers.dev/> (Cloudflare Workers); záloha
  <https://matejsev.github.io/kdy-zapnout/> (GitHub Pages).
- **Stack:** React 18 + Vite 7 (statický web, PWA), Cloudflare Worker jen pro `data/latest.json`,
  sběr dat Node 24 na GitHub Actions, data jako JSON v gitu. Žádný server, žádná databáze, žádné náklady.
- **Fáze:** zkušební verze propagovaná testerům (štítek „Zkušební verze“, otázka „Pomohl ti dnešní plán?“,
  GoatCounter, formulář Google Forms). Premium je připravené, zatím zdarma.

## 2. Uživatel a spolupráce

- **Majitel:** Matej (Softec CZ), komunikace **česky**, stručně, přesné kroky. Rád upravuje přímo na GitHubu
  v prohlížeči (nastavení, ceny distribuce); pro větší změny git.
- **Pravidla:** Cloudflare **zůstává** hostingem; vše zdarma; nic nevymýšlet (ceny distribuce a přirážky dodavatelů
  jen ze zdrojů – testy hlídají, že mají zdroj); poctivé úspory („ušetříš“ s metodikou, ne „vyděláš“).

## 3. Architektura (podrobně `docs/ARCHITECTURE.md`)

- `web.yml` (denně 12:40 a 16:10 UTC): `npm test` → `npm run sber` (OTE, záloha ENTSO-E, kurz ČNB, slunce
  Open-Meteo, kalendáře, Telegram) → commit `public/data` (`data: ceny …`) → build → GitHub Pages.
- Každý commit → **Cloudflare Workers Builds**: `npm test && npm run build` → `wrangler deploy` (`wrangler.jsonc`).
- **Worker** (`src/worker.js`): na `/data/latest.json` doplní chybějící dnešek a po 13. hodině zítřek přímo z OTE
  (mezipaměť Cloudflaru 6 h, při chybě 10 min); při jakékoli chybě vrátí původní soubor. Důvod: GitHub plánované
  běhy chodí s velkým zpožděním.
- **Bezpečnostní hlavičky** (`scripts/hlavicky.mjs` → `dist/_headers`): CSP podle `GOATCOUNTER_KOD`, HSTS,
  X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP.
- **Písma** Manrope + Bricolage Grotesque z balíčků @fontsource (ne Google Fonts).

## 4. Funkce

Plán na dnešek a zítřek, co zapnout teď s odpočtem, nejlevnější okno v 24 h, barevná „obloha“ s cenami po hodinách,
úspory podle typu domácnosti (byt, dům s bojlerem, elektromobil, tepelné čerpadlo) ze skutečných cen, vlastní tarif,
dodavatel a spotřebiče, zákaz souběhu a limit příkonu, kalendáře k odběru (`public/data/kalendar/*.ics`), export
do tabulky, historie, srovnání s fixním tarifem, přenos nastavení QR kódem / odkazem, světlý a tmavý vzhled,
PWA s fungováním bez signálu, Telegram (volitelný). Přehled a předpoklady: `docs/NASTAVENI.md` → „Co stránka umí“.

## 5. Nastavení (`src/nastaveni.js`)

`WEB_ADRESA` (náhled odkazu; v1.1.0 oprava prázdného `og:url` na Cloudflaru), `PREMIUM_REZIM` (`zdarma`),
`ZKUSEBNI_VERZE`, `PREMIUM_CENA`, `PLATBA_URL`, `FORMULAR_URL` (Google Forms, vyplněno), `GOATCOUNTER_KOD`
(`kdy-zapnout`), `TELEGRAM_URL` (prázdné), `DODAVATELE` (prázdné – doplnit ze zdrojů, prompt v `docs/NASTAVENI.md`).
Ceny distribuce `src/tarify.js` (`PRICES_YEAR`) – **každý leden aktualizovat** (připomene job `kontrola-cen`).

## 6. Repozitář, testy, CI

```
README.md CHANGELOG.md CONTRIBUTING.md SECURITY.md VERSION Makefile package.json package-lock.json wrangler.jsonc
eslint.config.mjs vite.config.js index.html .editorconfig .gitattributes .gitignore .pre-commit-config.yaml
.gitleaks.toml .shellcheckrc .python-version .nvmrc
.github/  workflows/{ci, security, release, uptime, web}.yml  dependabot.yml  CODEOWNERS  zizmor.yml  šablony
docs/     README ARCHITECTURE DEVELOPMENT RUNBOOK NASTAVENI POSTUP PROJEKT REPO-STANDARD adr/
src/      app.jsx main.jsx logika.js nastaveni.js tarify.js premium.js worker.js
scripts/  sber.mjs zdroje.mjs telegram.mjs kontrola-roku.mjs adresa.mjs hlavicky.mjs release.py healthcheck.py
test/     test.mjs (94 testů) repo.mjs (pravidla repozitáře) e2e.mjs (Playwright přes wrangler dev)
public/   data/ (ceny, latest.json, kalendáře) ikony manifest sw.js og.png
```

- `make setup / dev / lint / test / cov / e2e / check / audit / release V=X.Y.Z` (bez make: `npm test`, `npm run lint`…).
- **CI** (`ci.yml`): **Lint** (ESLint, `test:repo`, zizmor), **Testy (Node 24)** (+ build), **Web (e2e v prohlížeči)**;
  datové commity CI nespouští. `security.yml`: gitleaks, npm audit. `uptime.yml`: ručně (průběžně hlídá Projekt manager) `scripts/healthcheck.py`
  → issue `výpadek` + ntfy. `release.yml`: tag → GitHub Release. Dependabot npm + actions, měsíčně, jen minor/patch, `cooldown` 7 dní; zelené PR sloučí CI samo.
- Akce připnuté na SHA, minimální oprávnění (zápis jen `web.yml` pro data a Pages), `persist-credentials` jen
  tam, kde se pushuje.

## 7. Historie

- do 1. 12. 2026: vznik, GitHub Pages, přesun na Cloudflare Workers, Worker pro zítřejší ceny, nový vzhled,
  QR přenos nastavení, Telegram, GoatCounter.
- **v1.2.2 (3. 12. 2026):** Vydání se zase spouští (práva pro volaný `ci.yml`).
- **v1.2.1 (2. 12. 2026):** Vite 8 + `@vitejs/plugin-react` 6 + ESLint 10 (React zůstává 18); záloha na GitHub Pages jen s proměnnou `ZALOHA_PAGES`; `git pull --autostash` při ukládání dat.
- **v1.2.0 (2. 12. 2026):** Projekt manager (chyby JS `src/projekt-manager.js`, formulář zpětné vazby, `version.json` z `scripts/verze.mjs`), standard S2 (Dependabot měsíčně jen minor/patch + automatické sloučení, uptime jen ručně).
- **v1.1.0 (2. 12. 2026):** společný standard repozitářů, bezpečnostní hlavičky, písma z webu, Vite 7
  (0 zranitelností), oprava náhledu odkazu, CI + e2e + uptime, dokumentace v `docs/`.

## 8. Otevřené úkoly a omezení

- **Majitel:** nasadit v1.2.2 a Projekt manager (`docs/POSTUP.md`), nastavit GitHub (Rulesets s výjimkou pro Actions, Dependabot,
  `NTFY_URL`), ověřit Cloudflare build (`NODE_VERSION=24`), náhled odkazu ve Facebook Sharing Debuggeru.
- **Volitelně:** `ENTSOE_TOKEN` (záložní zdroj), Telegram kanál, přirážky dodavatelů, vlastní doména.
- **Možná vylepšení:** React 19 (+24 kB gzip – zatím ne), Vite 8, napojení na chytré zásuvky / Home Assistant,
  push notifikace přes ntfy pro uživatele, premium s ověřením platby ve Workeru.
- **Omezení:** úspory z typické spotřeby; plán je hladový algoritmus podle přednosti (ne vždy optimum); limit
  příkonu za celý dům; předpověď slunce pro střed republiky; kalendáře k odběru počítají s D02d.

## 9. Jak navázat (instrukce pro AI)

1. Česky, stručně, přesné kroky; nevymýšlej čísla (tarify, přirážky) – jen ze zdrojů.
2. Kód: `git clone https://github.com/MatejSev/kdy-zapnout` → `make setup && make check && make e2e`.
3. Změny malé, s testem v `test/test.mjs`; výpočty v `src/logika.js`, nastavení v `src/nastaveni.js`;
   nové externí zdroje v prohlížeči = úprava CSP v `scripts/hlavicky.mjs`.
4. CHANGELOG `[Nevydáno]`, ruční kroky do `docs/POSTUP.md`, rozhodnutí jako ADR, vydání `make release`.
5. Změna společného souboru (`docs/REPO-STANDARD.md`, `.pre-commit-config.yaml`, `scripts/release.py`…) i ve fotbal-ai
   a akcni-kuchar.
6. Živý web ověřuj `python3 scripts/healthcheck.py <url>` nebo prohlížečem; OTE nezatěžovat zbytečnými dotazy.
