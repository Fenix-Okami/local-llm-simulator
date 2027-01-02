#!/usr/bin/env python3
"""Check the reviewed revisions and documentation against the public GitHub repositories."""

from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
import sys
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = """
const fs = require('node:fs');
const source = ['data','catalog','support'].map(s => fs.readFileSync(s+'.js','utf8')).join('\\n');
require('node:vm').runInNewContext(source+'\\nconsole.log(JSON.stringify({...ENG,coliR40:COLIBRI_R40}))',{console});
"""


def github(path):
    out = subprocess.run(["gh", "api", path], check=True, capture_output=True, text=True)
    return json.loads(out.stdout)


def check(engine):
    name = engine["n"]
    try:
        base = "repos/"+engine["repo"]+"/"
        ref = engine["ref"]
        moving = len(ref) == 40
        data = github(base+("commits/HEAD" if moving else "releases/latest"))
        latest = data["sha" if moving else "tag_name"]
        date = (data["commit"]["committer"]["date"] if moving else data["published_at"])[:10]
        if latest != ref or date != engine["date"]:
            return False, f"{name} — review {latest} ({date}), currently {ref} ({engine['date']})"
        if "commit" in engine:
            resolved = github(base+"commits/"+quote(ref, safe=""))["sha"]
            if resolved != engine["commit"]:
                return False, f"{name} — {ref} resolved to {resolved}. Check release-specific measurements."
        if engine.get("stable"):
            releases = github(base+"releases?per_page=30")
            stable = next(r["tag_name"] for r in releases if not r["draft"] and not r["prerelease"]
                          and all(part.isdecimal() for part in r["tag_name"].lstrip("v").split(".")))
            if engine["stable"] != stable:
                return False, f"{name} — review stable {stable}"
        tree = github(base+"git/trees/"+quote(ref, safe="")+"?recursive=1")
        paths = {entry["path"] for entry in tree["tree"]}
        missing = set(engine["docs"]) - paths
        if missing:
            return False, f"{name} — missing documentation {sorted(missing)}"
        return True, f"{name} {ref} ({date}), {len(engine['docs'])} paths"
    except subprocess.CalledProcessError as exc:
        return False, f"{name} — {exc.stderr.strip() or exc}"
    except Exception as exc:
        return False, f"{name} — {exc}"


def main():
    engines = json.loads(subprocess.check_output(["node", "-e", SCRIPT], cwd=ROOT))
    with ThreadPoolExecutor(3) as pool:
        results = list(pool.map(check, engines.values()))
    for ok, message in results:
        print("OK" if ok else "CHECK", message)
    return int(not all(ok for ok, _ in results))


if __name__ == "__main__":
    sys.exit(main())
