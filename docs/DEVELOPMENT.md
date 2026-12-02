# Vývoj a vydávání

Společná pravidla všech repozitářů jsou v [REPO-STANDARD.md](REPO-STANDARD.md). Tady je to, co potřebuješ
k práci na kdy-zapnout.

## Prostředí

Potřeba: Node 24 (`.nvmrc`), make, git; pro pre-commit a zizmor [uv](https://docs.astral.sh/uv/)
(na Windows WSL nebo Git Bash). Drobné úpravy (nastavení, ceny distribuce) jdou i přímo na GitHubu v prohlížeči –
testy je před nasazením zkontrolují.

```bash
make setup        # npm ci + Chromium pro e2e + pre-commit hook
make dev          # web na http://localhost:5173 (data z public/data; Worker neběží)
npm run dev:worker   # po npm run build: web + Worker + hlavičky jako na Cloudflaru (http://localhost:8787)
make help         # přehled příkazů
```

## Příkazy

| Příkaz | Co dělá | Jak dlouho |
|---|---|---|
| `make lint` | ESLint (React hooks), pravidla repozitáře (`test/repo.mjs`), zizmor | s |
| `make test` | 94 testů: ceny a tarify, plánování, úspory, kalendáře, zdroje (OTE, ENTSO-E), Worker, Telegram, nastavení | ~1 s |
| `make e2e` | build + `wrangler dev` + Playwright: desktop/mobil × světlý/tmavý, navigace, hlavičky, konzole, přetékání | ~30 s |
| `make check` | `lint` + `test` + build = to, co hlídá CI | |
| `make cov` | pokrytí kódu (c8, ~94 % řádků) | |
| `make audit` | známé zranitelnosti (npm audit) | |

## Postup změny

```bash
git switch -c fix/tarif-pre               # větev: feat/… fix/… docs/… chore/…
# … úpravy + test v test/test.mjs …
make check
git commit -am "fix: cena distribuce PRE D57d"
git push -u origin fix/tarif-pre          # → Pull request → CI → Merge → Cloudflare nasadí
```

Uživatelsky viditelnou změnu zapiš hned do `CHANGELOG.md` pod `## [Nevydáno]`.
Cloudflare u každého pull requestu může postavit náhledovou verzi (Settings → Build → *Preview builds*).

## Vydání verze

```bash
make release V=1.2.0                      # VERSION, package.json, package-lock.json, CHANGELOG
make check
git commit -am "release: v1.2.0" && git tag -a v1.2.0 -m v1.2.0 && git push --follow-tags
```

`release.yml` spustí CI a vytvoří GitHub Release (poznámky z CHANGELOG). Web nasazuje Cloudflare sám po každém
commitu do `main`. Ruční kroky (nová proměnná, nastavení Cloudflaru) popiš nahoře v [POSTUP.md](POSTUP.md).

**Verze:** PATCH (1.1.1) oprava · MINOR (1.2.0) nová funkce · MAJOR (2.0.0) nekompatibilní změna dat nebo nastavení.

## Jednorázové nastavení GitHubu

1. **Settings → Actions → General:** *Workflow permissions* = **Read repository contents**. Workflowy si o zápis
   řeknou samy (`web.yml` ukládá data a nasazuje Pages).
2. **Settings → Code security:** *Dependabot alerts*, *Dependabot security updates*, *Private vulnerability reporting*.
3. **Settings → Rules → Rulesets** pro `main`: *Block force pushes*, *Require a pull request*, povinné kontroly
   `Lint`, `Testy (Node 24)`, `Web (e2e v prohlížeči)`; do *Bypass list* **GitHub Actions** (sběr commituje data
   přímo do `main`).
4. **Settings → Secrets and variables → Actions:** proměnná `SITE_URL` (volitelně, jinak `WEB_ADRESA`);
   tajemství `ENTSOE_TOKEN`, `TELEGRAM_TOKEN`, `TELEGRAM_CHAT` (volitelně, [NASTAVENI.md](NASTAVENI.md)),
   `NTFY_URL` (upozornění do mobilu).
5. **Settings → Pages:** Source = **GitHub Actions** (záloha webu).

Repozitář je veřejný – GitHub Actions jsou bez limitu minut.

### Závislosti a Dependabot (standard S2)

- Dependabot otevírá **jednou měsíčně** seskupené PR **jen s minor/patch** verzemi. CI je otestuje a když je vše
  zelené, job `automerge` PR sám sloučí (squash) a smaže větev – nic se neklikat.
- **Hlavní verze** (React 19, ESLint 10, TypeScript 7, sentence-transformers…) Dependabot neotevírá: můžou rozbít
  API a často potřebují změnit víc balíčků naráz (např. `@vitejs/plugin-react` 6 vyžaduje Vite 8). Přechod ručně
  ve větvi: `git switch -c chore/eslint-10` → upgrade (`npm install -D eslint@10 …` / `uv add 'balik>=X'`) →
  `make check && make e2e` → PR → CI → sloučit.
- Staré PR od Dependabotu (hlavní verze) zavři s komentářem `@dependabot ignore this major version`.

## Nastavení Cloudflaru

Workers & Pages → `kdyzapnout` → **Settings → Build**: Build command `npm test && npm run build`,
Deploy command `npx wrangler deploy`, proměnná `NODE_VERSION` = `24`. Podrobně a návrat verze:
[RUNBOOK.md](RUNBOOK.md#nasazení-na-cloudflare-současný-stav).
