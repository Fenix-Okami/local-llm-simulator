#!/usr/bin/env python3
"""Test draft projections on contributors added after choosing the formula.

Rebuild the earlier desktop reference set with --source PATH pointing to a
checkout of BEFORE, or let the importer retrieve its pinned archive. Keep
the new benchmarks out of the simulator until predictions have been made.
"""
import argparse
import csv
import io
import json
from pathlib import Path
import runpy
from statistics import median
import subprocess

ROOT = Path(__file__).resolve().parents[1]
BEFORE = '5beaed87aca6330bf55f2500f52bad2a49e53fe9'
TARGET = ROOT / 'audit' / 'draft-transfer.csv'
SCRIPT = r"""
const fs=require('node:fs'), vm=require('node:vm');
const read=s=>fs.readFileSync(s+'.js','utf8');
const earlier=JSON.parse(fs.readFileSync(0,'utf8'));
const files=['data','catalog','support','infer-runs','evidence','omlx-runs','release-runs','simulator'];
const src=files.map(read).join('\n');
function project() {
  const predicted=[];
  for (const h of GEFORCE50) for (const m of PICK) for (const f of formatsOf('basalt',m,h)) {
    const a=allocation('gpu',h,m,f,'basalt',referenceRam('gpu',h),4096);
    const p=a.embeddedDraft?allocation('gpu',h,m,f,'basalt',a.ram,4096,a.embeddedDraft):a;
    const y=draftProjection({...p,simple:true},{});
    if (!y) continue;
    const orig=median(y.peers.map(x=>x.tps*HW[h].bw/HW[x.h].bw));
    if (y.peers.some(x=>x.h===h || x.place!==p.place)) throw Error('Target leakage');
    predicted.push({h,m,f,device:name(h),orig,pred:y.tps,reference:y.peers.flatMap(x=>x.rows.map(r=>r.id))});
  }
  return predicted;
}
const preds=vm.compileFunction(src+'\nreturn ('+project.toString()+')();',
  ['BASALT_COMMIT','BASALT_RUNS'])(earlier.revision,earlier.rows);
const current=vm.runInNewContext(read('basalt-runs')+'\n;({revision:BASALT_COMMIT,rows:BASALT_RUNS})');
process.stdout.write(JSON.stringify({preds,current}));
"""


def collect(directory):
    importer = runpy.run_path(str(ROOT / 'tools' / 'import-basalt.py'))
    before = list(importer['read'](directory, BEFORE))
    old = importer['extract'](before, historical=True)
    historical = {'revision': BEFORE, 'rows': old}
    body = subprocess.check_output(['node', '-e', SCRIPT], input=json.dumps(historical),
                                   cwd=ROOT, text=True)
    result = json.loads(body)
    ids = {key for _, key, _ in before}
    authors = {row['submitter'].lower() for _, _, row in before}
    candidates = {}
    for row in result['current']['rows']:
        if row[1] in ids or row[6].lower() in authors or row[17]:
            continue
        key = tuple(row[2:5])
        candidates.setdefault(key, {}).setdefault(row[6].lower(), []).append(row)
    table = [['Device', 'Build ID', 'Contributors', 'Observed chat tok/s', 'Bandwidth only tok/s',
              'Projection tok/s', 'Bandwidth error %', 'Projection error %', 'Previous run IDs',
              'New run IDs', 'Earlier revision', 'Later revision']]
    for p in result['preds']:
        by_author = candidates.get((p['h'], p['m'], p['f']))
        if not by_author:
            continue
        assert set(p['reference']).issubset(ids)
        observed = median(median(r[14] for r in rs) for rs in by_author.values())
        measures = [p['orig'], p['pred']]
        errors = [100*abs(y / observed - 1) for y in measures]
        table.append([p['device'], p['m']+'/'+p['f'], len(by_author), observed,
                      *(round(v, 5) for v in measures+errors), ' '.join(p['reference']),
                      ' '.join(r[1] for rs in by_author.values() for r in rs),
                      BEFORE, result['current']['revision']])
    return table


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--source', type=Path, help='Checkout of '+BEFORE)
    cli.add_argument('--write', action='store_true')
    args = cli.parse_args()
    table = collect(args.source)
    cases = table[1:]
    assert cases
    print(f'{len(cases)} new device/build medians, {sum(len(r[9].split()) for r in cases)} runs')
    for i in [6, 7]:
        errs = sorted(r[i] for r in cases)
        print(f'{table[0][i]} · median {median(errs):.1f}, mean {sum(errs)/len(errs):.1f}, max {max(errs):.1f}')
    buf = io.StringIO()
    csv.writer(buf, lineterminator='\n').writerows(table)
    if args.write:
        TARGET.write_text(buf.getvalue(), encoding='utf-8')
    elif TARGET.read_text(encoding='utf-8') != buf.getvalue():
        raise SystemExit('Snapshot results changed. Review before using --write.')


if __name__ == '__main__':
    main()
