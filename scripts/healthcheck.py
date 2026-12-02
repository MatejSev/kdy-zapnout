"""Kontrola živého webu zvenku (monitoring): stránka odpovídá, hlavičky jsou na místě a ceny jsou čerstvé.

  python3 scripts/healthcheck.py https://kdyzapnout.tachynous.workers.dev
Návratový kód 0 = vše v pořádku, 1 = problém (výpis na stdout, Markdown pro GitHub issue).
Spouští ho .github/workflows/uptime.yml; jen standardní knihovna Pythonu – stejné rozhraní jako ve fotbal-ai
a akcni-kuchar (docs/REPO-STANDARD.md). Projekt jinak Python nepoužívá.
"""
from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

PRAHA = ZoneInfo("Europe/Prague")
PAGES = ["/", "/manifest.webmanifest", "/og.png", "/sw.js"]
SLOW_S = 5.0                 # statický soubor pomalejší než 5 s = varování
ZITRA_OD_HODINY = 15         # OTE zveřejňuje zítřek kolem 13:00; Worker ho pak doplní – v 15 h už má být
HEADERS = ["content-security-policy", "x-content-type-options", "x-frame-options"]
UA = "KdyZapnoutMonitor/1.0 (+uptime)"


def get(url: str, timeout: float = 25) -> tuple[int, float, bytes, dict[str, str]]:
    t0 = time.monotonic()
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, time.monotonic() - t0, r.read(5_000_000), {k.lower(): v for k, v in r.headers.items()}
    except urllib.error.HTTPError as e:
        return e.code, time.monotonic() - t0, b"", {}
    except Exception as e:                                   # noqa: BLE001 – timeout, DNS, TLS
        return 0, time.monotonic() - t0, str(e).encode(), {}


def check(base: str, ted: datetime | None = None) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    ted = (ted or datetime.now(UTC)).astimezone(PRAHA)
    for path in PAGES:
        code, dt, body, hdr = get(base + path)
        if code != 200:
            errors.append(f"`{path}` vrací {code or 'nedostupné'} ({body[:120].decode('utf-8', 'replace')})")
            continue
        if dt > SLOW_S:
            warnings.append(f"`{path}` je pomalá: {dt:.1f} s")
        if path == "/":
            if b'id="root"' not in body:
                errors.append("hlavní stránka je rozbitá (chybí aplikace)")
            missing = [h for h in HEADERS if h not in hdr]
            if missing:
                warnings.append(f"chybí bezpečnostní hlavičky: {', '.join(missing)} (dist/_headers)")

    code, _, body, _ = get(f"{base}/data/latest.json?mon={int(time.time())}")
    if code != 200:
        errors.append(f"`/data/latest.json` vrací {code or 'nedostupné'}")
        return errors, warnings
    days = (json.loads(body) or {}).get("days") or {}
    dnes = ted.date().isoformat()
    zitra = (ted.date() + timedelta(days=1)).isoformat()
    if dnes not in days:
        errors.append(f"chybí dnešní ceny ({dnes}) – sběr na GitHubu ani Worker je nestáhly")
    elif len(days[dnes].get("eur") or []) < 23:
        errors.append(f"dnešní ceny jsou neúplné ({len(days[dnes].get('eur') or [])} hodin)")
    if ted.hour >= ZITRA_OD_HODINY and zitra not in days:
        warnings.append(f"po {ZITRA_OD_HODINY}. hodině ještě chybí zítřejší ceny ({zitra})")
    return errors, warnings


def main(argv: list[str]) -> int:
    base = (argv[1] if len(argv) > 1 else "https://kdyzapnout.tachynous.workers.dev").rstrip("/")
    errors, warnings = [], []
    for attempt in range(2):                                 # krátký výpadek nehlásit hned
        errors, warnings = check(base)
        if not errors:
            break
        if attempt == 0:
            time.sleep(60)
    print(f"Kontrola {base} – {datetime.now(UTC):%Y-%m-%d %H:%M} UTC\n")
    for e in errors:
        print(f"- ❌ {e}")
    for w in warnings:
        print(f"- ⚠️ {w}")
    if not errors and not warnings:
        print("- ✅ vše v pořádku")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
