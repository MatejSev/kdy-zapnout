# ADR-0003: Lint ano, automatický formát kódu zatím ne

- **Stav:** Přijato
- **Datum:** 2026-12-02

## Kontext

Kód obou projektů používá kompaktní zápis (tabulky trhů, vzorce, jednořádkové podmínky), který je čitelný, ale
formátovač by ho přepsal do mnohem delší podoby. Přeformátování celého repozitáře = obrovský diff bez funkční změny.

## Rozhodnutí

ruff **lint** se společnou sadou pravidel `E, F, W, I, B, UP` je povinný (pre-commit + CI). `ruff format`
se nevynucuje. Řazení importů (`I`) se opravuje automaticky (`make fix`).

## Důsledky

Lint chytá skutečné chyby (nedefinované názvy, nepoužité proměnné, nebezpečné konstrukce). Styl drží `.editorconfig`
a konvence. Pokud se formát kódu začne rozcházet, nový ADR zavede `ruff format` naráz ve všech repozitářích.
