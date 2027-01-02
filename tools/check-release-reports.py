#!/usr/bin/env python3
"""Verify release-table rates, ranges, measurements and Qwen4 file identities.

Numbers must occur on the reviewed line of the published release. For
Strata's context sweeps check the entire tier, prompt and decode triplet
in the After column. Manual review is still needed for all new columns,
workloads and cross-row hardware labels.
"""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """
const fs=require('node:fs');
const files=['data','catalog','support','basalt-runs','infer-runs','evidence','release-runs'];
const js=files.map(f=>fs.readFileSync(f+'.js','utf8')).join('\\n');
require('node:vm').compileFunction(js+`
  const scores=Object.values(PACK.qwen4).flatMap(p=>[p,...(p.additional||[])].filter(
    x=>x.study==='strataQ4').map(x=>[p.file,x.kl,x.agree]));
  const rows=EVIDENCE.filter(r=>r.tableLine).map(r=>({...r,url:SRC[r.src][1],repo:ENG[r.e].repo}));
  console.log(JSON.stringify({rows,scores,revision:REVISIONS[PACK.qwen4.q4xl.repo]}));
`)();
"""
DEVICES = {
    'rtx3060': r'3060\b', 'rtx3090': r'3090\b', 'rtx4090': r'4090\b',
    'rtx5090': r'5090\b', 'rtx5080': r'5080\b', 'rtx5060': r'5060\s*Ti\b',
    'rtx5070': r'5070\s*Ti\b', 'pro6000': r'(?:PRO|RTX)\s*6000',
    'spark': 'Spark|GB10', 'halo': 'Strix Halo|8060S',
    'm3u': 'M3 Ultra', 'm5u': 'M5 Ultra', 'm5max': 'M5 Max', 'm4max': 'M4 Max',
    'm5pro': 'M5 Pro', 'm4pro': 'M4 Pro',
}


def require(check, label):
    if not check:
        raise ValueError(label)


def verify_group(item):
    (repo, tag), rows = item
    path = f"repos/{repo}/releases/tags/{tag}"
    release = json.loads(subprocess.check_output(["gh", "api", path]))
    lines = release["body"].splitlines()
    count = 0
    for r in rows:
        n = r["tableLine"]
        label = f"{repo} {tag} L{n}, {r['h']}/{r['m']}/{r.get('f')}"
        require(release["html_url"].lower() == r["url"].lower(), label + " release URL")
        line = lines[n-1].replace("*", "").replace("`", "")
        line = re.sub(r"(?<=\d),(?=\d{3}\b)", "", line)
        hardware = lines[r.get("machineLine", n)-1]
        require(re.search(DEVICES[r['h']], hardware, re.I), label + " hardware")
        values = [r.get("pp"), r.get("prose"), *r.get("range", [])]
        if not r.get("onlyRange"):
            values.append(r["tps"])
        present = {Decimal(z) for z in re.findall(r"\d+(?:\.\d+)?", line)}
        for val in values:
            if val is not None:
                require(Decimal(str(val)) in present, label + f" missing {val}")
                count += 1
        if tag == "v0.2.45" and r["e"] == "strata":
            row = [z.strip() for z in line.strip("|").split("|")]
            idx = row[-4].split(" / ").index(f"{r['ctx']//1024}K")
            cell = row[-2].split(" · ")[idx].replace("\\", "").split()
            require(float(cell[0]) == r["pp"] and float(cell[2]) == r["tps"], label + " tier columns")
    return count


def check_probes(data):
    url = "https://raw.githubusercontent.com/Niko1221/Strata/v0.2.49/terminal/strata_control/qwen4_family.py"
    src = subprocess.check_output(["curl", "-fsSL", "--retry", "3", url], text=True)
    hf = "https://huggingface.co/api/models/unsloth/Qwen4-35B-A3B-GGUF/revision/"
    hub = json.loads(subprocess.check_output(["curl", "-fsSL", "--retry", "3",
                                              hf + data["revision"] + "?blobs=true"]))
    require(hub["sha"] == data["revision"], "Qwen4 UD revision")
    files = {r["rfilename"]: r for r in hub["siblings"]}
    probes = re.findall(r'"(UD-[^"]+)": \{[^\n]*"top1": ([0-9.]+), "kl": ([0-9.]+).*?\n'
                        r'\s+"shard1": \("([^"]+)", ([0-9_]+), "([a-f0-9]+)"', src)
    expected = {name: (kl, agree) for name, kl, agree in data["scores"]}
    require(len(probes) == len(expected) == 8, "Review the Strata probe table")
    for folder, top, kl, shard, size, digest in probes:
        file = folder + '/' + shard
        require(expected[file] == (float(kl), round(100*float(top), 2)), file + " probe")
        require(files[file]["size"] == int(size) and files[file]["lfs"]["sha256"] == digest,
                file + " size or digest")
    return len(expected)


def main():
    data = json.loads(subprocess.check_output(["node", "-e", SCRIPT], cwd=ROOT))
    groups = defaultdict(list)
    for row in data["rows"]:
        groups[row["repo"], row["ver"]].append(row)
    with ThreadPoolExecutor(4) as pool:
        probes = pool.submit(check_probes, data)
        count = sum(pool.map(verify_group, groups.items()))
    print(f"{len(groups)} releases, {len(data['rows'])} timings or intervals, "
          f"{count} published values, {probes.result()} verified reference probes")


if __name__ == "__main__":
    main()
