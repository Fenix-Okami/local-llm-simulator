#!/usr/bin/env python3
"""Verify the indexes and routed weight sizes of pinned .basalt files.

Only read bounded ranges. Hash each expert layout against its section digest.
The other digests are from the Hub or file indexes, not recomputed on weights.
See include/basalt/core/model_format.hpp at jesdga95/basalt v0.12.0.
"""

import argparse
import concurrent.futures
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import runpy
import struct
import subprocess
from urllib.parse import quote

FILES = runpy.run_path(str(Path(__file__).with_name("check-files.py")))
ROOT = FILES["ROOT"]
require = FILES["require"]
HEADER = 65536
ALIGN = 2 * 1024 * 1024
ARCH = {"gem12": "gemma4", "gem26": "gemma4", "gem31": "gemma4", "ink": "inkling2",
        "qwen4": "qwen4exp", "flash": "qwen4exp", "ds41": "deepseek41", "nano": "mistral5",
        "q36": "qwen35moe", "qwen27": "qwen35", "muse30": "museglimmer", "glm": "glm5-next"}
# Main decoder layers, experts per layer. The last Nano block belongs to MTP.
EXPERTS = {"qwen4": (40, 256), "q36": (40, 256), "flash": (48, 512), "ds41": (40, 384),
           "nano": (28, 512), "gem26": (30, 128), "ink": (24, 128), "glm": (42, 288)}
OUTPUT = ROOT / "audit/basalt-packs.csv"


def read_range(info, start, size, cache):
    require(0 < size <= 1048576 and 0 <= start <= info["size"] - size, "Out-of-bounds metadata")
    sha = info["lfs"]["sha256"]
    require(re.fullmatch(r"[0-9a-f]{64}", sha), "Invalid LFS digest")
    path = cache / f"{sha}.{start}.{size}" if cache else None
    if path and path.is_file():
        data = path.read_bytes()
    else:
        data = subprocess.run([
            "curl", "--proto", "=https", "--proto-redir", "=https", "--silent", "--show-error", "--fail",
            "--location", "--range", f"{start}-{start+size-1}", "--max-filesize", str(size),
            "--max-time", "60", "--connect-timeout", "12", "--retry", "2", info["url"]
        ], check=True, capture_output=True).stdout
        if path and len(data) == size:
            path.write_bytes(data)
    require(len(data) == size, "Truncated range")
    return data


def read_index(files, cache):
    headers = [read_range(f, 0, HEADER, cache) for f in files]
    sections = {}
    for number, data in enumerate(headers):
        magic, version, count, size, part, extra, pack_id = struct.unpack_from("<8sIIQBB6x32s", data)
        require(magic == b"BASALTMF" and version in (2, 3), "Unsupported format")
        require(part == number and extra+1 == len(files) and (version == 3 or not extra), "Part index")
        require(size == files[number]["size"], "Part size")
        require(0 < count and 64+128*count+(0 if part else 40*extra) <= HEADER, "Index length")
        if not part:
            fmt = version
            for i in range(extra):
                length, digest = struct.unpack_from("<Q32s", data, 64+count*128+40*i)
                require(length == files[i+1]["size"] and digest == pack_id != bytes(32), "Part identity")
        else:
            require(fmt == version and pack_id == digest, "Mixed pack")
        current = {}
        for i in range(count):
            key, offset, length, sha, idx = struct.unpack_from("<64sQQ32sB15x", data, 64+128*i)
            name = key.partition(b"\0")[0].decode()
            require(name and name not in current and idx < len(files), "Invalid section")
            require(offset >= ALIGN and offset % ALIGN == 0 and 0 < length <= files[idx]["size"]-offset, name)
            current[name] = (idx, offset, length, sha)
        if not part:
            sections = current
        else:
            require(current == {k: v for k, v in sections.items() if v[0] == part}, "Part directory")
        end = HEADER
        for idx, offset, length, _ in sorted(sections.values()):
            if idx == part:
                require(offset >= end, "Overlapping sections")
                end = offset + length
        require(end == size, "Unexpected trailing data")
    require({"gguf", "meta"}.issubset(sections), "Missing text metadata")
    return fmt, sections


def routed(model, raw, size):
    # v8 PAIR1 packs give separate byte counts for each expert. Multiplying
    # the per-layer maximum by the expert count overstates their real size.
    layers, experts = EXPERTS[model]
    lines = raw.decode().splitlines()
    header = re.match(r"# experts v([5-8])\b", lines[0])
    require(header, "Unknown expert layout")
    version = int(header[1])
    slots = {}
    blocks = []
    for line in lines:
        if not line or line.startswith("#"):
            continue
        if line.startswith("e "):
            layer, number, *_, length = map(int, line.split()[1:])
            require((layer, number) not in slots and length > 0, "Invalid mixed slot")
            slots[layer, number] = length
        else:
            layer, gate, down, offset, slot, *tail = map(int, line.split())
            # GLM has three dense layers before the first routed layer.
            require(layer == len(blocks) + (3 if model == "glm" else 0) and slot > 0, "Invalid expert row")
            blocks.append((gate, down, offset, slot))
    require(len(blocks) == layers + int(model == "nano"), "Layer count")
    require(len(slots) == (len(blocks)*experts if version == 8 else 0), "Variable slot count")
    end = main = 0
    for layer, (_, _, offset, slot) in enumerate(blocks):
        require(offset == end, "Layer offsets")
        if slots:
            sizes = [slots[layer, j] for j in range(experts)]
            require(max(sizes) <= slot, "Invalid PAIR1 size")
            end += sum(sizes)
        else:
            end += slot * experts
        if layer+1 == layers:
            main = end
    require(end == size, "Expert layout length")
    return main, version


def table_info(model, sections, files, cache):
    idx, start, size, _ = sections["meta"]
    head = read_range(files[idx], start, min(32768, size), cache)
    arch = re.search(rb'"(?:arch|general\.architecture)"\s*:\s*"([^"]+)"', head)
    require(arch and arch[1].decode() == ARCH[model], "Architecture mismatch")
    if model == "ds41":
        return "engram", sections["engram"][2]
    if model not in ("qwen4", "flash"):
        return "", 0
    for limit in (524288, 1048576):
        n = min(size, limit)
        tail = read_range(files[idx], start+size-n, n, cache)
        found = re.search(rb'"per_layer_token_embd\.weight"\s*:\s*(\{[^}]+\})', tail)
        if found:
            table = json.loads(found[1])
            shape = [128, 160003584] if model == "qwen4" else [160, 320001536]
            require(table["shape"] == shape, "Unexpected n-gram table shape")
            require(0 <= table["offset"] <= sections["gguf"][2] - table["bytes"], "Table bounds")
            return table["type"], table["bytes"]
    raise ValueError("Lookup table missing")


def inspect(pack, listing, cache):
    files = [listing[n] for n in FILES["files_of"](pack, listing)]
    fmt, sections = read_index(files, cache)
    m = pack["m"]
    total = sum(f["size"] for f in files)
    require(total == pack["bytes"], "File size")
    table, length = table_info(m, sections, files, cache)
    layout = ""
    version = ""
    routed_bytes = 0
    if m in EXPERTS:
        idx, start, size, digest = sections["experts.layout"]
        raw = read_range(files[idx], start, size, cache)
        layout = hashlib.sha256(raw).hexdigest()
        require(layout == digest.hex(), "Expert layout SHA-256")
        routed_bytes, version = routed(m, raw, sections["experts"][2])
    return {"Build ID": m+"/"+pack["f"], "Architecture": ARCH[m], "Status": pack.get("status", "Catalog"),
            "File version": fmt, "Parts": len(files), "Bytes": total, "Lookup": table, "Lookup bytes": length,
            "Expert layout": version, "Routed bytes": routed_bytes, "Layout SHA-256": layout,
            "Projector bytes": sections["vision/mmproj"][2] if "vision/mmproj" in sections else 0,
            "Section names": " ".join(sections), "Registry SHA-256 by part": " ".join(f["lfs"]["sha256"] for f in files),
            "First file": files[0]["url"].replace("/resolve/", "/blob/")}


def catalog():
    return json.loads(subprocess.check_output(["node", "-e", FILES["SCRIPT"]], cwd=ROOT))


def packs(data):
    for builds in data["PACK"].values():
        for pack in builds.values():
            if not pack["file"].endswith(".basalt"):
                continue
            yield pack
            if "preview" in pack:
                yield {**pack, **pack["preview"], "f": pack["f"]+"-preview", "status": "Preview"}


def collect(data, cache):
    selected = list(packs(data))

    def listing(repo):
        revision = data["REVISIONS"][repo]
        name = repo.split("@")[0]
        url = f"https://huggingface.co/{name}/resolve/{revision}/"
        return {f["rfilename"]: {**f, "url": url+quote(f["rfilename"])} for f in
                FILES["registry_files"](repo, revision, cache)}

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        repos = sorted({p["repo"] for p in selected})
        listings = dict(zip(repos, pool.map(listing, repos)))

        def verify(p):
            try:
                return inspect(p, listings[p["repo"]], cache)
            except Exception as exc:
                raise ValueError(f"{p['m']}/{p['f']} ({p['file']}): {exc}") from exc

        return list(pool.map(verify, selected))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="Reuse pinned metadata and SHA-keyed byte ranges.")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True, exist_ok=True)
    data = catalog()
    rows = collect(data, args.cache)
    # giveen/basalt, docs/precision/qwen4-lastkv-evaluation.md, lines 24–28.
    # Only the ordinary-cache control uses the standard file unchanged.
    control = data["PACK"]["qwen4"]["bgnv"]
    revision = "e986e975935d96b01f491dd9f9bf4ca9dce112d5"
    archived = FILES["registry_files"](control["repo"], revision, args.cache)
    original = next(f for f in archived if f["rfilename"] == control["file"])
    selected = next(row for row in rows if row["Build ID"] == "qwen4/bgnv")
    require(original["lfs"]["sha256"] == selected["Registry SHA-256 by part"], "Different stock control")
    for p, row in zip(packs(data), rows):
        require(p.get("table", 0) == row["Lookup bytes"], row["Build ID"]+" lookup bytes")
        require(p.get("routedBytes", 0) == row["Routed bytes"], row["Build ID"]+" routed bytes")
        if p["m"] == "qwen4":
            require(p.get("projectorBytes", 0) == row["Projector bytes"], row["Build ID"]+" projector bytes")
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    if args.write:
        OUTPUT.write_text(out.getvalue(), encoding="utf-8")
    else:
        require(OUTPUT.read_text(encoding="utf-8") == out.getvalue(), "Stale pack audit")
    print(f"Checked {len(rows)} Basalt packs, {sum(r['Parts'] for r in rows)} files, "
          f"{sum(bool(r['Lookup bytes']) for r in rows)} tables and "
          f"{sum(bool(r['Expert layout']) for r in rows)} expert layouts")


if __name__ == "__main__":
    main()
