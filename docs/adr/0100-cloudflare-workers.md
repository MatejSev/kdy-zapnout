# ADR-0100: Hosting na Cloudflare Workers, sběr dat na GitHub Actions

- **Stav:** Přijato
- **Datum:** 2026-12-02 (zapsáno zpětně, rozhodnutí je starší)

## Kontext

Web nepotřebuje server ani databázi: ceny se mění jednou denně. GitHub Pages je zdarma, ale adresa obsahuje jméno
autora, podmínky nepovolují placenou službu a plánované běhy GitHub Actions chodí s velkým zpožděním (zítřejší ceny
se na web dostávaly až večer). Domácí server (fotbal-ai, akcni-kuchar) by přidal závislost na proudu a internetu doma.

## Rozhodnutí

- **Cloudflare Workers (static assets):** statický web z `dist/`, Cloudflare ho sám přestaví po každém commitu
  (Workers Builds), nasadí jen verzi, která projde testy. Zdarma, komerční použití povoleno, adresa `*.workers.dev`.
- **Worker jen pro `/data/latest.json`** (`run_worker_first`): když chybí dnešek nebo (po 13 h) zítřek, stáhne je
  z OTE a uloží do mezipaměti Cloudflaru; při chybě vrátí původní soubor.
- **Sběr a historie na GitHub Actions** (`web.yml`): data jako JSON v gitu (`public/data/`) – historie, zálohy
  a přehled změn zdarma. GitHub Pages zůstává jako záloha.

## Důsledky

- Bez serveru k údržbě, bez nákladů; výpadek GitHubu neshodí web, výpadek Cloudflaru ano (záloha na Pages).
- Neplatí tu ADR-0005 (Tailscale Funnel) – ten je pro projekty na domácím serveru.
- Až bude premium za peníze, ověření platby půjde do stejného Workeru (viz `docs/NASTAVENI.md`, část F).
