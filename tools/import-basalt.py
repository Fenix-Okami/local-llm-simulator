#!/usr/bin/env python3
"""Rebuild the submission archive and the single-device speed sample.

Pass an extracted repository as --source to use an offline copy. Otherwise
read the pinned GitHub archive. Nothing from the upstream tree is executed.
"""
import argparse
import collections
import csv
import io
import json
import math
from pathlib import Path
import re
import subprocess
import tarfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
REV = "b81b08068f2f56c200f8781d5a9a7b35250db399"
RUNS = "docs/community/runs/"
CARDS = {
    ("RTX 5050", 8): "rtx5050",
    ("RTX 5060", 8): "rtx5060-8gb",
    ("RTX 5060 Ti", 8): "rtx5060ti-8gb",
    ("RTX 5060 Ti", 16): "rtx5060",
    ("RTX 5070", 12): "rtx5070-12gb",
    ("RTX 5070 Ti", 16): "rtx5070",
    ("RTX 5080", 16): "rtx5080",
    ("RTX 5090", 32): "rtx5090",
    ("RTX 5090 D", 32): "rtx5090d",
    ("RTX 5050 Laptop GPU", 8): "laptop5050",
    ("RTX 5060 Laptop GPU", 8): "laptop5060",
    ("RTX 5070 Laptop GPU", 8): "laptop5070",
    ("RTX 5070 Laptop GPU", 12): "laptop5070-12gb",
    ("RTX 5070 Ti Laptop GPU", 12): "laptop5070ti",
    ("RTX 5080 Laptop GPU", 16): "laptop5080",
    ("RTX 5090 Laptop GPU", 24): "laptop5090",
    ("RTX PRO 1000 Blackwell Generation Laptop GPU", 8): "laptoppro1000",
    ("RTX PRO 2000 Blackwell Generation Laptop GPU", 8): "laptoppro2000",
    ("RTX PRO 5000 Blackwell Generation Laptop GPU", 24): "laptoppro5000",
    ("RTX PRO 2000 Blackwell", 16): "pro2000",
    ("RTX PRO 4000 Blackwell SFF Edition", 24): "pro4000sff",
    ("RTX PRO 4000 Blackwell", 24): "pro4000",
    ("RTX PRO 4500 Blackwell", 32): "pro4500",
    ("RTX PRO 5000 Blackwell", 48): "pro5000",
    ("RTX PRO 5000 72GB Blackwell", 72): "pro5000-72gb",
    ("RTX PRO 6000 Blackwell Max-Q Workstation Edition", 96): "pro6000mq",
    ("RTX PRO 6000 Blackwell Workstation Edition", 96): "pro6000",
    ("RTX PRO 6000 Blackwell Server Edition", 96): "pro6000server",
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
    "GLM-5.3-Flash": ("glm", {"Q4_K_XL": "convq4xl"}),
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
# The original table was split into individual JSON files in November.
# These three rows say only NVFP4. Each contributor named DQ6_K in the
# submission text. Link the old table commit and the contributor's PR.
LEGACY_DQ6 = {
    "964e4f0c690b": (312, "e00642dbd9b199a32e049ae406d489b0aff4e86e"),
    "0133995298fd": (316, "09ea95f3a72435460fa34a10e0ae823a4ba1348f"),
    "4ad443bd5798": (528, "8667cc8abd68c2e9a7053bea2984b54e67799bca"),
}
# A generic NVFP4 or STQ label alone does not identify these packs.
# The second value is the submission PR specifying the file or bitrate.
PACKS = {
    # Matching format in the standard Qwen4 collection, not a file hash.
    # tools/check-stq.py verifies each label against all ten expert layouts.
    "7fbc926ebce4": ("st300", 5896), "930078f90685": ("st400", 5896),
    "3582c62e3e54": ("st400", 4719),
    # Same 35 W laptop. Both submission commands name the full pack.
    "9874966965af": ("bgnv", 6032), "e59cc9881c99": ("bnvfp4f8", 6034),
    **{key: ("bnvfp4dq6k", pr) for key, (pr, _) in LEGACY_DQ6.items()},
    # Single GB10, 128 GB shared. The CPU count visible to the process is
    # immaterial. PR 1650 confirms the DGX Spark and the three quant names.
    "81dbc6913198": ("bnvfp4mx8", 1650), "0cdf975e4d23": ("bquasarnvfp4", 1650),
    "0f3e1f69af2c": ("buiq1s", 1650),
    # Same chip and memory on an ASUS Ascent GX10. Keep the OEM name.
    "6b0cfb6fafea": ("bgnv", 3756), "cad314ab3f86": ("bmxfp8", 3756),
    "cd6b7a41574c": ("bmx", 4103), "8ee918553f00": ("bgnv", 4103),
    # These conversions identify the source GGUF and second input. A generic
    # Q8_0, IQ2_XS or Q2_K_XL submission does not identify these recipes.
    "54288c1ce49d": ("cbdq2", 3032), "bbc60e6c1b76": ("cbdq2", 3032),
    "de67cda9ad7b": ("cbdq2", 3032), "73ffc2f81d81": ("cbdq2", 4537),
    "0ff0ba9df041": ("cbq8", 2192), "42ca9cc92b3c": ("cbflash", 957),
    # Self-converted GSQ-RCO, with a tuned drafter. The linked pack is
    # the same quantization. The contributor documents the conversion in #404.
    "939c0fe58028": ("bgs3s", 404),
    # The author identifies a particular published conversion in the
    # submission. Q8_0 alone, for example, says nothing about the drafter.
    "8ce881a77190": ("buq8mtp", 2287), "4ae9885dfd1f": ("buiq2xxs", 4732),
    "e71989727bda": ("bfp8", 4210), "21549de876b7": ("bfp8", 4209),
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
    "77a490d7998b": ("st250", 4807), "8eb229d3ed13": ("st300", 2687),
    "c9b514dc202a": ("st275", 2237), "f5dd990c999f": ("st275", 4013),
    "04d08a72d8bc": ("bnvfp4dq6k", None), "45b8879f13f0": ("bnvfp4dq6k", None),
    "2e806e368a76": ("bnvfp4dq8", 3335), "ec8a3264373e": ("bnvfp4dq8", 4788),
    "43d66601fbfe": ("bnvfp4dq6k", 2598), "69861822ede6": ("bnvfp4dq6k", 2598),
    "9be456871e4c": ("bnvfp4dq6k", 2463), "e071296980d7": ("bnvfp4dq6k", 1752),
    "e100d3943fa6": ("bnvfp4dq6k", None),  # explicit DQ6_K in the record
    # Submission text distinguishes the 1214 checkpoint from 1017.
    "0676d63ffcfb": ("st325", 4210), "f137559f7f46": ("bmx", 2717),
    "330de1a7c446": ("buiq1m", 2971), "d20b59b4adb4": ("buiq1m", 2971),
    "1e9bbd030873": ("biq2e8", 2917),
    "1a09bd24ec19": ("bnvfp4dq8", 4238), "4c79a41350d6": ("st275", 5451),
    "0346afc12da9": ("st400", 5591), "866a5c1ff277": ("st300", 5591),
    "3098aa2681db": ("st250", 4935), "357ac636350e": ("st250", 4935),
    "075b0924c3b3": ("st300", 5776), "ae86ffbcb555": ("st300", 5269),
    "f53dd225ce42": ("st300", 5913),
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
    "0a67370cd52a": 3564, "5fe37d99a7ed": 3684, "69c2b061375e": 3185,
    "82d7169a9ccc": 2909, "97a4fd525d73": 1846, "dd96a0a9a8be": 3639,
    "dd65e0d96129": 2736,
    "20903085a319": 5113, "427a38e2d94b": 5773, "e6c6a5adfcea": 5037,
    "d0061816b232": 5863,  # modified STQ drafter
}
DIFFERENT = re.compile(r"swift|unbound|abliter|heretic|uncensor|distill|fine[- ]?tune|lora\b|"
                       r"pi-agent|gsq-rco|huihui|alternate pack|RadixArk", re.I)


def read(source, revision=REV):
    if source:
        for f in (source / RUNS).glob("*/*.json"):
            yield f.parent.name, f.stem, json.loads(f.read_bytes())
        return
    url = f"https://codeload.github.com/jesdga95/basalt/tar.gz/{revision}"
    with urllib.request.urlopen(url, timeout=90) as res:
        archive = io.BytesIO(res.read())
    with tarfile.open(fileobj=archive, mode="r:gz") as tar:
        for entry in tar:
            if entry.isfile() and f"/{RUNS}" in entry.name and entry.name.endswith(".json"):
                path = Path(entry.name)
                yield path.parent.name, path.stem, json.load(tar.extractfile(entry))


def check_history(rows):
    """Reconcile the full JSON row with the old table and check the PR evidence."""
    def api(path):
        return json.loads(subprocess.check_output(
            ["gh", "api", "repos/jesdga95/basalt/" + path], timeout=60))

    current = {key: row for _, key, row in rows}
    for key, (pr, sha) in LEGACY_DQ6.items():
        row = current[key]
        assert row["model"] == "Qwen3.8-Flash-Next" and row["quant"] == "NVFP4", key
        url = f"https://raw.githubusercontent.com/jesdga95/basalt/{sha}/docs/community/benchmarks.json"
        with urllib.request.urlopen(url, timeout=60) as res:
            assert json.load(res)["runs"].count(row) == 1, key
        pull = api(f"pulls/{pr}")
        assert pull["number"] == pr and pull["state"] == "closed"
        if pr == 316:  # applied manually after a conflict with #317
            comments = api(f"issues/{pr}/comments")
            assert any("Landed on main as " + sha[:8] in c["body"] for c in comments), key
            assert "384 GiB container RAM limit" in row["notes"]
        else:
            assert pull["merged"] and pull["merge_commit_sha"] == sha, key
        text = pull["body"]
        assert all(str(term) in text for term in ("NVFP4-DQ6_K", row["decode_tps"],
                                                 row["gpus"][0]["name"])), key
        print(f"Confirmed {key} against {sha[:8]} and PR #{pr}")


def record(slug, key, r):
    """Keep all published rates separate, including runs without chat splits."""
    assert re.fullmatch("[0-9a-f]{7,40}", r["commit"])
    assert re.fullmatch("[a-z0-9.-]+", slug)
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", r["date"])
    cards = [[c["name"], c["vram_gib"], c.get("power_w")] for c in r["gpus"]]
    assert cards and all(c[0] and c[1] > 0 for c in cards)
    h = CARDS.get(tuple(cards[0][:2])) if len(cards) == 1 else None
    rates = [r.get(k) for k in ("decode_tps", "prefill_16k_tps", "prefill_64k_tps",
                                "decode_conv_tps", "decode_prose_tps", "decode_struct_tps")]
    assert all(math.isfinite(v) and v > 0 for v in rates[:3])
    assert all(v is None for v in rates[3:]) or all(math.isfinite(v) and v > 0 for v in rates[3:])
    return [slug, key, h, MODELS.get(r["model"], (slug,))[0], r["model"], cards,
            r["quant"], r["submitter"], r["date"], r.get("engine_version", ""), r["commit"],
            r["os"], r["ram_gib"], r["kv"], *rates, r.get("accept_conv_pct")]


def extract(rows, *, historical=False, archive=None):
    counts = collections.Counter()
    collected = []

    def log(decision):
        counts[decision] += 1
        if archive is not None:
            archive[-1].append(decision)
            if system:
                archive[-1].append(system)

    for slug, key, r in sorted(rows):
        system = "ASUS Ascent GX10" if "GX10" in r.get("notes", "") else ""
        assert re.fullmatch("[a-f0-9]{12}", key) and r["model"].lower() == slug
        assert r["preset"] == "community-1"
        if archive is not None:
            archive.append(record(slug, key, r))
        if len(r["gpus"]) != 1:
            log("multiple cards")
            continue
        card = r["gpus"][0]
        h = CARDS.get((card["name"], card["vram_gib"]))
        if not h:
            log("different hardware")
            continue
        if not r.get("decode_conv_tps") or not r.get("decode_prose_tps"):
            log("aggregate only")
            continue
        if r["model"] not in MODELS:
            log("other model")
            continue
        if key in EXCLUDE or DIFFERENT.search(r.get("notes", "")):
            log("different build or system")
            continue
        model, quant = MODELS[r["model"]]
        f, pr = PACKS.get(key, (quant.get(r["quant"]), None))
        if pr in (5896, 4719):
            assert model == "qwen4" and r["quant"] == {"st300": "STQ_P1_N50", "st400": "STQ_P1_N64"}[f]
            assert r["commit"] == ("9588324af4" if pr == 5896 else "14a54d7236")
        if system or pr == 1650:
            assert h == "spark" and card["name"] == "GB10" and r["ram_gib"] in (120, 122)
            assert f == quant.get(r["quant"]), key
        if f in ("cbdq2", "cbq8", "cbflash"):
            terms = {"cbdq2": ("1214", "ud-q2_k_xl", "dspark"),
                     "cbq8": ("unsloth", "q8_0", "--compat-bf16", "--sections-from", "nvfp4"),
                     "cbflash": ("ud-iq2_xs", "--compat-bf16", "bf16 engram")}[f]
            assert all(term in r["notes"].lower() for term in terms), key
        if not f:
            log("unresolved or unlisted pack")
            continue
        # Each fixture is a separate decode, not a 16K or 64K chat.
        # Only the conversation fixture contributes to the main number.
        assert r["decode_conv_tps"] > 0 and r["decode_prose_tps"] > 0
        assert re.fullmatch("[0-9a-f]{7,40}", r["commit"])
        if model == "glm":
            # GLM's default is --spec 0. An unreported acceptance rate
            # cannot be interpreted as zero percent on a drafted run.
            assert "--spec" not in r["engine_args"] and "accept_conv_pct" not in r
        else:
            assert r["draft_len_conv"] > 0 and r["draft_len_prose"] > 0
            assert 0 <= r["accept_conv_pct"] <= 100
        metrics = [r[k] for k in ("decode_struct_tps", "prefill_16k_tps", "prefill_64k_tps", "decode_tps")]
        assert all(v > 0 for v in metrics)
        log("used")
        collected.append([slug, key, h, model, f, r["quant"], r["submitter"], r["date"],
                          r.get("engine_version", ""), r["commit"], r["os"], r["ram_gib"],
                          card["power_w"], r["kv"], r["decode_conv_tps"], r["decode_prose_tps"],
                          r.get("accept_conv_pct"), r.get("ssd_experts", 0), pr, *metrics])
        if system:
            collected[-1].append(system)
    assert sum(counts.values()) == (807 if historical else 955)
    assert len({r[1] for r in collected}) == len(collected)
    if not historical:
        assert set(PACKS).issubset({r[1] for r in collected})
    print(dict(counts))
    return collected


# Expanded once from the documented engine commits for stable source links.
PAIR_REVISIONS = {
    "09a63c2896": "09a63c28966a905ba28752d74fd99a7ce970c961",
    "14a54d7236": "14a54d72362ff3c92d15acc19fd3054cf20bc3b6",
    "1a30e60d3f": "1a30e60d3f2bf707ec694cc0775da315722cab45",
    "400b411c58": "400b411c58031d064812ea21a259b2381acdaa3e",
    "6f472f6f50": "6f472f6f50f9b9069889c0cfc3801b6f99ff9031",
    "843ad4ae59": "843ad4ae598f2b2f3ebdfcdc3a3b3391f6973101",
    "88f646f573": "88f646f5730985d145ea51f7c322c2199bd84910",
    "9588324af4": "9588324af4b03485aef76fceb1758ad05e76234d",
    "a388da2431": "a388da2431a066470fef37e849da6c57d2437528",
    "ad274aa8dc": "ad274aa8dc243f0fdcc1ad382f2e31c4591b4552",
    "bb70ebecd4": "bb70ebecd4fa0a0413aceaa42922f36b3fe810b7",
    "be575fb9a3": "be575fb9a33cfd98a922b31c36f11adb3ad4425f",
    "c35dbae803": "c35dbae803f2e0a829ba85926360a9bfdb99dd5f",
    "cbb8ab435b": "cbb8ab435bc0dfa0d909b1d3f14112ba15a92aaa",
    "d2c6d8db8f": "d2c6d8db8f72ed16046de6e6a2ff2eb844fb0271",
    "d3b7574296": "d3b75742967c7f9fd892c6894a2b9ac6e36e0cf3",
    "d4cf66cc83": "d4cf66cc8389bd58b0900a29a2ed21d7995b1a84",
    "fc721dec25": "fc721dec25adfb0ea7fb1dcbc2bd05c6508599af"
}


def paired_trials(rows, records):
    """Within-owner comparisons for the source panel only. Never split the main lookup."""
    by_id = {key: r for _, key, r in rows}
    groups = collections.defaultdict(list)
    for slug, key, h, model, build, *_ in records:
        r = by_id[key]
        card, = r["gpus"]
        same = (h, model, r["submitter"].lower(), r["date"], r["commit"], r["preset"], r["kv"],
                r["ram_gib"], r.get("cpu"), r["os"], card["power_w"], card.get("pcie"),
                r.get("ssd_experts", 0), r.get("ple_io"), r["engine_args"])
        groups[same].append((build, key, slug))
    sets = []
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["Group", "Device", "Model", "Author", "Date", "Commit", "Preset", "KV", "Visible GiB",
                     "CPU", "OS", "W", "PCIe", "SSD experts", "PLE I/O", "Arguments", "Build ID", "Reported quant",
                     "Chat tok/s", "Prose tok/s", "Structured tok/s", "16K in tok/s", "64K in tok/s", "Source"])
    for same, trials in sorted(groups.items()):
        if len({f for f, _, _ in trials}) < 2:
            continue
        assert len({f for f, _, _ in trials}) == len(trials), "review repeated quants"
        assert same[5] == "community-1" and same[8]
        ordered = sorted(trials, key=lambda row: (-by_id[row[1]]["decode_conv_tps"], row[0]))
        full = PAIR_REVISIONS[same[4]]
        assert full.startswith(same[4]) and re.fullmatch("[a-f0-9]{40}", full)
        sets.append([by_id[ordered[0][1]]["submitter"], same[3], [key for _, key, _ in ordered], full])
        for f, key, slug in ordered:
            r = by_id[key]
            url = f"https://github.com/jesdga95/basalt/blob/{REV}/{RUNS}{slug}/{key}.json"
            writer.writerow([len(sets), *same[:2], r["submitter"], same[3], full, *same[5:], same[1]+"/"+f, r["quant"],
                             r["decode_conv_tps"], r["decode_prose_tps"], r["decode_struct_tps"],
                             r["prefill_16k_tps"], r["prefill_64k_tps"], url])
    return sets, out.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--source", type=Path)
    parser.add_argument("--check-history", action="store_true",
                        help="Verify migrated NVFP4 submissions against the original GitHub records")
    args = parser.parse_args()
    archive = []
    rows = list(read(args.source))
    if args.check_history:
        check_history(rows)
    records = extract(rows, archive=archive)
    pairs, csv_text = paired_trials(rows, records)
    assert len({r[1] for r in archive}) == len(archive)
    assert {r[1] for r in records} <= {r[1] for r in archive}
    body = ("// Generated by tools/import-basalt.py. See AUDIT.md and THIRD_PARTY.md.\n"
            f"const BASALT_COMMIT = '{REV}';\nconst BASALT_RUNS = [\n")
    body += "".join("  " + json.dumps(r, ensure_ascii=True, separators=(",", ":")) + ",\n" for r in records)
    body += "];\n"
    body += "// Within-owner comparisons for the report panel. Each run still counts once.\n"
    body += "const BASALT_PAIRS = " + json.dumps(pairs, separators=(",", ":")) + ";\n"
    body += "// Unfiltered submissions for the report browser only. Never used as estimator inputs.\n"
    body += "const BASALT_ARCHIVE = [\n"
    body += "".join("  " + json.dumps(r, ensure_ascii=True, separators=(",", ":")) + ",\n" for r in archive)
    body += "];\n"
    target = ROOT / "basalt-runs.js"
    sheet = ROOT / "audit/basalt-pairs.csv"
    if args.write:
        target.write_text(body, encoding="utf-8")
        sheet.write_bytes(csv_text.encode())
    elif target.read_text(encoding="utf-8") != body or sheet.read_bytes() != csv_text.encode():
        raise SystemExit("Basalt data changed. Review the source and rerun with --write.")
    print(f"{len(pairs)} same-day comparisons, {sum(len(t[2]) for t in pairs)} individual runs")


if __name__ == "__main__":
    main()
