#!/usr/bin/env python3
"""Resolve reported STQ labels to matching formats in the Qwen4 pack collection.

The community archive records the engine label. It does not contain the
submitter's file hash. This check can identify a matching published format,
but not prove that a particular user ran the exact same bytes.
"""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import io
from pathlib import Path
import re
import runpy
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
PACKS = runpy.run_path(str(ROOT / "tools/check-basalt-packs.py"))
FILES = PACKS["FILES"]
require = FILES["require"]
REPO = "florian862-art/Qwen4-35B-A3B-STQ-Basalt"
# Engine commits in the three runs by two contributors.
VERSIONS = {
    "14a54d72362ff3c92d15acc19fd3054cf20bc3b6": (
        "include/basalt/artifact/gguf_reader.hpp",
        "80e6da2f103ce1fd92e032eb26b2933f0bf36ab118edce57e20119308d2ddcbb",
        "bc27d012e2f26e9ff2603fe2b089d2f6f9fdd44db78d43d909f96289071d2c0d",
        "c2b6f57977ad667e4538a2252a810266370d0e25a54615bf0bac547f82029c50"),
    "9588324af4b03485aef76fceb1758ad05e76234d": (
        "src/artifact/gguf_file.cpp",
        "87b793ab251610ad691a1f3270699e11f1dd741b15f81f02db9837255bab8ed8",
        "9c768d13c4ead556840b600603f3d0fbfd27cccaaadf154542256bd52b2983b6",
        "22956b789bcf52e2b7e22b3b0a8c55040795ba7f125e416f77be5789c9a96a25"),
}
RUNS = {"7fbc926ebce4", "930078f90685", "3582c62e3e54"}


def engine_labels(cache):
    """Verify the code paths reviewed in both releases without executing them."""
    labels = {}
    for sha, (file, id_hash, model_hash, bench_hash) in VERSIONS.items():
        def source(path, digest):
            url = f"https://raw.githubusercontent.com/jesdga95/basalt/{sha}/{path}"
            raw = FILES["get"](url, cache, as_text=True)
            require(hashlib.sha256(raw).hexdigest() == digest, f"review {path} in {sha}")
            return raw.decode()

        names = source(file, id_hash)
        model = source("src/program/model_registry.cpp", model_hash)
        bench = source("src/program/bench_report.cpp", bench_hash)
        require('crow.quant = info.count("quant") ? info["quant"]' in bench, "archive changed")
        require(all(s in model for s in ["layer >> gu >> down", "offset >> blob", "ggml_type_name",
                                         "2 * most <= total", "return heaviest(bytes)"]),
                "expert type selection changed")
        labels[sha[:10]] = {int(i): label for i, label in
                            re.findall(r'case (\d+): return "(STQ_P1_[\w]+)";', names)}
    return labels


def inspect(item, cache):
    """Measure possible STQ labels conservatively. Do not infer bpw from a type number."""
    _, sections = PACKS["read_index"]([item], cache)
    _, offset, size, digest = sections["experts.layout"]
    raw = PACKS["read_range"](item, offset, size, cache)
    require(hashlib.sha256(raw).digest() == digest, "expert metadata checksum")
    total, fmt = PACKS["routed"]("qwen4", raw, sections["experts"][2])
    require(fmt == 8, "expected a v8 layout")
    # The type column is the gate/up maximum for each decoder layer.
    # Lines starting with 'e' are individual expert slots. They have no
    # STQ tag in the layer type column. Keep every layer type as a possible
    # match even in mixed files, to avoid a false claim of uniqueness.
    layers = Counter()
    for line in raw.decode().splitlines():
        if not line or not line[0].isdigit():
            continue
        layer, gate, _, _, _, *_ = map(int, line.split())
        require(0 <= layer < 40, "unknown layer")
        layers[gate] += 1
    require(sum(layers.values()) == 40, "missing layer tags")
    return layers, total, digest.hex()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--source", type=Path, help="Extracted Basalt source tree with the pinned runs")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True, exist_ok=True)
    labels = engine_labels(args.cache)
    data = PACKS["catalog"]()
    rev = data["REVISIONS"][REPO]
    entries = FILES["registry_files"](REPO, rev, args.cache)
    choices = defaultdict(list)
    ledger = io.StringIO()
    writer = csv.writer(ledger, lineterminator="\n")
    writer.writerow(["File", "Type IDs", "Layer counts", "N50 or N64 match", "Routed bytes",
                     "Layout SHA-256", "File SHA-256", "Published file"])
    observed = {}
    for item in sorted(entries, key=lambda f: f["rfilename"]):
        name = item["rfilename"]
        if not name.endswith(".basalt"):
            continue
        item["url"] = f"https://huggingface.co/{REPO}/resolve/{rev}/{quote(name)}"
        layers, size, digest = inspect(item, args.cache)
        match = set()
        for commit, names in labels.items():
            for gate in layers:
                label = names.get(gate)
                if label in ("STQ_P1_N50", "STQ_P1_N64"):
                    choices[commit, label].append(name)
                    match.add(label)
        observed[name] = layers
        writer.writerow([name, " ".join(map(str, sorted(layers))), " ".join(str(layers[i]) for i in sorted(layers)),
                         " ".join(sorted(match)), size, digest, item["lfs"]["sha256"],
                         item["url"].replace("/resolve/", "/blob/")])
    require(len(observed) == 10, "review new Qwen4 STQ packs")
    importer = runpy.run_path(str(ROOT / "tools/import-basalt.py"))
    archive = {key: r for slug, key, r in importer["read"](args.source) if key in RUNS}
    require(set(archive) == RUNS, "check pinned community snapshot")
    for key, r in archive.items():
        label = r["quant"]
        candidates = choices[r["commit"], label]
        f, _ = importer["PACKS"][key]
        pack = data["PACK"]["qwen4"][f]
        require(r["model"] == "Qwen4-35B-A3B" and pack["repo"] == REPO, key)
        require(candidates == [pack["file"]], f"ambiguous or missing match for {label}")
        require(list(observed[pack["file"]].values()) == [40], f"inconsistent layers for {label}")
        print(key, r["commit"], label, pack["file"], r["decode_conv_tps"])
    path = ROOT / "audit/stq-formats.csv"
    if args.write:
        path.write_bytes(ledger.getvalue().encode())
    require(path.read_bytes() == ledger.getvalue().encode(), "compare layouts before using --write")


if __name__ == "__main__":
    main()
