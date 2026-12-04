// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// nastaveni.js â€” vĹˇechno, co budeĹˇ kdy chtĂ­t zmÄ›nit, je tady
//
// Upravuje se pĹ™Ă­mo na GitHubu: otevĹ™i soubor, klikni na tuĹľku,
// pĹ™epiĹˇ hodnotu, dej Commit changes. Web se sĂˇm pĹ™estavĂ­.
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * ReĹľim premium funkcĂ­.
 *
 *   "zdarma"   vĹˇechno odemÄŤenĂ© pro vĹˇechny, s oznaÄŤenĂ­m "Premium, teÄŹ zdarma"
 *   "placene"  premium funkce se zamknou a ukĂˇĹľe se tlaÄŤĂ­tko na zaplacenĂ­
 *
 * POZOR: na GitHub Pages skuteÄŤnĂ˝ paywall udÄ›lat nejde. StrĂˇnka je
 * statickĂˇ, takĹľe zĂˇmek v prohlĂ­ĹľeÄŤi jde obejĂ­t, a podmĂ­nky GitHub
 * Pages navĂ­c placenou sluĹľbu nepovolujĂ­. NeĹľ pĹ™epneĹˇ na "placene",
 * pĹ™esuĹ web na Cloudflare Pages (viz docs/NASTAVENI.md, ÄŤĂˇst Premium za penĂ­ze).
 */
export const PREMIUM_REZIM = "zdarma";

/**
 * OznaÄŤenĂ­ "ZkuĹˇebnĂ­ verze" v hlaviÄŤce. Ve fĂˇzi testovĂˇnĂ­ ho nech
 * zapnutĂ©: lidĂ© jsou shovĂ­vavÄ›jĹˇĂ­ a ochotnÄ›ji napĂ­Ĺˇou, co jim chybĂ­.
 */
export const ZKUSEBNI_VERZE = true;

/** Cena pĹ™edplatnĂ©ho, jen pro zobrazenĂ­. */
export const PREMIUM_CENA = 149;

/**
 * Odkaz na platbu, pouĹľije se jen v reĹľimu "placene".
 * Typicky Stripe Payment Link: https://buy.stripe.com/...
 */
export const PLATBA_URL = "";

/**
 * VeĹ™ejnĂˇ adresa webu (s lomĂ­tkem na konci). PouĹľije se pro nĂˇhled pĹ™i
 * sdĂ­lenĂ­ (Facebook, Messengerâ€¦) a v odkazech z Telegramu, kdyĹľ nenĂ­
 * nastavenĂˇ promÄ›nnĂˇ SITE_URL. PrĂˇzdnĂ© = odvodĂ­ se z GitHubu.
 */
export const WEB_ADRESA = "https://kdyzapnout.tachynous.workers.dev/";

/**
 * Projekt manager â€“ spoleÄŤnĂ˝ monitoring, zpÄ›tnĂˇ vazba a chyby vĹˇech projektĹŻ
 * (repozitĂˇĹ™ MatejSev/projekt-manager). Web sem posĂ­lĂˇ chyby JavaScriptu a odkazuje
 * na formulĂˇĹ™ zpÄ›tnĂ© vazby. PrĂˇzdnĂ© = nic se neposĂ­lĂˇ.
 */
export const PM_URL = "https://projekt-manager.tachynous.workers.dev";

/**
 * Odkaz na formulĂˇĹ™ pro zpÄ›tnou vazbu (zprĂˇvy chodĂ­ do Projekt manageru a do mobilu).
 * MĹŻĹľe bĂ˝t i Google FormulĂˇĹ™ nebo tally.so. PrĂˇzdnĂ© = tlaÄŤĂ­tko se neukĂˇĹľe.
 * KdyĹľ sbĂ­rĂˇĹˇ e-maily, potĹ™ebujeĹˇ k tomu podle GDPR krĂˇtkĂ© pouÄŤenĂ­.
 */
export const FORMULAR_URL = PM_URL ? `${PM_URL}/f/kdy-zapnout` : "";

/**
 * MÄ›Ĺ™enĂ­ nĂˇvĹˇtÄ›vnosti pĹ™es GoatCounter (bez cookies, bez osobnĂ­ch ĂşdajĹŻ).
 * ZaloĹľ si ĂşÄŤet na goatcounter.com a sem napiĹˇ jen nĂˇzev svĂ©ho kĂłdu,
 * tĹ™eba "kdyzapnout" z adresy kdyzapnout.goatcounter.com.
 * PrĂˇzdnĂ© = nic se nemÄ›Ĺ™Ă­.
 */
export const GOATCOUNTER_KOD = "kdy-zapnout";

/**
 * VeĹ™ejnĂ˝ odkaz na telegramovĂ˝ kanĂˇl s dennĂ­m plĂˇnem, tĹ™eba
 * "https://t.me/kdyzapnout". PrĂˇzdnĂ© = odkaz se na strĂˇnce neukĂˇĹľe.
 * Jak kanĂˇl zaloĹľit a propojit, je v docs/NASTAVENI.md (ÄŤĂˇst C.5).
 */
export const TELEGRAM_URL = "";

/**
 * UpozornÄ›nĂ­ do telefonu (Web Push): veĹ™ejnĂ˝ klĂ­ÄŤ VAPID.
 * VytvoĹ™Ă­ se jednou pĹ™Ă­kazem `node scripts/vapid.mjs` â€“ ten vypĂ­Ĺˇe
 * i soukromĂ˝ klĂ­ÄŤ, kterĂ˝ patĹ™Ă­ jen do tajemstvĂ­ Workeru VAPID_SOUKROMY
 * na Cloudflaru, NIKDY sem. Postup: docs/POSTUP.md (v1.3.0).
 * PrĂˇzdnĂ© = tlaÄŤĂ­tko â€žZapnout upozornÄ›nĂ­â€ś se na strĂˇnce neukĂˇĹľe.
 */
export const PUSH_KLIC = "BEt_WoUIaPTc8aPANDLhupaiTLivFRfd1hdPdzUPQXQebGjLKjYS5xJ068M-6xZXclN-k207tX3e-SQN8utziQg";

/**
 * DodavatelĂ© se spotovĂ˝m tarifem a jejich pĹ™irĂˇĹľka ke spotu.
 *
 * SpotovĂˇ cena je pro vĹˇechny stejnĂˇ (z OTE). DodavatelĂ© se liĹˇĂ­ jen
 * tĂ­m, kolik si k nĂ­ pĹ™irazĂ­. Hodnoty se mÄ›nĂ­ a nejsou nikde ve
 * strojovÄ› ÄŤitelnĂ© podobÄ›, proto tu NEJSOU vymyĹˇlenĂ© â€” doplĹ je
 * z cenĂ­kĹŻ dodavatelĹŻ (prompt na dohledĂˇnĂ­ je v docs/NASTAVENI.md).
 *
 * marze: KÄŤ za kWh BEZ DPH, pĹ™iÄŤĂ­tĂˇ se ke kaĹľdĂ© kWh
 * mesicne: KÄŤ za mÄ›sĂ­c BEZ DPH, jen pro informaci (do plĂˇnu nevstupuje)
 *
 * PĹ™Ă­klad zĂˇznamu:
 *   { id: "priklad", nazev: "NĂˇzev dodavatele", marze: 0.35, mesicne: 150,
 *     zdroj: "odkaz na cenĂ­k", platnost: "2026-01-01" },
 */
export const DODAVATELE = [];

