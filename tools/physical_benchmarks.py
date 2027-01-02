"""Shared data reader and deterministic output for the physical GPU studies."""
from concurrent.futures import ThreadPoolExecutor
import csv
import io
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
REPO = 'NandoTheessen/local-ai-benchmarks'
PIN = '6d09f775d4b89ef49cb0aa6caafb53ab4c392739'
BASE = f'https://github.com/{REPO}/blob/{PIN}/benchmarks/'


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def get_file(job):
    cache, name = job
    url = f'https://raw.githubusercontent.com/{REPO}/{PIN}/benchmarks/{name}'
    target = cache / name if cache else None
    if target and target.is_file():
        return name, target.read_text(encoding='utf-8')
    value = subprocess.check_output(['curl', '-fsSL', '--retry', '2', '--max-time', '45', url]).decode('utf-8')
    if target:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(value, encoding='utf-8')
    return name, value


def fetch(cache, paths):
    with ThreadPoolExecutor(max_workers=4) as pool:
        return dict(pool.map(get_file, [(cache, p) for p in paths]))


def csv_text(rows):
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=list(dict.fromkeys(k for r in rows for k in r)), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    return buffer.getvalue()


def emit(write, start, end, filename, variable, trials, quality, sources, evidence):
    def pack(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))

    target = ROOT/'evidence.js'
    current = target.read_text(encoding='utf-8')
    section = [start, 'const '+variable+' = '+pack(quality)+';']
    for key, row in evidence.items():
        section += ['SRC.'+key+'='+pack(sources[key])+';', 'EVIDENCE.push('+pack(row)+');']
    section.append(end)
    if start not in current:
        require(write, 'missing '+filename)
        current = current.rstrip()+'\n\n'+start+'\n'+end+'\n'
    require(current.count(start) == current.count(end) == 1, target)
    expected = current.split(start)[0]+'\n'.join(section)+current.split(end)[1]
    files = {target: expected, ROOT/'audit'/(filename+'.csv'): csv_text(trials),
             ROOT/'audit'/(filename+'-quality.csv'): csv_text(quality)}
    for path, text in files.items():
        if write:
            path.write_bytes(text.encode())
        require(path.read_bytes() == text.encode(), f'Review {path} before using --write')
