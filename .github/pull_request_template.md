## Co a proč

<!-- Stručně: co se mění a proč. Odkaz na issue: Closes #… -->

## Jak otestováno

- [ ] `make check` (lint + testy) prošlo lokálně
- [ ] `make e2e` – web v prohlížeči přes `wrangler dev` (když se mění web nebo Worker)
- [ ] vyzkoušeno v prohlížeči na mobilu i desktopu (když se mění vzhled)

## Kontrola

- [ ] uživatelsky viditelná změna je v `CHANGELOG.md` (sekce `[Nevydáno]`)
- [ ] žádné tajné údaje (tokeny ENTSO-E, Telegram, `.dev.vars`) v diffu
- [ ] nový provozní krok je v `docs/RUNBOOK.md`, kroky pro nasazení v `docs/POSTUP.md`
- [ ] změna architektury nebo zásadní rozhodnutí má záznam v `docs/adr/`
- [ ] nové ceny distribuce (`src/tarify.js`) mají zdroj a `PRICES_YEAR`
