# Bezpečnost

## Nahlášení zranitelnosti

Bezpečnostní problém prosím **nehlaste veřejným issue**. Pošlete ho soukromě přes GitHub
(*Security → Report a vulnerability*) nebo e-mailem správci projektu. Odpovíme do 7 dnů.

## Jak je projekt chráněný

| Oblast | Opatření |
|---|---|
| **Web** | statické soubory na Cloudflaru; jediný kód na serveru je Worker, který jen čte veřejná data OTE/ČNB/Open-Meteo a nic od návštěvníka nezpracovává |
| **Prohlížeč** | Content-Security-Policy, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP (`dist/_headers` ze `scripts/hlavicky.mjs`); písma z vlastního webu |
| **Data uživatelů** | žádné účty; nastavení jen v prohlížeči (localStorage); přenos nastavení odkazem se před načtením potvrdí a ověří; měření GoatCounter bez cookies |
| **Tajné údaje** | jen v GitHub Secrets (`ENTSOE_TOKEN`, `TELEGRAM_TOKEN`, `TELEGRAM_CHAT`, `NTFY_URL`); nikdy v kódu; gitleaks v CI a pre-commit |
| **Závislosti** | přesné verze v `package-lock.json`, `npm audit` týdně, Dependabot (měsíčně, jen minor/patch, samo se sloučí po zeleném CI) s týdenním odstupem |
| **Vývoj a CI** | GitHub Actions s minimálními oprávněními, akce připnuté na SHA, zizmor, CODEOWNERS, ochrana `main` (ADR-0004); Cloudflare nasadí jen verzi, která prošla testy |

## Tajné údaje, kde jsou a jak je vyměnit

| Údaj | Kde | Při úniku |
|---|---|---|
| `ENTSOE_TOKEN` | GitHub Secrets | v účtu transparency.entsoe.eu vygenerovat nový, starý zrušit |
| `TELEGRAM_TOKEN` | GitHub Secrets | @BotFather → `/revoke`, nový token do Secrets |
| `NTFY_URL` | GitHub Secrets | nový náhodný kanál v aplikaci ntfy a v Secrets |
| přístup Cloudflare ke GitHubu | Cloudflare → Workers Builds, GitHub → Settings → Applications | odebrat a znovu připojit |

## Automatické kontroly

| Co | Kde | Kdy |
|---|---|---|
| tajné údaje v kódu a historii | gitleaks (`.gitleaks.toml`) | pre-commit, CI, týdně |
| zranitelné knihovny | npm audit (`security.yml`) | PR, týdně |
| bezpečnost workflowů | zizmor (`ci.yml`) | každý push / PR |
| pravidla repozitáře | `test/repo.mjs` | každý push / PR |
| hlavičky a chyby v prohlížeči | e2e přes `wrangler dev` (`test/e2e.mjs`) | každý push / PR |
| dostupnost, ceny a verze zvenku | Projekt manager (`MatejSev/projekt-manager`) | každých 5 min |
| dostupnost a čerstvost cen zvenku | `scripts/healthcheck.py` (`uptime.yml`) | ručně |
