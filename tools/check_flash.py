"""Check Strata's pinned Flash-Next parts against the simulator and the Hub."""

import hashlib
from pathlib import Path
import re
from urllib.parse import quote


def require(condition, message):
    if not condition:
        raise ValueError(message)


def section(source, start, end="\n}"):
    left = source.index(start) + len(start)
    return source[left:source.index(end, left)]


def check_flash(data, cache, get, registry_files, files_of):
    eng = data["ENG"]["strata"]
    root = f"https://raw.githubusercontent.com/{eng['repo']}/{eng['ref']}/terminal/"
    setup = get(root + "setup.py", cache, as_text=True).decode()
    mac = get(root + "strata_control/mac_fit.py", cache, as_text=True).decode()
    # Read the data literals only. Never import or execute the remote installer.
    model_menu = section(setup, "\nMODELS = {")
    mac_models = set(re.findall(r'^\s*"([^"]+)": \{"shard1_gb"', section(mac, "\nMAC_MODELS = {"), re.M))
    require("METAL_Q5_0_DOWN = True" in mac, "Metal Q5_0 support needs review")
    variants = {
        "ISTA_FILES", "UNSLOTH_SHARDS", "UNSLOTH_BIG_SHARDS", "UNSLOTH_IQ4_XS_SHARDS",
        "UNSLOTH_V31_SHARDS", "UNSLOTH_Q4_V31_SHARDS", "GYRO_FILES"
    }
    pinned = {}
    for group in variants:
        lines = section(setup, "\n" + group + " = {")
        parts = re.findall(r'"([^"]+\.gguf)":\s*\((\d+), "([0-9a-f]{64})"\)', lines)
        require(parts, "Check Strata " + group)
        for name, size, digest in parts:
            if "mmproj" not in name:
                pinned[name, digest] = int(size)

    def components(source):
        return {name: (int(size), digest) for name, size, digest in
                re.findall(r'"([^"]+)": \("\w+", (\d+), "([a-f0-9]{64})"\)', source)}

    common = components(section(setup, "\n_NVFP4_TOKENIZER = {", "\nNVFP4_REPOS = {"))
    manifests = {
        "NVFP4": {**common, **components(section(setup, "NVFP4_GPTQ_REPO: {", "**_NVFP4_SHARED"))},
        "NVFP4-NVIDIA": {**common, **components(section(setup, "NVFP4_NVIDIA_REPO: {", "**_NVFP4_SHARED"))},
        "NVFP4-QAD": components(section(setup, "NVFP4_REPOS[NVFP4_FP4LOCAL_REPO] = {"))
    }

    listed = {}
    seen = set()
    found_nv = set()
    for key in data["flash"]["rtx5090"]:
        pack = data["PACK"]["flash"][key]
        family, model = pack["strata"]
        menu_name = "UNSLOTH_V31_IQ4_XS" if model == "UD-IQ4_XS-v31" else f'"{model}"'
        require(menu_name + ": {" in model_menu, key + " missing from installer")
        if model == "UD-IQ4_XS-v31":
            require('UNSLOTH_V31_IQ4_XS = "UD-IQ4_XS-v31"' in setup, key + " changed installer name")
        # The Mac repacker selects the installed UD-Q4_K_XL. The alternate
        # layout requires the local shard import path on the other backends.
        for h in ("halo", "m4max"):
            expected = model in mac_models and key != "q4xl" if h == "m4max" else family != "nvfp4"
            require((key in data["flash"][h]) == expected, key + " on " + h)
        repo = pack["repo"]
        revision = data["REVISIONS"][repo]
        if repo not in listed:
            listed[repo] = {x["rfilename"]: x for x in registry_files(repo, revision, cache)}
        listing = listed[repo]
        files = files_of(pack, listing)
        if family == "nvfp4":
            found_nv.add(model)
            expected_files = manifests[model]
            require(revision in setup and repo in setup and set(files) == set(expected_files), key + " components")
        for file in files:
            info = listing[file]
            digest = info.get("lfs", {}).get("sha256")
            if family != "nvfp4":
                part = (Path(file).name, digest)
                require(part in pinned and pinned[part] == info["size"], "Unrecognized shard " + file)
                seen.add(part)
            else:
                # The ordinary Git files are small text assets, not LFS weights.
                if not digest:
                    require(info["size"] < 10_000_000 and file.endswith((".txt", ".json", ".jinja")), file)
                    url = f"https://huggingface.co/{repo}/raw/{revision}/{quote(file)}"
                    digest = hashlib.sha256(get(url, cache, as_text=True)).hexdigest()
                require((info["size"], digest) == expected_files[file], key + " " + file)
    require(seen == set(pinned), f"Missing {len(set(pinned) - seen)} GGUF shards")
    require(found_nv == set(manifests), "NVFP4 packs missing")
    print(f"Strata Flash-Next · {len(seen)} GGUF parts and {sum(map(len, manifests.values()))} "
          "NVFP4 files matched the installer by size and SHA-256")
    return 0
