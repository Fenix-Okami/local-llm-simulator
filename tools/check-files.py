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
from check_flash import check_flash
from check_abyss import check_abyss
from check_mistral import check_mistral

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = """
const vm = require('node:vm'), fs = require('node:fs');
const files = ['data', 'catalog', 'support'];
const source = files.map(s => fs.readFileSync(s+'.js','utf8')).join('\\n');
vm.runInNewContext(source+'\\nconst packs=m=>Object.fromEntries(["rtx5090","halo","m4max"].map(h=>[h,formatsOf("strata",m,h)]));console.log(JSON.stringify({PACK, F, REVISIONS, PULSAR_DRAFT, COMPANIONS, ENG, STRATA_MODELS, strata:packs("qwen4"),flash:packs("flash")}))',{console});
"""
HUB = "https://huggingface.co/api/models/"
OLLAMA = "https://registry.ollama.ai/v2/library/"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def get(url, cache, *, as_text=False):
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
    if not as_text:
        json.loads(data)
    if path:
        path.write_bytes(data)
    return data


def metadata(repo, revision, cache):
    return {x["rfilename"]: x["size"] for x in registry_files(repo, revision, cache)}


def registry_files(repo, revision, cache):
    url = HUB + repo.split("@")[0] + "/revision/" + quote(revision, safe="") + "?blobs=true"
    data = json.loads(get(url, cache))
    require(data["sha"] == revision, "registry returned a different revision")
    return data["siblings"]


def check_strata_families(data, cache):
    """Match names, file digests and drafter sizes without running installer code."""
    engine = data["ENG"]["strata"]
    root = f"https://raw.githubusercontent.com/{engine['repo']}/{engine['ref']}/terminal/"
    settings = get(root+"strata_cli/launch/settings.py", cache, as_text=True).decode()
    flags = get(root+"strata_cli/launch/cmd.py", cache, as_text=True).decode()
    require('draft=(True if s.mtp == "on" else False if s.mtp == "off"' in settings and
            all('add_argument("--'+flag+'"' in flags for flag in ('mtp', 'context', 'kv', 'parallel', 'model')),
            "Review Strata CLI")
    manifests = {}

    def verify(repo, rev, file, size, source=None):
        if (repo, rev) not in manifests:
            manifests[repo, rev] = {item['rfilename']: item for item in registry_files(repo, rev, cache)}
        row = manifests[repo, rev][file]
        digest = row['lfs']['sha256']
        require(row['size'] == size, file)
        if source:
            match = re.search(r'"'+re.escape(file)+r'":\s*\(([\d_]+),\s*"([0-9a-f]+)"', source)
            require(match and int(match[1]) == size and match[2] == digest, 'Check installer hash for '+file)
        return digest

    for model, family in [('muse30', 'glimmer'), ('nano', 'nemochonk')]:
        source = get(root+'strata_control/'+family+'_family.py', cache, as_text=True).decode()
        for f, name in data['STRATA_MODELS'][model].items():
            p = data['PACK'][model][f]
            require('strata' in p['engines'] and f'"{name}": "{p["file"]}"' in source, (model, name))
            verify(p['repo'], data['REVISIONS'][p['repo']], p['file'], p['bytes'], source)
        c = data['COMPANIONS']['strata/'+model][0]
        require(c[2] in source, c[1]+' revision')
        pinned = verify(*c[1:], source)
        if model == 'muse30':
            other = data['COMPANIONS']['llama/muse30'][7]
            require(other[1] == c[1] and other[3] == c[3] and c[4] < other[4] and
                    verify(*other[1:]) == '0293c28e24edb27727b0609e0bcf26a19dc1b9b3d19bdf5f34274e08a0be1745'
                    and pinned != verify(*other[1:]), 'Recheck the two ISTA-DASLab Q4_K drafts')
    print('Strata · 11 Nano and Muse launcher choices, 2 pinned drafts and updated llama.cpp Q4_K checked')
    return 0  # Already counted by the general registry and companion jobs.


def check_strata(data, cache):
    # Restrict the engine's manifest to the base checkpoint. Fine-tunes
    # share some format names and would otherwise inflate coverage.
    engine = data["ENG"]["strata"]
    url = f"https://raw.githubusercontent.com/{engine['repo']}/{engine['ref']}/terminal/data/qwen4-builds.json"
    manifest = json.loads(get(url, cache))
    repos = {"unsloth/Qwen4-35B-A3B-GGUF", "ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF"}
    rows = {(r["repo"], r["shard1_name"]): r for r in manifest["builds"] if r["repo"] in repos}
    require(rows and manifest["family"] == "qwen4-35b-a3b", "Strata manifest scope")
    hashes = {repo: {f["rfilename"]: f.get("lfs", {}).get("sha256") for f in
                     registry_files(repo, data["REVISIONS"][repo], cache)} for repo in repos}
    backends = {"rtx5090": "cuda", "halo": "hip", "m4max": "metal"}
    seen = set()
    variants = 0
    for key, p in data["PACK"]["qwen4"].items():
        if "strata" not in p["engines"] or not p["file"].endswith(".gguf"):
            continue
        identity = (p["repo"], Path(p["file"]).name)
        require(identity in rows, "Strata does not list " + key)
        r = rows[identity]
        require(p["bytes"] - p["table"] == r["shard1_bytes"], key + " Strata first shard")
        require(hashes[p["repo"]][p["file"]] == r["shard1_sha256"], key + " Strata file digest")
        if p.get("extra", "").endswith("-BF16.gguf"):
            # Optional table in terminal/strata_control/qwen4_family.py GGUF_PLE_EXTRA.
            require(p["table"] == 40960917696 and hashes[p["repo"]][p["extra"]] ==
                    "7acac59cc1bc60d702b85cb99bee81f9912a011b91e6051f836af5d45f70ad49",
                    key + " Strata BF16 table")
            variants += 1
        else:
            require(p["table"] == r["ple_bytes"], key + " default lookup table")
            seen.add(identity)
        for h, backend in backends.items():
            require((key in data["strata"][h]) == (backend in r["backends"]), key + " " + backend)
    require(seen == set(rows), "Missing Strata builds " + str(set(rows) - seen))
    print(f"Strata Qwen4 · {len(rows)} primary files and {variants} BF16 table variants across {len(backends)} backends")
    return 0


def files_of(pack, listing):
    if pack.get("members"):
        return pack["members"]
    first = pack["file"]
    count = pack.get("count", 1)
    if first:
        if count > 1 and first.endswith("-01.basalt"):
            return [first.removesuffix("01.basalt")+f"{i:02}.basalt" for i in range(1, count+1)]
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
        if pack.get("extra") and not pack.get("extraRepo"):
            extra = pack["extra"]
            require(extra not in files and listing[extra] == pack["table"], label + " table")
            files.append(extra)
        # The second repository is checked independently against its own revision.
        actual = sum(listing[item] for item in files) + (pack['table'] if pack.get('extraRepo') else 0)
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
    ap.add_argument("--write-abyss", action="store_true", help="Refresh the Abyss installer ledger after review.")
    args = ap.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True, exist_ok=True)
    data = json.loads(subprocess.check_output(["node", "-e", SCRIPT], cwd=ROOT))
    builds = [p for group in data["PACK"].values() for p in group.values()]
    jobs = {}
    errors = checked = 0
    with futures.ThreadPoolExecutor(args.jobs) as pool:
        jobs[pool.submit(check_strata, data, args.cache)] = "Strata Qwen4 release"
        jobs[pool.submit(check_strata_families, data, args.cache)] = "Strata Nano and Muse releases"
        jobs[pool.submit(check_abyss, data, args.cache, get, registry_files, files_of, args.write_abyss)] = "Abyss release"
        jobs[pool.submit(check_mistral, data, args.cache, get, registry_files, files_of)] = "Mistral Flash"
        jobs[pool.submit(check_flash, data, args.cache, get, registry_files, files_of)] = "Strata Flash-Next release"
        for repo, rev in data["REVISIONS"].items():
            group = [p for p in builds if p["repo"] == repo]
            group += [dict(p["aux"], file="", m=p["m"], f=p["f"]+"/aux")
                      for p in builds if p.get("aux", {}).get("repo") == repo]
            group += [dict(file=p["extra"], bytes=p["table"], m=p["m"], f=p["f"]+"/table")
                      for p in builds if p.get("extraRepo") == repo]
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
    expected = len(builds)+sum(("aux" in p)+("extraRepo" in p) for p in builds)+len(data["PULSAR_DRAFT"])+len(extras)
    aliases = sum(len(p.get("aliases", [])) for p in builds)
    print(f"{checked}/{expected} entries, {aliases} aliases in scope, {errors} failed registry checks")
    return int(errors > 0 or checked != expected)


if __name__ == "__main__":
    sys.exit(main())
