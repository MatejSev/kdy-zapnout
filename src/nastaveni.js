// ───────────────────────────────────────────────────────────────
// nastaveni.js — všechno, co budeš kdy chtít změnit, je tady
//
// Upravuje se přímo na GitHubu: otevři soubor, klikni na tužku,
// přepiš hodnotu, dej Commit changes. Web se sám přestaví.
// ───────────────────────────────────────────────────────────────

/**
 * Režim premium funkcí.
 *
 *   "zdarma"   všechno odemčené pro všechny, s označením "Premium, teď zdarma"
 *   "placene"  premium funkce se zamknou a ukáže se tlačítko na zaplacení
 *
 * POZOR: na GitHub Pages skutečný paywall udělat nejde. Stránka je
 * statická, takže zámek v prohlížeči jde obejít, a podmínky GitHub
 * Pages navíc placenou službu nepovolují. Než přepneš na "placene",
 * přesuň web na Cloudflare Pages (viz docs/NASTAVENI.md, část Premium za peníze).
 */
export const PREMIUM_REZIM = "zdarma";

/**
 * Označení "Zkušební verze" v hlavičce. Ve fázi testování ho nech
 * zapnuté: lidé jsou shovívavější a ochotněji napíšou, co jim chybí.
 */
export const ZKUSEBNI_VERZE = true;

/** Cena předplatného, jen pro zobrazení. */
export const PREMIUM_CENA = 149;

/**
 * Odkaz na platbu, použije se jen v režimu "placene".
 * Typicky Stripe Payment Link: https://buy.stripe.com/...
 */
export const PLATBA_URL = "";

/**
 * Veřejná adresa webu (s lomítkem na konci). Použije se pro náhled při
 * sdílení (Facebook, Messenger…) a v odkazech z Telegramu, když není
 * nastavená proměnná SITE_URL. Prázdné = odvodí se z GitHubu.
 */
export const WEB_ADRESA = "https://kdyzapnout.tachynous.workers.dev/";

/**
 * Projekt manager – společný monitoring, zpětná vazba a chyby všech projektů
 * (repozitář MatejSev/projekt-manager). Web sem posílá chyby JavaScriptu a odkazuje
 * na formulář zpětné vazby. Prázdné = nic se neposílá.
 */
export const PM_URL = "https://projekt-manager.tachynous.workers.dev";

/**
 * Odkaz na formulář pro zpětnou vazbu (zprávy chodí do Projekt manageru a do mobilu).
 * Může být i Google Formulář nebo tally.so. Prázdné = tlačítko se neukáže.
 * Když sbíráš e-maily, potřebuješ k tomu podle GDPR krátké poučení.
 */
export const FORMULAR_URL = PM_URL ? `${PM_URL}/f/kdy-zapnout` : "";

/**
 * Měření návštěvnosti přes GoatCounter (bez cookies, bez osobních údajů).
 * Založ si účet na goatcounter.com a sem napiš jen název svého kódu,
 * třeba "kdyzapnout" z adresy kdyzapnout.goatcounter.com.
 * Prázdné = nic se neměří.
 */
export const GOATCOUNTER_KOD = "kdy-zapnout";

/**
 * Veřejný odkaz na telegramový kanál s denním plánem, třeba
 * "https://t.me/kdyzapnout". Prázdné = odkaz se na stránce neukáže.
 * Jak kanál založit a propojit, je v docs/NASTAVENI.md (část C.5).
 */
export const TELEGRAM_URL = "";

/**
 * Upozornění do telefonu (Web Push): veřejný klíč VAPID.
 * Vytvoří se jednou příkazem `node scripts/vapid.mjs` – ten vypíše
 * i soukromý klíč, který patří jen do tajemství Workeru VAPID_SOUKROMY
 * na Cloudflaru, NIKDY sem. Postup: docs/POSTUP.md (v1.3.0).
 * Prázdné = tlačítko „Zapnout upozornění“ se na stránce neukáže.
 */
export const PUSH_KLIC = "";

/**
 * Dodavatelé se spotovým tarifem a jejich přirážka ke spotu.
 *
 * Spotová cena je pro všechny stejná (z OTE). Dodavatelé se liší jen
 * tím, kolik si k ní přirazí. Hodnoty se mění a nejsou nikde ve
 * strojově čitelné podobě, proto tu NEJSOU vymyšlené — doplň je
 * z ceníků dodavatelů (prompt na dohledání je v docs/NASTAVENI.md).
 *
 * marze: Kč za kWh BEZ DPH, přičítá se ke každé kWh
 * mesicne: Kč za měsíc BEZ DPH, jen pro informaci (do plánu nevstupuje)
 *
 * Příklad záznamu:
 *   { id: "priklad", nazev: "Název dodavatele", marze: 0.35, mesicne: 150,
 *     zdroj: "odkaz na ceník", platnost: "2026-01-01" },
 */
export const DODAVATELE = [];
