"""Cross-check Mistral Flash weights and measurements at both pinned revisions."""

import csv
import hashlib
from io import StringIO


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_mistral(data, cache, get, registry_files, files_of):
    count = 0
    for study, expected in [("xlStd", 7), ("xlGsq", 4)]:
        builds = [p for p in data["PACK"]["mflash"].values() if p.get("study") == study]
        require(len(builds) == expected, study + " catalog count")
        repo, = {p["repo"] for p in builds}
        rev = data["REVISIONS"][repo]
        base = f"https://huggingface.co/{repo}/raw/{rev}/"
        listing = {r["rfilename"]: r for r in registry_files(repo, rev, cache)}
        manifest = {}
        for line in get(base + "MANIFEST", cache, as_text=True).decode().splitlines():
            digest, size, path = line.split(maxsplit=2)
            require(path not in manifest, "duplicate manifest entry " + path)
            manifest[path] = (digest, int(size))

        def checked_text(name):
            content = get(base + name, cache, as_text=True)
            require(manifest[name] == (hashlib.sha256(content).hexdigest(), len(content)), repo + "/" + name)
            return content.decode()

        notes = checked_text("BENCHMARKS.md")
        gsq = study == "xlGsq"
        if not gsq:
            require(all(t in notes for t in ("Decode throughput is measured with `llama-server`",
                    "on 4x NVIDIA H200 SXM", "2x NVIDIA DGX Spark over 200 GbE",
                    "`IQ3_XXS` measures 301 tokens per second prefill and 8.59 tokens per second decode")),
                    "standard decode rigs or rates changed")
        else:
            require("PyTorch computed the reference for the GSQ-RCO rows" in notes, "GSQ-RCO reference")
        require(all(t in notes for t in ("80x512", "40x512")), "protocol")
        source = csv.DictReader(StringIO(checked_text("accuracy-by-size.csv")))
        rows = [r for r in source if not gsq or r["provider"] == "Xylolabs GSQ-RCO"]
        measurements = {r["quant"]: r for r in rows}
        require(len(rows) == len(measurements) == expected, repo + " measurements")
        remaining = {path for path in manifest if path.endswith(".gguf") and "/" in path}
        for p in builds:
            name = p["file"].split("/")[0]
            r = measurements.pop(name)
            paths = files_of(p, listing)
            for path in paths:
                remaining.remove(path)
                info = listing[path]
                require(manifest[path] == (info["lfs"]["sha256"], info["size"]), path + " digest or size")
                count += 1
            size = sum(manifest[path][1] for path in paths)
            require(size == p["bytes"] and round(size / 1e9, 3 if gsq else 2) == float(r["size_gb"]),
                    name + " published size")
            require(gsq or int(r["parts"]) == len(paths), name + " part count")
            require(p["targets"] == 160 * 512, name + " target count")
            for key, column in [("kl", "mean_kl"), ("agree", "mean_top1_pct"),
                                ("bpw", "bpw"), ("publisherRate", "decode_tok_s")]:
                require(p[key] == float(r[column]), name + " " + column)
        require(not measurements and not remaining, repo + " missing weights or rates")
    print(f"Mistral Flash: 11 Xylolabs builds, {count} shard hashes, 12 publisher timings")
    return 0
