#!/usr/bin/env python3
"""İstifadə olunan birbaşa tərcümə açarlarının az.json-da olub-olmadığını yoxla."""
from pathlib import Path
import json, re, os
root = Path(__file__).resolve().parents[1]
base = json.loads((root / "assets/i18n/az.json").read_text())
pattern = re.compile(r"""\b(?:VG\.t|staticText)\(\s*(['"])((?:\\.|(?!\1)[^\\\n]){1,500}?)\1(?=\s*[,\)])""")
missing = {}
for path in (root / "assets/js").rglob("*.js"):
    for match in pattern.finditer(path.read_text()):
        key = match[2].replace("\\'", "'")
        if key not in base and "${" not in key:
            missing.setdefault(key, []).append(str(path.relative_to(root)))
report = ["### Kodda tapılan, az.json-da olmayan birbaşa mətnlər", "",
          f"{len(missing)} açar · {len(base)} əsas mətn", ""]
for key, files in sorted(missing.items()):
    report.append(f"- {key}: {', '.join(sorted(set(files)))}")
print("\n".join(report))
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as handle:
        handle.write("\n" + "\n".join(report) + "\n")
