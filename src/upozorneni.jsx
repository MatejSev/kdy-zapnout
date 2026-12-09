// ───────────────────────────────────────────────────────────────
// upozorneni.jsx — „Zapnout upozornění“ (Web Push)
//
// Prohlížeč vytvoří odběr, stránka ho s nastavením spotřebičů pošle
// Workeru (/api/push/odber) a ten pak pět minut před startem pošle
// zprávu. Na iPhonu to Apple dovoluje jen v aplikaci přidané na plochu
// (iOS 16.4 a novější), proto tam stránka nejdřív radí instalaci.
// Při změně nastavení se odběr sám aktualizuje, při otevření stránky
// se jednou denně obnoví, aby nevypršel (90 dní). Volitelně chodí
// v 17:55 přehled zítřka (výchozí vypnutý).
// ───────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from "react";
import { PUSH_KLIC } from "./nastaveni.js";
import { zakodujNastaveni } from "./logika.js";
import { klicNaBajty } from "./pwa.js";
import { jeIphone, jeNainstalovana } from "./pwa-hooky.js";

const KLIC_NERUSIT = "kdyzapnout:push-nerusit";
const KLIC_ZITRA = "kdyzapnout:push-zitra";
const KLIC_SYNC = "kdyzapnout:push-sync";

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* nevadí */ } },
};

const umiPush = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function posli(cesta, telo) {
  const r = await fetch(`api/push/${cesta}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(telo),
  });
  if (!r.ok) {
    let duvod = "";
    try { duvod = (await r.json()).chyba; } catch { /* bez těla */ }
    throw new Error(duvod || `server odpověděl ${r.status}`);
  }
}

export function Upozorneni({ profil, cfg, appliances, zaznam, onInstalace }) {
  const [stav, setStav] = useState("zjistuji"); // zjistuji | vypnuto | zapnuto | zakazano | neumi | iphone
  const [chyba, setChyba] = useState(null);
  const [pracuji, setPracuji] = useState(false);
  const [nerusit, setNerusit] = useState(() => store.get(KLIC_NERUSIT) !== "ne");
  const [zitra, setZitra] = useState(() => store.get(KLIC_ZITRA) === "ano");
  const odber = useRef(null);
  const nastaveni = zakodujNastaveni({ profil, cfg, appliances });

  useEffect(() => {
    if (!PUSH_KLIC) return;
    if (!umiPush()) { setStav(jeIphone() && !jeNainstalovana() ? "iphone" : "neumi"); return; }
    if (Notification.permission === "denied") { setStav("zakazano"); return; }
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((s) => { odber.current = s; setStav(s ? "zapnuto" : "vypnuto"); })
      .catch(() => setStav("vypnuto"));
  }, []);

  // Změněné nastavení (nebo první návštěva dne) → aktualizovat odběr na serveru.
  useEffect(() => {
    if (stav !== "zapnuto" || !odber.current) return undefined;
    const otisk = `${new Date().toISOString().slice(0, 10)}|${nerusit}|${zitra}|${nastaveni}`;
    if (store.get(KLIC_SYNC) === otisk) return undefined;
    const t = setTimeout(() => {
      posli("odber", { sub: odber.current.toJSON(), nastaveni, nerusit, zitra })
        .then(() => store.set(KLIC_SYNC, otisk))
        .catch((e) => setChyba(`Nastavení upozornění se nepodařilo uložit: ${e.message}`));
    }, 1500);
    return () => clearTimeout(t);
  }, [stav, nastaveni, nerusit, zitra]);

  if (!PUSH_KLIC) return null;

  const zapni = async () => {
    setChyba(null); setPracuji(true); zaznam("upozorneni-zapnout");
    try {
      const povoleni = await Notification.requestPermission();
      if (povoleni !== "granted") { setStav(povoleni === "denied" ? "zakazano" : "vypnuto"); return; }
      const reg = await navigator.serviceWorker.ready;
      const s = (await reg.pushManager.getSubscription())
        || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: klicNaBajty(PUSH_KLIC) });
      await posli("odber", { sub: s.toJSON(), nastaveni, nerusit, zitra, uvitani: true });
      store.set(KLIC_SYNC, `${new Date().toISOString().slice(0, 10)}|${nerusit}|${zitra}|${nastaveni}`);
      odber.current = s; setStav("zapnuto"); zaznam("upozorneni-zapnuto");
    } catch (e) {
      setChyba(`Upozornění se nepodařilo zapnout: ${e.message}`);
    } finally { setPracuji(false); }
  };

  const vypni = async () => {
    setChyba(null); setPracuji(true); zaznam("upozorneni-vypnout");
    try {
      const s = odber.current;
      if (s) { await posli("odhlasit", { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); }
      odber.current = null; store.set(KLIC_SYNC, ""); setStav("vypnuto");
    } catch (e) {
      setChyba(`Upozornění se nepodařilo vypnout: ${e.message}`);
    } finally { setPracuji(false); }
  };

  const prepniKlid = (v) => { setNerusit(v); store.set(KLIC_NERUSIT, v ? "ano" : "ne"); };
  const prepniZitra = (v) => { setZitra(v); store.set(KLIC_ZITRA, v ? "ano" : "ne"); zaznam(v ? "upozorneni-zitra" : "upozorneni-zitra-ne"); };
  const volby = (
    <>
      <label className="check">
        <input type="checkbox" checked={nerusit} onChange={(e) => prepniKlid(e.target.checked)} />
        V noci (22–7) nerušit. Co poběží v noci, pošlu ve 21:55 jednou zprávou.
      </label>
      <label className="check">
        <input type="checkbox" checked={zitra} onChange={(e) => prepniZitra(e.target.checked)} />
        V 17:55 mi pošli přehled zítřka: kdy bude nejlevněji, kdy nejdráž a kdy co poběží.
      </label>
    </>
  );

  return (
    <section className="sec" id="upozorneni">
      <h2 className="secHead">Upozornění v telefonu</h2>
      <p className="secSub">
        Pět minut předtím, než má podle tvého plánu začít spotřebič, ti přijde zpráva. Počítá se s tvým
        nastavením na téhle stránce: tarifem, dodavatelem i spotřebiči.
      </p>
      <div className="push">
        {stav === "zapnuto" && (
          <>
            <p className="pushStav zap"><i className="dot" />Upozornění jsou zapnutá v tomhle zařízení.</p>
            {volby}
            <div className="pushBtns"><button className="btn" onClick={vypni} disabled={pracuji}>Vypnout upozornění</button></div>
          </>
        )}
        {stav === "vypnuto" && (
          <>
            {volby}
            <div className="pushBtns">
              <button className="btn btnSolid" onClick={zapni} disabled={pracuji}>{pracuji ? "Zapínám…" : "Zapnout upozornění"}</button>
            </div>
          </>
        )}
        {stav === "iphone" && (
          <>
            <p>Na iPhonu Apple upozornění dovoluje jen aplikaci přidané na plochu (iOS 16.4 a novější).
              Přidej si ji, otevři ji z ikony na ploše a tady zapni upozornění.</p>
            <div className="pushBtns"><button className="btn btnSolid" onClick={onInstalace}>Jak přidat na plochu</button></div>
          </>
        )}
        {stav === "zakazano" && (
          <p className="pushChyba">Upozornění má tahle stránka v prohlížeči zakázaná. Povol je v nastavení stránky
            (ikona vedle adresy) nebo v nastavení telefonu a stránku obnov.</p>
        )}
        {stav === "neumi" && <p className="fieldNote">Tenhle prohlížeč upozornění neumí. Použij kalendář níže.</p>}
        {chyba && <p className="pushChyba" role="alert">{chyba}</p>}
        <p className="fieldNote">
          Kvůli upozorněním se na serveru (Cloudflare) uloží adresa, na kterou má prohlížeč zprávy doručit, a tvoje
          nastavení spotřebičů a tarifu. Žádné jméno ani e-mail. Vypnutím se záznam smaže; když stránku 90 dní
          neotevřeš, smaže se sám.
        </p>
      </div>
    </section>
  );
}
