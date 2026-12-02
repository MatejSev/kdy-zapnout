# ADR-0101: Ceny a kalendáře jako soubory v gitu

- **Stav:** Přijato
- **Datum:** 2026-12-02 (zapsáno zpětně, rozhodnutí je starší)

## Kontext

Výpočty úspor potřebují historii cen; kalendáře k odběru musí být na stálé adrese. Databáze by znamenala server.

## Rozhodnutí

Denní sběr ukládá `public/data/prices/RRRR-MM-DD.json`, souhrn `public/data/latest.json` a kalendáře
`public/data/kalendar/*.ics` do repozitáře (commit `data: ceny …`). Web i Worker je čtou jako statické soubory.

## Důsledky

Historie a obnova zdarma (git), žádná databáze. Repozitář pomalu roste (~1 MB za rok). Datové commity nespouštějí
CI (`paths-ignore`), testuje je `web.yml` před sestavením.
