# Nastavení, rozšíření a propagace

Co se dá zapnout a nastavit (většinou v souboru `src/nastaveni.js` přímo na GitHubu: otevřít → tužka → přepsat →
**Commit changes**; web se sám přestaví a testy hodnoty zkontrolují), jak připravit placenou verzi a jak web
propagovat. Provoz a řešení problémů: [RUNBOOK.md](RUNBOOK.md).

## C. Nepovinná vylepšení
**5–10 minut každé, všechno v prohlížeči**

Všechno kromě C.1 se nastavuje v souboru **`src/nastaveni.js`**: otevři ho na GitHubu, klikni na tužku, přepiš hodnotu, **Commit changes**. Web se sám přestaví a testy před nasazením zkontrolují, že je hodnota v pořádku.

#### C.1 Záložní zdroj cen (ENTSO-E)

Když OTE vypadne nebo změní formát, web si ceny vezme z ENTSO-E — evropské platformy, která publikuje stejné české ceny a má oficiální rozhraní. Bez tohohle se při výpadku OTE den nestáhne a přijde e-mail.

1. Zaregistruj se na [transparency.entsoe.eu](https://transparency.entsoe.eu) (vpravo nahoře Login → Register)
2. Pošli e-mail na **transparency@entsoe.eu** s předmětem **Restful API access** a do textu napiš e-mail, pod kterým ses registroval. Schválení trvá obvykle pár dní. (Takhle postup funguje v době psaní návodu, ENTSO-E ho může změnit.)
3. Po schválení v nastavení účtu vygeneruj **Web API Security Token** a zkopíruj ho
4. Na GitHubu: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**
5. Name: `ENTSOE_TOKEN`, Secret: vlož token → **Add secret**

Token je tajný a nikde na webu se neobjeví. Když na stránce někdy uvidíš „Ceny z ENTSO-E (záloha)", znamená to, že OTE ten den nejelo a záloha zafungovala.

#### C.2 Kolik lidí stránku navštěvuje

GitHub návštěvnost stránky neukazuje, a přitom to je hlavní věc, kterou teď potřebuješ zjistit. Doporučuju GoatCounter — nepoužívá cookies ani neukládá osobní údaje, takže nepotřebuješ lištu se souhlasem, a pro menší nekomerční weby je zdarma.

1. Zaregistruj se na [goatcounter.com](https://www.goatcounter.com) a zvol si kód, třeba `kdyzapnout`
2. V `src/nastaveni.js` nastav:
   ```
   export const GOATCOUNTER_KOD = "kdyzapnout";
   ```
3. Návštěvnost pak uvidíš na `https://kdyzapnout.goatcounter.com`

Sleduj hlavně, jestli se lidé **vracejí** — to je jediný signál, který opravdu něco říká.

#### C.3 Formulář pro zpětnou vazbu

Do patičky přibude odkaz „Napiš nám, co ti chybí".

1. Vytvoř si formulář v [Google Formulářích](https://forms.google.com) nebo na [tally.so](https://tally.so)
2. Zkopíruj jeho odkaz a v `src/nastaveni.js` nastav:
   ```
   export const FORMULAR_URL = "https://forms.gle/...";
   ```

Když ve formuláři chceš e-mail, připiš k němu větu, k čemu ho použiješ a že ho na požádání smažeš. To po tobě chce GDPR.

#### C.4 Přirážky dodavatelů

Spotová cena je u všech dodavatelů stejná, liší se jen přirážka. Ta se mění a není nikde ve strojově čitelné podobě, proto ji aplikace nemá předvyplněnou. Nech si ji dohledat stejně jako ceny distribuce — zadej Gemini s **zapnutým vyhledáváním** tenhle prompt:

```
Potřebuji aktuální ceníky spotových (dynamických) tarifů elektřiny pro
domácnosti v ČR. Vyhledej je na webu dodavatelů, nevymýšlej je.

Pro každého dodavatele, který spotový tarif nabízí, uveď:
- přirážku ke spotové ceně v Kč za MWh BEZ DPH
- pevný měsíční poplatek v Kč BEZ DPH
- přímý odkaz na ceník
- od kdy ceník platí

Když něco nenajdeš, napiš to a nech to prázdné. Nepřesné číslo je
horší než chybějící.

Výsledek napiš přesně v tomhle tvaru (přirážku převeď na Kč za kWh,
tedy vyděl tisícem):

{ id: "zkratka", nazev: "Název dodavatele", marze: 0.35, mesicne: 150,
  zdroj: "https://odkaz-na-cenik", platnost: "2026-01-01" },
```

Záznamy, které dostaneš, zkontroluj proti odkazům a vlož je do `src/nastaveni.js` mezi hranaté závorky `DODAVATELE = [ ... ]`. Testy před nasazením ověří, že každý má zdroj a rozumnou výši přirážky.

#### C.5 Denní plán do Telegramu

Každé odpoledne, jakmile jsou známé ceny na zítřek, pošle automatizace do telegramového kanálu krátkou zprávu: kdy bude nejlevněji, kdy nejdráž a jestli je den výjimečný. Lidé nemusí nic instalovat ani otevírat stránku, a ty s nimi máš každodenní kontakt.

1. V Telegramu napiš **@BotFather**, pošli `/newbot` a projdi otázky. Na konci dostaneš **token** — dlouhý řetězec s dvojtečkou.
2. Založ **veřejný kanál** (Nový kanál → Veřejný) a zvol mu adresu, třeba `kdyzapnout`.
3. V nastavení kanálu přidej svého bota mezi **administrátory** s právem posílat zprávy.
4. Na GitHubu: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, dvakrát:
   - Name `TELEGRAM_TOKEN`, Secret: token od BotFathera
   - Name `TELEGRAM_CHAT`, Secret: `@kdyzapnout` (adresa kanálu se zavináčem)
5. V `src/nastaveni.js` nastav odkaz, aby se na stránce objevilo tlačítko:
   ```
   export const TELEGRAM_URL = "https://t.me/kdyzapnout";
   ```

První zpráva přijde při nejbližším odpoledním běhu. Když se něco nepovede, sběr ani web se nezastaví — u běhu se jen objeví žluté varování s důvodem.

#### C.7 Upozornění do telefonu (Web Push)

Pět minut před startem spotřebiče přijde do telefonu zpráva, spočítaná z vlastního nastavení každého uživatele
(tarif, dodavatel, spotřebiče). V noci (22–7) nepípá, noční starty pošle ve 21:55 jedním souhrnem. Kdo chce, dostane v 17:55 i přehled zítřka
(přepínač u upozornění, výchozí vypnutý). Na Androidu
funguje v Chromu i bez instalace, na iPhonu (iOS 16.4+) jen v aplikaci přidané na plochu. Zdarma, odesílá to
Worker na Cloudflaru (ADR-0103). **Asi 15 minut, jednou.**

1. **Klíče** (v Git Bash ve složce projektu, po `make setup`):
   ```bash
   node scripts/vapid.mjs
   ```
   Vypíše veřejný a soukromý klíč. Soukromý nikam neukládej ani neposílej, jen do kroku 4.
2. **Veřejný klíč** vlož do `src/nastaveni.js`:
   ```
   export const PUSH_KLIC = "BK…(veřejný klíč)";
   ```
3. **Úložiště odběrů:** Cloudflare → **Storage & Databases** → **Workers KV** → vytvoř nové, název
   `kdyzapnout-odbery` → zkopíruj **ID** (nebo v Git Bash `npx wrangler kv namespace create kdyzapnout-odbery`,
   ID vypíše). Ve `wrangler.jsonc` odkomentuj řádek `kv_namespaces` a místo
   `SEM_ID_Z_CLOUDFLARU` vlož to ID (ID není tajné, může být v gitu).
4. **Soukromý klíč:** Cloudflare → **Workers & Pages** → `kdyzapnout` → **Settings** → **Variables and Secrets** →
   **Add** → Type **Secret**, Name `VAPID_SOUKROMY`, Value = soukromý klíč → **Deploy**. Tajemství zůstává
   i při dalších nasazeních z GitHubu.
5. Commit a push (`git add -A && git commit -m "upozornění: klíče" && git push`). Cloudflare nasadí Worker
   s hodinovým během (`triggers.crons` ve `wrangler.jsonc`).
6. **Ověř:** v telefonu otevři web → **Připomínky** → **Zapnout upozornění** → povol. Do pár sekund přijde
   „Upozornění jsou zapnutá“. Každou hodinu pak v Cloudflare → `kdyzapnout` → **Observability → Logs** uvidíš řádek
   `upozornění {"odberu":…,"odeslano":…}`.

**Limity zdarma:** nejvýš 40 upozornění za hodinu a 1 000 zápisů do KV denně (zapnutí, změna nastavení, denní
obnovení odběru). Na zkušební verzi stačí; když se to začne blížit, napiš mi (řešení je v ADR-0103).
**Vypnutí:** smaž `PUSH_KLIC` (tlačítko zmizí) nebo tajemství `VAPID_SOUKROMY` (Worker přestane posílat).
**Klíče neměň**, pokud nemusíš: všechny odběry by přestaly platit.

#### C.6 Vlastní doména

Až si koupíš doménu a nasměruješ ji na GitHub Pages, nastav ji i pro náhled při sdílení: **Settings** → **Secrets and variables** → **Actions** → záložka **Variables** → **New repository variable**, Name `SITE_URL`, Value třeba `https://kdyzapnout.cz/`. Bez toho se adresa odvodí sama z názvu repozitáře.

## F. Premium za peníze
**Až to bude mít smysl — ne dřív**

Aplikace je na to připravená: v `src/nastaveni.js` stačí změnit `PREMIUM_REZIM` z `"zdarma"` na `"placene"` a vyplnit `PLATBA_URL`. Premium sekce se pak zamknou a ukáže se tlačítko na zaplacení. Kdybys zapomněl odkaz na platbu, testy selžou a web se nenasadí — jinak by šly funkce zamknout bez možnosti je odemknout.

**Ale na GitHub Pages to nepřepínej, ze dvou důvodů:**

1. **Podmínky GitHub Pages placenou službu nepovolují.** Zdarma a nekomerčně je všechno v pořádku.
2. **Na statické stránce nejde udělat skutečný zámek.** Kdo zmáčkne F12, zámek obejde. A hlavně: kalendáře k odběru jsou obyčejné soubory, které si může stáhnout kdokoli, kdo zná adresu.

Až budeš chtít brát peníze, bude potřeba:

- **přesun na Cloudflare Pages** — zdarma, komerční použití povolené, stejné soubory
- **malý kousek serveru** (Cloudflare Workers, taky zdarma), který ověří, že člověk zaplatil, a teprve pak mu pustí premium data
- **platební brána**, nejjednodušeji Stripe Payment Link

Tuhle část ti napíšu, až na ni dojde. Nemá smysl ji stavět dřív, než víš, že o službu někdo stojí — to ti řeknou čísla z části C.2.

Ve stejné chvíli budeš řešit i věci mimo kód: obchodní podmínky, poučení o osobních údajích podle GDPR, a jak budeš příjmy danit — na to se poraď s účetní. A v reklamě se drž toho, co stránka píše teď: „ušetříš" s viditelnou metodikou, ne „vyděláš".

## P. Než začneš stránku propagovat
**Jedno odpoledne**

Pořadí je důležité: bez měření a zpětné vazby by ses z testování nic nedozvěděl.

1. **Nahraj novou verzi** (část A) a **přesuň web na čistší adresu** (část A2).
2. **Zapni měření** (C.2). Stránka teď měří i to, které funkce lidé používají: kalendář, zítřek, přenos nastavení, export, odpovědi na „Pomohl ti dnešní plán?". Uvidíš to v GoatCounteru jako události. Jedno omezení: měření bez cookies nepozná, jestli se stejný člověk vrací.
3. **Zapni formulář** (C.3) — odkaz se objeví ve štítku „Zkušební verze" a u odpovědi „Ne".
4. **Založ telegramový kanál** (C.5). Počet odběratelů je nejlepší měřítko, jestli o stránku lidé stojí i druhý týden.
5. **Zkontroluj náhled odkazu** ve Facebook Sharing Debuggeru: vlož novou adresu a ověř, že se ukáže obrázek a popis.
6. **Vyzkoušej to na svém telefonu**: přidání na plochu, přenos nastavení QR kódem z počítače, tmavý režim, kalendář k odběru.
7. **Pět až deset lidí osobně.** Kdokoli s panely, elektromobilem nebo spotovým tarifem. Dívej se jim přes rameno, jak stránku poprvé používají, a nic nevysvětluj. Kde se zaseknou, tam je chyba.
8. **Komunity**: facebookové skupiny o spotových tarifech, fotovoltaice, tepelných čerpadlech a elektromobilech, fórum TZB-info, česká komunita Home Assistantu. Přečti si pravidla a radši se předem zeptej správce. Piš odpoledne, kdy už jsou známé zítřejší ceny, ideálně v den, kdy stránka hlásí výjimečně rozkolísané ceny.
9. **Po dvou týdnech vyhodnoť**: odběratelé na Telegramu, poměr odpovědí Ano a Ne, vyplněné formuláře, které funkce se používají. Předem si urči, co bude úspěch — třeba 30 odběratelů a 10 formulářů.

Návrh příspěvku:

> Ahoj, udělal jsem bezplatný nástroj pro lidi se spotovou elektřinou: ukáže, kdy dnes a zítra zapnout bojler, pračku nebo nabít auto, aby to vyšlo nejlevněji. Ceny bere z OTE a počítá s distribucí podle vašeho distributora a sazby. Umí hlídat, aby nepadaly pojistky, a plán pošle do kalendáře v telefonu.
>
> Je to zkušební verze a hledám pár lidí, kteří to zkusí a řeknou mi, co jim chybí nebo co nefunguje. Nic neprodávám, žádná registrace.
>
> [odkaz]
>
> Úspory, které stránka ukazuje, jsou spočítané ze skutečných cen, ale z typické spotřeby — skutečné se můžou lišit.

## Co stránka umí a na čem stojí

Podrobný přehled najdeš přímo na webu v záložce **Co všechno umí**. Ve zkratce:

**Zdarma:** plán na dnešek a zítřek, co zapnout teď s odpočtem, nejlevnější okno v příštích 24 hodinách, barevná mapa cen po hodinách, úspora podle typu domácnosti, jednorázové stažení plánu do kalendáře, vlastní tarif, dodavatel a spotřebiče.

**Omezení, aby nepadaly pojistky:** u každého spotřebiče jde nastavit, se kterými nesmí běžet současně (třeba myčka a sušička na jednom okruhu), a pro celý dům limit příkonu. Plán spotřebiče rozloží tak, aby se nesešly, a u každého posunutého napíše proč a kolik to stojí navíc. Co se do limitu nevejde, stránka neukáže potichu jinak, ale řekne to a poradí, co změnit.

**Vzhled:** nahoře obloha v barvě skutečné denní doby a na ní 24 sloupců cen se sluncem v aktuální hodině; klepnutím na sloupec se ukáže cena. Plán jako přehledný seznam, na mobilu spodní lišta jako v aplikaci, světlý i tmavý režim podle telefonu nebo ručně. Animace jen při načtení a jako odpověď na akci; kdo má v telefonu omezené animace, uvidí vše bez pohybu.

**Bez registrace:** nastavení se pamatuje v prohlížeči a do jiného zařízení se přenese QR kódem nebo odkazem. Odkaz se před načtením zeptá a jeho obsah se ověří.

**Pro testování:** štítek „Zkušební verze", otázka „Pomohl ti dnešní plán?" a měření používaných funkcí (když je zapnuté).

**Pro pohodlí:** stránka jde přidat na plochu telefonu jako aplikace: na Androidu a v Chromu nabídne instalaci sama (proužek nahoře, při druhé návštěvě), na iPhonu ukáže tři kroky přes Sdílet → Přidat na plochu. Nainstalovaná aplikace funguje bez signálu i napoprvé, dlouhý stisk ikony nabídne Zítřek, Ceny a Úspory a na ikoně svítí číslo, když má právě něco běžet. Když vyjde nová verze, stránka nabídne obnovení. Tlačítko **Doporučit známým** otevře v mobilu sdílení (WhatsApp, Messenger…). Při sdílení odkazu na Facebooku nebo v Messengeru se zobrazí obrázek s popisem. Dole jsou časté otázky. Volitelně denní zpráva do Telegramu.

**Upozornění v telefonu (volitelné, C.7):** pět minut před startem spotřebiče podle vlastního nastavení, v noci souhrnem ve 21:55. Na iPhonu jen v aplikaci z plochy. Kvůli tomu se na serveru uloží adresa pro doručení a nastavení – jen když to uživatel zapne.

**Vyplatí se mi spot?** Když v záložce Můj tarif zadáš svůj současný fixní tarif, ukáže se nahoře u úspor, o kolik by spotřebiče v plánu vyšly na spotu levněji nebo dráž.

**Premium, teď zdarma:** kalendář, který se sám aktualizuje a posílá připomínky, upozornění na výjimečně rozkolísaný den, historie s měsíčním přehledem, export do tabulky.

**Předpoklady, které jsou v číslech:** spotřeba spotřebičů je typický odhad, počítá se s dodržením plánu, úspora je proti spouštění kdykoli (ne proti fixnímu tarifu), předpověď slunce je pro střed republiky, kalendáře k odběru počítají s obecným tarifem D02d.

**Nejlevnější okno na míru:** v plánu jde vybrat 1–6 hodin a stránka najde nejlevnější souvislé okno v příštích 24 hodinách (přes půlnoc, když jsou zítřejší ceny) a řekne, o kolik procent dráž by bylo začít hned. U spotřebičů, které teprve poběží, ukáže, kolik by stály při spuštění hned (bez panelů – se sluncem by srovnání nebylo poctivé).

**Časové okno spotřebiče** (pračka a sušička 6–22, aby v noci nerušily) taky stojí peníze. Když by bez něj spotřebič vyšel aspoň o 0,50 Kč levněji, plán to u něj napíše i s nejlevnějšími hodinami.

**Jak plánuje s omezeními:** postupně podle přednosti — spotřebič s vyšší předností si vybere nejlevnější hodiny jako první a ostatní se přizpůsobí. Je to rychlé a dobře vysvětlitelné, ale ne vždy matematicky nejlevnější možné rozložení. U pár spotřebičů za den bývá rozdíl zanedbatelný; když ti na některém záleží víc, dej mu vyšší přednost.

**Limit příkonu počítá s celým domem dohromady**, ne po jednotlivých fázích nebo okruzích. Jestli ti padá jeden konkrétní okruh, nastav zákaz souběhu mezi spotřebiči na něm — to je přesnější než celkový limit.

**Co neumí:** sama spotřebiče nezapne. Na to by bylo potřeba napojení na chytré zásuvky.
