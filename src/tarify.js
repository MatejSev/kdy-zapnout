// ───────────────────────────────────────────────────────────────
// tarify.js — ceny distribuce a regulovaných složek
//
// Platné od 1. 1. 2027. Zdroje (Kč/MWh bez DPH, tady převedeno na Kč/kWh):
//  - distribuce: cenový výměr ERÚ č. 12/2026 (Energetický regulační věstník
//    14/2026) a souhrnná tabulka ERÚ regulovanecenynn2027.xlsx
//    https://eru.gov.cz/sites/default/files/obsah/prilohy/erv142026.pdf
//    https://eru.gov.cz/sites/default/files/obsah/prilohy/regulovanecenynn2027.xlsx
//  - systémové služby, provoz nesíťové infrastruktury: cenový výměr ERÚ
//    č. 11/2026 (věstník 13/2026)
//    https://eru.gov.cz/sites/default/files/obsah/prilohy/erv132026.pdf
//  - daň z elektřiny 28,30 Kč/MWh (zákon č. 261/2007 Sb., beze změny)
// Mění se k 1. lednu. Po aktualizaci zvedni PRICES_YEAR — dokud to
// neuděláš, automatická kontrola ti po Novém roce pošle e-mail.
// ───────────────────────────────────────────────────────────────

export const PRICES_YEAR = 2027;
export const VAT = 0.21;

// D27d má v roce 2027 stejné ceny za MWh jako D25d (liší se jen platba za jistič).
export const DISTRIBUTORS = {
  CEZ: { name: "ČEZ Distribuce", rates: {
    D01d: { label: "D01d, nízká spotřeba", vt: 2.79223 },
    D02d: { label: "D02d, běžná spotřeba", vt: 2.17947 },
    D25d: { label: "D25d, bojler", vt: 2.36064, nt: 0.13731, ntCount: 8 },
    D27d: { label: "D27d, elektromobil", vt: 2.36064, nt: 0.13731, ntCount: 8 },
    D57d: { label: "D57d, tepelné čerpadlo", vt: 0.88136, nt: 0.13731, ntCount: 20 },
  }},
  EGD: { name: "EG.D", rates: {
    D01d: { label: "D01d, nízká spotřeba", vt: 2.80331 },
    D02d: { label: "D02d, běžná spotřeba", vt: 2.36916 },
    D25d: { label: "D25d, bojler", vt: 2.31543, nt: 0.20934, ntCount: 8 },
    D27d: { label: "D27d, elektromobil", vt: 2.31543, nt: 0.20934, ntCount: 8 },
    D57d: { label: "D57d, tepelné čerpadlo", vt: 0.77108, nt: 0.20934, ntCount: 20 },
  }},
  PRE: { name: "PRE distribuce", rates: {
    D01d: { label: "D01d, nízká spotřeba", vt: 1.91773 },
    D02d: { label: "D02d, běžná spotřeba", vt: 1.57370 },
    D25d: { label: "D25d, bojler", vt: 1.71608, nt: 0.21641, ntCount: 8 },
    D27d: { label: "D27d, elektromobil", vt: 1.71608, nt: 0.21641, ntCount: 8 },
    D57d: { label: "D57d, tepelné čerpadlo", vt: 0.55854, nt: 0.21641, ntCount: 20 },
  }},
};

// Proměnné regulované složky v Kč/kWh bez DPH: systémové služby ČEPS
// (121,44 Kč/MWh v roce 2027) a daň z elektřiny (28,30 Kč/MWh).
// POZE je i v roce 2027 nula, hradí ho stát.
export const SYSTEM_FEES = 0.12144 + 0.0283;

// Fixní měsíční platba za provoz nesíťové infrastruktury (zúčtování odchylek
// u OTE, datové centrum a poplatek na činnost ERÚ 4,00 Kč) – 14,88 Kč bez DPH.
// Do výběru hodiny nevstupuje, zaplatí se stejně, ať spotřebič poběží kdykoli.
export const OTE_MONTHLY = 14.88;

// Orientační časy nízkého tarifu. Skutečné určuje povelový kód HDO
// konkrétního odběrného místa, proto si je uživatel může nastavit.
export const DEFAULT_NT_HOURS = {
  8: [0, 1, 2, 3, 4, 5, 13, 14],
  20: [0, 1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20, 21, 22, 23],
};
