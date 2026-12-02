# Jak přispět

Tenhle návod je pro správce a každého, kdo chce přispět (i pro AI asistenta).
Struktura a pravidla jsou společná s projekty fotbal-ai a akcni-kuchar: [docs/REPO-STANDARD.md](docs/REPO-STANDARD.md).

## Rychle

```bash
make setup            # prostředí (uv, npm, pre-commit)
make check            # lint + testy – musí projít před každým PR
make e2e              # když měníš web nebo Worker
```

Podrobně (prostředí, vydání, nastavení GitHubu): [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Postup

1. Větev z `main`: `feat/…`, `fix/…`, `docs/…`, `chore/…`. Malé, soustředěné změny.
2. Commit podle [Conventional Commits](https://www.conventionalcommits.org/): `fix: cena distribuce PRE D57d`.
3. Pull request podle šablony; CI (Lint, Testy, Web e2e, Bezpečnost) musí být zelené.
4. Uživatelsky viditelnou změnu zapiš do `CHANGELOG.md` pod `## [Nevydáno]`.
5. Po sloučení do `main` Cloudflare web sám přestaví a nasadí. Vydání verze: `make release V=X.Y.Z` → tag → GitHub Release.

## Konvence

- Komentáře, dokumentace a texty webu **česky**, srozumitelně i pro laiky; názvy v kódu se drží zavedeného stylu
  projektu (česky, např. `prahaDatum`, `stahniOte`).
- Výpočty patří do `src/logika.js` jako čisté funkce s testem v `test/test.mjs`; stránka (`src/app.jsx`) jen zobrazuje.
- Nastavení, které mění správce, patří do `src/nastaveni.js` (s komentářem, co hodnota dělá) – testy ji ověří.
- Worker (`src/worker.js`) musí při jakékoli chybě vrátit původní `latest.json` – radši starší data než žádná.
- Nové externí zdroje (skripty, písma, API v prohlížeči) = úprava CSP v `scripts/hlavicky.mjs`; e2e test to pozná.
- Nové rozhodnutí o architektuře → záznam v [docs/adr/](docs/adr/README.md).

## Kde co najít

| Potřebuju… | Dokument |
|---|---|
| pochopit, jak systém funguje | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| vyřešit upozornění, e-mail z GitHubu, roční ceny | [docs/RUNBOOK.md](docs/RUNBOOK.md) |
| zapnout měření, Telegram, záložní zdroj, premium | [docs/NASTAVENI.md](docs/NASTAVENI.md) |
| nasadit konkrétní verzi | [docs/POSTUP.md](docs/POSTUP.md) |
| celkový přehled projektu (předávací dokument) | [docs/PROJEKT.md](docs/PROJEKT.md) |
| nahlásit bezpečnostní problém | [SECURITY.md](SECURITY.md) |
