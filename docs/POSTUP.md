# Postupy nasazení

Kroky, které je potřeba udělat ručně při nasazení konkrétní verze (nejnovější nahoře). Běžné změny se nasazují samy:
commit do `main` → Cloudflare přestaví a nasadí web; data sbírá `web.yml` každý den.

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
