// ───────────────────────────────────────────────────────────────
// pwa-hooky.js — stav „aplikace v telefonu“ pro komponenty
//
// Nabídka instalace, kontrola nové verze a číslo na ikoně. Komponenty,
// které to zobrazují, jsou v src/instalace.jsx, rozhodování bez
// prohlížeče (kvůli testům) v src/pwa.js.
// ───────────────────────────────────────────────────────────────
import { useState, useEffect } from "react";
import VERZE_SOUBOR from "../VERSION?raw";
import { jeIos, nabidkaInstalace, skrytDo } from "./pwa.js";

const KLIC_SKRYTO = "kdyzapnout:instalace-skryto";
const KLIC_NAVSTEVY = "kdyzapnout:navstevy";
const VERZE = VERZE_SOUBOR.trim();

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* nevadí */ } },
};

/** Běží stránka jako nainstalovaná aplikace (z plochy)? */
export function jeNainstalovana() {
  if (typeof window === "undefined") return false;
  return Boolean(window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone);
}

export const jeIphone = () => typeof navigator !== "undefined" && jeIos(navigator.userAgent, navigator.maxTouchPoints);

/**
 * Stav instalace pro celou stránku. Událost beforeinstallprompt přijde
 * jen jednou, proto ji drží App a posílá dolů.
 */
export function useInstalace(zaznam) {
  const [prompt, setPrompt] = useState(null);
  const [nainstalovano, setNainstalovano] = useState(jeNainstalovana);
  const [skrytoDo, setSkrytoDo] = useState(() => store.get(KLIC_SKRYTO));
  // Hned při první návštěvě nevyskakovat: nabídka až při druhé návštěvě, nebo po chvíli na stránce.
  const [zralo, setZralo] = useState(false);
  const [vynuceno, setVynuceno] = useState(false);   // uživatel si o návod řekl sám (třeba u upozornění)

  useEffect(() => {
    const n = Number(store.get(KLIC_NAVSTEVY) || 0) + 1;
    store.set(KLIC_NAVSTEVY, String(n));
    if (n >= 2) { setZralo(true); return undefined; }
    const t = setTimeout(() => setZralo(true), 20000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const pred = (e) => { e.preventDefault(); setPrompt(e); };
    const hotovo = () => { setNainstalovano(true); setPrompt(null); zaznam("instalace-hotovo"); };
    window.addEventListener("beforeinstallprompt", pred);
    window.addEventListener("appinstalled", hotovo);
    return () => { window.removeEventListener("beforeinstallprompt", pred); window.removeEventListener("appinstalled", hotovo); };
  }, [zaznam]);

  const nabidka = zralo || vynuceno
    ? nabidkaInstalace({ standalone: nainstalovano, ios: jeIphone(), maPrompt: Boolean(prompt), skrytoDo: vynuceno ? null : skrytoDo })
    : null;

  const nainstaluj = async () => {
    if (!prompt) return;
    zaznam("instalace");
    prompt.prompt();
    try {
      const { outcome } = await prompt.userChoice;
      zaznam(outcome === "accepted" ? "instalace-ano" : "instalace-ne");
    } catch { /* nevadí */ }
    setPrompt(null);
  };
  const zavri = () => {
    const d = String(skrytDo());
    store.set(KLIC_SKRYTO, d); setSkrytoDo(d); setVynuceno(false); zaznam("instalace-zavreno");
  };
  const ukazNavod = () => {
    setVynuceno(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return { nabidka, nainstaluj, zavri, ukazNavod, vynuceno, maPrompt: Boolean(prompt), nainstalovano };
}

/**
 * Hlídá, jestli na webu není novější verze (dist/version.json). Porovnává
 * se jen číslo verze: commity s daty web přestaví, ale verze zůstane.
 */
export function useNovaVerze() {
  const [nova, setNova] = useState(null);
  useEffect(() => {
    let zruseno = false;
    const zkontroluj = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) return;
        const { verze } = await r.json();
        if (!zruseno && verze && verze !== VERZE) setNova(verze);
      } catch { /* bez signálu nevadí */ }
    };
    const t = setInterval(zkontroluj, 30 * 60000);
    document.addEventListener("visibilitychange", zkontroluj);
    const prvni = setTimeout(zkontroluj, 5000);
    return () => { zruseno = true; clearInterval(t); clearTimeout(prvni); document.removeEventListener("visibilitychange", zkontroluj); };
  }, []);
  return nova;
}

/**
 * Číslo na ikoně nainstalované aplikace: kolik spotřebičů má právě běžet.
 * Funguje v nainstalované aplikaci na Androidu, Windows, macOS a iOS 16.4+.
 */
export function useOdznak(pocet) {
  useEffect(() => {
    if (!("setAppBadge" in navigator) || !jeNainstalovana()) return;
    const p = pocet > 0 ? navigator.setAppBadge(pocet) : navigator.clearAppBadge();
    p?.catch?.(() => { /* oprávnění chybí, nevadí */ });
  }, [pocet]);
}
