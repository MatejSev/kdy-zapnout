# ADR-0002: Python prostředí přes uv, přesné verze v zámku

- **Stav:** Přijato
- **Datum:** 2026-12-02

## Kontext

Závislosti byly v několika `requirements*.txt` jen s dolními mezemi. CI i vývoj tak mohly dostat jiné verze než
produkce a výsledek nebyl opakovatelný. Nástroje (pytest, ruff, pip-audit) se instalovaly ručně.

## Rozhodnutí

- `pyproject.toml` je jediný zdroj pravdy: verze projektu, závislosti, vývojové nástroje (`[dependency-groups] dev`)
  a nastavení ruff/pytest/coverage.
- [uv](https://docs.astral.sh/uv/) spravuje prostředí; **`uv.lock`** drží přesné verze všech balíčků pro CI a vývoj
  (`uv sync --locked`). Dependabot (ekosystém `uv`) zámek aktualizuje.
- Node: `package-lock.json` a `npm ci` (beze změny).

## Důsledky

- Stejné verze lokálně, v CI i v Docker obrazech (akcni-kuchar instaluje z `uv.lock`).
- fotbal-ai: server dál instaluje ze `server/requirements.txt` (rozsahy s horními mezemi kvůli modelům) – test
  hlídá, že je totožný s `[project].dependencies`.
- kdy-zapnout Python nemá: platí jen `package-lock.json` + `npm ci` (Dependabot `npm`).
- Alternativy: pip-tools (pomalejší, víc souborů), Poetry (vlastní formát, horší integrace s Dockerem).
