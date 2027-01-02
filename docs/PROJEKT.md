# Kdy zapnout: kompletní přehled projektu (předávací dokument)

> **Pro AI v novém chatu:** stav k **2. 1. 2027**, verze **v1.5.2** (`VERSION`), standard repozitářů **S2**. Repozitář je veřejný:
> <https://github.com/MatejSev/kdy-zapnout>. Má stejnou strukturu a pravidla jako projekty fotbal-ai a akcni-kuchar
> (`docs/REPO-STANDARD.md`). Kapitola 9 říká, jak navázat.

## 1. Shrnutí

- **Co to je:** český plánovač spotřeby podle spotové ceny elektřiny. Ukáže, kdy dnes a zítra zapnout bojler,
  pračku, myčku, tepelné čerpadlo nebo nabít auto, kolik to ušetří, a pošle plán do kalendáře.
- **Živá adresa:** <https://kdyzapnout.tachynous.workers.dev/> (Cloudflare Workers); záloha
  <https://matejsev.github.io/kdy-zapnout/> (GitHub Pages).
- **Stack:** React 18 + Vite 8 (statický web, PWA), Cloudflare Worker pro `data/latest.json` a upozornění (Web Push, cron, KV),
  sběr dat Node 24 na GitHub Actions, data jako JSON v gitu. Žádný server, žádná databáze, žádné náklady.
- **Fáze:** zkušební verze propagovaná testerům (štítek „Zkušební verze“, otázka „Pomohl ti dnešní plán?“,
  GoatCounter, formulář Google Forms). Premium je připravené, zatím zdarma.

## 2. Uživatel a spolupráce

- **Majitel:** Matej (Softec CZ), komunikace **česky**, stručně, přesné kroky. Rád upravuje přímo na GitHubu
  v prohlížeči (nastavení, ceny distribuce); pro větší změny git.
- **Pravidla:** Cloudflare **zůstává** hostingem; vše zdarma; nic nevymýšlet (ceny distribuce a přirážky dodavatelů
  jen ze zdrojů – testy hlídají, že mají zdroj); poctivé úspory („ušetříš“ s metodikou, ne „vyděláš“).

## 3. Architektura (podrobně `docs/ARCHITECTURE.md`)

- `web.yml` (denně 12:40 a 16:10 UTC): `npm test` → `npm run sber` (OTE, záloha ENTSO-E, kurz ČNB → ECB → Frankfurter → poslední známý, slunce
  Open-Meteo, kalendáře, Telegram) → commit `public/data` (`data: ceny …`) → build → GitHub Pages.
- Každý commit → **Cloudflare Workers Builds**: `npm test && npm run build` → `wrangler deploy` (`wrangler.jsonc`).
- **Worker** (`src/worker.js`): na `/data/latest.json` doplní chybějící dnešek a po 13. hodině zítřek přímo z OTE (nová adresa `/pw-data/chart-data/01`, odpověď nejdéle do 9 s)
  (mezipaměť Cloudflaru 6 h, při chybě 10 min); při jakékoli chybě vrátí původní soubor. Důvod: GitHub plánované
  běhy chodí s velkým zpožděním.
- **Upozornění** (volitelné, ADR-0103): `/api/push/odber` uloží odběr + nastavení do KV `ODBERY`; cron `55 * * * *`
  spočítá plán každého odběru (`src/push.js` → `planDne`) a pošle Web Push (`src/webpush.js`, VAPID + aes128gcm
  na WebCrypto). Noční klid 22–7 se souhrnem ve 21:55, volitelně přehled zítřka v 17:55. Bez `PUSH_KLIC` / `VAPID_SOUKROMY` / KV vypnuté.
- **Bezpečnostní hlavičky** (`scripts/hlavicky.mjs` → `dist/_headers`): CSP podle `GOATCOUNTER_KOD`, HSTS,
  X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP.
- **Písma** Manrope + Bricolage Grotesque z balíčků @fontsource (ne Google Fonts).

## 4. Funkce

Plán na dnešek a zítřek, co zapnout teď s odpočtem, nejlevnější okno v 24 h, barevná „obloha“ s cenami po hodinách,
úspory podle typu domácnosti (byt, dům s bojlerem, elektromobil, tepelné čerpadlo) ze skutečných cen, vlastní tarif,
dodavatel a spotřebiče, zákaz souběhu a limit příkonu, kalendáře k odběru (`public/data/kalendar/*.ics`), export
do tabulky, historie, srovnání s fixním tarifem, přenos nastavení QR kódem / odkazem, světlý a tmavý vzhled,
PWA s fungováním bez signálu (stránka uložená už při instalaci), nabídka instalace pro Android i iPhone, zkratky
z ikony, číslo na ikoně, nabídka nové verze, sdílení „Doporučit známým“, upozornění do telefonu (volitelná),
vysvětlení drahšího plánu kvůli časovému oknu spotřebiče, nejlevnější okno na míru (1–6 h) se srovnáním
s „hned teď“, cena při spuštění hned u každého spotřebiče, volitelný přehled zítřka v upozorněních (17:55), cena
v názvu karty na pozadí, Telegram (volitelný). Přehled a předpoklady: `docs/NASTAVENI.md` → „Co stránka umí“.

## 5. Nastavení (`src/nastaveni.js`)

`WEB_ADRESA` (náhled odkazu; v1.1.0 oprava prázdného `og:url` na Cloudflaru), `PREMIUM_REZIM` (`zdarma`),
`ZKUSEBNI_VERZE`, `PREMIUM_CENA`, `PLATBA_URL`, `FORMULAR_URL` (Google Forms, vyplněno), `GOATCOUNTER_KOD`
(`kdy-zapnout`), `TELEGRAM_URL` (prázdné), `PUSH_KLIC` (vyplněno – veřejný klíč VAPID, `docs/NASTAVENI.md` C.7; KV `ODBERY` zapojené), `DODAVATELE` (prázdné – doplnit ze zdrojů, prompt v `docs/NASTAVENI.md`).
Ceny distribuce `src/tarify.js` (`PRICES_YEAR`) – **každý leden aktualizovat** (připomene job `kontrola-cen`).

## 6. Repozitář, testy, CI

```
README.md CHANGELOG.md CONTRIBUTING.md SECURITY.md VERSION Makefile package.json package-lock.json wrangler.jsonc
eslint.config.mjs vite.config.js index.html .editorconfig .gitattributes .gitignore .pre-commit-config.yaml
.gitleaks.toml .shellcheckrc .python-version .nvmrc
.github/  workflows/{ci, security, release, uptime, web}.yml  dependabot.yml  CODEOWNERS  zizmor.yml  šablony
docs/     README ARCHITECTURE DEVELOPMENT RUNBOOK NASTAVENI POSTUP PROJEKT REPO-STANDARD adr/
src/      app.jsx main.jsx logika.js nastaveni.js tarify.js premium.js worker.js projekt-manager.js
          instalace.jsx pwa-hooky.js pwa.js upozorneni.jsx push.js webpush.js
scripts/  sber.mjs zdroje.mjs telegram.mjs kontrola-roku.mjs adresa.mjs hlavicky.mjs verze.mjs vapid.mjs release.py healthcheck.py
test/     test.mjs (138 testů) repo.mjs (pravidla repozitáře) e2e.mjs (Playwright přes wrangler dev)
public/   data/ (ceny, latest.json, kalendáře) ikony manifest screenshot-mobil/pocitac.png sw.js og.png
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
- **v1.5.2 (2. 1. 2027):** `web.yml` – checkout `ref: main` (Re-run starého běhu pracoval se starým kódem),
  ukládání dat s `-X theirs` a třemi pokusy; pravidlo v `test/repo.mjs`.
- **v1.5.1 (1. 1. 2027):** ceny distribuce 2027 podle cenových výměrů ERÚ č. 12/2026 a 11/2026 (systémové služby
  121,44 Kč/MWh, nesíťová infrastruktura 14,88 Kč/měsíc), kontrolní test čísel, RUNBOOK E.
- **v1.5.0 (17. 12. 2026):** detaily: stavová lišta podle vzhledu, ikona přepínače, interaktivní graf historie
  (extrémy, prst, klávesnice), stav bez připojení, obnovení po návratu do aplikace, plynulé Dnes/Zítra, hmatové
  detaily a typografie, oprava „včera“ u času stažení.
- **v1.4.2 (13. 12. 2026):** kurz EUR/CZK řetězcem ČNB → ECB → Frankfurter → poslední známý (≤ 14 dní), jednou
  za běh, zdroj v `eurCzkSource`; IPv4 napřed (ČNB z GitHub Actions: `UND_ERR_CONNECT_TIMEOUT`).
- **v1.4.1 (13. 12. 2026):** oprava sběru – OTE přesunulo data na `/pw-data/chart-data/01` (tři řady: množství,
  15min, 60min cena); časové limity všech stahování, Worker vrací `latest.json` nejpozději do 9 s.
- **v1.4.0 (9. 12. 2026):** nejlevnější okno na míru (1–6 h, srovnání se startem hned), „hned teď by to bylo…“
  u spotřebičů, volitelný přehled zítřka v upozorněních (17:55), cena v názvu karty na pozadí, oprava rodu v textu okna.
- **v1.3.0 (4. 12. 2026):** nabídka instalace (Android i iPhone), upozornění Web Push z Workeru (volitelné, ADR-0103),
  Doporučit známým, nová verze, číslo na ikoně, manifest se zkratkami a screenshoty, offline napoprvé, vysvětlení
  časového okna spotřebiče, ikona Úspory (prasátko).
- **v1.2.2 (3. 12. 2026):** Vydání se zase spouští (práva pro volaný `ci.yml`).
- **v1.2.1 (2. 12. 2026):** Vite 8 + `@vitejs/plugin-react` 6 + ESLint 10 (React zůstává 18); záloha na GitHub Pages jen s proměnnou `ZALOHA_PAGES`; `git pull --autostash` při ukládání dat.
- **v1.2.0 (2. 12. 2026):** Projekt manager (chyby JS `src/projekt-manager.js`, formulář zpětné vazby, `version.json` z `scripts/verze.mjs`), standard S2 (Dependabot měsíčně jen minor/patch + automatické sloučení, uptime jen ručně).
- **v1.1.0 (2. 12. 2026):** společný standard repozitářů, bezpečnostní hlavičky, písma z webu, Vite 7
  (0 zranitelností), oprava náhledu odkazu, CI + e2e + uptime, dokumentace v `docs/`.

## 8. Otevřené úkoly a omezení

- **Majitel:** nasadit v1.5.2 (`docs/POSTUP.md`) a pustit Run workflow (ne Re-run starého běhu); doporučeno `ENTSOE_TOKEN`; další aktualizace cen distribuce v lednu 2028 (RUNBOOK E).
- **Dřívější (pokud ještě není):** Upozornění jsou zapnutá (d68d0c7). Nasadit Projekt manager (`docs/POSTUP.md`), nastavit GitHub (Rulesets s výjimkou pro Actions, Dependabot,
  `NTFY_URL`), ověřit Cloudflare build (`NODE_VERSION=24`), náhled odkazu ve Facebook Sharing Debuggeru.
- **Volitelně:** `ENTSOE_TOKEN` (záložní zdroj), Telegram kanál, přirážky dodavatelů, vlastní doména.
- **Možná vylepšení:** React 19 (+24 kB gzip – zatím ne), napojení na chytré zásuvky / Home Assistant,
  premium s ověřením platby ve Workeru, rozesílání upozornění přes Queues při víc než ~40 zprávách za hodinu.
- **Omezení:** úspory z typické spotřeby; plán je hladový algoritmus podle přednosti (ne vždy optimum); limit
  příkonu za celý dům; předpověď slunce pro střed republiky; kalendáře k odběru počítají s D02d; upozornění nejvýš 40 za hodinu a 1 000 zápisů KV denně (bezplatný Cloudflare);
  na iPhonu upozornění jen v aplikaci z plochy (iOS 16.4+).

## 9. Jak navázat (instrukce pro AI)

1. Česky, stručně, přesné kroky; nevymýšlej čísla (tarify, přirážky) – jen ze zdrojů.
2. Kód: `git clone https://github.com/MatejSev/kdy-zapnout` → `make setup && make check && make e2e`.
3. Změny malé, s testem v `test/test.mjs`; výpočty v `src/logika.js`, nastavení v `src/nastaveni.js`;
   nové externí zdroje v prohlížeči = úprava CSP v `scripts/hlavicky.mjs`.
4. CHANGELOG `[Nevydáno]`, ruční kroky do `docs/POSTUP.md`, rozhodnutí jako ADR, vydání `make release`.
5. Změna společného souboru (`docs/REPO-STANDARD.md`, `.pre-commit-config.yaml`, `scripts/release.py`…) i ve fotbal-ai
   a akcni-kuchar.
6. Živý web ověřuj `python3 scripts/healthcheck.py <url>` nebo prohlížečem; OTE nezatěžovat zbytečnými dotazy.
