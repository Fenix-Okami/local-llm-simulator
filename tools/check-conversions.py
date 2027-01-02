#!/usr/bin/env python3
"""Check the inputs to three community Basalt conversions.

Retrieve pinned registry metadata, the DSpark tensor index and bounded GGUF
headers. No conversion runs here. Publisher digests identify the inputs and
cannot establish a match to a contributor's privately generated output file.
"""

import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import runpy
import struct
import subprocess
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from urllib.parse import quote


HERE = Path(__file__).resolve().parent
FILES = runpy.run_path(str(HERE / "check-files.py"))
TABLE = runpy.run_path(str(HERE / "prepare-flash-table.py"))
ROOT = FILES["ROOT"]
require = FILES["require"]
# Through the first aligned tensor. Metadata-only shards end without padding.
HEADERS = {
    "cbq8": [11006304, 192],
    "cbdq2": [5782365, 19360, 20128, 18080, 16544, 672, 192],
    "cbflash": [10946618, 77728, 192],
}


def read_header(url, size, cache):
    require(0 < size < 12_000_000, "GGUF metadata limit")
    key = hashlib.sha256(f"{url}:{size}".encode()).hexdigest()
    path = cache / key if cache else None
    if path and path.exists():
        return path.read_bytes()
    raw = subprocess.check_output(["curl", "--proto", "=https", "--proto-redir", "=https",
        "--fail", "--silent", "--show-error", "--location", "--max-filesize", str(size),
        "--connect-timeout", "12", "--max-time", "90", "--retry", "3", "--range", f"0-{size-1}", url])
    require(len(raw) == size, "short header " + url)
    if path:
        path.write_bytes(raw)
    return raw


def directory(header, size):
    """Read just scalar split keys and aligned tensor extents from GGUF v3."""
    buf = io.BytesIO(header)
    def number(fmt):
        return struct.unpack("<" + fmt, buf.read(struct.calcsize("<" + fmt)))[0]

    def string():
        length = number("Q")
        require(length <= len(header) - buf.tell(), "GGUF string length")
        return buf.read(length).decode()

    def value(kind):
        if kind == 8:
            return string()
        if kind == 9:
            item, count = number("I"), number("Q")
            require(item != 9 and count <= len(header), "invalid array")
            if item == 8:
                for _ in range(count):
                    length = number("Q")
                    require(length <= len(header) - buf.tell(), "invalid text array")
                    buf.seek(length, 1)
            else:
                buf.seek(count * struct.calcsize("<" + formats[item]), 1)
            return None
        return number(formats[kind])

    formats = "BbHhIif?ssQqd"
    require(buf.read(4) == b"GGUF" and number("I") == 3, "GGUF v3")
    count, keys = number("Q"), number("Q")
    require(count < 100_000 and keys < 100_000, "too many GGUF entries")
    meta = {string(): value(number("I")) for _ in range(keys)}
    tensors = []
    for _ in range(count):
        name, rank = string(), number("I")
        require(0 < rank <= 4, name)
        dims = [number("Q") for _ in range(rank)]
        dtype, offset = number("I"), number("Q")
        tensors.append((offset, name, dtype, dims))
    alignment = meta.get("general.alignment", 32)
    require(0 < alignment <= 4096, "tensor alignment")
    if count:
        require((buf.tell()+alignment-1)//alignment*alignment == len(header), "header size")
    else:
        require(buf.tell() == size == len(header), "metadata-only shard size")
    tensors.sort()
    ends = [t[0] for t in tensors[1:]] + [size-len(header)]
    result = {}
    for (offset, name, dtype, dims), end in zip(tensors, ends):
        require(0 <= offset < end and name not in result, name)
        result[name] = (end-offset, dtype, dims)
    return meta, result


def check_copy(header):
    """Exercise the real 192-byte header with a small synthetic tensor payload."""
    prepare = TABLE["prepare"]
    sample = header + bytes(range(256)) * 64
    test = TestCase()
    with TemporaryDirectory() as tmp, patch.dict(
        prepare.__globals__, SIZE=len(sample), SHA256=hashlib.sha256(sample).hexdigest()
    ):
        src, dst = Path(tmp) / "original", Path(tmp) / "copy"
        for invalid in (sample[:-1], b"?" + sample[1:], sample[:-1] + b"?"):
            src.write_bytes(invalid)
            with test.assertRaises(ValueError):
                prepare(src, dst)
            test.assertFalse(dst.exists())
            test.assertEqual(src.read_bytes(), invalid)
        src.write_bytes(sample)
        with test.assertRaises(FileExistsError):
            prepare(src, src)
        prepare(src, dst)
        with test.assertRaises(FileExistsError):
            prepare(src, dst)
        test.assertEqual(src.read_bytes(), sample)
        result = dst.read_bytes()
        test.assertEqual(len(result), len(sample))
        test.assertEqual([i for i, (a, b) in enumerate(zip(result, sample)) if a != b], [44, 104])


def inspect(data, m, f, cache):
    p = data["PACK"][m][f]
    aux = p["aux"]
    rev = data["REVISIONS"]
    source = p.get("members") or FILES["files_of"](p, {})
    sources = [*source, *([p["extra"]] if p.get("extra") else [])]
    require(len(sources) == len(HEADERS[f]), f + " shard count")
    if m == "ds41":
        url = f"https://huggingface.co/{aux['repo']}/raw/{rev[aux['repo']]}/{aux['file']}"
        index = json.loads(FILES["get"](url, cache))["weight_map"]
        mtp = [file for k, file in index.items() if k.startswith("mtp.")]
        require(len(mtp) == 2401 and set(mtp) == set(aux["members"]) -
                {"config.json", "tokenizer.json", "tokenizer_config.json", aux["file"]}, "DSpark index")
    tensors = {}
    rows = []
    for part, paths, kind in [(p, sources, "Source GGUF"), (aux, aux["members"], aux["label"])]:
        repo, revision = part["repo"], rev[part["repo"]]
        listing = {x["rfilename"]: x for x in FILES["registry_files"](repo, revision, cache)}
        require(sum(listing[k]["size"] for k in paths) == part["bytes"], f + " bytes")
        for i, path in enumerate(paths):
            item = listing[path]
            size = item["size"]
            sha = item.get("lfs", {}).get("sha256", "")
            location = f"{revision}/{quote(path)}"
            root = f"https://huggingface.co/{repo}/"
            if part is p:
                raw = read_header(root+"resolve/"+location, HEADERS[f][i], cache)
                meta, directory_rows = directory(raw, size)
                if path == p.get("extra"):
                    require(sha == TABLE["SHA256"] and size == TABLE["SIZE"], "standalone BF16 table")
                    check_copy(raw)
                    meta, updated = directory(TABLE["split_header"](raw), size)
                    require(updated == directory_rows and len(updated) == 1 and
                            updated["per_layer_token_embd.weight"] == (size-192, 30, [160, 320001536]),
                            "table tensor changed")
                require(meta["split.count"] == len(paths) and meta["split.no"] == i, f + " split")
                if i == 0:
                    tensor_count = meta["split.tensors.count"]
                require(meta["split.tensors.count"] == tensor_count and not tensors.keys() & directory_rows.keys(),
                        "inconsistent tensor directory")
                tensors.update(directory_rows)
            rows.append([m+"/"+f, kind, path, size, sha, root+"blob/"+location])
    require(len(tensors) == tensor_count, "incomplete model")
    # Qwen4 block 40 belongs to the MTP drafter, not the 40 main layers.
    blocks = 48 if m == "flash" else 40
    experts = [val[0] for name, val in tensors.items()
               if (match := re.fullmatch(r"blk\.(\d+)\.ffn_(?:up|gate|down)_exps\.weight", name))
               and int(match[1]) < blocks]
    require(len(experts) == blocks*3 and sum(experts) == p["expertBytes"], "expert inventory " + f)
    require(tensors["per_layer_token_embd.weight"][0] + 192 == p["table"], "lookup table " + f)
    return rows


def check_submissions(data):
    """Confirm which release, inputs and secondary readings the owners named."""
    flash = data["PACK"]["flash"]["cbflash"]
    gb = data["PACK"]["ds41"]["cbdq2"]["runtimeBytes"]/1e9
    reports = {
        3032: ("Wagwagpup", ["1214", "UD-Q2_K_XL", "--dspark", f"{gb} GB", "0.8.0",
                            "54288c1ce49d", "bbc60e6c1b76", "de67cda9ad7b"]),
        4537: ("Wagwagpup", ["1214", "UD-Q2_K_XL", "DSpark", "0.11.0", "73ffc2f81d81"]),
        2192: ("piyush97", ["unsloth/Qwen4-35B-A3B-GGUF Q8_0", "--compat-bf16", "--sections-from",
                            "NVFP4", "0.7.2", "843ad4ae59", "5070 Ti"]),
        957: ("Hunting4you", ["42ca9cc92b3c", "BF16 engram", "UD-IQ2_XS", "--compat-bf16",
                              str(flash["kl"]), str(flash["agree"])+"%", "3.2737"]),
    }
    for pr, (author, terms) in reports.items():
        report = json.loads(subprocess.check_output(["gh", "api", f"repos/jesdga95/basalt/pulls/{pr}"]))
        require(report["user"]["login"] == author and all(t in report["body"] for t in terms),
                f"review community submission #{pr}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True, exist_ok=True)
    data = json.loads(subprocess.check_output(["node", "-e", FILES["SCRIPT"]], cwd=ROOT))
    check_submissions(data)
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["Build ID", "Role", "Path", "Bytes", "Publisher SHA-256 if LFS", "URL"])
    jobs = [(m, f) for m, group in data["PACK"].items() for f, p in group.items() if p.get("convert") == "basalt"]
    require({f for _, f in jobs} == HEADERS.keys(), "conversion recipes")
    for m, f in jobs:
        rows = inspect(data, m, f, args.cache)
        writer.writerows(rows)
        print(f"{m}/{f}: {len(rows)} files, {sum(row[3] for row in rows):,} bytes")
    output = ROOT / "audit/basalt-conversions.csv"
    if args.write:
        output.write_bytes(out.getvalue().encode())
    require(output.read_bytes() == out.getvalue().encode(), "outdated conversion ledger")


if __name__ == "__main__":
    main()
