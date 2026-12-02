# ADR-0004: Zabezpečení GitHub Actions a dodavatelského řetězce

- **Stav:** Přijato
- **Datum:** 2026-12-02

## Kontext

Workflowy mají přístup k tajemstvím (ntfy, ADMIN_TOKEN, zápis do repozitáře a registru obrazů). Napadená akce
třetí strany nebo čerstvě vydaný škodlivý balíček je dnes nejčastější cesta útoku na malé projekty. Zároveň
GitHub vyřazuje Node 20 z runnerů (od září 2026) – akce `@v4`/`@v5` postavené na Node 20 jsou zastaralé
a běží jen v režimu kompatibility (některé, např. `gitleaks-action@v2`, už vůbec).

## Rozhodnutí

- Akce připnuté na **celý SHA commitu** s komentářem verze; aktualizuje je Dependabot (měsíčně, seskupeně).
- Výchozí `permissions: {}`, oprávnění po jobech; `persist-credentials: false`; `timeout-minutes` u každého jobu.
- zizmor (audit workflowů) v CI a pre-commit; gitleaks s celou historií; pip-audit + npm audit týdně.
- Dependabot `cooldown` 7 dní: nové verze balíčků se navrhují až po týdnu.
- Dodržování hlídá `tests/test_repo.py`.

## Důsledky

Aktualizace akcí jdou jen přes PR (vidět diff). Mírně víc PR od Dependabotu – jsou seskupené.
