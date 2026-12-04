# Architektonická rozhodnutí (ADR)

Krátké záznamy **proč** je něco postavené tak, jak je – aby se rozhodnutí neotevíralo znovu bez nových argumentů.
Formát podle [Michaela Nygarda](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions):
kontext → rozhodnutí → důsledky. Číslování: 0001–0099 společná rozhodnutí obou repozitářů (stejný text),
0100+ rozhodnutí jen tohoto projektu.

Nové rozhodnutí: zkopíruj `0000-sablona.md`, další volné číslo, stav „Navrženo“ → po schválení „Přijato“.
Rozhodnutí se nemaže; když přestane platit, dostane stav „Nahrazeno ADR-XXXX“.

| ADR | Název | Stav |
|---|---|---|
| [0001](0001-zaznam-rozhodnuti.md) | Zaznamenávat architektonická rozhodnutí | Přijato |
| [0002](0002-uv-a-zamky-zavislosti.md) | Python prostředí přes uv, přesné verze v zámku | Přijato |
| [0003](0003-format-kodu.md) | Lint ano, automatický formát kódu zatím ne | Přijato |
| [0004](0004-bezpecnost-github-actions.md) | Zabezpečení GitHub Actions a dodavatelského řetězce | Přijato |
| [0005](0005-hosting-tailscale-funnel.md) | Veřejný web přes Tailscale Funnel z domácího serveru | Přijato |
| [0006](0006-projekt-manager-monitoring-a-nasazeni.md) | Monitoring, zpětná vazba a nasazení přes Projekt manager | Přijato |
| [0100](0100-cloudflare-workers.md) | Hosting na Cloudflare Workers, sběr dat na GitHub Actions | Přijato |
| [0101](0101-data-v-gitu.md) | Ceny a kalendáře jako soubory v gitu | Přijato |
| [0102](0102-nastaveni-bez-uctu.md) | Nastavení jen v prohlížeči, přenos odkazem nebo QR kódem | Přijato |
| [0103](0103-upozorneni-web-push.md) | Upozornění do telefonu přes Web Push z Workeru | Přijato |
