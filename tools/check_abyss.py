"""Check Abyss's release presets against pinned Hub metadata. No installer execution."""

import ast
import csv
import hashlib
import io
from pathlib import Path

LEDGER = Path(__file__).resolve().parents[1] / "audit" / "abyss-files.csv"
# Keep the base checkpoints separate from revisions, fine-tunes and edited derivatives.
PRESETS = {
    "ds41": "v41-1214 v41-1214-gsq v41-1214-ista-gsq v41-1214-ud v41-1214-atomic v41-1214-maya",
    "qwen4": "qwen4-35b qwen4-35b-ggml qwen4-35b-gsq",
    "ink": "inkling2mini inkling2mini-gsq inkling2mini-ora",
    "qwen27": "qwen38-27b", "gem26": "gemma4",
    "muse30": "muse-glimmer muse-glimmer-meta muse-glimmer-gsq muse-glimmer-ora",
    "flash": "qwen38", "glm": "glm",
    "nano": "nemochonk-nano nemochonk-nano-ggml nemochonk-nano-lms nemochonk-nano-ud nemochonk-nano-q6 nemochonk-nano-q4",
    "mflash": "nemochonk-flash", "glm54": "glm54",
}


def require(ok, description):
    if not ok:
        raise ValueError(description)


def fields(node):
    return {key.value: value for key, value in zip(node.keys, node.values) if key}


def installer(source):
    """Read literal file tables, including per-quant overrides, without importing third-party Python."""
    require(hashlib.sha256(source).hexdigest() == "cd288d53160ee3ac373c0569924b8a43fa03946bec11c40d0d102cc5b3b77ee7",
            "review the new installer before updating its recipes")
    tables = {a.targets[0].id: a.value for a in ast.parse(source).body
              if isinstance(a, ast.Assign) and isinstance(a.targets[0], ast.Name)}
    models = fields(tables["MODELS"])
    value = ast.literal_eval
    require(value(tables["GLM54_CONTEXT"]) == 32768, "review the GLM-5.4 context limit")
    overrides = value(tables["FILE_REVISIONS"])
    experts = {"nano": value(tables["NEMOCHONK_EXPERTS_GB"]),
               "mflash": value(tables["NEMOCHONK_FLASH_EXPERTS_GB"])}
    for m, keys in PRESETS.items():
        for key in keys.split():
            obj = models[key]
            if isinstance(obj, ast.Call):
                name, repo, rev = map(value, obj.args[:3])
                require(name == key, key)
                table = {"muse_entry": "MUSE_VARIANT_FILES", "glm54_entry": "GLM54_FILES",
                         "nemochonk_entry": "NEMOCHONK_FLASH_FILES" if m == "mflash" else "NEMOCHONK_FILES"}
                quant_files = value(tables[table[obj.func.id]])[key]
            else:
                opts = fields(obj)
                if key in ("qwen38", "glm"):
                    for q, row in value(opts["variants"]).items():
                        prefix = (row["folder"] + "/" if row["folder"] else "") + row["prefix_file"]
                        yield (m, key, q), row["repo"], None, prefix, None
                    continue
                repo = value(opts["repo"])
                if key in ("inkling2mini", "qwen38-27b"):
                    choices = value(tables["DENSE27_QUANTS"] if m == "qwen27" else opts["quants"])
                    custom = value(opts["quant_repo"]) if "quant_repo" in opts else {}
                    for q in choices:
                        if q in custom:
                            row = custom[q]
                            yield (m, key, q), row["repo"], row["revision"], row["files"], None
                        else:
                            prefix = value(opts["prefix_tmpl"]).format(q=q)
                            if q == "BF16":
                                prefix = "BF16/" + prefix.rstrip(".") + "-"
                            yield (m, key, q), repo, None, prefix, None
                    continue
                rev = value(opts["revision"])
                if key in ("gemma4", "muse-glimmer"):
                    prefix, table = ("gemma-4-26B-A4B-it-", "GEMMA4_FILES") if key == "gemma4" else (
                        "Muse-Glimmer-1.5-30B-", "MUSE_FILES")
                    quant_files = {q: [(prefix + q + ".gguf", size, digest)]
                                   for q, (size, digest) in value(tables[table]).items()}
                else:
                    quant_files = value(opts["files_by_quant"])
            for quant, files in quant_files.items():
                revisions = {path: overrides.get((repo, path), rev) for path, _, _ in files}
                gb = value(tables["GLM54_EXPERTS_GB"]) if m == "glm54" else experts.get(m, {}).get(quant)
                yield (m, key, quant), repo, revisions, files, gb


def check_abyss(data, cache, get, registry_files, files_of, write=False):
    engine = data["ENG"]["abyss"]
    url = f"https://raw.githubusercontent.com/{engine['repo']}/{engine['commit']}/tools/abyss_setup.py"
    # Neither the 3090 overlay nor the original Inkling AD-Q4_K uses an
    # installer slot. The installer offers a modified checkpoint of equal size.
    source = get(url, cache, as_text=True)
    original = data["PACK"]["ink"]["atadq4k"]
    require(original.get("manual") == "abyss" and not original.get("abyss"), "AD-Q4_K must be manual")
    repo = original["repo"]
    revision = data["REVISIONS"][repo]
    files = {item["rfilename"]: item for item in registry_files(repo, revision, cache)}
    stock = files[original["file"]]
    alternate = "36e99f1f56ca33cb356f19d7e3822938f65af1cde978ad13170238928d4c955f"
    require(alternate.encode() in source and b"Inkling-2-Mini-Uncensored-AD-Q4_K.gguf" in source
            and original["file"].encode() not in source, "review the new Inkling installer")
    require(stock["size"] == 16525559776 and stock["lfs"]["sha256"] == original["stockHash"]
            and original["stockHash"] != alternate, "verify the original Inkling AD-Q4_K file")
    packages = [p for group in data["PACK"].values() for p in group.values()
                if "abyss" in p["engines"] and p["f"] not in ("abglm5", "atadq4k")]
    catalog = {(p["m"], *p["abyss"]): p for p in packages if p.get("abyss")}
    require(len(packages) == len(catalog) == 99, "one build per installer choice")
    out = io.StringIO()
    csvout = csv.writer(out, lineterminator="\n")
    csvout.writerow(["Model", "Build", "Preset", "Quant", "Repository", "File", "Installer revision",
                     "Installer bytes", "Installer SHA-256", "Linked revision", "Linked bytes", "Linked SHA-256",
                     "Match", "Source"])
    changed, listings = [], {}
    for key, repo, revisions, expected, gb in installer(source):
        p = catalog.pop(key)
        if key[0] in ("glm54", "nano", "mflash"):
            require(gb and p["expertGB"] == gb, "changed expert size for " + str(key))
        revision = data["REVISIONS"][p["repo"]]
        require(p["repo"].split("@")[0] == repo, str(key))
        if (repo, revision) not in listings:
            entries = registry_files(repo, revision, cache)
            listings[repo, revision] = {item["rfilename"]: item for item in entries}
        listing = listings[repo, revision]
        parts = files_of(p, listing) + ([p["extra"]] if p.get("extra") else [])
        if isinstance(expected, str):
            expected = [(name, None, None) for name in listing
                        if name.startswith(expected) and name.endswith(".gguf") and "imatrix" not in name]
        require(sorted(parts) == sorted(name for name, _, _ in expected), "wrong shard set for " + str(key))
        for name, size, digest in sorted(expected):
            pin = revisions.get(name) if isinstance(revisions, dict) else revisions
            current = listing[name]
            actual = current["lfs"]["sha256"]
            status = "Prefix match" if digest is None else "Exact SHA-256"
            if digest and (current["size"] != size or actual != digest):
                require(key[0] == "mflash" and "00001-of-" in name and current["size"] == size + 5248
                        and "rejects" in p.get("patch", ""), "unexpected replacement " + name)
                status = "Changed header. Original required"
                changed.append(key)
            csvout.writerow([p["m"], p["f"], *key[1:], repo, name, pin, size, digest, revision,
                             current["size"], actual, status, "https://huggingface.co/" + repo + "/blob/" + revision + "/" + name])
    require(not catalog and len(changed) == 2, "missing presets or unreviewed header changes")
    content = out.getvalue().encode()
    if write:
        LEDGER.write_bytes(content)
    require(content == LEDGER.read_bytes(), "verify the pinned files and refresh audit/abyss-files.csv")
    print(f"Abyss: {len(packages)} presets, {len(changed)} changed headers kept manual")
    return 0
