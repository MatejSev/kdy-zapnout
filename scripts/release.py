#!/usr/bin/env python3
"""Příprava vydání – stejný skript ve všech repozitářích (docs/REPO-STANDARD.md).

    python scripts/release.py 13.2.0            # nebo: make release V=13.2.0
    python scripts/release.py 13.2.0 --dry-run  # jen ukáže, co by změnil

Udělá: VERSION, pyproject.toml, package.json (+ package-lock.json), uv.lock a CHANGELOG.md ([Nevydáno] → [verze]);
co projekt nemá (např. Python), přeskočí.
Necommituje ani netaguje – vypíše přesné příkazy, ať je vydání vždy vědomý krok člověka.
"""
from __future__ import annotations

import argparse
import datetime as dt
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEMVER = re.compile(r"^(\d+)\.(\d+)\.(\d+)$")


def parse(v: str) -> tuple[int, int, int]:
    m = SEMVER.match(v)
    if not m:
        sys.exit(f"Verze {v!r} není ve tvaru MAJOR.MINOR.PATCH (např. 1.4.0).")
    return int(m[1]), int(m[2]), int(m[3])


def sub_once(path: Path, pattern: str, repl: str, changes: dict[Path, str], flags: int = re.M) -> None:
    text = changes.get(path, path.read_text(encoding="utf-8"))
    new, n = re.subn(pattern, repl, text, count=1, flags=flags)
    if n != 1:
        sys.exit(f"{path.relative_to(ROOT)}: nenašel jsem, kde změnit verzi ({pattern}).")
    changes[path] = new


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("version", help="nová verze, např. 1.4.0")
    ap.add_argument("--date", default=dt.date.today().isoformat(), help="datum vydání (výchozí dnes)")
    ap.add_argument("--dry-run", action="store_true", help="nic nezapisovat")
    a = ap.parse_args()

    old = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    if parse(a.version) <= parse(old):
        sys.exit(f"Nová verze {a.version} musí být vyšší než současná {old}.")

    changes: dict[Path, str] = {ROOT / "VERSION": a.version + "\n"}
    if (ROOT / "pyproject.toml").exists():          # projekty bez Pythonu (kdy-zapnout) ho nemají
        sub_once(ROOT / "pyproject.toml", r'^version = "[^"]+"', f'version = "{a.version}"', changes)
    for pkg in [ROOT / "package.json", ROOT / "web" / "package.json"]:
        if pkg.exists():
            sub_once(pkg, r'^  "version": "[^"]+"', f'  "version": "{a.version}"', changes)
            lock = pkg.with_name("package-lock.json")
            if lock.exists():                       # kořenový balík: "version" nahoře a v packages[""]
                sub_once(lock, r'^  "version": "[^"]+"', f'  "version": "{a.version}"', changes)
                sub_once(lock, r'("packages": \{\n    "": \{\n      "name": "[^"]+",\n      "version": )"[^"]+"',
                         rf'\g<1>"{a.version}"', changes)

    cl = ROOT / "CHANGELOG.md"
    text = cl.read_text(encoding="utf-8")
    m = re.search(r"^## \[Nevydáno\]\n(.*?)(?=^## \[)", text, re.M | re.S)
    if not m or not m.group(1).strip():
        sys.exit("CHANGELOG.md: sekce [Nevydáno] je prázdná – nejdřív popiš, co se mění.")
    changes[cl] = text.replace("## [Nevydáno]\n", f"## [Nevydáno]\n\n## [{a.version}] - {a.date}\n", 1)

    for path, content in changes.items():
        print(("(dry-run) " if a.dry_run else "") + f"upravuji {path.relative_to(ROOT)}")
        if not a.dry_run:
            path.write_text(content, encoding="utf-8")

    if not a.dry_run and (ROOT / "uv.lock").exists() and shutil.which("uv"):
        subprocess.run(["uv", "lock", "--quiet"], cwd=ROOT, check=True)
        print("upravuji uv.lock")

    tag = f"v{a.version}"
    print(f"""
Hotovo {old} → {a.version}. Zkontroluj diff a vydej:

  make check
  git commit -am "release: {tag}"
  git tag -a {tag} -m "{tag}"
  git push --follow-tags

GitHub Actions (release.yml) spustí CI a vytvoří GitHub Release s poznámkami z CHANGELOG.md.""")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
