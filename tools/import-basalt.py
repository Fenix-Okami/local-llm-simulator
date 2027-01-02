#!/usr/bin/env python3
"""Rebuild the conversational speed sample from a reviewed Basalt commit.

Pass an extracted repository as --source to use an offline copy. Otherwise
read the pinned GitHub archive. Nothing from the upstream tree is executed.
"""
import argparse
import collections
import io
import json
from pathlib import Path
import re
import tarfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
REV = "5beaed87aca6330bf55f2500f52bad2a49e53fe9"
RUNS = "docs/community/runs/"
CARDS = {
    ("RTX 5060 Ti", 16): "rtx5060",
    ("RTX 5070 Ti", 16): "rtx5070",
    ("RTX 5080", 16): "rtx5080",
    ("RTX 5090", 32): "rtx5090",
    ("RTX PRO 6000 Blackwell Workstation Edition", 96): "pro6000",
    ("GB10", 122): "spark",
    ("GB10", 120): "spark",
}
# Match the recorded *quantization*, not a file hash. The FP8 and NVFP4
# labels come from the pack's principal tensor or expert format. Use a
# default pack only if exactly one catalog option matches that label.
MODELS = {
    "Gemma-4-12B": ("gem12", {"FP8": "bf8"}),
    "Gemma-4-26B-A4B": ("gem26", {"NVFP4": "bnvfp4f8"}),
    "Gemma-4-31B": ("gem31", {"NVFP4": "bnvfp4f8"}),
    "Inkling-2-Mini": ("ink", {"NVFP4": "bnvfp4mx8"}),
    "Mistral-5-Nano": ("nano", {"MXFP4": "bmx"}),
    "Muse-Glimmer-1.5-30B": ("muse30", {"NVFP4": "bgnv"}),
    "Qwen3.6-35B-A3B": ("q36", {"NVFP4": "bgnv"}),
    "Qwen3.8-27B": ("qwen27", {"NVFP4": "bquasarnvfp4"}),
    "Qwen4-35B-A3B": ("qwen4", {"NVFP4": "bgnv", "MXFP8": "bmxfp8"}),
    "DeepSeek-V4.1-Flash": ("ds41", {}),  # 1017 and 1214 have the same label
    "Qwen3.8-Flash-Next": ("flash", {
        "IQ1_S": "buiq1s", "IQ1_M": "buiq1m", "IQ2_XS": "buiq2xs", "IQ3_XXS": "biq3xxs",
        "UD-IQ3_XXS": "biq3xxs", "IQ4_XS": "biq4xs", "Q4_K_XL": "bq4xl",
        "NVFP4-DQ8": "bnvfp4dq8", "Q5_K_XL": "buq5kxl", "Q6_K_XL": "buq6kxl", "Q8_0": "bq8",
    }),
}
# A generic NVFP4 or STQ label alone does not identify these packs.
# The second value is the submission PR specifying the file or bitrate.
PACKS = {
    "02e31cdf2536": ("bnvfp4dq8", 639), "0b81bca8cfa9": ("bnvfp4dq8", 1201),
    "15f0655f44bf": ("bnvfp4dq6k", 1184), "45e416963bff": ("bnvfp4dq6k", 4176),
    "4af29e0d07f2": ("bnvfp4dq8", 4519), "4b3a9e7468a1": ("bnvfp4dq8", 2240),
    "563b54fbdd08": ("bnvfp4dq6k", 3876), "65e62ed2d50e": ("bnvfp4dq8", 5270),
    "7f17662ce4e2": ("bnvfp4dq8", 1578), "c1e1b71863fd": ("bnvfp4dq6k", 989),
    "c7baf15233e7": ("bnvfp4dq6k", 679), "f83847325d23": ("bnvfp4dq8", 5455),
    "5f13f0b6e986": ("biq4xs", None),  # file in submission notes
    "1a1b48d3b925": ("st300", 4423), "2350f6385aca": ("st300", 4880),
    "5a828a042b89": ("st300", 5408), "5bf22af3a0fe": ("st300", 3818),
    "6aed4f922c1e": ("st300", 4245), "6dc603648404": ("st250", 4011),
    "7a8408b8cca1": ("st300", 4764), "7f3e3d0326b7": ("st300", 4488),
    "a719a4a1c11b": ("st300", 3771), "a8ea4eecaedc": ("st250", 4264),
    "5fccd1b8433c": ("st275", 3981), "9565b30a071c": ("st300", 4264),
    "ba3d2d89e682": ("st300", 3989), "ca467bf9451f": ("st300", 2926),
    "f3972f1490b8": ("st400", 4880), "890f5e60dede": ("st325", 4209),
}
# These rows have a supported architecture and nominal precision but the
# author identifies another checkpoint or recipe in the accompanying PR.
EXCLUDE = {
    "1273a7ead6fd": 3267, "158d3332277c": 5336, "49afbb5d9d1f": 2391,
    "8f8850bbde83": 2391, "50484ad6ce79": 3666, "59daf6f378de": 2370,
    "72748d675a9e": 3818, "85457338a6fe": 2317, "883bd2259b5a": 2780,
    "a4dd7d8bd188": 2901, "bb0ef8128691": 622, "c742f7b9e937": 4195,
    "cf64d65f3a97": 2630, "cf714e25317b": 3703, "d9b5968260f6": 4318,
    "df6c655f44b7": 679, "e3593ee55d08": 2210, "e59074a816d6": 2132,
    "e9d9f84496d1": 4038,
}
DIFFERENT = re.compile(r"swift|unbound|abliter|heretic|uncensor|distill|fine[- ]?tune|lora\b|"
                       r"pi-agent|gsq-rco|huihui|alternate pack|RadixArk|GX10", re.I)


def read(source):
    if source:
        for f in (source / RUNS).glob("*/*.json"):
            yield f.parent.name, f.stem, json.loads(f.read_bytes())
        return
    url = f"https://codeload.github.com/jesdga95/basalt/tar.gz/{REV}"
    with urllib.request.urlopen(url, timeout=90) as res:
        archive = io.BytesIO(res.read())
    with tarfile.open(fileobj=archive, mode="r:gz") as tar:
        for entry in tar:
            if entry.isfile() and f"/{RUNS}" in entry.name and entry.name.endswith(".json"):
                path = Path(entry.name)
                yield path.parent.name, path.stem, json.load(tar.extractfile(entry))


def extract(rows):
    counts = collections.Counter()
    collected = []
    for slug, key, r in sorted(rows):
        assert re.fullmatch("[a-f0-9]{12}", key) and r["model"].lower() == slug
        assert r["preset"] == "community-1"
        if len(r["gpus"]) != 1:
            counts["multiple cards"] += 1
            continue
        card = r["gpus"][0]
        h = CARDS.get((card["name"], card["vram_gib"]))
        if not h or (h == "spark" and "20 cores" not in r.get("cpu", "")):
            counts["different hardware"] += 1
            continue
        if not r.get("decode_conv_tps") or not r.get("decode_prose_tps"):
            counts["aggregate only"] += 1
            continue
        if r["model"] not in MODELS:
            counts["other model"] += 1
            continue
        if key in EXCLUDE or DIFFERENT.search(r.get("notes", "")):
            counts["different build or system"] += 1
            continue
        model, quant = MODELS[r["model"]]
        f, pr = PACKS.get(key, (quant.get(r["quant"]), None))
        if not f:
            counts["unresolved or unlisted pack"] += 1
            continue
        # Each fixture is a separate decode, not a 16K or 64K chat.
        # Only the conversation fixture contributes to the main number.
        assert r["decode_conv_tps"] > 0 and r["decode_prose_tps"] > 0
        assert r["draft_len_conv"] > 0 and r["draft_len_prose"] > 0
        assert re.fullmatch("[0-9a-f]{7,40}", r["commit"])
        assert 0 <= r["accept_conv_pct"] <= 100
        counts["used"] += 1
        collected.append([slug, key, h, model, f, r["quant"], r["submitter"], r["date"],
                          r.get("engine_version", ""), r["commit"], r["os"], r["ram_gib"],
                          card["power_w"], r["kv"], r["decode_conv_tps"], r["decode_prose_tps"],
                          r["accept_conv_pct"], r.get("ssd_experts", 0), pr])
    assert sum(counts.values()) == 807 and len({r[1] for r in collected}) == len(collected)
    assert set(PACKS).issubset({r[1] for r in collected})
    print(dict(counts))
    return collected


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--source", type=Path)
    args = parser.parse_args()
    records = extract(read(args.source))
    body = ("// Generated by tools/import-basalt.py. See AUDIT.md and THIRD_PARTY.md.\n"
            f"const BASALT_COMMIT = '{REV}';\nconst BASALT_RUNS = [\n")
    body += "".join("  " + json.dumps(r, ensure_ascii=True, separators=(",", ":")) + ",\n" for r in records)
    body += "];\n"
    target = ROOT / "basalt-runs.js"
    if args.write:
        target.write_text(body, encoding="utf-8")
    elif target.read_text(encoding="utf-8") != body:
        raise SystemExit("Basalt data changed. Review the source and rerun with --write.")


if __name__ == "__main__":
    main()
