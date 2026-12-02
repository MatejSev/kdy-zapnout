# Kdy zapnout

Plánovač spotřeby podle spotové ceny elektřiny: ukáže, kdy zapnout bojler, pračku nebo nabít auto, aby to vyšlo
co nejlevněji, a kolik to ušetří.

**Web:** <https://kdyzapnout.tachynous.workers.dev/> · **Verze:** viz [`VERSION`](VERSION) · **Změny:** [`CHANGELOG.md`](CHANGELOG.md)

```
 OTE (ENTSO-E) + ČNB + Open-Meteo ──► GitHub Actions (web.yml, denně) ──► public/data/ (commit) ──► Cloudflare build ──► web
                                                                                                    └─ Worker: chybí-li v data/latest.json
                                                                                                       dnešek / zítřek, doplní je z OTE
```

## Struktura

| Cesta | Co tam je |
|---|---|
| `src/nastaveni.js` | **všechno, co budeš měnit:** adresa webu, premium, měření, formulář, Telegram, dodavatelé |
| `src/tarify.js` | ceny distribuce a poplatků – **jednou ročně aktualizovat** |
| `src/logika.js` | výpočty: cena za kWh, plán se souběhem a limitem příkonu, úspory, kalendáře, export |
| `src/app.jsx`, `src/main.jsx` | stránka (React) |
| `src/premium.js` | které funkce jsou premium |
| `src/worker.js` | Cloudflare Worker: doplní chybějící ceny do `data/latest.json` |
| `scripts/` | denní sběr (`sber.mjs`, `zdroje.mjs`), Telegram, hlavičky webu, kontrola webu (`healthcheck.py`), vydání (`release.py`) |
| `public/` | data (`data/`), kalendáře, ikony, manifest, service worker |
| `test/` | testy výpočtů (`test.mjs`), pravidla repozitáře (`repo.mjs`), e2e v prohlížeči (`e2e.mjs`) |
| `docs/` | [rozcestník](docs/README.md): architektura, vývoj, provoz, nastavení a propagace, postupy, rozhodnutí (ADR) |
| `wrangler.jsonc` | nastavení Cloudflare Workeru |

Repozitář má stejnou strukturu a pravidla jako projekty fotbal-ai a akcni-kuchar: [docs/REPO-STANDARD.md](docs/REPO-STANDARD.md).

## Provoz

Všechno běží samo a zdarma (GitHub Actions + Cloudflare). Při chybě přijde e-mail od GitHubu, při výpadku webu
issue a ntfy. Co dělat: [docs/RUNBOOK.md](docs/RUNBOOK.md). Co se dá zapnout (záložní zdroj cen, měření,
Telegram, dodavatelé, premium): [docs/NASTAVENI.md](docs/NASTAVENI.md).

## Vývoj

```bash
make setup      # npm ci, prohlížeč pro e2e, pre-commit
make dev        # web na http://localhost:5173
make check      # lint + testy + sestavení (to samé, co hlídá CI)
make e2e        # web přes wrangler dev (jako na Cloudflaru) v prohlížeči
make help       # všechny příkazy
```

Bez `make`: `npm ci && npm test && npm run lint && npm run build`. Podrobně v [CONTRIBUTING.md](CONTRIBUTING.md)
a [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). Bezpečnost: [SECURITY.md](SECURITY.md).

## Zodpovědně

Úspory jsou spočítané ze skutečných cen, ale z typické spotřeby – skutečné se můžou lišit. Ceny distribuce podle
cenového rozhodnutí ERÚ a ceníků distributorů (viz `src/tarify.js`).
