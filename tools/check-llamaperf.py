#!/usr/bin/env python3
"""Verify reported numbers against saved public llamaperf individual report pages.

Save /report/<uuid> as <uuid>.html or <uuid>. Do not use the GPU overview or
the site's cross-device estimates. This also checks rows kept only as notes.
The reviewer must still check protocol, offload, model variant and provenance.
"""
import argparse
from collections import Counter
import csv
from decimal import Decimal
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "https://llamaperf.com/report/"
MODELS = {
    "Qwen3.6 35B (3B active)": "Qwen3.6 35B-A3B",
    "Qwen3.8 125B (6B active) Flash-Next": "Qwen3.8 Flash-Next",
    "Qwen4 35B (3B active)": "Qwen4 35B-A3B",
    "Gemma 4 26B (4B active)": "Gemma 4 26B",
    "gpt-oss 117B (5.1B active)": "gpt-oss 120B",
    "gpt-oss 21B (3.6B active)": "gpt-oss 20B",
    "Inkling 2 Mini 26B (3.4B active)": "Inkling 2 Mini",
    "Mistral 5 Nano 95.2B (6.7B active)": "Mistral 5 Nano",
    "DeepSeek V4.1 Flash 552B (16B active)": "DeepSeek V4.1 Flash",
    "GLM-5.3 320B (18B active) Flash": "GLM-5.3 Flash",
}
ENGINES = {"MLX": "MLX-LM", "ds4": "DwarfStar"}


class Page(HTMLParser):
    """Keep the title, hardware line, fields and summary, excluding related runs."""

    def __init__(self, data):
        super().__init__()
        self.details = {}
        self.summary = []
        self.origin = self.key = self.field = self.model = self.system = ""
        self.in_summary = False
        self.feed(data)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag in ("h1", "h2", "dt", "dd", "p"):
            self.field, self.parts = tag, []
            if tag == "h2":
                self.in_summary = False
        if tag == "a":
            self.link = dict(attrs).get("href", "")

    def handle_data(self, data):
        if self.field:
            self.parts.append(data)
        if self.in_summary:
            self.summary.append(data)
        if data.strip().startswith("View source") and getattr(self, "link", ""):
            self.origin = self.link

    def handle_endtag(self, tag):
        if self.field != tag:
            return
        self.field = ""
        text = " ".join("".join(self.parts).split())
        if tag == "h1":
            self.model = MODELS.get(text, text)
        elif tag == "p" and self.model and not self.system and text.startswith("on "):
            self.system = text[3:]
        elif tag == "h2":
            self.in_summary = text == "Summary"
        elif tag == "dt":
            self.key = text
        elif tag == "dd":
            self.details[self.key] = text

    def verify(self, r):
        assert self.model == r["Model"], self.model
        gpu, engine, *_ = self.system.split(" · ")
        gpu = re.sub(r"^(?:AMD|NVIDIA) | Blackwell| \d+GB$", "", gpu).replace(" Pro ", " PRO ")
        assert gpu == r["Device"].removeprefix("Mac "), gpu
        assert ENGINES.get(engine, engine) == r["Engine"], engine
        quant = self.details.get("Quant", "")
        label = r["Quant as reported"]
        assert label and (quant == label or quant.startswith(label + " (")), (quant, label)
        assert self.origin == r["Original report URL"], self.origin
        report = self.details["Throughput"].split("(prefill)")[0] + " " + " ".join(self.summary)
        report = re.sub(r"(?<=\d)[,\u202f](?=\d{3}(?!\d))", "", report)
        values = {Decimal(x) for x in re.findall(r"\d+(?:\.\d+)?", report)}
        count = 0
        for col in ("Generation tok/s", "Prefill tok/s", "Range low", "Range high", "Prose tok/s"):
            if r[col]:
                assert Decimal(r[col]) in values, f"{col} {r[col]}"
                count += 1
        return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path, help="Directory of saved HTML reports")
    args = parser.parse_args()
    pages = {}
    counts = Counter()
    with (ROOT / "audit/reports.csv").open(encoding="utf-8", newline="") as data:
        for n, row in enumerate(csv.DictReader(data), 2):
            url = row["Source URL"]
            if not url.startswith(PREFIX):
                continue
            key = url[len(PREFIX):]
            assert re.fullmatch(r"[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}", key), key
            if key not in pages:
                path = args.source / key
                if not path.exists():
                    path = path.with_suffix(".html")
                pages[key] = Page(path.read_text(encoding="utf-8"))
            counts["observations"] += 1
            try:
                counts["values"] += pages[key].verify(row)
            except (AssertionError, ValueError, KeyError) as exc:
                print(f"Row {n} · {key} · {exc}")
                counts["errors"] += 1
    if not pages:
        raise SystemExit("No llamaperf reports found")
    print(f"{len(pages)} reports, {counts['observations']} observations, {counts['values']} values, {counts['errors']} problems")
    return int(counts["errors"] != 0)


if __name__ == "__main__":
    raise SystemExit(main())
