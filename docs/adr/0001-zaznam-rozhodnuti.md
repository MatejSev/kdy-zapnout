# ADR-0001: Zaznamenávat architektonická rozhodnutí

- **Stav:** Přijato
- **Datum:** 2026-12-02

## Kontext

Projekty vyvíjí jeden člověk s pomocí AI v mnoha oddělených sezeních. Bez zápisu se důvody rozhodnutí ztrácejí
a stejné otázky (statický web vs. API, Cloudflare vs. Tailscale…) se otevírají znovu.

## Rozhodnutí

Důležitá rozhodnutí zapisujeme jako ADR v `docs/adr/`. Společná rozhodnutí obou repozitářů mají čísla 0001–0099
a stejný text v obou; rozhodnutí jednoho projektu mají čísla od 0100.

## Důsledky

Nový vývojář (i AI) zjistí „proč“ z repozitáře. Změna zásadního rozhodnutí = nový ADR, který starý nahradí.
