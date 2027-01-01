#!/usr/bin/env python3
"""Reconcile the offline CSVs against each other and the checked-in catalogs."""
import argparse
from collections import Counter, defaultdict
import csv
from itertools import product
import json
from pathlib import Path

AUDIT = Path(__file__).resolve().parent.parent / "audit"


def records(path):
    with path.open(newline="", encoding="utf-8-sig") as stream:
        reader = csv.DictReader(stream)
        assert len(set(reader.fieldnames)) == len(reader.fieldnames), path
        for n, row in enumerate(reader, 1):
            assert None not in row and None not in row.values(), (path, n)
            yield row


def check(directory):
    coverage = json.loads((AUDIT / "coverage.json").read_text())
    budgets = coverage["totals"]
    builds = {r["Build ID"]: r for r in records(AUDIT / "builds.csv")}
    engines = {r["Engine"]: r["Revision"] for r in records(AUDIT / "support.csv")}
    sources = {r["Source URL"] for r in records(AUDIT / "reports.csv")}
    assert len(builds) == coverage["builds"] and len(engines) == coverage["engines"]
    keys = {pair: i for i, pair in enumerate(product(builds, engines))}
    models = {r["Model"] for r in builds.values()}
    # One byte per build/engine combination per device, RAM and depth avoids
    # retaining the entire export in memory. Every slot must be set once.
    excluded = defaultdict(lambda: bytearray(len(keys)))
    for r in records(directory / "unsupported.csv"):
        device, engine, build = r["Device"], r["Engine"], r["Build ID"]
        assert builds[build]["Model"] == r["Model"] and r["Reason across all RAM and context settings"]
        i = keys[build, engine]
        assert not excluded[device][i], (device, engine, build)
        excluded[device][i] = 1
    unavailable = set()
    for r in records(directory / "unavailable.csv"):
        key = r["Device"], r["RAM (GB)"], r["Model"], r["Engine"]
        assert r["Reason for no reviewed file"] and key not in unavailable, key
        unavailable.add(key)

    filled, seen, file_budgets = {}, set(), set()
    counts = defaultdict(Counter)
    choices = ("Balanced", "Speed", "Quality", "Balanced with draft", "Speed with draft", "Quality with draft")
    picks = set()
    for filename in ("combinations.csv", "extra-context.csv"):
        depths = set()
        for n, r in enumerate(records(directory / filename), 1):
            device, ram, model, depth = r["Device"], r["RAM (GB)"], r["Model"], r["Context"]
            build, engine = r["Build ID"], r["Engine"]
            assert depth in budgets and engines[engine] == r["Revision"], (filename, n)
            assert builds[build]["Model"] == model and builds[build]["Weight URL"] == r["Main file"], (filename, n)
            depths.add(depth)
            key = device, ram, depth
            if key not in filled:
                filled[key] = excluded[device].copy()
            i = keys[build, engine]
            assert not filled[key][i], (key, build, engine)
            filled[key][i] = 1
            seen.add((device, ram, model, engine))
            c = counts[depth]
            place, kind = r["Placement"], r["Base rate type"]
            assert place in ("fit", "ram", "ssd", "no"), (filename, n)
            c[place] += 1
            if place == "no":
                assert r["Reason"] and not any(r[x] for x in (*choices, "Base tok/s", "Low", "High",
                                                               "Assisted tok/s", "Assisted low", "Assisted high")), (filename, n)
                continue
            assert float(r["Working GiB"]) > 0 and float(r["Download bytes"]) > 0
            if kind == "estimate":
                c["estimate"] += 1
            else:
                assert kind in ("report", "summary", "range", "assisted only") and r["Speed sources"], (filename, n)
                c["observed"] += 1
            if r["Base tok/s"]:
                assert 0 < float(r["Low"]) <= float(r["Base tok/s"]) <= float(r["High"]), (filename, n)
            else:
                assert kind in ("range", "assisted only"), (filename, n)
            if r["Assisted tok/s"]:
                assert 0 < float(r["Assisted low"]) <= float(r["Assisted tok/s"]) <= float(r["Assisted high"])
            if r["Preferred when drafting allowed"] == "draft":
                assert r["Assisted low"] and r["Assisted high"] and r["Speed sources"], (filename, n)
                c["draft"] += 1
            if r["Reported failure"]:
                assert r["Failure source"] and not any(r[x] for x in choices), (filename, n)
            if r["Projection from preset"]:
                assert kind == "estimate" and float(r["Projection from tok/s"]) > 0 and r["Projection sources"]
            assert all(url in sources for url in (r["Speed sources"]+" "+r["Projection sources"]).split()), (filename, n)
            for goal in choices:
                if r[goal]:
                    selection = key, model, goal
                    assert r[goal] == "yes" and selection not in picks, (selection, n)
                    picks.add(selection)
                    c["picks"] += 1
        assert not file_budgets.intersection(depths), filename
        file_budgets.update(depths)
        print(f"Checked {n:,} rows in {filename}")
    settings = {(h, ram) for h, ram, depth in filled}
    assert file_budgets == set(budgets) and len(settings) == coverage["configs"]
    assert len(filled) == len(settings)*len(budgets)
    assert not seen.intersection(unavailable)
    assert seen | unavailable == {(h, ram, m, e) for h, ram in settings for m in models for e in engines}
    blocked = sum(sum(excluded[h]) for h, _ in settings)
    for key, flags in filled.items():
        assert 0 not in flags, ("Missing combination", key)
    for depth, expected in budgets.items():
        actual = counts[depth]
        assert blocked == expected["unlisted"]
        assert all(actual[k] == expected[k] for k in ("fit", "ram", "ssd", "no", "estimate", "draft", "picks")), depth
        assert actual["observed"] == sum(expected[k] for k in ("report", "summary", "range")), depth
    print(f"Reconciled {len(filled)*len(keys):,} combinations and {len(picks):,} recommendations.")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run without -O so assertions are enabled.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Directory written by SIMULATOR_EXPORT")
    check(parser.parse_args().directory)
