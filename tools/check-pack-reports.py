#!/usr/bin/env python3
"""Compare pinned Basalt pack benchmarks to the public reports and quality exports."""

import argparse
import csv
from decimal import Decimal
from functools import lru_cache
import json
from pathlib import Path
import re
import runpy

ROOT = Path(__file__).resolve().parent.parent
registry = runpy.run_path(str(Path(__file__).with_name("check-files.py")))
get, require = registry["get"], registry["require"]

GEN = "Generation tok/s"
PROSE = "Prose tok/s"
STRUCT = "Structured tok/s"
PP = "Prefill tok/s"
PP16 = "Prefill 16K tok/s"
PP64 = "Prefill 64K tok/s"
ACCEPT = "Draft acceptance %"
WEIGHTED = "Weighted decode tok/s"
CONTEXT = "Context"
PEAK = "Peak VRAM MiB"
LOW, HIGH = "Range low", "Range high"
FIELDS = (GEN, LOW, HIGH, PROSE, STRUCT, PP, PP16, PP64, ACCEPT, WEIGHTED, CONTEXT, PEAK)
RAW = {GEN: "decode_conv_tps", PROSE: "decode_prose_tps", STRUCT: "decode_struct_tps",
       PP16: "prefill_16k_tps", PP64: "prefill_64k_tps", ACCEPT: "accept_conv_pct",
       WEIGHTED: "decode_tps", "Visible host GiB": "ram_gib"}


def exported(name):
    with (ROOT / "audit" / (name + ".csv")).open(encoding="utf-8", newline="") as table:
        yield from csv.DictReader(table)


@lru_cache(maxsize=None)
def fetch(url, cache):
    require(re.fullmatch(r"https://huggingface.co/[\w.-]+/[\w.-]+/blob/[a-f0-9]{40}/"
                         r"(README\.md|benchmarks/[a-f0-9]{12}\.json)", url), url)
    return get(url.replace("/blob/", "/raw/"), cache, as_text=True).decode("utf-8")


def values(s):
    return [Decimal(number) * (1000 if suffix else 1) for number, suffix in
            re.findall(r"(\d+(?:\.\d+)?)([kK]?)", s.replace(",", ""))]


def check_table(row, cache):
    """Keep each workload in its own cell, including reference runs on the same card."""
    base, anchor = row["Source URL"].split("#")
    start, end = map(int, re.fullmatch(r"L(\d+)-L(\d+)", anchor).groups())
    lines = fetch(base, cache).splitlines()
    key = row["Source key"]
    pack = int(re.fullmatch(r"packBench(\d+)L" + str(start) + "_" + str(end), key).group(1))
    build, device = row["Build ID"], row["Device"]
    checked = set()

    def match(field, n, col=None, pos=0):
        require(start <= n <= end, (key, n))
        line = lines[n - 1]
        if col is not None:
            line = line.split("|")[col]
        actual = values(line)[pos]
        require(row[field] and Decimal(row[field]) == actual, (key, build, field, n, actual, row[field]))
        checked.add(field)

    if pack == 98:
        require(device == "RTX 5070 Ti" and build == "qwen4/buiq2xs", key)
        if row["Workload"] == "extraction":
            match(CONTEXT, 37, 1, 1)
            match(PP, 37, 2, 2)
            match(GEN, 37, 2, 3)
            match(PEAK, 37, 2, 4)
        elif row["Workload"] == "coding":
            match(GEN, 38, 2, 2)
            match(PEAK, 38, 2, -1)
        else:
            match(GEN, 36 if row["Drafting"] == "Assisted" else 35, 2)
    elif pack == 145:
        require(device == "RTX 5060 Ti", key)
        col = {"qwen4/bgnv": 2, "qwen4/bgs3xxs": 4}[build]
        if row["Workload"] == "conversation":
            for i, field in enumerate((GEN, STRUCT, PROSE)):
                match(field, 48, col, i)
            match(ACCEPT, 49, col)
        elif row[CONTEXT]:
            match(CONTEXT, 46, 1)
            match(GEN, 46, col)
            match(PP, 47, col)
        else:
            match(GEN, 45, col)
    elif pack == 79:
        require(device == "RTX 5060 Ti", key)
        # The same line also describes a separate NVFP4 control.
        positions = {"qwen4/bex608": [(PP16, 6), (GEN, 7), (ACCEPT, 8), (STRUCT, 9), (PROSE, 11)],
                     "qwen4/bgnv": [(PP16, 16), (GEN, 17), (STRUCT, 18), (PROSE, 19)]}
        for field, pos in positions[build]:
            match(field, 46, pos=pos)
    elif pack == 82:
        require(device == "RTX 5060 Ti" and build == "qwen4/buq6kxl", key)
        for i, field in enumerate((PP, GEN, STRUCT, PROSE)):
            match(field, 306 + i, 2)
        match(ACCEPT, 307, 3)
    elif pack == 143:
        require(build == "qwen4/brad", key)
        col = {"RTX 5090": 2, "RTX PRO 5000 72 GB": 3}[device]
        for i, field in enumerate((GEN, STRUCT, PROSE)):
            match(field, 47, col, i)
        match(PP16, 48, col)
    elif pack == 368:
        require(device == "RTX 5090" and build == "qwen4/brad8", key)
        if row["Workload"] == "coding":
            match(GEN, 84, 2)
        else:
            match(GEN, 83, 4)
            match(PROSE, 85, 4)
    elif pack == 402:
        require(device == "RTX 5060 Ti" and build == "flash/bgs3s", key)
        for i, field in enumerate((CONTEXT, PP, GEN, ACCEPT)):
            match(field, 38, i + 3)
    elif pack == 317:
        require(device == "RTX 5090" and build == "flash/bq4xl8", key)
        if row[LOW]:
            match(LOW, 68)
            match(HIGH, 68, pos=1)
        else:
            match(GEN, 68, pos=3)
    elif pack == 346:
        require(device == "RTX 5090", key)
        col = {"qwen27/bunsnv": 2, "qwen27/bquasarnvfp4": 4}[build]
        match(PP16, 106, col)
        match(PP64, 106, col, 1)
        for i, field in enumerate((GEN, STRUCT, PROSE)):
            match(field, 107, col, i)
        match(ACCEPT, 108, col)
    elif pack == 630:
        require(build == "gem31/bfp8", key)
        line = 68 if device == "RTX PRO 6000" else (70 if int(row[CONTEXT]) > 100000 else 69)
        match(CONTEXT, line, 2)
        match(GEN, line, 4)
    elif pack == 140:
        require(device == "RTX 5090" and build == "glm/bnvopt", key)
        for i, field in enumerate((PP, GEN, STRUCT, PROSE)):
            match(field, 28 + i, 2)
    else:
        raise ValueError("Unreviewed table " + key)
    require(checked == {f for f in FIELDS if row[f]}, (key, checked))
    return len(checked)


def check_raw(row, cache):
    data = json.loads(fetch(row["Source URL"], cache))
    trial = row["Trial"]
    require(row["Source URL"].endswith("/" + trial + ".json"), trial)
    require(data["model"] == "Qwen4-35B-A3B" and data["submitter"] == "PaulShroom", trial)
    require(row["Benchmark preset"] == data["preset"] == "community-1", trial)
    require(row["Benchmark date"] == data["date"], trial)
    require(row["Community commit"] == data["commit"] and
            row["Verified release commit"].startswith(data["commit"]), trial)
    require(data["engine_version"] in row["Tested build"] and row["Quant as reported"] == data["quant"], trial)
    gpu, = data["gpus"]
    require(row["Device"] == "RTX 5090 Laptop" and gpu["name"] == row["Device"] + " GPU" and
            gpu["vram_gib"] == 24, trial)
    text = {"qwen4/bq4xldm": "DMTP", "qwen4/bq4xl": "Biomanticus", "qwen4/bgnv": "Official NVFP4"}
    require(text[row["Build ID"]] in data["notes"], trial)
    for field, raw in RAW.items():
        require(Decimal(row[field]) == Decimal(str(data[raw])), (trial, field))
    return len(RAW)


def check_quality(row, cache):
    lines = fetch(row["Source"].split("#")[0], cache).splitlines()
    # One source compares two public builds with a third, unpublished variant.
    build = row["Build ID"]
    if build.startswith("qwen27/"):
        col = {"qwen27/bunsnv": 2, "qwen27/bquasarnvfp4": 4}[build]
        kl, agreement = [values(lines[i - 1].split("|")[col])[0] for i in (102, 104)]
    else:
        n, klcol, agreecol = {"qwen4/buq6kxl": (274, 4, 5), "gem31/bfp8": (24, 3, 4),
                              "glm/bnvopt": (22, 3, 6)}[build]
        cells = lines[n - 1].split("|")
        kl, agreement = values(cells[klcol])[0], values(cells[agreecol])[0]
    require(Decimal(row["KL"]) == kl and Decimal(row["Agreement %"]) == agreement, build)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="directory for revision-pinned cards and individual trials")
    cache = parser.parse_args().cache
    if cache:
        cache.mkdir(parents=True, exist_ok=True)
    builds = {r["Build ID"]: r["Weight URL"] for r in exported("builds")}
    reports = list(exported("reports"))
    trials = [r["Trial"] for r in reports if r["Engine"] == "Basalt" and r["Trial"]]
    checked = observations = studies = 0
    for row in reports:
        if not row["Source key"].startswith("packBench"):
            continue
        require(row["Engine"] == "Basalt" and row["Reviewed file"] == builds[row["Build ID"]], row["Build ID"])
        if row["Source key"].startswith("packBenchRaw"):
            require(trials.count(row["Trial"]) == 1, "Duplicate Basalt trial " + row["Trial"])
            checked += check_raw(row, cache)
        else:
            checked += check_table(row, cache)
        observations += 1
    for row in exported("quality"):
        if row["Source"].startswith("https://huggingface.co/") and "Basalt" in row["Source"]:
            check_quality(row, cache)
            studies += 1
    require(observations > 0 and studies > 0, "Missing Basalt pack evidence")
    print(f"Checked {observations} pack observations, {checked} values and {studies} quality rows")


if __name__ == "__main__":
    main()
