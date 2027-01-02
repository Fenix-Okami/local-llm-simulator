#!/usr/bin/env python3
"""Verify weight links and byte counts from public registry metadata. No model downloads."""

import argparse
import concurrent.futures as futures
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = """
const vm = require('node:vm'), fs = require('node:fs');
const files = ['data', 'catalog', 'support'];
const source = files.map(s => fs.readFileSync(s+'.js','utf8')).join('\\n');
vm.runInNewContext(source+'\\nconsole.log(JSON.stringify({PACK, F, REVISIONS, PULSAR_DRAFT, COMPANIONS, ENG}))',{console});
"""
HUB = "https://huggingface.co/api/models/"
OLLAMA = "https://registry.ollama.ai/v2/library/"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def get(url, cache):
    # Metadata pinned to a revision or digest can be reused. Resolve mutable
    # registry tags afresh, including all aliases that share the same weights.
    cacheable = cache and "/manifests/" not in url
    path = cache / hashlib.sha256(url.encode()).hexdigest() if cacheable else None
    if path and path.exists():
        return path.read_bytes()
    data = subprocess.run(
        ["curl", "--fail", "--silent", "--show-error", "--location", "--compressed",
         "--connect-timeout", "12", "--max-time", "60", "--max-filesize", "20000000",
         "--retry", "3", "--retry-all-errors", url], check=True, capture_output=True
    ).stdout
    json.loads(data)
    if path:
        path.write_bytes(data)
    return data


def metadata(repo, revision, cache):
    url = HUB + repo.split("@")[0] + "/revision/" + quote(revision, safe="") + "?blobs=true"
    data = json.loads(get(url, cache))
    require(data["sha"] == revision, "registry returned a different revision")
    return {x["rfilename"]: x["size"] for x in data["siblings"]}


def files_of(pack, listing):
    first = pack["file"]
    count = pack.get("count", 1)
    if first:
        if count > 1:
            require(f"-00001-of-{count:05}.gguf" in first, "first shard name")
        return [first.replace("-00001-of-", f"-{i:05}-of-") for i in range(1, count+1)]
    # HF snapshots may contain a second copy in the publisher's consolidated
    # layout plus separate multimodal adapters or an optional draft model.
    roots = [p for p in listing if p.endswith(".safetensors") and "/" not in p
             and not re.search("mtp(?!-ple[.])|dflash|drafter|mmproj|vision|cal_trace", p, re.I)]
    return [p for p in roots if not p.lower().startswith("consolidated")] or roots


def check_repo(repo, revision, builds, cache):
    listing = metadata(repo, revision, cache)
    for pack in builds:
        files = files_of(pack, listing)
        label = pack["m"]+"/"+pack["f"]
        require(len(files) == pack.get("count", 1), label + " shard count")
        if pack.get("extra"):
            extra = pack["extra"]
            require(extra not in files and listing[extra] == pack["table"], label + " table")
            files.append(extra)
        actual = sum(listing[item] for item in files)
        require(actual == pack["bytes"], f"{label} {actual} != {pack['bytes']} bytes")
        if pack.get("preview"):
            variant = pack["preview"]
            require(variant["file"] not in files and listing[variant["file"]] == variant["bytes"],
                    label + " development pack")
        if pack.get("bundled"):
            extra = sum(listing[file] for file in pack["addons"])
            require(extra == pack["bundled"], label + " draft")
    return len(builds)


def check_draft(draft, cache):
    repo, rev, size = draft
    require(metadata(repo, rev, cache)["model.safetensors"] == size, repo + " draft size")
    return 1


def check_companion(companion, cache):
    role, repo, rev, path, size = companion
    require(metadata(repo, rev, cache)[path] == size, role + " file size")
    return 1


def check_tag(pack, engine, label, cache):
    model, tag = pack["file"].split(":")
    base = OLLAMA + model + "/"
    raw = get(base+"manifests/"+tag, cache)
    require(hashlib.sha256(raw).hexdigest() == pack["digest"], "registry manifest changed")
    obj = json.loads(raw)
    cfg = json.loads(get(base+"blobs/"+obj["config"]["digest"], cache))
    require(cfg.get("requires") == pack.get("min"), "runtime requirement changed")
    if pack.get("min"):
        def version(v):
            return tuple(int(i) for i in v.lstrip("v").split("."))
        require(version(pack["min"]) <= version(engine["ref"]), "requires newer runtime")
    require((cfg["model_format"] == "safetensors") == pack.get("mlxRuntime", False), "runner")
    if pack["m"] != "ds41" and cfg.get("file_type"):
        require(cfg["file_type"].upper() == label.split(" · ")[0].removeprefix("QAT "), "quantization label")
    size = sum(x["size"] for x in obj["layers"] if re.search("model|tensor", x["mediaType"]))
    extra = sum(x["size"] for x in obj["layers"] if x["mediaType"].endswith(("draft", "projector")))
    require(size == pack["bytes"] and extra == pack.get("bundled", 0), "weight bytes")
    if pack.get("blob"):
        weights = [x for x in obj["layers"] if x["mediaType"].endswith(".model")]
        require(len(weights) == 1 and weights[0]["digest"] == "sha256:" + pack["blob"]
                and cfg["model_format"] == "gguf", "standalone GGUF payload")
    if pack.get("mlxRuntime"):
        table = sum(x["size"] for x in obj["layers"]
                    if re.search(r"\.ngram_embedding\.|\.engram\.embed\.", x.get("name", "")))
        require(table == pack.get("table", 0), "host lookup bytes")

    def payload(manifest):
        return sorted((x["mediaType"], x.get("name", ""), x["digest"]) for x in manifest["layers"]
                      if x["mediaType"].endswith(("model", "tensor", "projector", "draft")))

    for name in pack.get("aliases", []):
        library, alias = name.split(":")
        other = json.loads(get(OLLAMA + library + "/manifests/" + alias, cache))
        require(payload(other) == payload(obj), "changed weight alias " + name)
    return 1


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--jobs", type=int, default=4, choices=range(1, 13))
    ap.add_argument("--cache", type=Path, help="Optional JSON cache for retries. Omit for a fresh check.")
    args = ap.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True, exist_ok=True)
    data = json.loads(subprocess.check_output(["node", "-e", SCRIPT], cwd=ROOT))
    builds = [p for group in data["PACK"].values() for p in group.values()]
    jobs = {}
    errors = checked = 0
    with futures.ThreadPoolExecutor(args.jobs) as pool:
        for repo, rev in data["REVISIONS"].items():
            group = [p for p in builds if p["repo"] == repo]
            require(group, "unused registry entry " + repo)
            jobs[pool.submit(check_repo, repo, rev, group, args.cache)] = repo
        for p in builds:
            if p["repo"] == "ollama":
                jobs[pool.submit(check_tag, p, data["ENG"]["ollama"], data["F"][p["f"]]["n"], args.cache)] = p["file"]
        for draft in data["PULSAR_DRAFT"].values():
            jobs[pool.submit(check_draft, draft, args.cache)] = draft[0]
        extras = [c for group in data["COMPANIONS"].values() for c in group]
        for item in extras:
            jobs[pool.submit(check_companion, item, args.cache)] = item[1]+"/"+item[3]
        for job in futures.as_completed(jobs):
            try:
                checked += job.result()
            except Exception as e:
                errors += 1
                print(f"{jobs[job]}: {e}", file=sys.stderr, flush=True)
    expected = len(builds)+len(data["PULSAR_DRAFT"])+len(extras)
    aliases = sum(len(p.get("aliases", [])) for p in builds)
    print(f"{checked}/{expected} entries, {aliases} aliases in scope, {errors} failed registry checks")
    return int(errors > 0 or checked != expected)


if __name__ == "__main__":
    sys.exit(main())
