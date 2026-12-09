# Architektura

## Přehled

| Část | Kde běží | Technologie | Kdy |
|---|---|---|---|
| **Sběr cen** | GitHub Actions (`web.yml`) | Node 24: `scripts/sber.mjs`, `zdroje.mjs` | denně 12:40 a 16:10 UTC (GitHub plánované běhy často zpožďuje) |
| **Zdroje** | – | OTE (spotové ceny), ENTSO-E (záloha, `ENTSOE_TOKEN`), ČNB (kurz EUR/CZK), Open-Meteo (předpověď slunce) | |
| **Data** | git: `public/data/` | `prices/RRRR-MM-DD.json`, `latest.json`, `kalendar/*.ics` (ADR-0101) | commit `data: ceny …` |
| **Web** | Cloudflare Workers static assets (`dist/`) | React 18 + Vite 8, PWA (service worker), písma z vlastního webu | Cloudflare přestaví po každém commitu |
| **Worker** | Cloudflare (`src/worker.js`) | `/data/latest.json`: doplní chybějící dnešek / zítřek z OTE, mezipaměť 6 h (chyba 10 min); `/api/push/*`: odběr upozornění (KV `ODBERY`) | při požadavku |
| **Upozornění** | Cloudflare Cron Trigger (`55 * * * *`) | Worker spočítá plán každého odběru (`src/push.js`; v 17:55 volitelně přehled zítřka) a pošle Web Push (`src/webpush.js`, VAPID + aes128gcm), ADR-0103 | každou hodinu v :55 |
| **Záloha webu** | GitHub Pages | stejný `dist/` z `web.yml` | denně |
| **Telegram** | GitHub Actions (`scripts/telegram.mjs`) | denní plán do kanálu (volitelné) | po sběru |
| **Monitoring** | Projekt manager (Cloudflare), GoatCounter | kontrola zvenku, verze, zpětná vazba a chyby z prohlížečů → přehled + ntfy; návštěvnost bez cookies | každých 5 min |

```
            ┌──────────────────────────── GitHub ───────────────────────────────┐
 OTE ───────┤ web.yml (denně): test → sběr → commit public/data → build → Pages  │
 ENTSO-E    │ ci.yml · security.yml · uptime.yml · release.yml · Dependabot      │
 ČNB        └───────────────┬─────────────────────────────────────────────────────┘
 Open-Meteo                 │ každý commit
                            ▼
                Cloudflare Workers Builds: npm test && npm run build → wrangler deploy
                            │
 lidé ──https──► kdyzapnout.tachynous.workers.dev
                   ├─ /*                   → statické soubory z dist/ (+ _headers: CSP, HSTS…)
                   ├─ /data/latest.json    → Worker: chybí-li dnešek/zítřek, stáhne z OTE (mezipaměť)
                   └─ /api/push/odber      → Worker: uloží odběr upozornění do KV ODBERY
 cron :55 ──► Worker: plán každého odběru → Web Push (Google/Apple/Mozilla/Microsoft) → telefon (sw.js)
```

## Výpočty (`src/logika.js`)

- **Cena za kWh** (`toFinalPrices`): spot (EUR/MWh × kurz) + přirážka dodavatele + distribuce podle distributora
  a sazby (`src/tarify.js`, VT/NT hodiny) + systémové poplatky + DPH.
- **Plán** (`optimize`): spotřebiče postupně podle přednosti si vyberou nejlevnější hodiny; hlídá zákaz souběhu
  a limit příkonu domu; u posunutého spotřebiče řekne proč a kolik to stojí navíc. Rychlé a vysvětlitelné, ne vždy
  matematické optimum (viz [NASTAVENI.md](NASTAVENI.md) → Co stránka umí). Když spotřebič drží jeho vlastní časové
  okno (pračka 6–22) mimo nejlevnější hodiny, řekne to taky (`oknoOmezilo`).
- **Plán pro upozornění** (`planDne`): stejný výpočet z dat jednoho dne a uloženého nastavení (Worker).
- **Úspory** (`backtest`): proti spouštění kdykoli během dne, na skutečných historických cenách a typické spotřebě.
- **Kalendáře** (`buildIcs`, `buildFeedIcs`), export CSV, přenos nastavení (`zakodujNastaveni` / `dekodujNastaveni`).

## Klíčová rozhodnutí

Podrobně s důvody: [adr/](adr/README.md).

| Rozhodnutí | Proč |
|---|---|
| Cloudflare Workers + sběr na GitHubu (ADR-0100) | bez serveru, zdarma, komerčně povoleno, čerstvé ceny i při zpožděném GitHubu |
| Data v gitu (ADR-0101) | historie a zálohy zdarma, žádná databáze |
| Nastavení jen v prohlížeči (ADR-0102) | žádné účty ani osobní údaje |
| Upozornění přes Web Push z Workeru (ADR-0103) | vlastní nastavení, zdarma, bez aplikace z obchodu; nastavení na serveru jen po zapnutí |
| Bezpečnostní hlavičky generované při sestavení | CSP vždy odpovídá nastavení měření (`scripts/hlavicky.mjs`) |
| Písma z vlastního webu | rychlost, soukromí (bez Google Fonts) |

## Soubory

| Cesta | Obsah |
|---|---|
| `src/nastaveni.js` | adresa webu, premium, měření, formulář, Telegram, dodavatelé |
| `src/tarify.js` | ceny distribuce a poplatků pro `PRICES_YEAR` (ročně aktualizovat) |
| `src/premium.js` | seznam premium funkcí a přístup |
| `wrangler.jsonc` | Worker + static assets (`run_worker_first`), cron upozornění, KV `ODBERY` |
| `src/instalace.jsx`, `src/pwa-hooky.js`, `src/pwa.js` | nabídka instalace (Android i iPhone), nová verze, sdílení, číslo na ikoně |
| `src/upozorneni.jsx`, `src/push.js`, `src/webpush.js` | zapnutí upozornění, co a kdy poslat, šifrování a podpis Web Push |
| `public/sw.js` | offline (uloží stránku při instalaci), přijetí upozornění a klepnutí na ně |
| `scripts/vapid.mjs` | vytvoření klíčů VAPID |
| `scripts/hlavicky.mjs` | obsah `dist/_headers` |
| `scripts/adresa.mjs` | plná adresa webu (SITE_URL → WEB_ADRESA → GitHub) |
