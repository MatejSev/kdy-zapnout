# Provozní příručka (runbook)

Co běží samo, co dělat, když přijde e-mail nebo upozornění, a jak web postavit od nuly.

**Co běží samo:** každý den odpoledne GitHub Actions (`web.yml`) stáhne ceny z OTE (záložně z ENTSO-E), kurz z ČNB
a předpověď slunce, otestuje kód, uloží data do `public/data/` a přestaví zálohu na GitHub Pages. Po každém commitu
(i datovém) si **Cloudflare** sám přestaví hlavní web. Když GitHub Actions přijdou pozdě, **Worker** doplní
zítřejší ceny do `data/latest.json` rovnou z OTE. Kontrolu zvenku dělá Projekt manager každých 5 min (upozornění v ntfy); ruční `uptime.yml` při výpadku otevře issue
a pošle ntfy.

**Co musíš udělat sám:** jednou ročně v lednu aktualizovat ceny distribuce (část E) – připomene to e-mail.

## Upozornění z kontroly dostupnosti

| Upozornění (issue „Web nefunguje správně“ / ntfy) | Příčina | Postup |
|---|---|---|
| stránka nebo `data/latest.json` neodpovídá | výpadek Cloudflare, chybné nasazení | Cloudflare → Workers & Pages → `kdyzapnout` → **Deployments**: poslední nasazení; když je rozbité, u předchozího **Rollback** |
| chybí dnešní ceny | sběr na GitHubu i Worker selhaly (OTE nejede) | Actions → „Ceny a web“ → krok Sběr cen; nastav záložní ENTSO-E ([NASTAVENI.md](NASTAVENI.md), C.1) |
| po 15. hodině chybí zítřejší ceny | OTE zveřejňuje pozdě, Worker je ještě nedostal | obvykle se srovná samo do hodiny; když trvá do večera, zkontroluj OTE web |
| chybí bezpečnostní hlavičky | nasazení bez `dist/_headers` | `npm run build` musí vytvořit `dist/_headers` (scripts/hlavicky.mjs); znovu nasadit |

## Sběr cen selhal (červený běh „Ceny a web“, job hlaseni)

Detail je v jobu **sestaveni → krok Sběr cen z OTE** (řádek `CHYBA …`).

| Hláška v kroku | Příčina | Postup |
|---|---|---|
| `OTE pro … nevrátilo ceny` | běh přišel před zveřejněním (zítřek je kolem 13:00) nebo OTE má výpadek | nic, další běh / Worker to doplní |
| `OTE neodpovědělo do 20 s` nebo `OTE: ECONNRESET` | OTE nedostupné z GitHubu | spustit ručně (Actions → Ceny a web → Run workflow); trvá-li to, nastavit záložní zdroj `ENTSOE_TOKEN` (NASTAVENI.md) |
| `OTE vrátilo 403` / `404` u obou adres | OTE změnilo adresu nebo blokuje roboty | ověřit v prohlížeči `https://www.ote-cr.cz/cs/kratkodobe-trhy/elektrina/denni-trh/@@chart-data?report_date=DNES` (kam přesměruje) a upravit `OTE_ADRESY` v `scripts/zdroje.mjs`; mezitím `ENTSOE_TOKEN` |
| `kurz EUR/CZK nedostupný: ČNB …; ECB …; Frankfurter …; poslední známý kurz … příliš starý` | všechny zdroje kurzu i záloha selhaly (víc než 14 dní) | ověřit `cnb.cz`, `ecb.europa.eu`, `api.frankfurter.dev`; spustit ručně |
| žluté varování `Kurz EUR/CZK ze zdroje ECB` / `poslední známý` | ČNB z GitHubu nedostupná, použita záloha | nic, ceny se uložily; zdroj je v `prices/DATUM.json` → `eurCzkSource` |
| `nečekaný počet hodin` | OTE změnilo formát | upravit `zpracujOte` / `radaCen` + test se skutečnou odpovědí |

Web mezitím běží: Worker doplňuje dnešek a zítřek přímo z OTE (do 9 s, jinak vrátí uložená data).

## Upozornění do telefonu (když jsou zapnutá, NASTAVENI.md C.7)

| Co se děje | Příčina | Postup |
|---|---|---|
| „Zapnout upozornění“ hlásí *Upozornění zatím nejsou zapnutá* | chybí KV `ODBERY` nebo tajemství `VAPID_SOUKROMY` | NASTAVENI.md C.7, kroky 3–4 |
| hlásí *push služba odmítla zprávu (401/403)* | veřejný klíč v `nastaveni.js` nepatří k tajemství | klíče musí být z jednoho běhu `scripts/vapid.mjs`; po opravě si lidé upozornění zapnou znovu |
| nic nechodí, v Logs žádný řádek `upozornění` | cron neběží | Cloudflare → `kdyzapnout` → **Settings → Triggers**: má tam být `55 * * * *` (z `wrangler.jsonc`) |
| v Logs `chyb` > 0 a `odeslano` 40 | narazil limit 40 zpráv za hodinu | ADR-0103 → Důsledky (Queues / placený plán) |
| KV hlásí překročený limit zápisů | víc než 1 000 zapnutí / změn za den | do půlnoci UTC se samo obnoví; trvale ADR-0103 |
| na iPhonu tlačítko chybí, je tam návod | iPhone dovoluje upozornění jen aplikaci z plochy (iOS 16.4+) | správně; přidat na plochu a otevřít z ikony |

## D. Když přijde e-mail

GitHub posílá e-mail, když automatizace selže. V záložce **Actions** klikni na běh s červeným křížkem a pak na krok, který selhal:

| Krok | Co to znamená | Co udělat |
|---|---|---|
| **nasazeni** s hláškou *not acquired by Runner* nebo *Internal server error* | Výpadek na straně GitHubu, ne chyba v kódu | Nic. Web běží dál s posledními daty a další plánovaný běh to nasadí. Kdo nechce čekat, klikne u běhu **Re-run jobs**. |
| **Testy** | V kódu je chyba | Nic se nerozbilo, na webu zůstala poslední funkční verze. Pošli mi text chyby. |
| **Sběr cen z OTE** | OTE neodpovídá nebo ceny ještě nejsou zveřejněné | Jednorázově nevadí, druhý pokus je večer. Když to trvá déle než den, pošli mi text. Záložní zdroj (C.1) tomu předejde. |
| **Uložení nasbíraných dat** | Chybí oprávnění | Zkontroluj krok 6 v části B |
| **Jsou ceny distribuce pro letošní rok?** | Je nový rok | Část E |
| **Uložení nasbíraných dat** – `CONFLICT` / `could not apply` | souběžný běh uložil data dřív (do v1.5.1) | od v1.5.2 se řeší samo (3 pokusy); jinak Run workflow znovu |

## E. Jednou ročně: ceny distribuce
**15 minut, v lednu**

1. Zjisti nové ceny. Nejspolehlivější je souhrnná tabulka ERÚ `regulovanecenynn<ROK>.xlsx` a cenový výměr
   „ceny za související službu v elektroenergetice odběratelům ze sítí nízkého napětí“ (vychází koncem listopadu
   v Energetickém regulačním věstníku). Z ní: cena za distribuované množství VT/NT pro D01d, D02d, D25d, D27d, D57d
   u ČEZ, EG.D a PRE; z druhého výměru cena za systémové služby (Kč/MWh) a provoz nesíťové infrastruktury (Kč/měsíc).
2. V `src/tarify.js` přepiš čísla (Kč/kWh = Kč/MWh ÷ 1000), zdroje v hlavičce a nahoře `PRICES_YEAR` na nový rok.
3. V `test/test.mjs` uprav kontrolní čísla v testech „kontrolní příklad z cenových výměrů ERÚ“ a „ceny distribuce
   <ROK> sedí s cenovým výměrem“ – hlídají, že se čísla přepsala správně (překlep v řádu by jinak prošel).
4. **Commit changes** (nebo `make check` a push).

Web se sám přestaví, testy ověří, že je všechno vyplněné.

## Nasazení na Cloudflare (současný stav)

- Projekt **Workers & Pages → `kdyzapnout`** napojený na GitHub repozitář (Workers Builds; závislosti nainstaluje
  Cloudflare sám podle `package-lock.json`). Doporučené nastavení (Settings → Build): **Build command**
  `npm test && npm run build`, **Deploy command** `npx wrangler deploy` (čte `wrangler.jsonc`). Když testy
  neprojdou, Cloudflare nenasadí a nechá běžet poslední funkční verzi.
- Proměnné sestavení: `NODE_VERSION` = `24`; volitelně `SITE_URL` (jinak `WEB_ADRESA` ze `src/nastaveni.js`).
- Bezpečnostní hlavičky: `dist/_headers` (vzniká při sestavení ze `scripts/hlavicky.mjs`).
- **Návrat na předchozí verzi:** Deployments → u funkční verze **Rollback** (okamžitě), nebo `git revert` a push.
- Záloha: GitHub Pages (`https://matejsev.github.io/kdy-zapnout/`) z `web.yml` – **volitelná**: zapni Settings → Pages →
  Source: *GitHub Actions* a v Settings → Secrets and variables → Actions → Variables přidej `ZALOHA_PAGES` = `true`.
  Bez toho se krok přeskočí (dřív končil chybou 404 „Ensure GitHub Pages has been enabled“).

Původní postup přesunu z GitHub Pages na Cloudflare (pro případ zakládání znovu):

### A2. Čistší adresa zdarma
**20 minut**

Adresa `tvojejmeno.github.io/kdy-zapnout` prozrazuje tvoje jméno a působí jako pokus. Bez placení domény jsou dvě dobré cesty.

##### Doporučeno: Cloudflare Pages → `kdyzapnout.pages.dev`

Zdarma, bez tvého jména, a na rozdíl od GitHub Pages **povoluje i placenou službu** — až budeš spouštět premium, nebudeš se muset znovu stěhovat. Sběr cen zůstane na GitHubu; Cloudflare si web přestaví pokaždé, když GitHub uloží nová data.

1. Založ si zdarma účet na [cloudflare.com](https://cloudflare.com).
2. V administraci otevři **Workers & Pages** → **Create** → záložka **Pages** → **Connect to Git**.
3. Povol Cloudflare přístup ke GitHubu a vyber repozitář `kdy-zapnout`.
4. **Project name:** `kdyzapnout` — z toho bude adresa `kdyzapnout.pages.dev`. Když je obsazená, zvol jiný název.
5. Nastavení sestavení:
   - **Framework preset:** None
   - **Build command:** `npm test && npm run build`
   - **Build output directory:** `dist`
6. **Environment variables** — přidej dvě:
   - `NODE_VERSION` = `24`
   - `SITE_URL` = `https://kdyzapnout.pages.dev/` (podle názvu z kroku 4)
7. **Save and Deploy**. Za pár minut web poběží na nové adrese.
8. Na GitHubu nastav stejnou adresu i pro automatizaci, aby na ni odkazovaly zprávy do Telegramu: **Settings** → **Secrets and variables** → **Actions** → záložka **Variables** → **New repository variable** → Name `SITE_URL`, Value `https://kdyzapnout.pages.dev/`.

**Když Cloudflare založí projekt jako „Worker"** (v nastavení je pak i *Deploy command* `npx wrangler deploy`), postará se o nasazení soubor `wrangler.jsonc` v repozitáři — stačí, aby tam byl. Adresa pak bude `kdyzapnout.NĚCO.workers.dev`, kde „NĚCO" je subdoména tvého účtu. Když obsahuje tvoje jméno, změň ji v nastavení účtu u Workers & Pages na něco neutrálního. Do `SITE_URL` (v Cloudflaru i na GitHubu) pak napiš tuhle adresu.

`npm test` v kroku 5 je pojistka: když testy neprojdou, Cloudflare novou verzi nenasadí a nechá běžet poslední funkční.

GitHub Pages můžeš nechat běžet jako zálohu. Lidem ale posílej jen novou adresu.

Rozhraní Cloudflaru se občas mění. Kdyby některé tlačítko neodpovídalo, hledej stejný význam — připojení repozitáře z GitHubu, příkaz pro sestavení a výstupní složku.

##### Jednodušší: GitHub organizace → `kdyzapnout.github.io`

Všechno zůstane na GitHubu, ale adresa obsahuje „github" a GitHub Pages nepovoluje placenou službu.

1. Na GitHubu **+** → **New organization** → bezplatný plán → název `kdyzapnout`.
2. V repozitáři **Settings** → **General** → úplně dole **Transfer ownership** → převeď ho do organizace.
3. Přejmenuj repozitář na `kdyzapnout.github.io` (Settings → General → Repository name).
4. Zkontroluj v novém umístění **Pages** (Source: GitHub Actions), **oprávnění** (Read and write) a **tajemství** (Telegram, ENTSO-E). Když tam tajemství nejsou, přidej je znovu.

Web pak poběží přímo na `https://kdyzapnout.github.io/`. Kód je na tuhle adresu připravený.

##### Starý počítač

Lepší adresu zdarma nedá a závisí na proudu a internetu doma. Nech ho jen jako zálohu.

## B. Nastavení od nuly
**30–45 minut** — jen kdybys zakládal nový web

1. **Účet:** [github.com](https://github.com) → Sign up. Na tenhle e-mail budou chodit upozornění.
2. **Repozitář:** vpravo nahoře **+** → **New repository** → název `kdy-zapnout` → **Public** → zaškrtni **Add a README file** → **Create repository**
3. **Soubory:** **Add file** → **Upload files** → přetáhni obsah rozbalené složky (bez `.github`, ta bývá skrytá) → **Commit changes**. Zkontroluj, že vidíš i **`package-lock.json`** — bez něj automatizace spadne.
4. **Automatizace:** **Add file** → **Create new file** → název přesně `.github/workflows/web.yml` → vlož obsah z přílohy → **Commit changes**
5. **Pages:** **Settings** → **Pages** → Source: **GitHub Actions**
6. **Oprávnění:** **Settings** → **Actions** → **General** → dole **Read and write permissions** → **Save**
7. **Spuštění:** **Actions** → **Ceny a web** → **Run workflow**. Po zelené fajfce najdeš u kroku `nasazeni` adresu webu, `https://TVOJE_JMENO.github.io/kdy-zapnout/`.

Úspory se ukážou po třech dnech sběru. Do té doby stránka poctivě napíše, že sbírá data.
