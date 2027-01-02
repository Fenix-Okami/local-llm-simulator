#!/usr/bin/env python3
"""Read saved public oMLX benchmark tables or individual reports.

This importer never contacts the benchmark server. Save the English HTML
with the model filter, 4096 context and SpecPrefill hidden. Keep the original
URLs to allow a result to be reviewed after it leaves the recent results page.
"""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "omlx-runs.js"
CHIPS = {"M4 Pro": "m4pro", "M5 Pro": "m5pro", "M4 Max": "m4max",
         "M5 Max": "m5max", "M3 Ultra": "m3u", "M5 Ultra": "m5u"}
URL = "https://omlx.ai/benchmarks/performance/"
SCRIPT = """
const fs=require('node:fs'),vm=require('node:vm');
const source=['data','catalog','support','basalt-runs','infer-runs','evidence','release-runs']
  .map(s=>fs.readFileSync(s+'.js','utf8')).join('\\n');
vm.compileFunction(source+`
  const files=PICK.flatMap(m=>Object.values(PACK[m]).filter(p=>p.engines.includes('omlx'))
    .map(p=>[p.repo.split('/').pop().toLowerCase(),[m,p.f]]));
  const old=EVIDENCE.filter(r=>r.study==='omlxbench')
    .map(r=>[r.h,r.m,r.f,r.ram,r.ctx,r.pp,r.tps]);
  console.log(JSON.stringify({files,old}));
`,['console'])(console)
"""


class Page(HTMLParser):
    """Only parse the public single-stream table and explicitly labelled fields."""

    def __init__(self, data):
        super().__init__()
        self.rows, self.values = [], {}
        self.performance, self.number, self.date = {}, "", ""
        self.key = self.source = self.title = self.tag = self.value = ""
        self.row = self.cell = None
        self.feed(data)
        self.close()

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "tr":
            self.row = []
        elif tag == "td" and self.row is not None:
            self.cell = ["", "", ""]
        elif tag == "a" and self.cell is not None:
            self.cell[1] = attr.get("href", "")
        elif tag == "span" and self.cell is not None:
            self.cell[2] = attr.get("data-tip", "")
        if attr.get("id") == "share-input":
            self.source = attr.get("value", "")
        if self.title and not self.source and re.match(r"\d{4}-\d\d-\d\d ", attr.get("data-tip", "")):
            self.date = attr["data-tip"][:10]
        if tag == "h1" or attr.get("class") in ("detail-label", "detail-value", "perf-number", "perf-label"):
            self.tag = tag if tag == "h1" else attr["class"]
            self.value = ""

    def handle_data(self, data):
        if self.cell is not None:
            self.cell[0] += data
        if self.tag:
            self.value += data

    def handle_endtag(self, tag):
        if tag == "td" and self.cell is not None:
            self.cell[0] = self.cell[0].strip()
            self.row.append(self.cell)
            self.cell = None
        if tag == "tr" and self.row:
            self.rows.append(self.row)
            self.row = None
        if tag == "div" and self.tag in ("perf-number", "perf-label"):
            if self.tag == "perf-number":
                self.number = self.value.strip()
            elif self.number:
                self.performance[self.value.strip()] = self.number
                self.number = ""
            self.tag = ""
        if tag in ("span", "h1") and self.tag:
            if self.tag == "h1":
                self.title = self.value.strip()
            elif self.tag == "detail-label":
                self.key = self.value.strip()
            elif self.key:
                self.values[self.key] = self.value.strip()
            self.tag = ""

    def settings(self):
        flags = [self.values.get("benchmark_context", "")]
        for name, label in (("dflash_enabled", "DFlash"), ("mtp_enabled", "Lightning MTP"),
                            ("vlm_mtp_enabled", "VLM MTP"), ("turboquant_kv_enabled", "TurboQuant KV"),
                            ("a8_prefill_enabled", "INT8 Activation Prefill"),
                            ("ssd_offload", "SSD offload"), ("specprefill_enabled", "SpecPrefill"),
                            ("moe_expert_offload_enabled", "Expert offload")):
            if self.values.get(name) == "true":
                fraction = self.values.get("moe_expert_offload_resident_fraction", "")
                if label == "Expert offload" and re.fullmatch(r"[01](?:\.\d+)?", fraction):
                    assert 0 <= float(fraction) <= 1
                    label += f" ({float(fraction):.0%} resident setting)"
                flags.append(label)
        return ", ".join(filter(None, flags))

    def samples(self):
        # A standalone test can have a Performance card without a table
        # of sibling context runs. Use the exact context, never a rounded
        # value such as "195k", and never the concurrent throughput panel.
        stats, v = self.performance, self.values
        if (self.source.startswith(URL) and "PP tok/s" in stats and "TG tok/s" in stats
                and all(k in v for k in ("Chip", "Memory", "Context", "oMLX"))):
            context = v["Context"].replace(",", "")
            if context.isdigit() and int(context) in {1024 * 2**i for i in range(9)}:
                yield (self.source, v["Chip"], v["Memory"], self.title, stats["PP tok/s"],
                       stats["TG tok/s"], self.settings(), v["oMLX"], self.date, int(context))
        for row in self.rows:
            cells = [cell[0] for cell in row]
            if len(cells) == 10 and cells[5].lower() == "4k":
                _, chip, ram, model, _, _, pp, tg, _, _ = cells
                yield (row[3][1], chip, ram, model, pp, tg, row[8][2], "", row[9][2][:10], 4096)
            elif len(cells) == 5 and self.source.startswith(URL):
                # Only the context table contains individual requests. Skip
                # rounded depths (such as "195k") and batch throughput.
                if not re.fullmatch(r"(1|2|4|8|16|32|64|128|256)k", cells[0].lower()):
                    continue
                ctx = int(cells[0][:-1]) * 1024
                v = self.values
                if not all(k in v for k in ("Chip", "Memory", "oMLX")):
                    continue
                _, pp, tg, _, key = cells
                link = self.source if key == "current" else row[4][1]
                yield (link, v["Chip"], v["Memory"], self.title, pp, tg,
                       self.settings(), v["oMLX"], "", ctx)


def collect(paths):
    registry = json.loads(subprocess.check_output(["node", "-e", SCRIPT], cwd=ROOT))
    files = dict(registry["files"])
    assert len(files) == len(registry["files"]), "Ambiguous repository name"
    old = {tuple(row) for row in registry["old"]}
    out, skipped, rejected = {}, Counter(), set()
    for folder in paths:
        for file in sorted(folder.iterdir()):
            if not file.is_file() or file.suffix not in ("", ".html", ".htm"):
                continue
            data = file.read_text(encoding="utf-8")
            if "omlx" not in data.lower():
                continue
            for link, chip, ram, model, pp, tg, note, ver, date, ctx in Page(data).samples():
                card = re.fullmatch(r"(M\d+ (?:Pro|Max|Ultra)) \((\d+)c\)", chip)
                if not card or card[1] not in CHIPS:
                    skipped["different chip"] += 1
                    continue
                device, cores = CHIPS[card[1]], int(card[2])
                name = model.lower().removeprefix("mlx-community--")
                if "specprefill" in note.lower():
                    # An abbreviated search result must never reintroduce
                    # a run excluded when checking its complete recipe.
                    rejected.add(link.rsplit("/", 1)[-1])
                if name not in files or "specprefill" in note.lower():
                    skipped["different build or protocol"] += 1
                    continue
                m, f = files[name]
                assert re.fullmatch(r"(?:https://omlx\.ai)?/benchmarks/performance/[a-z0-9]{8}", link), link
                key = link.rsplit("/", 1)[-1]
                assert re.fullmatch(r"\d+ GB", ram) and re.fullmatch(r"[\d,.]+", tg), (link, ram, tg)
                capacity = int(ram.split()[0])
                prefill, decode = (float(x.replace(",", "")) for x in (pp, tg))
                assert prefill > 0 and decode > 0
                if (device, m, f, capacity, ctx, prefill, decode) in old:
                    skipped["existing session"] += 1
                    continue
                note = note.removeprefix("Context: ")
                assert re.fullmatch(r"[\w .(),+/%-]*", note), note
                if date:
                    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", date)
                if ver:
                    assert re.fullmatch(r"[\w.+-]+", ver)
                values = [key, device, cores, capacity, m, f, prefill, decode, note, ver, date, model, ctx]
                if key in out:
                    prior = out[key]
                    assert prior[:8] == values[:8] and prior[12] == ctx, key
                    if prior[9]:
                        values[8:10] = prior[8:10]
                    if prior[10]:
                        values[10] = prior[10]
                out[key] = values
    for key in rejected:
        out.pop(key, None)
    print("Checked", len(out), "distinct additional timings.", dict(skipped))
    return [out[key] for key in sorted(out)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, action="append", required=True,
                        help="Folder containing saved HTML tables or detail pages, repeatable")
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    rows = collect(args.source)
    if not rows:
        raise SystemExit("No matching results")
    text = ("// Public oMLX benchmark sample. See tools/import-omlx.py and AUDIT.md.\n"
            "// ID, chip, cores, RAM, model, pack, PP, TG, protocol, version, date, model as reported, input tokens.\n"
            "const OMLX_RUNS = [\n")
    text += ",\n".join("  " + json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in rows)
    text += "\n];\naddOMLX(OMLX_RUNS);\n"
    if args.write:
        DEST.write_text(text, encoding="utf-8")
    elif DEST.read_text(encoding="utf-8") != text:
        raise SystemExit("Source set differs from omlx-runs.js. Review before using --write.")


if __name__ == "__main__":
    main()
