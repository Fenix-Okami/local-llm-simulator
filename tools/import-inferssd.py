#!/usr/bin/env python3
"""Check InferSSD generation rates against release tables and raw timings.

Use --source with a JSON array of release objects and --log with the original
decode-estimate-rtx5090.json for offline checks.
The rate after the slash is generation, before it is input processing.
"""
from argparse import ArgumentParser
from base64 import b64decode
from collections import Counter
import json
from pathlib import Path
import re
import subprocess

DEST = Path(__file__).resolve().parents[1] / "infer-runs.js"
REPO = "wici-ai/inferssd"
TAGS = ("261229.900", "261225.846", "261222.730", "261218.696", "261215.665")
LOG = "docs/benchmarks/decode-estimate-rtx5090.json"
# Column order differs across releases. Check the second table as well as
# the GPU name to prevent a laptop or a smaller VRAM card from matching.
DEVICES = {
    "DGX Spark": ("spark", 128, "128 GB unified", "Linux, CUDA"),
    "MacBook Pro (M5 Max)": ("m5max", 48, "48 GB unified", "macOS, Metal"),
    "RTX 5090": ("rtx5090", 32, "32 GB + 32 GB VRAM", "Linux, CUDA"),
    "RTX 5060 Ti": ("rtx5060", 8, "8 GB + 16 GB VRAM", "Linux, CUDA"),
}
BUILDS = {
    "DeepSeek-V4.1-Flash-1214 · ISTA-DASLab IQ1_M": ("ds41", "gsiq1m"),
    "DeepSeek-V4.1-Flash-1214 · Unsloth UD-Q4_K_XL": ("ds41", "q4xl"),
    "GLM-5.3-Flash · Unsloth UD-IQ2_XXS": ("glm", "iq2xxs"),
    "GLM-5.3-Flash · Unsloth UD-Q4_K_XL": ("glm", "q4xl"),
    "Inkling-2-Mini · ISTA-DASLab IQ3_S": ("ink", "gsiq3s"),
    "Inkling-2-Mini · Unsloth UD-Q4_K_XL": ("ink", "q4xl"),
    "Qwen4-35B-A3B · ISTA-DASLab IQ3_XXS": ("qwen4", "gsstd3xxs"),
    "Qwen4-35B-A3B · Unsloth UD-Q4_K_XL": ("qwen4", "q4xl"),
}


def releases(source):
    if source:
        by_tag = {r["tag_name"]: r for r in json.loads(source.read_text(encoding="utf-8"))}
    for tag in TAGS:
        if source:
            item = by_tag[tag]
        else:
            item = json.loads(subprocess.check_output(["gh", "api", f"repos/{REPO}/releases/tags/{tag}"]))
        if item["tag_name"] != tag or item["html_url"] != f"https://github.com/{REPO}/releases/tag/{tag}":
            raise ValueError("Unexpected release identity " + tag)
        yield tag, item["body"]


def parse(tag, body):
    if "4K prompt tier, 256 output tokens, decode over output tokens 129–256" not in body:
        raise ValueError("Review methodology for " + tag)
    table = [[v.strip() for v in line.strip("|").split("|")] for line in body.splitlines() if line.startswith("|")]
    head = next(i for i, row in enumerate(table) if row[0] == "Model")
    end = next(i for i, row in enumerate(table) if row[0] == "Hardware")
    hardware = {r[0]: r[1:] for r in table[end+2:]}
    devices = table[head][1:]
    if len(devices) != len(set(devices)) or not set(devices).issubset(hardware):
        raise ValueError("Missing or duplicated device column in " + tag)
    for model, *values in table[head+2:end]:
        if model not in BUILDS:
            if model.startswith(("DeepSeek-V4.1-Flash-1017 · ", "Ergo · ")):
                continue
            raise ValueError("Unknown model or quantization " + model)
        m, f = BUILDS[model]
        for device, cell in zip(devices, values, strict=True):
            if device in ("RTX 5090 Laptop", "Core Ultra 5 325"):
                continue
            h, ram, memory, backend = DEVICES[device]
            installed, ssd, os = hardware[device]
            if installed != memory or os != backend:
                raise ValueError("Review changed hardware " + device)
            if cell in ("–", "—", "-"):
                continue
            match = re.fullmatch(r"(\d+\.\d+) / (\d+\.\d+)", cell)
            if not match:
                raise ValueError("Unknown measurement " + cell)
            pp, decode = map(float, match.groups())
            if min(pp, decode) <= 0:
                raise ValueError("Non-positive measurement " + cell)
            yield [h, m, f, tag, ram, os, ssd, pp, decode]


def decode_times(path):
    """This is a predictor comparison. Keep *only* the actual generation column."""
    if path:
        log = json.loads(path.read_text(encoding="utf-8"))
    else:
        url = f"repos/{REPO}/contents/{LOG}?ref={TAGS[0]}"
        record = json.loads(subprocess.check_output(["gh", "api", url]))
        log = json.loads(b64decode(record["content"]))
    checkpoint = log["models"]["qwen_moe"]
    if (checkpoint["checkpoint"] != "ISTA-DASLab/Qwen3.8-Flash-Next-GSQ-RCO-GGUF"
            or checkpoint["checkpoint_revision"] != "ed59f92082b1e93c0e96d60a8b11aab089b52f09"
            or log["machines"]["A"]["gpu"] != "RTX 5090"
            or checkpoint["threads"] != 60):
        raise ValueError("Review the checkpoint, host and device in the raw timings")
    packs = {"Q2_0": "gsq20", "IQ2_XS": "gsiq2xs", "IQ3_XXS": "gsstd3xxs", "IQ3_S": "gsiq3s"}
    for row in log["runs"]:
        if row["model"] != "qwen_moe":  # Other checkpoint revisions and a Qwen2.5 control.
            continue
        if row["machine"] != "A" or row["output_tokens"] != 256 or row["input_tokens"] != 4180:
            raise ValueError("Review the timing protocol")
        if round(128 / (row["T256_s"] - row["T128_s"]), 6) != row["actual_tps"]:
            raise ValueError("Timing disagrees with the published decode rate")
        yield [packs[row["quantization"]], checkpoint["measured_engine"][:10],
               row["input_tokens"], round(row["host_available_bytes"] / 2**30, 2), row["actual_tps"]]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path)
    parser.add_argument("--log", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    rows = [row for tag, body in releases(args.source) for row in parse(tag, body)]
    if len(set(tuple(row[:4]) for row in rows)) != len(rows):
        raise ValueError("Duplicate release entry")
    primary = Counter(tuple(row[:3]) for row in rows)
    raw = list(decode_times(args.log))
    if len(raw) != 4 or len({r[0] for r in raw}) != 4:
        raise ValueError("Expected four distinct packs in the raw timings")
    data = ",\n".join("  "+json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    output = ("// InferSSD release tables. Regenerate with tools/import-inferssd.py --write.\n"
              "// Newest first. Hardware, model, pack, release, host RAM, backend, drive, prefill, decode.\n"
              "const INFER_RUNS = [\n"+data+"\n];\n\n"
              "// Pack, tested commit, input tokens, available host GiB, measured decode.\n"
              f'const INFER_LOG = "https://github.com/{REPO}/blob/{TAGS[0]}/{LOG}";\n'
              "const INFER_TIMINGS = [\n"+",\n".join("  "+json.dumps(r) for r in raw)+"\n];\n")
    if args.write:
        DEST.write_text(output, encoding="utf-8")
    elif not DEST.exists() or DEST.read_text(encoding="utf-8") != output:
        raise SystemExit("InferSSD data changed. Review the release tables before using --write.")
    print(f"{len(rows)} rates, {len(primary)} hardware/model/pack matches across {len(TAGS)} releases"
          f" + {len(raw)} recomputed from raw timings")


if __name__ == "__main__":
    main()
