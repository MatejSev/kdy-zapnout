# ADR-0005: Veřejný web přes Tailscale Funnel z domácího serveru

- **Stav:** Přijato
- **Datum:** 2026-12-02

## Kontext

fotbal-ai a akcni-kuchar běží na jednom domácím serveru (4 CPU, 3,2 GB RAM, HDD) a nemají rozpočet. Otevírat porty na routeru
je bezpečnostní riziko; vlastní doména a CDN stojí peníze nebo správu.

## Rozhodnutí

Web je veřejně dostupný přes **Tailscale Funnel** (`*.tail0bdcbc.ts.net`, HTTPS zdarma, žádný otevřený port).
Uvnitř serveru poslouchají služby jen na `127.0.0.1`. Kontrola zvenku běží z GitHub Actions (`uptime.yml`).

## Důsledky

- Bez nákladů, IP serveru skrytá, certifikáty automaticky.
- Funnel nemusí předávat skutečnou IP návštěvníka → limity na IP jsou omezené; statistiky přibližné.
- Alternativa Cloudflare Tunnel (vlastní doména + CDN) je připravená v akcni-kuchar, zatím nepoužitá.
- **Neplatí pro kdy-zapnout:** nepotřebuje server, běží na Cloudflare Workers (jeho ADR-0100).
