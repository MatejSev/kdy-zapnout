# Changelog

Všechny podstatné změny projektu. Formát podle [Keep a Changelog](https://keepachangelog.com/cs/1.1.0/), verze podle
[Semantic Versioning](https://semver.org/lang/cs/): **MAJOR** = nekompatibilní změna (formát dat, nastavení),
**MINOR** = nová funkce, **PATCH** = oprava. Kroky pro nasazení jednotlivých verzí: [`docs/POSTUP.md`](docs/POSTUP.md).

## [Nevydáno]

## [1.5.2] - 2027-01-02

### Opraveno
- **„Re-run“ workflow Ceny a web selhával** (2. 1. 2027): GitHub znovu spouští běh nad původním commitem, takže
  kontrola běžela nad v1.5.0 (ceny 2026) a sběr nad starými daty. Při ukládání pak došlo ke konfliktu v
  `public/data/kalendar/*.ics` s mezitím uloženými daty. Checkout v `web.yml` teď vždy bere aktuální `main`
  (`ref: main`) – Re-run i opožděný plánovaný běh pracují s aktuální verzí.
- **Uložení dat přežije souběžný commit:** při konfliktu v generovaných datech vyhrává právě nasbíraná verze
  (`git pull --rebase --autostash -X theirs`), tři pokusy s krátkou pauzou, srozumitelná chyba až po třetím.
- Pravidlo v `test/repo.mjs` hlídá `ref: main` i odolné ukládání.

## [1.5.1] - 2027-01-01

### Opraveno
- **Ceny distribuce pro rok 2027** (roční kontrola `kontrola-cen` by od 1. 1. shodila workflow „Ceny a web“):
  `src/tarify.js` podle cenového výměru ERÚ č. 12/2026 (distribuce NN) a č. 11/2026 (systémové služby
  121,44 Kč/MWh, provoz nesíťové infrastruktury 14,88 Kč/měsíc), `PRICES_YEAR = 2027`. Předchozí hodnoty
  neodpovídaly ani oficiálním cenám 2026 (např. ČEZ D02d 2 166,30 místo 2 078,58 Kč/MWh), teď jsou u všech
  sazeb přesně podle ERÚ a test je hlídá (kontrolní příklad ČEZ D02d: 5,84 Kč/kWh při 100 EUR/MWh).
- Texty na stránce: zdroj distribuce je cenový výměr ERÚ pro aktuální rok (`PRICES_YEAR`, ne natvrdo 2026),
  měsíční poplatek se jmenuje „provoz nesíťové infrastruktury“, kurz „ČNB (záložně ECB)“.
- RUNBOOK → Jednou ročně: kde vzít oficiální tabulku ERÚ a že se upravují i kontrolní testy.

## [1.5.0] - 2026-12-17

### Přidáno
- **Graf historie** má vyznačený nejlevnější a nejdražší den a jde po něm přejet prstem / myší (nebo projít šipkami,
  Home/End): pod grafem se ukáže datum a průměrná cena dne. Čtečky obrazovky ho dostanou přes `aria-live`.
- **Stav bez připojení** v horní liště („Bez připojení“ – stránka ukazuje naposledy stažené ceny).
- **Návrat do aplikace:** po přepnutí zpět (telefon ji na pozadí uspí) se hned posune čas a odpočet; když jsou data
  starší než 5 minut nebo se obnoví připojení, stáhnou se znovu.
- **Plynulé přepnutí Dnes/Zítra** (View Transitions; jen kde to prohlížeč umí a bez přání méně pohybu).
### Změněno
- **Barva stavové lišty telefonu** odpovídá horní liště ve světlém i tmavém vzhledu (`theme-color` podle systému
  a při ručním přepnutí), `color-scheme` pro nativní prvky.
- **Přepínač vzhledu** ukazuje, kam přepne (v tmavém sluníčko, ve světlém měsíc), s krátkou animací a přesným popiskem.
- **Hmatový pocit:** bez šedého bliknutí při klepnutí (iOS), tlačítka, štítky a navigace se při stisku jemně zmáčknou,
  nadpisy se zalamují vyváženě (`text-wrap: balance`), odstavce bez osamocených slov (`pretty`), výběr textu v barvě webu.
### Opraveno
- Čas stažení v liště psal „dnes ve 22:22“ i u včerejšího večera – teď „včera ve 22:22“.

## [1.4.2] - 2026-12-13

### Opraveno
- **Sběr padal kvůli ČNB** (běh #186: `ČNB: UND_ERR_CONNECT_TIMEOUT` z GitHub Actions), ač OTE fungovalo. Kurz EUR/CZK
  má teď řetězec ČNB → ECB → Frankfurter → poslední známý kurz z `latest.json` (nejvýš 14 dní starý; za den se hýbe
  o desetiny procenta). Nouzový zdroj se u běhu ohlásí jako žluté varování, sběr cen kvůli kurzu nespadne.
- Kurz se stahuje jednou za běh (dřív zvlášť pro dnešek a zítřek) a ukládá se jeho zdroj (`eurCzkSource` v `prices/*.json`).
- Sběr upřednostňuje IPv4 a rychle přepíná rodinu adres (`dns.setDefaultResultOrder('ipv4first')`, `autoSelectFamily`).
- Worker používá stejný řetězec kurzu včetně posledního známého z `latest.json`.
- 7 nových testů (137 celkem).

## [1.4.1] - 2026-12-13

### Opraveno
- **Sběr cen z OTE selhával** (od 12. 12., poslední ceny z 11. 12.): OTE přesunulo data grafu na
  `/pw-data/chart-data/01` a odpověď má nově tři řady (Množství, 15min cena, 60min cena). Sběr i Worker volají
  rovnou novou adresu, stará zůstává jako záloha (`OTE_ADRESY`). Řada cen se vybírá výslovně (čtvrthodinová →
  hodinová → s EUR) a nikdy se nevezme první řada naslepo – to je teď množství v MWh.
- **`/data/latest.json` „vypršel čas“:** Worker čekal na OTE bez limitu. Teď má každý dotaz limit 6 s a celá odpověď
  nejvýš 9 s (`doplnSLimitem`); když OTE nestihne, vrátí se uložená data a stahování doběhne na pozadí do mezipaměti.
- Všechna stahování (OTE, ČNB, Open-Meteo, ENTSO-E) mají časový limit a srozumitelnou chybu („OTE neodpovědělo do 20 s“,
  „OTE vrátilo 403“) místo obecného selhání.
- 8 nových testů (130 celkem): zkrácená skutečná odpověď OTE z 13. 12., časové limity a pojistka, že Worker
  exportuje jen funkce (jinak by Cloudflare nasazení odmítl).

## [1.4.0] - 2026-12-09

### Přidáno
- **Nejlevnější okno na míru:** v plánu jde vybrat délka 1, 2, 3, 4 nebo 6 h (pamatuje se). Ukáže nejlevnější souvislé
  okno v příštích 24 h a o kolik procent dráž by vyšlo začít hned (`oknoOdTed`). Hodí se na cokoli, co v nastavení není.
- **„Hned teď by to bylo…“** u spotřebičů, které teprve poběží: cena při spuštění hned proti plánu, když je rozdíl
  aspoň 1 Kč (`cenaPriStartuTed`; se sluncem se nesrovnává, nebylo by to poctivé).
- **Přehled zítřka v upozorněních** (volitelný, výchozí vypnutý): v 17:55 nejlevnější tři hodiny zítřka, nejdražší
  hodina a plán spotřebičů. Přepínač u upozornění, odběr si ho pamatuje (`zitra` v KV).
- **Cena v názvu karty**, když je stránka na pozadí („Teď 10,95 Kč/kWh · Kdy zapnout“). Na popředí a pro vyhledávače
  zůstává původní název.
### Opraveno
- Vysvětlení časového okna spotřebiče bylo v mužském rodě („by vyšel“) i u pračky a myčky – teď neutrálně.

## [1.3.0] - 2026-12-04

### Přidáno
- **Nabídka instalace aplikace** pro Android i iPhone: proužek pod horní lištou (při druhé návštěvě nebo po 20 s).
  Chrome/Edge/Samsung otevřou systémové okno, iPhone dostane návod ve třech krocích (Sdílet → Přidat na plochu).
  Po zavření se 30 dní neukáže, v nainstalované aplikaci nikdy. Měří se `instalace-*` v GoatCounteru.
- **Upozornění do telefonu (Web Push)**, volitelné: pět minut před startem spotřebiče podle vlastního nastavení
  (tarif, dodavatel, spotřebiče), noční klid 22–7 se souhrnem ve 21:55. Odesílá Worker každou hodinu v :55
  (`src/push.js`, `src/webpush.js` – VAPID a šifrování aes128gcm bez knihoven), odběry v KV `ODBERY`. Zapnutí:
  `docs/NASTAVENI.md` C.7, rozhodnutí ADR-0103. Bez klíčů se na stránce nic nemění.
- **Doporučit známým:** systémové sdílení v mobilu (jinak zkopírování odkazu), v patičce a po odpovědi „Ano“.
- **Nová verze stránky:** web porovná `version.json` se svou verzí a nabídne obnovení.
- **Číslo na ikoně** nainstalované aplikace, když má právě běžet spotřebič (Badging API).
- **Manifest:** `id`, zkratky z ikony (Zítřek, Ceny, Úspory – `?den=zitra`, `#ceny`, `#uspory`), screenshoty pro
  bohatší instalační okno na Androidu, kategorie.
- **Plán vysvětlí časové okno:** když spotřebič (pračka, sušička 6–22) vyjde kvůli vlastnímu oknu dráž, napíše
  o kolik a kdy by byl nejlevnější (`oknoOmezilo` v `optimize`).
### Změněno
- Service worker (`kdy-zapnout-v2`) si při instalaci uloží stránku, skripty, styly a ikony – bez signálu funguje
  i napoprvé; `/api/` neukládá.
- Ikona Úspory ve spodní liště: prasátko místo `$`.
- `index.html`: `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `application-name`.
- Výchozí nastavení a přirážka dodavatele přesunuty do `src/logika.js` (`VYCHOZI_NASTAVENI`, `efektivniMarze`,
  `planDne`), aby Worker počítal stejně jako stránka.
- Časté otázky a „Co se děje s mými údaji“ popisují upozornění (nastavení na serveru jen po zapnutí).
- 24 nových testů (118 celkem), e2e kontroluje nabídku instalace, screenshoty, `version.json` a API.

## [1.2.2] - 2026-12-03

### Opraveno
- Workflow **Vydání** (a v akcni-kuchar i **Nasazení**) se vůbec nespustil („startup_failure“): volá `ci.yml`, jehož job
  `automerge` chce `contents/pull-requests: write`, ale volající mu dával jen `contents: read`. Volající teď práva dává
  (automerge se při vydání přeskočí); nový test pravidel repozitáře hlídá, aby se to nevrátilo.

## [1.2.1] - 2026-12-02

### Změněno
- Vite 8, `@vitejs/plugin-react` 6 a ESLint 10 (hlavní verze, které Dependabot nabízel – přechod spolu, protože
  plugin-react 6 vyžaduje Vite 8). React zůstává 18 (React 19 = větší balík pro prohlížeč, bez přínosu pro web).
### Opraveno
- „Ceny a web“: záloha na GitHub Pages je volitelná (proměnná `ZALOHA_PAGES` = `true`); bez zapnutých Pages krok
  dřív končil chybou 404. Hlášení selhaného sběru je samostatný job.
- Uložení dat: `git pull --rebase --autostash` – jiné změněné soubory už push nezastaví.

## [1.2.0] - 2026-12-02

### Přidáno
- **Projekt manager** – společný monitoring: web hlásí chyby JavaScriptu (`src/projekt-manager.js`), odkaz „Napiš nám“ vede na formulář
  ve Projekt manageru (`PM_URL` v `src/nastaveni.js`; dosavadní Google Formulář lze vrátit ve `FORMULAR_URL`).
- `version.json` při sestavení (verze, commit z Cloudflare Workers Builds, čas) – Projekt manager pozná, jestli běží poslední commit.
### Změněno
- **Standard S2** (stejný ve všech projektech, [docs/REPO-STANDARD.md](docs/REPO-STANDARD.md), ADR-0006):
  Dependabot jednou měsíčně, seskupeně a jen minor/patch; zelený PR od Dependabotu CI samo sloučí (job `automerge`).
  Hlavní verze se přecházejí ručně (`docs/DEVELOPMENT.md` → Závislosti).
- `uptime.yml` jen ručně – dostupnost hlídá **Projekt manager** každých 5 minut (Cloudflare, zdarma); šetří minuty Actions.
### Opraveno
- Úloha „Bezpečnost“ (gitleaks) v pull requestech soukromého repozitáře: chybělo oprávnění `pull-requests: read`.
- Lint v CI: zbytečné varování setup-uv o chybějícím `uv.lock` (mezipaměť vypnutá).

## [1.1.0] - 2026-12-02
### Přidáno
- **Společný standard repozitářů** s projekty fotbal-ai a akcni-kuchar ([docs/REPO-STANDARD.md](docs/REPO-STANDARD.md)):
  stejné soubory, příkazy `make`, kontroly, proces vydání a bezpečnostní pravidla; hlídá je `test/repo.mjs`.
- **Bezpečnostní hlavičky webu** na Cloudflaru (Content-Security-Policy, HSTS, X-Frame-Options, nosniff,
  Referrer-Policy, Permissions-Policy, COOP) – soubor `dist/_headers` vzniká při sestavení podle `src/nastaveni.js`.
- **CI** (`ci.yml`): ESLint, pravidla repozitáře, zizmor, testy, sestavení a e2e test v prohlížeči přes
  `wrangler dev` (desktop i mobil, světlý i tmavý vzhled, hlavičky, chyby v konzoli, přetékání).
- **Kontrola dostupnosti zvenku** (`uptime.yml`, každé 2 h): stránka, hlavičky, dnešní a odpoledne i zítřejší ceny
  → GitHub issue + ntfy, po obnovení se samo zavře.
- `security.yml` (gitleaks, npm audit), `release.yml` (GitHub Release z tagu), Dependabot, CODEOWNERS, šablony,
  `Makefile`, pre-commit, `VERSION`, dokumentace v `docs/` (architektura, vývoj, provoz, nastavení, ADR).
- Pokrytí kódu testy (`make cov`, ~94 % řádků).
### Změněno
- **Písma přímo z webu** místo Google Fonts – rychlejší první vykreslení a žádné předávání IP adres návštěvníků
  Googlu (GDPR).
- Vite 5 → 7 a @vitejs/plugin-react 5 (opravené zranitelnosti esbuild a source-map-js); `npm audit` bez nálezů.
- GitHub Actions na nejnovějších verzích připnutých na SHA commitu, minimální oprávnění po jobech
  (zápis jen tam, kde se ukládají data / nasazuje Pages).
- Commity dat mají tvar `data: ceny RRRR-MM-DD` (Conventional Commits).
- `NAVOD.md` rozdělen do `docs/RUNBOOK.md` (provoz) a `docs/NASTAVENI.md` (nastavení, premium, propagace).
### Opraveno
- **Náhled odkazu při sdílení na Cloudflaru neměl obrázek** (`og:url` prázdné, `og:image` relativní), protože
  při sestavení na Cloudflaru chybí proměnné GitHubu. Nově `WEB_ADRESA` v `src/nastaveni.js`.
- Drobnosti z ESLintu: nepoužité proměnné, náhodné `id` v časté otázce nahrazeno stabilním `useId`.

## [1.0.0]
Stav před zavedením číslování verzí (do 1. 12. 2026).
- Plánovač podle spotových cen OTE (záloha ENTSO-E), přepočet na cenu za kWh včetně distribuce, plán spotřebičů
  se souběhem a limitem příkonu, úspory, kalendáře k odběru, export, přenos nastavení QR kódem, PWA, Telegram,
  GoatCounter, Cloudflare Worker doplňující zítřejší ceny.
