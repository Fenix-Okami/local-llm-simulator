#!/usr/bin/env python3
"""Recheck published numerical values in GitHub issues and the Strata archive.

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
ARCHIVE = re.compile(r"https://github\.com/(Niko1221/Strata)/blob/(v[\d.]+)/(docs/bench-results/[\w./-]+)")
FIELDS = ("Generation tok/s", "Range low", "Range high", "Prefill tok/s", "Prose tok/s")


def fetch(url):
    issue = ISSUE.fullmatch(url)
    if issue:
        repo, number, comment = issue.groups()
        path = "comments/" + comment if comment else number
        args = ["repos/" + repo + "/issues/" + path, "--jq", ".body"]
    else:
        repo, revision, path = ARCHIVE.fullmatch(url).groups()
        args = [f"repos/{repo}/contents/{path}?ref={revision}", "-H", "Accept: application/vnd.github.raw+json"]
    return subprocess.run(["gh", "api", *args], text=True, capture_output=True, check=True, timeout=45).stdout


def check(item):
    url, rows = item
    try:
        body = fetch(url)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as err:
        return 0, [f"{url} could not be checked. {err.stderr or err}"]
    # Preserve decimal points. Unwrap grouping marks in values such as 3,241.7.
    body = re.sub(r"(?<=\d)[,\u202f](?=\d{3}(?!\d))", "", body)
    values = {Decimal(x) for x in re.findall(r"\d+(?:\.\d+)?", body)}
    errors = []
    count = 0
    for n, row in rows:
        for field in FIELDS:
            raw = row[field]
            if not raw:
                continue
            count += 1
            if Decimal(raw) not in values:
                errors.append(f"Row {n} · {field} {raw} missing from {url}")
    return count, errors


def main():
    reports = defaultdict(list)
    with (ROOT / "audit/reports.csv").open(encoding="utf-8", newline="") as f:
        for n, row in enumerate(csv.DictReader(f), 2):
            url = row["Source URL"]
            if ISSUE.fullmatch(url) or ARCHIVE.fullmatch(url):
                reports[url].append((n, row))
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
