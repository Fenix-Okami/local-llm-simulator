#!/usr/bin/env python3
"""Recheck published values in GitHub issues, engine docs and benchmark logs.

This catches typos, stale links, and source edits. Reading the report is still
necessary to verify which rate describes which hardware, workload and build.
Only report text is downloaded. No source code from a report is executed.
"""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import csv
from decimal import Decimal
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
ISSUE = re.compile(r"https://github\.com/([\w.-]+/[\w.-]+)/issues/(\d+)(?:#issuecomment-(\d+))?")
ARCHIVE = re.compile(r"https://github\.com/(Niko1221/Strata|JustVugg/colibri)/blob/(v[\d.]+)/(docs/(?:bench-results/[\w./-]+|qwen(?:36|38)\.md))(?:#[\w-]+)?")
PINNED = re.compile(r"https://github\.com/([\w.-]+/[\w.-]+)/blob/([0-9a-f]{40})/([\w./-]+\.(?:md|csv|jsonl?|txt|log))")
RANGE = re.compile(r"L(\d+)(?:-L(\d+))?")
FIELDS = ("Generation tok/s", "Range low", "Range high", "Prefill tok/s", "Prose tok/s",
          "KV KiB per token", "Fixed state MiB", "Structured tok/s", "Prefill 16K tok/s", "Prefill 64K tok/s")


def fetch(url):
    issue = ISSUE.fullmatch(url)
    if issue:
        repo, number, comment = issue.groups()
        path = "comments/" + comment if comment else number
        args = ["repos/" + repo + "/issues/" + path, "--jq", ".body"]
    else:
        repo, revision, path = (ARCHIVE.fullmatch(url) or PINNED.fullmatch(url)).groups()
        args = [f"repos/{repo}/contents/{path}?ref={revision}", "-H", "Accept: application/vnd.github.raw+json"]
    return subprocess.run(["gh", "api", *args], text=True, capture_output=True, check=True, timeout=45).stdout


def check(item):
    url, rows = item
    try:
        body = fetch(url)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as err:
        return 0, [f"{url} could not be checked. {err.stderr or err}"]
    # Preserve decimal points. Unwrap grouping marks in values such as 3,241.7.
    if url.endswith(".csv"):
        body = body.replace(",", " ")
    else:
        body = re.sub(r"(?<=\d)[,\u202f](?=\d{3}(?!\d))", "", body)
    lines = body.splitlines()
    values = {}
    errors = []
    count = 0
    for n, row, bounds in rows:
        if bounds not in values:
            excerpt = "\n".join(lines[slice(*bounds)])
            values[bounds] = {Decimal(x) for x in re.findall(r"\d+(?:\.\d+)?", excerpt)}
        for field in FIELDS:
            raw = row[field]
            if not raw:
                continue
            count += 1
            if Decimal(raw) not in values[bounds]:
                errors.append(f"Row {n} · {field} {raw} missing from {row['Source URL']}")
    return count, errors


def main():
    reports = defaultdict(list)
    with (ROOT / "audit/reports.csv").open(encoding="utf-8", newline="") as f:
        for n, row in enumerate(csv.DictReader(f), 2):
            url = row["Source URL"]
            if row["Source key"].startswith(("benchLog", "coliGuide")):
                base, _, anchor = url.partition("#")
                span = RANGE.fullmatch(anchor)
                if not (PINNED.fullmatch(base) and span):
                    raise ValueError(f"Row {n} needs a pinned benchmark and line numbers")
                first, last = span.groups()
                reports[base].append((n, row, (int(first) - 1, int(last or first))))
            elif ISSUE.fullmatch(url) or ARCHIVE.fullmatch(url):
                reports[url].append((n, row, (None, None)))
    if not reports:
        raise ValueError("No GitHub field reports found")
    total = problems = 0
    with ThreadPoolExecutor(4) as pool:
        for count, errors in pool.map(check, sorted(reports.items())):
            total += count
            problems += len(errors)
            for message in errors:
                print(message)
    print(f"{len(reports)} links, {sum(map(len, reports.values()))} observations, {total} values, {problems} problems")
    return int(problems != 0)


if __name__ == "__main__":
    sys.exit(main())
