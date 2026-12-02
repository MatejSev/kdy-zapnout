# ADR-0006: Monitoring, zpětná vazba a nasazení přes Projekt manager

- **Stav:** Přijato
- **Datum:** 2026-12-02
- **Platí pro:** všechny projekty (fotbal-ai, akcni-kuchar, kdy-zapnout, projekt-manager)

## Kontext

Monitoring byl roztříštěný: každý projekt měl vlastní `uptime.yml` (GitHub issue + ntfy), fotbal-ai navíc
`fbx-health`, zpětná vazba šla do Google Formulářů, chyby z prohlížečů do GoatCounteru jako události, návštěvnost
se četla v GoatCounteru zvlášť pro každý web. Plánované kontroly v soukromých repozitářích spotřebovaly většinu
2000 minut GitHub Actions měsíčně – po jejich vyčerpání GitHub přestal spouštět CI i pro pull requesty.
Nasazení se lišilo a jen část projektů se po chybě vracela sama.

## Rozhodnutí

- Jedna aplikace **Projekt manager** (repozitář `projekt-manager`): Cloudflare Worker + D1 v bezplatném tarifu. Každých 5 minut
  zkontroluje weby zvenku (stránka, data, `/version.json`), čte GitHub API (Actions na `main`, PR, issues, vydání)
  a GoatCounter API, přijímá signály serverů, události nasazení, zpětnou vazbu a chyby z prohlížečů.
  Upozornění posílá do ntfy (jedna aplikace v mobilu), ráno přehled.
- Plánované `uptime.yml` se vypínají (zůstávají ruční). Projekt manager sám sebe hlídat nemůže – jeho výpadek poznáš podle
  chybějícího ranního přehledu.
- Každý web vystavuje `/version.json` stejného tvaru; každý server po nasazení hlásí výsledek a umí se vrátit.
- Dependabot jen minor/patch, měsíčně; zelené PR slučuje CI samo.

## Důsledky

- Jedno místo pro všechno (přehled + mobil), bez minut Actions na hlídání; GitHub minuty zbývají na CI.
- Nová závislost na Cloudflaru (účet už existuje kvůli kdy-zapnout). Výpadek Projekt manageru neovlivní weby.
- Token pro zápis do Projekt manageru (`INGEST_TOKEN`) je na serverech; při úniku se vymění v Cloudflaru a na serverech.
- E-maily ze zpětné vazby leží v D1 vlastního účtu (jen k odpovědi; mažou se se zprávou po 180 dnech od vyřízení).
