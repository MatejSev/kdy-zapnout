# Standard repozitářů

Tento dokument je **stejný ve všech projektech** – `fotbal-ai`, `akcni-kuchar` a `kdy-zapnout`. Popisuje, jak jsou
repozitáře postavené, aby se ve všech pracovalo stejně: stejné soubory na stejných místech, stejné příkazy, stejné kontroly,
stejný proces vydání a stejná bezpečnostní pravidla. Projekty se liší jen tam, kde to vyžaduje jejich podstata
(tabulka [Povolené rozdíly](#povolené-rozdíly)).

Dodržování hlídá test pravidel repozitáře (`tests/test_repo.py`, v kdy-zapnout `test/repo.mjs`; běží v CI).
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
| `.python-version`, `.nvmrc` | verze Pythonu (3.12) a Node (22; kdy-zapnout 24 kvůli Cloudflaru) pro vývoj | ano |
| `.github/workflows/ci.yml` | lint, testy, e2e v prohlížeči | joby ano |
| `.github/workflows/security.yml` | gitleaks, pip-audit (je-li Python), npm audit (týdně + PR) | joby ano |
| `.github/workflows/release.yml` | tag `vX.Y.Z` → CI → GitHub Release | ano |
| `.github/workflows/uptime.yml` | kontrola živého webu zvenku → issue (+ ntfy) | ano |
| `.github/dependabot.yml` | aktualizace uv, npm, actions (+ docker) | struktura ano |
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
| `tests/` (`test/` v kdy-zapnout) | testy; `test_repo.py` / `repo.mjs` hlídá tento standard | ano |

## Příkazy (`make`)

Stejné názvy cílů ve všech repozitářích. Potřeba: [uv](https://docs.astral.sh/uv/), Node (`.nvmrc`), make
(na Windows WSL nebo Git Bash).

| Příkaz | Co dělá |
|---|---|
| `make setup` | vývojové prostředí (`uv sync`, `npm ci`, pre-commit hook) |
| `make dev` | spustit lokálně (fotbal-ai: web z testovacích dat; akcni-kuchar: API + web; kdy-zapnout: Vite) |
| `make lint` | ruff, shellcheck, ESLint (+ TypeScript), pravidla repozitáře, zizmor |
| `make fix` | automatické opravy (ruff) |
| `make test` | testy (pytest / Node) |
| `make cov` | pytest s pokrytím kódu |
| `make e2e` | web v prohlížeči (Playwright; kdy-zapnout přes `wrangler dev`) |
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
- **Závislosti:** přesné verze v `uv.lock` / `package-lock.json`; Dependabot s týdenním odstupem (`cooldown`) –
  čerstvě vydaný (možná napadený) balíček se nenasadí hned; pip-audit + npm audit týdně.
- **Repozitář:** soukromý (kdy-zapnout veřejný kvůli GitHub Pages zdarma), `CODEOWNERS`, ochrana větve `main` (PR + zelené CI), Dependabot alerts,
  Private vulnerability reporting. Postup v `docs/DEVELOPMENT.md`.
- **Provoz:** web vystavený jen přes Tailscale Funnel (žádný otevřený port na routeru) nebo Cloudflare, bezpečnostní
  hlavičky (CSP, HSTS, X-Frame-Options…), služby s minimem oprávnění. Detaily v `SECURITY.md` projektu.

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

| Oblast | fotbal-ai | akcni-kuchar | kdy-zapnout |
|---|---|---|---|
| Nasazení | systemd + `install_fbx.sh`, `fbx nasad` z GitHubu (tag) | Docker Compose, obrazy z GitHub Actions (ghcr.io), server je stahuje každou hodinu | Cloudflare Workers (statický web + Worker), Cloudflare staví po každém commitu; záloha GitHub Pages |
| Hosting | domácí server, Tailscale Funnel | domácí server, Tailscale Funnel | Cloudflare (`*.workers.dev`) |
| Web | statický web (vanilla JS) z `publish.py` | Next.js (React, TypeScript) + FastAPI | React + Vite, Worker jen pro `data/latest.json` |
| Python | ≥ 3.10, CI 3.10 a 3.12 | 3.12 (Docker) | žádný (jen `scripts/healthcheck.py`, stdlib) |
| Node | 22, nástroje v kořeni | 22, aplikace ve `web/` | 24, aplikace v kořeni |
| Testy | `tests/` (pytest) | `tests/` (pytest) + `web/e2e/` | `test/` (Node) + `test/e2e.mjs` |
| Data | SQLite na serveru | SQLite (z PC) + akce v gitu | ceny v gitu (`public/data/`) |
| Monitoring | `fbx-health` + ntfy, zálohy restic | healthchecky kontejnerů | uptime z GitHubu |
| Uptime zvenku | každé 2 h | každou hodinu | každé 2 h |
| Workflowy navíc | – | `images.yml`, `scraper.yml` | `web.yml` (denní sběr cen + GitHub Pages) |
| Repozitář | soukromý | soukromý | veřejný |
