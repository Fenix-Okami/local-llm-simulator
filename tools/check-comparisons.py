#!/usr/bin/env python3
"""Reconcile the offline CSVs against each other and the checked-in catalogs."""
import argparse
from collections import Counter, defaultdict
import csv
from itertools import product
import json
from pathlib import Path
from statistics import median
from urllib.parse import parse_qs, urlsplit

AUDIT = Path(__file__).resolve().parent.parent / "audit"


def records(path):
    with path.open(newline="", encoding="utf-8-sig") as stream:
        reader = csv.DictReader(stream)
        assert len(set(reader.fieldnames)) == len(reader.fieldnames), path
        for n, row in enumerate(reader, 1):
            assert None not in row and None not in row.values(), (path, n)
            yield row


def check_projection(r, rows, measured):
    """Recalculate the desktop projection from each peer's reported median."""
    specs = {"RTX 5050": (320, 8), "RTX 5060": (448, 8), "RTX 5060 Ti 8 GB": (448, 8),
             "RTX 5060 Ti": (448, 16), "RTX 5070": (672, 12), "RTX 5070 Ti": (896, 16),
             "RTX 5080": (960, 16), "RTX 5090": (1792, 32), "RTX 5090 D": (1792, 32)}
    bw, capacity = specs[r["Device"]]
    peers = r["Projection devices"].split(" / ")
    assert len(set(peers)) == len(peers) >= 2 and r["Device"] not in peers
    assert r["Placement"] in ("ram", "fit") and r["Engine"] == "Basalt"
    assert float(r["Base estimate tok/s"]) > 0
    used, rates = [], []
    for device in peers:
        other = measured[device, r["Engine"], r["Build ID"]]
        assert other["Placement"] == r["Placement"] and other["Drafting"] == "true"
        refs = other["Reports CSV rows"].split()
        assert all(rows[int(i)]["Community commit"] and rows[int(i)]["Workload"] == "conversation" for i in refs)
        used.extend(refs)
        peer_bw, peer_capacity = specs[device]
        ratio = bw / peer_bw
        if r["Placement"] == "ram":
            ratio = (ratio * capacity / peer_capacity) ** (2 / 3)
        rates.append(float(other["Decode tok/s"]) * ratio)
    assert used == r["Projection reports CSV rows"].split()
    assert abs(median(rates) - float(r["Decode tok/s"])) < .00002


def check_simple(directory, builds, keys, excluded):
    """Independently reproduce the simple speeds, including per-author medians."""
    stats = json.loads((AUDIT / "simple.json").read_text())["stats"]
    rows = dict(enumerate(records(AUDIT / "reports.csv"), 2))
    slots = {device: flags.copy() for device, flags in excluded.items()}
    measured = iter(records(AUDIT / "measured.csv"))
    winners = {k: set() for k in ("Balanced", "Speed", "Quality")}
    projected = 0
    observed_devices = {(x["Device"], x["Engine"], x["Build ID"]): x for x in records(AUDIT / "measured.csv")}
    counts = Counter()

    def aggregate(source, col):
        samples = defaultdict(list)
        for r in source:
            samples[r["Study group"]].append(float(r[col]))
        return median(median(values) for values in samples.values())

    for n, r in enumerate(records(directory / "simple.csv"), 1):
        device, model, engine, build = (r[c] for c in ("Device", "Model", "Engine", "Build ID"))
        i = keys[build, engine]
        assert slots[device][i] == 0, (device, engine, build)
        slots[device][i] = 1
        assert builds[build]["Model"] == model and builds[build]["Weight URL"] == r["Weight URL"]
        assert builds[build]["Label"] == r["Quantization"]
        params = parse_qs(urlsplit(r["Open setup"]).fragment)
        assert set(params) == {"model", "device", "engine", "build", "tab"} and params["tab"] == ["src"]
        assert params["model"][0] + "/" + params["build"][0] == build
        for goal, pairs in winners.items():
            if r[goal] == "true":
                assert (device, model) not in pairs and r["Manual only"] == "false"
                pairs.add((device, model))
                if r["Speed sources"]:
                    counts[goal.lower()+"Reported"] += 1
        if r["Placement"] == "no":
            counts["blocked"] += 1
            assert r["Reason"] and not r["Speed basis"] and not r["Decode tok/s"] and not r["Speed sources"]
            assert all(r[goal] == "false" for goal in winners)
            continue
        basis = r["Speed basis"]
        counts[basis] += 1
        assert float(r["High"]) >= float(r["Low"]) > 0
        if basis != "range":
            assert float(r["Low"]) <= float(r["Decode tok/s"]) <= float(r["High"])
        else:
            assert not r["Decode tok/s"]
        if basis == "estimate":
            assert not r["Speed sources"] and not r["Reports CSV rows"]
            if r["Drafting"] == "true":
                projected += 1
                check_projection(r, rows, observed_devices)
            else:
                assert not r["Projection reports CSV rows"] and not r["Projection devices"]
            continue
        assert next(measured) == r, (device, engine, build)
        counts["reported"] += 1
        refs = [rows[int(x)] for x in r["Reports CSV rows"].split()]
        assert len(refs) == int(r["Primary runs"]) > 0
        assert set(r["Speed sources"].split()) == {x["Source URL"] for x in refs}
        for x in refs:
            assert x["Eligible for simple comparison"] == "true"
            assert x["Device"] == device and x["Model"] == model and x["Engine"] == engine
            assert x["Build ID"] == build and (x["Drafting"] == "Assisted") == (r["Drafting"] == "true")
        points = [x for x in refs if x["Generation tok/s"]]
        assert len({x["Study group"] for x in points or refs}) == int(r["Study groups"])
        if points:
            assert abs(aggregate(points, "Generation tok/s") - float(r["Decode tok/s"])) < .00001
        assert abs(min(float(x["Range low"] or x["Generation tok/s"]) for x in refs) - float(r["Low"])) < .00001
        assert abs(max(float(x["Range high"] or x["Generation tok/s"]) for x in refs) - float(r["High"])) < .00001
        prose = [x for x in refs if x["Prose tok/s"]]
        if prose:
            assert abs(aggregate(prose, "Prose tok/s") - float(r["Prose tok/s"])) < .00001
        release = [x for x in refs if x["Verified release commit"]]
        if release:
            assert all(x["Verified release commit"].startswith(x["Community commit"]) for x in release)
            assert [rows[int(i)] for i in r["Release reports CSV rows"].split()] == release
            assert abs(aggregate(release, "Generation tok/s") - float(r["Release decode tok/s"])) < .00001
            work = list(dict.fromkeys(x["Workload"] or "unspecified" for x in release))
            assert r["Release workload"] == " / ".join(work)
            assert r["Release chat tok/s"] == (r["Release decode tok/s"] if work == ["conversation"] else "")
            prose = [x for x in release if x["Prose tok/s"]]
            if prose:
                assert abs(aggregate(prose, "Prose tok/s") - float(r["Release prose tok/s"])) < .00001
            else:
                assert not r["Release prose tok/s"]
        else:
            assert not r["Release reports CSV rows"] and not r["Release chat tok/s"] and not r["Release prose tok/s"]
            assert not r["Release decode tok/s"] and not r["Release workload"]
    assert next(measured, None) is None
    assert projected == stats["projectedDrafts"]
    assert n == stats["listed"] and all(0 not in flags for flags in slots.values())
    assert all(counts[key] == stats[key] for key in counts), counts
    assert all(len(pairs) == stats["pairsWithPick"] for pairs in winners.values())
    print(f"Checked {n:,} simple combinations and reconstructed {counts['reported']} reported results.")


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
    check_simple(directory, builds, keys, excluded)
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
