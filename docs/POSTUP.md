# Postupy nasazení

Kroky, které je potřeba udělat ručně při nasazení konkrétní verze (nejnovější nahoře). Běžné změny se nasazují samy:
commit do `main` → Cloudflare přestaví a nasadí web; data sbírá `web.yml` každý den.

---

# v1.5.2: Odolný workflow Ceny a web (Re-run, souběžné běhy)

1. **Nahrání na GitHub** (Git Bash):
   ```bash
   cd kdy-zapnout && git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.5.2.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.5.2" && git push
   git tag -a v1.5.2 -m v1.5.2 && git push --follow-tags
   ```
2. **Neopakuj starý červený běh** (ten z 2. 1. je nad v1.5.0 a selže vždy). Místo toho Actions → **Ceny a web**
   → **Run workflow** (větev `main`). Má být celý zelený včetně **kontrola-cen**.
3. Od této verze už i **Re-run** pracuje s aktuálním kódem, takže příště klidně můžeš použít i ten.

---

# v1.5.1: Ceny distribuce 2027

1. **Nahrání na GitHub** (Git Bash):
   ```bash
   cd kdy-zapnout && git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.5.1.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.5.1" && git push
   git tag -a v1.5.1 -m v1.5.1 && git push --follow-tags
   ```
2. **Ověř:** Actions → **Ceny a web** → Run workflow: job **kontrola-cen** je zelený („Ceny distribuce jsou
   pro letošní rok 2027“). Na webu v části Ceny → rozpad ceny je distribuce pro D02d ČEZ 2,18 Kč/kWh bez DPH.
3. **Kalendáře k odběru** se přepočítají samy při dalším sběru (počítají s D02d ČEZ).

---

# v1.5.0: Detaily (stavová lišta, graf historie, offline, návrat do aplikace)

1. **Nahrání na GitHub** (Git Bash):
   ```bash
   cd kdy-zapnout && git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.5.0.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.5.0" && git push
   git tag -a v1.5.0 -m v1.5.0 && git push --follow-tags
   ```
2. **Ověř v telefonu:** stavová lišta (hodiny, baterie) má ve světlém vzhledu světlé pozadí jako stránka;
   přepínač vzhledu v tmavém ukazuje sluníčko; v Úsporách jde po grafu historie přejet prstem.
   Nic nastavovat nemusíš.

---

# v1.4.2: Záložní kurz EUR/CZK (výpadek ČNB nezastaví sběr)

1. **Nahrání na GitHub** (Git Bash):
   ```bash
   cd kdy-zapnout && git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.4.2.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.4.2" && git push
   git tag -a v1.4.2 -m v1.4.2 && git push --follow-tags
   ```
2. **Spusť sběr ručně:** Actions → **Ceny a web** → **Run workflow**. Má být zelený; když ČNB zase neodpoví, u běhu
   bude jen žluté varování „Kurz EUR/CZK ze zdroje ECB“ a v repozitáři commit `data: ceny 2026-12-…`.
3. **Ověř:** v `public/data/prices/2026-12-13.json` je `eurCzk` a `eurCzkSource` (ČNB, ECB, Frankfurter nebo
   „poslední známý“).

---

# v1.4.1: Oprava sběru cen z OTE

1. **Nahrání na GitHub** (Git Bash):
   ```bash
   cd kdy-zapnout && git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.4.1.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.4.1" && git push
   git tag -a v1.4.1 -m v1.4.1 && git push --follow-tags
   ```
2. **Hned spusť sběr ručně:** GitHub → **Actions** → **Ceny a web** → **Run workflow** (větev `main`). Za pár minut
   má být zelený a v repozitáři commit `data: ceny 2026-12-…`. Kdyby byl zase červený, otevři krok **Sběr cen z OTE**
   a pošli mi řádek s `CHYBA` (tabulka v `docs/RUNBOOK.md` → Sběr cen selhal).
3. **Ověř Worker:** `https://kdyzapnout.tachynous.workers.dev/data/latest.json` se načte do pár sekund a v `days`
   je dnešní datum. Projekt manager by měl při další kontrole hlásit `/data/latest.json` v pořádku.
4. **Doporučeno (záloha, zdarma):** token `ENTSOE_TOKEN` podle `docs/NASTAVENI.md` – když OTE zase něco změní,
   ceny se vezmou z ENTSO-E a web nezůstane na starých datech.

---

# v1.4.0: Okno na míru, „hned teď“, přehled zítřka

1. **Nahrání na GitHub** (Git Bash):
   ```bash
   cd kdy-zapnout && git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.4.0.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.4.0" && git push
   git tag -a v1.4.0 -m v1.4.0 && git push --follow-tags
   ```
   Tvoje `PUSH_KLIC` a ID KV ve `wrangler.jsonc` jsou v balíčku zachované.
2. **Ověř:** `…/version.json` ukazuje `1.4.0`. V Plánu na dnes jsou tlačítka 1 h – 6 h, u spotřebičů, které teprve
   poběží, „hned teď by to bylo …“. Kdo má stránku otevřenou z v1.3.0, uvidí proužek „Je tu nová verze“.
3. **Upozornění:** u „Upozornění v telefonu“ přibyl přepínač „V 17:55 mi pošli přehled zítřka“. Nic nastavovat
   nemusíš, Worker ho umí po nasazení sám.

---

# v1.3.0: Instalace do telefonu, upozornění, sdílení

1. **Nahrání na GitHub** (Git Bash, stejně jako minule):
   ```bash
   cd kdy-zapnout && git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.3.0.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.3.0" && git push
   git tag -a v1.3.0 -m v1.3.0 && git push --follow-tags
   ```
2. **Ověř:** Cloudflare → kdyzapnout → Deployments **Success**; `…/version.json` ukazuje `1.3.0`. V Cloudflare →
   kdyzapnout → **Settings → Triggers** přibyl cron `55 * * * *` (bez kroku 4 hned skončí, nic nestojí).
3. **Telefon:** otevři web podruhé (nebo počkej 20 s) → nahoře proužek „Kdy zapnout jako aplikace“ (Android)
   nebo „Přidej si Kdy zapnout na plochu“ s návodem (iPhone). Kdo už stránku otevřený má, uvidí po čase
   proužek „Je tu nová verze“ – to platí až od příští verze (stará verze ho ještě neumí).
4. **Volitelně upozornění:** [NASTAVENI.md](NASTAVENI.md) C.7 (klíče `node scripts/vapid.mjs`, KV, tajemství,
   asi 15 minut). Do té doby se tlačítko „Zapnout upozornění“ na stránce neukáže.

---

# v1.2.2: Vydání se zase spouští

Push a tag (jako dřív); Cloudflare nasadí sám. Když Projekt manager hlásí „zaostává“, otevři Cloudflare → kdyzapnout →
Deployments: poslední build musí být pro nejnovější commit (u commitů jen s daty se už „zaostává“ nehlásí).

---

# v1.2.1: Vite 8, ESLint 10, volitelná záloha na GitHub Pages

Postup jako v1.2.0 (níže). Zálohu na GitHub Pages chceš-li: Settings → Pages → Source *GitHub Actions* a Settings →
Secrets and variables → Actions → **Variables** → `ZALOHA_PAGES` = `true`. Jinak se krok přeskočí.

---

# v1.2.0: Projekt manager, opravené Dependabot PR

1. **Na GitHub** (Git Bash):
   ```bash
   git clone https://github.com/MatejSev/kdy-zapnout.git && cd kdy-zapnout          # nebo ve stávající složce: git pull
   git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.2.0.zip -d /tmp/n && cp -a /tmp/n/kdy-zapnout/. .
   git checkout HEAD -- public/data      # nech si nejnovější ceny z GitHubu
   git add -A && git commit -m "release: v1.2.0" && git push
   git tag -a v1.2.0 -m v1.2.0 && git push --follow-tags
   ```
2. **Ověř:** Cloudflare → kdyzapnout → Deployments **Success**; `https://kdyzapnout.tachynous.workers.dev/version.json`
   ukazuje `1.2.0`. Projekt manager → Kdy zapnout: „běžící verze 1.2.0, nasazení aktuální“.
3. Odkaz „Napiš nám“ vede do Projekt manageru. Starý Google Formulář: odpovědi zůstávají v Google Forms; vrátit ho jde ve
   `src/nastaveni.js` (`FORMULAR_URL`).

**Otevřené PR od Dependabotu:** hlavní verze (`typescript 7`, `eslint 10`, `react 19`, `vite 8`, `@vitejs/plugin-react 6`,
`sentence-transformers >=6`…) zavři s komentářem `@dependabot ignore this major version`; seskupené minor/patch PR
nech být – Dependabot je po pushi přepočítá (`@dependabot recreate`), CI je otestuje a samo sloučí.

---

# v1.1.0: společný standard repozitářů, hlavičky, písma, náhled odkazu

1. **Nahrání na GitHub** – jedna z cest:
   - **Git (doporučeno):** v Git Bash
     ```bash
     git clone https://github.com/MatejSev/kdy-zapnout.git && cd kdy-zapnout
     git rm -r -q . && unzip -q -o ~/Downloads/kdy-zapnout-v1.1.0.zip -d /tmp/kz && cp -a /tmp/kz/kdy-zapnout/. .
     git checkout HEAD -- public/data         # nech si nejnovější ceny z GitHubu
     git add -A && git commit -m "release: v1.1.0" && git push
     git tag -a v1.1.0 -m v1.1.0 && git push --follow-tags
     ```
   - **Jen prohlížeč:** *Add file → Upload files* nestačí (nesmaže `NAVOD.md` a neuloží skryté soubory jako
     `.github`, `.nvmrc`) – použij git.
2. **Hned po pushi:** Actions → **CI** zelené; Cloudflare → Deployments → nové nasazení **Success**.
   Kdyby Cloudflare hlásil chybu buildu kvůli verzi Node: Settings → Variables → `NODE_VERSION` = `24`.
3. **Ověř web:** otevři ho a dej **Ctrl+F5**. Písma se teď načítají z webu (vypadá stejně), náhled odkazu
   ověř ve Facebook Sharing Debuggeru (má se ukázat obrázek).
4. **GitHub nastavení** (jednou, `docs/DEVELOPMENT.md`): Workflow permissions = Read, Rulesets s výjimkou pro
   GitHub Actions, Dependabot, `NTFY_URL`.
5. Actions → **Dostupnost webu** → *Run workflow* (první kontrola).
