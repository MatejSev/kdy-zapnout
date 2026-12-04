// ───────────────────────────────────────────────────────────────
// instalace.jsx — stránka jako aplikace v telefonu
//
//  - proužek „Nainstalovat aplikaci“ (Android/Chrome systémovým oknem,
//    na iPhonu krátkým návodem, protože Safari jiné API nemá)
//  - proužek „Je nová verze“
//  - tlačítko „Doporučit známým“ (systémové sdílení, jinak zkopírování)
// Stav (hooky) je v src/pwa-hooky.js, rozhodování bez rozhraní v src/pwa.js.
// ───────────────────────────────────────────────────────────────
import React, { useState, useEffect } from "react";
import { textSdileni } from "./pwa.js";
import { WEB_ADRESA, PUSH_KLIC } from "./nastaveni.js";

const IkonaSdilet = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="ikSdilet">
    <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
  </svg>
);

/** Proužek pod horní lištou. Na iPhonu se rozbalí návod ve třech krocích. */
export function InstalaceProuzek({ instalace, zaznam }) {
  const [navod, setNavod] = useState(false);
  const { nabidka, nainstaluj, zavri, vynuceno } = instalace;
  useEffect(() => { if (vynuceno) setNavod(true); }, [vynuceno]);
  if (!nabidka) return null;
  return (
    <div className="pwaBar" role="region" aria-label="Instalace aplikace">
      <div className="wrap pwaIn">
        <p>
          {nabidka === "ios"
            ? <><strong>Přidej si Kdy zapnout na plochu.</strong> Otevře se jako aplikace{PUSH_KLIC
              ? " a umí poslat upozornění, kdy co zapnout." : " a ceny ukáže i bez signálu."}</>
            : <><strong>Kdy zapnout jako aplikace.</strong> Otevře se jedním klepnutím z plochy a ceny ukáže i bez signálu.</>}
        </p>
        <div className="pwaBtns">
          {nabidka === "prompt" && <button className="btn btnSolid" onClick={nainstaluj}>Nainstalovat</button>}
          {nabidka === "ios" && (
            <button className="btn btnSolid" aria-expanded={navod}
              onClick={() => { setNavod(!navod); if (!navod) zaznam("instalace-navod"); }}>
              {navod ? "Skrýt návod" : "Jak na to"}
            </button>
          )}
          <button className="btn" onClick={zavri}>Teď ne</button>
        </div>
        {navod && (
          <ol className="pwaNavod">
            <li>V Safari klepni na <IkonaSdilet /> <strong>Sdílet</strong> (na iPhonu dole, na iPadu nahoře).</li>
            <li>Sjeď níž a vyber <strong>Přidat na plochu</strong>.</li>
            <li>Potvrď <strong>Přidat</strong>. Aplikaci pak otevírej z ikony na ploše.</li>
          </ol>
        )}
      </div>
    </div>
  );
}

export function NovaVerzeProuzek({ verze, onZavri }) {
  return (
    <div className="pwaBar" role="status">
      <div className="wrap pwaIn">
        <p><strong>Je tu nová verze stránky ({verze}).</strong> Obnov ji, ať máš nejnovější výpočty.</p>
        <div className="pwaBtns">
          <button className="btn btnSolid" onClick={() => location.reload()}>Obnovit</button>
          <button className="btn" onClick={onZavri}>Později</button>
        </div>
      </div>
    </div>
  );
}

/** „Doporučit známým“: v mobilu systémové sdílení (WhatsApp, Messenger…), jinde zkopírování odkazu. */
export function SdiletTlacitko({ uspora, zaznam, className = "btn" }) {
  const [hotovo, setHotovo] = useState(false);
  const url = WEB_ADRESA || location.origin + location.pathname;
  const text = textSdileni(uspora);
  const sdilej = async () => {
    zaznam("sdileni");
    if (navigator.share) {
      try { await navigator.share({ title: "Kdy zapnout", text, url }); zaznam("sdileni-ok"); }
      catch { /* uživatel sdílení zavřel */ }
      return;
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setHotovo(true); setTimeout(() => setHotovo(false), 2500); }
    catch { window.prompt("Zkopíruj odkaz:", url); }
  };
  return <button className={className} onClick={sdilej}>{hotovo ? "Odkaz zkopírován" : "Doporučit známým"}</button>;
}

