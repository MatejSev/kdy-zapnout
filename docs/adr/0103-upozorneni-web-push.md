# ADR-0103: Upozornění do telefonu přes Web Push z Workeru

- **Stav:** Přijato
- **Datum:** 2026-12-04

## Kontext

Lidé chtějí připomenout, kdy co zapnout. Kalendář k odběru (`data/kalendar/*.ics`) počítá jen s obecným tarifem
a předvolbami domácnosti, ne s vlastním nastavením, a Google ho obnovuje jen jednou za několik hodin. Telegram
vyžaduje aplikaci a kanál. Na iPhonu jde Web Push od iOS 16.4, jenže jen u aplikace přidané na plochu.

## Rozhodnutí

- **Web Push (standard W3C) bez placené služby:** odesílá ho stávající Worker (`src/worker.js`) jednou za hodinu
  v :55 (Cron Trigger). Plán počítá stejná funkce jako stránka (`planDne` v `src/logika.js`) z nastavení, které
  si uživatel s odběrem uložil.
- **Vlastní implementace VAPID a šifrování aes128gcm** (`src/webpush.js`, RFC 8291/8292) na WebCrypto: knihovna
  `web-push` potřebuje Node crypto a ve Workeru nejede. Testy šifrování ověřují nezávislým dešifrováním přes `node:crypto`.
- **Odběry v Cloudflare KV** (`ODBERY`): klíč = otisk adresy odběru, hodnota = odběr + zakódované nastavení
  (stejný formát jako přenos odkazem, ADR-0102) + noční klid. Záznam vyprší za 90 dní; stránka ho při návštěvě
  jednou denně obnoví. Odmítnutý odběr (404/410) Worker sám smaže.
- **Noční klid ve výchozím stavu:** 22–7 nic nepípá, noční starty přijdou ve 21:55 jedním souhrnem.
- **Ochrana:** API přijímá jen požadavky z vlastní stránky (hlavička Origin), jen známé push služby (Google, Apple,
  Mozilla, Microsoft) a nejvýš 8 kB; nastavení se ověřuje stejně jako u odkazu.
- **Volitelné:** bez `PUSH_KLIC` v `src/nastaveni.js`, tajemství `VAPID_SOUKROMY` a KV `ODBERY` se funkce na stránce
  neukáže a Worker hned skončí.

## Důsledky

- Výjimka z ADR-0102: kdo upozornění zapne, má nastavení i na serveru. Stránka to říká přímo u tlačítka
  a v Častých otázkách; vypnutím se záznam smaže. Jméno ani e-mail se neukládají.
- Bezplatné limity Cloudflaru: 1 000 zápisů do KV denně (zapnutí, změna nastavení, denní obnova) a ~50 dotazů ven
  v jednom běhu Workeru, proto nejvýš 40 upozornění za hodinu (`MAX_ODESLANI`). Na zkušební verzi stačí. Pro víc
  uživatelů: rozeslání přes Cloudflare Queues nebo placený Workers plán (limity 1 000 dotazů).
- Při změně klíčů VAPID přestanou platit všechny odběry a lidé si je musí zapnout znovu.
