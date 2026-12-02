# ADR-0102: Nastavení jen v prohlížeči, přenos odkazem nebo QR kódem

- **Stav:** Přijato
- **Datum:** 2026-12-02 (zapsáno zpětně, rozhodnutí je starší)

## Kontext

Spotřebiče, tarif a dodavatel jsou osobní údaje o domácnosti. Účty by znamenaly server, hesla a GDPR.

## Rozhodnutí

Nastavení je jen v `localStorage`. Do jiného zařízení se přenese odkazem nebo QR kódem s obsahem v adrese; před
načtením se uživatel zeptá a obsah se ověří (`dekodujNastaveni`). Měření (GoatCounter) bez cookies a osobních údajů.

## Důsledky

Žádné osobní údaje na serveru. Placená verze bude potřebovat ověření platby ve Workeru (ADR-0100), ne účty.
