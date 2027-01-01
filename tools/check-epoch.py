#!/usr/bin/env python3
"""Compare the simulator's chart export with Epoch AI's public scores."""

import csv
import io
from pathlib import Path
import subprocess
import sys

chart = Path(__file__).resolve().parent.parent / "audit/epoch.csv"
with chart.open(encoding="utf-8", newline="") as table:
    local = list(csv.DictReader(table))

data = subprocess.check_output([
    "curl", "--fail", "--silent", "--show-error", "--location", "--compressed",
    "--retry", "2", "--max-time", "60", "https://epoch.ai/data/eci_scores.csv"
])
public = list(csv.DictReader(io.StringIO(data.decode("utf-8-sig"))))
missing = []
changed = 0
for point in local:
    name = point["Epoch AI model"]
    if not name:
        missing.append(point["Model"])
        continue
    values = [float(point[k]) for k in ("ECI", "Low", "High")]
    matches = [r for r in public if r["Model"] == name]
    if len(matches) != 1 or any(not matches[0][k] for k in ("eci", "eci_ci_low", "eci_ci_high")):
        print(name, "needs a new source match")
        changed += 1
        continue
    current = [float(matches[0][k]) for k in ("eci", "eci_ci_low", "eci_ci_high")]
    if values != current:
        print(name, values, "changed to", current)
        changed += 1
total = len(local) - len(missing)
print(f"{total - changed}/{total} named Epoch scores and intervals match")
if missing:
    print("Manually review unscored models for new data:", ", ".join(missing))
sys.exit(int(changed > 0))
