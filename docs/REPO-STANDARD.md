# Standard repozitářů

Tento dokument je **stejný ve všech projektech** – `fotbal-ai`, `akcni-kuchar`, `kdy-zapnout` a `projekt-manager`
(verze standardu **S2**). Popisuje, jak jsou
repozitáře postavené, aby se ve všech pracovalo stejně: stejné soubory na stejných místech, stejné příkazy, stejné kontroly,
stejný proces vydání a stejná bezpečnostní pravidla. Projekty se liší jen tam, kde to vyžaduje jejich podstata
(tabulka [Povolené rozdíly](#povolené-rozdíly)).

Dodržování hlídá test pravidel repozitáře (`tests/test_repo.py`, v kdy-zapnout a projekt-manager `test/repo.mjs`; běží v CI).
**Když měníš společný soubor, změň ho ve všech repozitářích.**

## Struktura

| Cesta | Účel | Společné? |
|---|---|---|
| `README.md` | co projekt dělá, odkazy, rychlý start, správa | struktura ano |
| `CHANGELOG.md` | změny po verzích ([Keep a Changelog](https://keepachangelog.com/cs/1.1.0/)), nahoře `## [Nevydáno]` | ano |
| `CONTRIBUTING.md` | jak udělat změnu: větev → PR → CI → vydání | struktura ano |
| `SECURITY.md` | nahlášení zranitelnosti, model hrozeb, tajné údaje a jejich výměna | struktura ano |
| `VERSION` | jediná verze projektu (SemVer); stejná v `pyproject.toml` a `package.json` | ano |
| `Makefile` | jednotné příkazy (`make help`) | názvy cílů ano |
| `pyproject.toml` + `uv.lock` | Python: verze, závislosti, ruff, pytest, coverage; přesné verze v zámku (jen projekty s Pythonem) | ano |
| `package.json` + `package-lock.json` | Node: nástroje / web (fotbal-ai a kdy-zapnout v kořeni, akcni-kuchar ve `web/`) | ano |
| `.editorconfig`, `.gitattributes` | kódování, konce řádků (LF), binární soubory | **totožné** |
| `.gitignore` | společný blok + blok projektu | společný blok totožný |
| `.pre-commit-config.yaml` | kontroly před commitem | **totožné** |
| `.gitleaks.toml` | hledání tajných údajů | **totožné** |
| `.shellcheckrc` | nastavení shellcheck | ano |
| `.python-version`, `.nvmrc` | verze Pythonu (3.12) a Node (22; kdy-zapnout a projekt-manager 24 kvůli Cloudflaru) pro vývoj | ano |
| `.github/workflows/ci.yml` | lint, testy, e2e v prohlížeči; job `automerge` sloučí zelený PR od Dependabotu | joby ano |
| `.github/workflows/security.yml` | gitleaks, pip-audit (je-li Python), npm audit (týdně + PR) | joby ano |
| `.github/workflows/release.yml` | tag `vX.Y.Z` → CI → GitHub Release | ano |
| `.github/workflows/uptime.yml` | **ruční** záložní kontrola živého webu → issue (+ ntfy); průběžně hlídá Projekt manager | ano |
| `.github/dependabot.yml` | měsíčně, seskupeně, jen minor/patch: uv, npm, actions (+ docker) | struktura ano |
| `version.json` na webu | `{"verze", "revize", "sestaveno"}` – Projekt manager podle něj pozná, jestli běží poslední verze | **tvar totožný** |
| klient Projekt manageru | chyby JavaScriptu z prohlížeče → `PM/api/chyba`, odkaz „Napište nám“ → `PM/f/<projekt>` | chování ano |
| `.github/zizmor.yml`, `CODEOWNERS`, šablony PR a issue | bezpečnost workflowů, schvalování, formuláře | **totožné** (kromě cest) |
| `docs/README.md` | rozcestník dokumentace | ano |
| `docs/ARCHITECTURE.md` | jak systém funguje, datový tok, rozhodnutí | ano |
| `docs/DEVELOPMENT.md` | vývojové prostředí, testy, vydání, GitHub nastavení | ano |
| `docs/RUNBOOK.md` | provoz: co dělat při upozornění, obnova, nový server | ano |
| `docs/POSTUP.md` | instalační / nasazovací kroky každé verze (nejnovější nahoře) | ano |
| `docs/PROJEKT.md` | předávací dokument (pro nového vývojáře nebo AI) | ano |
| `docs/adr/` | záznamy architektonických rozhodnutí (ADR) | ano |
| `docs/REPO-STANDARD.md` | tento dokument | **totožné** |
| `scripts/release.py` | příprava vydání | **totožné** |
| `scripts/healthcheck.py` | kontrola živého webu (pro uptime.yml) | rozhraní ano |
| `tests/` (`test/` v kdy-zapnout a projekt-manager) | testy; `test_repo.py` / `repo.mjs` hlídá tento standard | ano |

## Příkazy (`make`)

Stejné názvy cílů ve všech repozitářích. Potřeba: [uv](https://docs.astral.sh/uv/), Node (`.nvmrc`), make
(na Windows WSL nebo Git Bash).

| Příkaz | Co dělá |
|---|---|
| `make setup` | vývojové prostředí (`uv sync`, `npm ci`, pre-commit hook) |
| `make dev` | spustit lokálně (fotbal-ai: web z testovacích dat; akcni-kuchar: API + web; kdy-zapnout: Vite; projekt-manager: `wrangler dev`) |
| `make lint` | ruff, shellcheck, ESLint (+ TypeScript), pravidla repozitáře, zizmor |
| `make fix` | automatické opravy (ruff) |
| `make test` | testy (pytest / Node) |
| `make cov` | pytest s pokrytím kódu |
| `make e2e` | web v prohlížeči (Playwright; kdy-zapnout a projekt-manager přes `wrangler dev`) |
| `make check` | `lint` + `test` (to samé, co hlídá CI) |
| `make audit` | známé zranitelnosti (pip-audit, npm audit) |
| `make lock` | aktualizace zámků závislostí |
| `make release V=X.Y.Z` | příprava vydání (verze všude + CHANGELOG + zámek) |
| `make clean` | smazání dočasných souborů |

## Kvalita

- **Python:** ruff se společnou sadou pravidel `E, F, W, I, B, UP` (chyby, importy, podezřelé konstrukce, moderní
  syntaxe). Formát kódu se zatím nevynucuje (ADR-0003). pytest, pokrytí v CI.
- **Shell:** shellcheck `-S warning`.
- **JavaScript / TypeScript:** ESLint (flat config); TypeScript `strict` (akcni-kuchar).
- **GitHub Actions:** zizmor (bezpečnostní audit workflowů).
- **E2E:** Playwright – hlavní stránky na desktopu i mobilu, bez chyb v konzoli, bez přetékání, bezpečnostní hlavičky.
- Vše výše běží v **pre-commit** (lokálně) i v **CI** (povinné pro merge do `main`).

## Bezpečnost

- **Žádná tajemství v gitu.** Jen v konfiguraci na serveru (`config.ini`, `.env`, `/etc/…`) a v GitHub Secrets.
  Hlídá gitleaks (pre-commit + CI s celou historií) a `tests/test_repo.py`. Uniklý klíč = **zneplatnit** u poskytovatele.
- **GitHub Actions:** výchozí `permissions: {}`, každý job jen to, co potřebuje; akce **připnuté na SHA** commitu
  (Dependabot je aktualizuje); `persist-credentials: false` u checkoutu (kromě jobů, které pushují); `timeout-minutes`
  u každého jobu; zizmor v CI.
- **Volané workflowy** (`uses: ./.github/workflows/ci.yml` ve Vydání / Nasazení): volající job musí dát aspoň taková
  `permissions`, jaká chce kterýkoli job volaného workflow (i přeskočený `automerge`) – jinak GitHub běh vůbec nespustí
  (`startup_failure`, bez logu). Hlídá test pravidel repozitáře.
- **Závislosti:** přesné verze v `uv.lock` / `package-lock.json`; Dependabot jednou měsíčně, seskupeně, jen minor/patch,
  s týdenním odstupem (`cooldown`) – čerstvě vydaný (možná napadený) balíček se nenasadí hned. Zelený PR od
  Dependabotu sloučí CI samo (job `automerge`); **hlavní verze** (React 19, ESLint 10…) Dependabot neotevírá –
  přechod je vědomá ruční práce ve větvi (`docs/DEVELOPMENT.md`). pip-audit + npm audit týdně.
- **Repozitář:** soukromý (kdy-zapnout veřejný kvůli GitHub Pages zdarma), `CODEOWNERS`, ochrana větve `main` (PR + zelené CI), Dependabot alerts,
  Private vulnerability reporting. Postup v `docs/DEVELOPMENT.md`. V soukromém repu potřebuje gitleaks `pull-requests: read`.
- **Provoz:** web vystavený jen přes Tailscale Funnel (žádný otevřený port na routeru) nebo Cloudflare, bezpečnostní
  hlavičky (CSP, HSTS, X-Frame-Options…), služby s minimem oprávnění. Detaily v `SECURITY.md` projektu.

## Minuty GitHub Actions

Soukromé repozitáře mají na účtu GitHub Free dohromady **2000 minut měsíčně** (veřejné neomezeně). Když dojdou,
GitHub úlohy **vůbec nespustí** – běh skončí „failed“ během pár sekund a bez logu (typicky všechny PR od Dependabotu
najednou). Proto:

- nic se nespouští „pro jistotu“ podle času: **uptime hlídá Projekt manager** (Cloudflare, zdarma), `uptime.yml` je jen ruční;
- Dependabot jednou měsíčně a seskupeně; CI na `main` neběží pro commity dat (`paths-ignore`);
- spotřeba: GitHub → Settings → Billing and plans → Usage (Actions). Projekt manager ukáže selhané běhy na `main`.

## Monitoring a nasazení – Projekt manager

Vše na jednom místě: **[Projekt manager](https://github.com/MatejSev/projekt-manager)** (Cloudflare Worker + D1, zdarma) každých 5 minut
kontroluje weby zvenku, sleduje GitHub Actions, PR a issues, ukazuje návštěvnost (GoatCounter API), zpětnou vazbu
a chyby z prohlížečů a posílá upozornění do ntfy. Každý projekt mu dává:

| Co | Jak |
|---|---|
| kontrola webu | Projekt manager sám: hlavní stránka + datový soubor projektu + `/version.json` |
| signál serveru („žiju“) | server → `PM/hc/<token>/<zdroj>` (fotbal-ai `fbx-health`, akcni-kuchar `akcni-job@update`) |
| nasazení | server → `POST PM/api/udalost` (ok / chyba / navrat) |
| zpětná vazba | formulář `PM/f/<projekt>` nebo server → `POST PM/api/feedback` |
| chyby z prohlížeče | `navigator.sendBeacon(PM/api/chyba)` (max. 5 na načtení stránky, bez osobních údajů) |

Token (`INGEST_TOKEN` Projekt manageru) je jen na serverech (`/etc/fbx/ops.ini`, `.env`), nikdy v gitu ani v prohlížeči.

**Nasazení je automatické všude:** sloučení do `main` → CI → nasazení (kdy-zapnout a projekt-manager: Cloudflare;
akcni-kuchar: obrazy → server do hodiny; fotbal-ai: vydání `vX.Y.Z` → server do 30 min). Server nasazení **ověří**
a při chybě se **sám vrátí** na předchozí verzi; výsledek vidíš ve Projekt manageru (sekce Nasazení) a v mobilu.

## Verze a vydání

- **SemVer** `MAJOR.MINOR.PATCH`: MAJOR = nekompatibilní změna (schéma DB, nový model, změna API),
  MINOR = nová funkce, PATCH = oprava.
- Jediný zdroj verze je `VERSION`; `scripts/release.py` ji propíše do `pyproject.toml`, `package.json` a `uv.lock`
  (co projekt nemá, přeskočí).
- Každá uživatelsky viditelná změna jde hned do `CHANGELOG.md` pod `## [Nevydáno]`.
- Vydání: `make release V=X.Y.Z` → `git commit` → `git tag -a vX.Y.Z` → `git push --follow-tags` →
  `release.yml` spustí CI a vytvoří GitHub Release s poznámkami z CHANGELOG.
- Kroky pro nasazení verze (pokud nějaké jsou) nahoře v `docs/POSTUP.md`.

## Git

- Větev `main` je vždy nasaditelná. Práce ve větvích `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Zprávy commitů podle [Conventional Commits](https://www.conventionalcommits.org/): `feat: …`, `fix: …`,
  `docs: …`, `chore: …`, `data: …` (automatické commity dat), `release: vX.Y.Z`.
- Merge přes pull request se zeleným CI (šablona PR obsahuje kontrolní seznam).

## Jazyk

Dokumentace, komentáře, texty v UI, zprávy commitů: **česky**. Názvy v kódu (proměnné, funkce, soubory): anglicky
(výjimkou jsou zavedené české názvy provozních příkazů a skriptů, např. `fbx nasad`, `nastav_zalohy.sh`).

## Povolené rozdíly

| Oblast | fotbal-ai | akcni-kuchar | kdy-zapnout | projekt-manager |
|---|---|---|---|---|
| Nasazení | vydání (tag) → server sám do 30 min (`fbx autonasazeni`), kontroly + návrat | `deploy.yml`: CI → obrazy (ghcr.io) → server do hodiny, ověření zdraví + návrat | Cloudflare po každém commitu; záloha GitHub Pages | Cloudflare po každém commitu |
| Hosting | domácí server, Tailscale Funnel | domácí server, Tailscale Funnel | Cloudflare (`*.workers.dev`) | Cloudflare (`*.workers.dev`) + D1 |
| Web | statický web (vanilla JS) z `publish.py` | Next.js (React, TypeScript) + FastAPI | React + Vite, Worker jen pro `data/latest.json` | HTML ze serveru bez JavaScriptu |
| Python | ≥ 3.10, CI 3.10 a 3.12 | 3.12 (Docker) | žádný (jen `scripts/healthcheck.py`, stdlib) | žádný (jen `scripts/healthcheck.py`) |
| Node | 22, nástroje v kořeni | 22, aplikace ve `web/` | 24, aplikace v kořeni | 24, Worker v kořeni (bez závislostí) |
| Testy | `tests/` (pytest) | `tests/` (pytest) + `web/e2e/` | `test/` (Node) + `test/e2e.mjs` | `test/` (Node, D1 v paměti) + `test/e2e.mjs` |
| Data | SQLite na serveru | SQLite (z PC) + akce v gitu | ceny v gitu (`public/data/`) | D1 (SQLite na Cloudflaru) |
| Monitoring | `fbx-health` + ntfy + signál do Projekt manageru, zálohy restic | healthchecky kontejnerů + signál do Projekt manageru | Projekt manager | sám sebe ne – ranní přehled v ntfy, ručně `uptime.yml` |
| CI na `main` | `ci.yml` | `deploy.yml` (volá `ci.yml`), `ci.yml` jen PR | `ci.yml` | `ci.yml` |
| Workflowy navíc | – | `deploy.yml`, `images.yml`, `scraper.yml` | `web.yml` (denní sběr cen + GitHub Pages) | – |
| Repozitář | soukromý | soukromý | veřejný | soukromý nebo veřejný (bez tajemství) |
