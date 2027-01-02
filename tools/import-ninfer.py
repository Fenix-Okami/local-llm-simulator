#!/usr/bin/env python3
"""Check NInfer-all release artifacts and reconcile two generations of GPU tests.

Only metadata, source text and timing tables are needed. No executables,
weights, answers, or benchmark prompts are downloaded by this tool.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import csv
import io
import json
from pathlib import Path
import re
from statistics import median

from importlib.util import module_from_spec, spec_from_file_location
from ninfer_muse import DESCRIPTION, INITIAL, glimmer_tests
from ninfer_field import FIELD, Q27_FILE, field_records, verify_original
from ninfer_qwen4 import GUIDE, metrics, qwen4_tests

ROOT = Path(__file__).resolve().parents[1]
spec = spec_from_file_location('check_files', ROOT/'tools/check-files.py')
checks = module_from_spec(spec)
spec.loader.exec_module(checks)
require = checks.require

REPO = 'iamwavecut/ninfer-all'
CURRENT = '30c8c028e1118f7eb787194aa976e7099753b6a1'
VERSIONS = {
    '2026-12-28.8': 'd035ba33331055b0f5f0bacd86dd1e24fa768e50',
    '2026-12-15.2': '97e2c59172ec1da6862768ac376572e7b580be21',
}
DOCS = 'https://github.com/'+REPO+'/blob/'+CURRENT+'/'
MODERN = 'docs/gpu-comparison.md'
LEGACY = 'docs/performance/gpu-comparison-2026-12.md'
MISTRAL = 'docs/mistral5.md'
Q4 = 'qwen4-35b-a3b-'
FLASH = 'flash-next-'
INK = 'inkling2-mini-'
MUSE = 'muse-glimmer-1.5-'
NANO = 'nemochonk-nano'
DEEP = 'deepseek-v41-flash-1214-gsq-rco-'
# Explicit checkpoint identities. Never fold in the older 1017 release,
# fine-tunes, loop adapters, speculative heads or converted GGUF files.
# Bits are the nominal precision of the recipe, not the file size.
MODELS = {
    'qwen36-35b-a3b': ('q36', 'nigroup', 'Groupwise INT', 4),
    'qwen36-35b-a3b-nvfp4': ('q36', 'ninv', 'NVFP4', 4),
    'qwen38-27b': ('qwen27', 'nigroup45', 'Groupwise Q4/Q5', 4.5),
    'qwen38-27b-iq3_s': ('qwen27', 'nigs3', 'GSQ-RCO IQ3_S', 3),
    'gemma4-26b-a4b': ('gem26', 'niqat', 'QAT Q4_0', 4),
    'gemma4-31b': ('gem31', 'niqat', 'QAT Q4_0', 4),
    FLASH+'q2_0': ('flash', 'nigq20', 'GSQ-RCO Q2_0', 2),
    FLASH+'ud-iq2_xs': ('flash', 'niud2xs', 'UD-IQ2_XS', 2),
    FLASH+'iq3_s': ('flash', 'nigs3', 'GSQ-RCO IQ3_S', 3),
    FLASH+'ud-iq3_xxs': ('flash', 'niud3xxs', 'UD-IQ3_XXS', 3),
    Q4+'ud-iq1_s': ('qwen4', 'niud1s', 'UD-IQ1_S', 1.5),
    Q4+'macaq-r-3bit': ('qwen4', 'nimac3', 'MACaQ-R 3', 3),
    Q4+'iq2_s': ('qwen4', 'nigs2', 'GSQ-RCO IQ2_S', 2),
    Q4+'orbitquant-stq-3bit': ('qwen4', 'nist3', 'STQ 3.0', 3),
    Q4+'iq3_s': ('qwen4', 'nigs3', 'GSQ-RCO IQ3_S', 3),
    Q4+'q3_k': ('qwen4', 'nigq3k', 'GSQ-RCO Q3_K', 3),
    Q4+'ud-iq4_xs': ('qwen4', 'niud4xs', 'UD-IQ4_XS', 4),
    Q4+'orbitquant-stq-4.5bit': ('qwen4', 'nist45', 'STQ 4.5', 4.5),
    Q4+'q4_k_s': ('qwen4', 'nigq4ks', 'GSQ-RCO Q4_K_S', 4),
    Q4+'nvfp4': ('qwen4', 'ninv', 'NVFP4', 4),
    Q4+'nvfp4-hc8': ('qwen4', 'nihc8', 'NVFP4 HC8', 4),
    Q4+'ud-q4_k_m': ('qwen4', 'niud4km', 'UD-Q4_K_M', 4),
    Q4+'q8_0': ('qwen4', 'niq80', 'Q8_0', 8),
    INK+'ud-iq1_m': ('ink', 'niud1m', 'UD-IQ1_M', 1.5),
    INK+'iq2_s': ('ink', 'nigs2', 'GSQ-RCO IQ2_S', 2),
    INK+'ud-q2_k_xl': ('ink', 'niud2xl', 'UD-Q2_K_XL', 2),
    INK+'iq3_s': ('ink', 'nigs3', 'GSQ-RCO IQ3_S', 3),
    INK+'ud-q3_k_xl': ('ink', 'niud3xl', 'UD-Q3_K_XL', 3),
    INK+'ud-iq4_xs': ('ink', 'niud4xs', 'UD-IQ4_XS', 4),
    INK+'ud-q8_k_xl': ('ink', 'niud8xl', 'UD-Q8_K_XL', 8),
    NANO: ('nano', 'nimx', 'MXFP4', 4),
    NANO+'-orbitquant-stq-2.5bit': ('nano', 'nist25', 'STQ 2.5', 2.5),
    NANO+'-orbitquant-stq-3bit': ('nano', 'nist3', 'STQ 3.0', 3),
    MUSE+'nvfp4': ('muse30', 'ninv', 'NVFP4', 4),
    MUSE+'orbitquant-stq-4bit': ('muse30', 'nist4', 'STQ 4.0', 4),
    MUSE+'orbitquant-stq-3.3bit': ('muse30', 'nist33', 'STQ 3.3', 3.3),
    MUSE+'gsq-rco-iq3_xxs': ('muse30', 'nigs3xxs', 'GSQ-RCO IQ3_XXS', 3),
    MUSE+'gsq-rco-iq2_s': ('muse30', 'nigs2s', 'GSQ-RCO IQ2_S', 2.75),
    MUSE+'gsq-rco-iq2_xs': ('muse30', 'nigs2xs', 'GSQ-RCO IQ2_XS', 2.5),
    DEEP+'iq1_m': ('ds41', 'nigs1m', 'GSQ-RCO IQ1_M', 1.5),
    DEEP+'iq2_xxs': ('ds41', 'nigs2xxs', 'GSQ-RCO IQ2_XXS', 2),
}
TABLES = {
    Q4+'ngram-bf16': ('', 'BF16'), Q4+'ngram-q8_0': ('t8', 'Q8_0'), Q4+'ngram-iq4_nl': ('t4', 'IQ4_NL'),
    'edge0-ngram-fp8': ('', 'FP8'), FLASH+'ngram-iq4_nl': ('t4', 'IQ4_NL'),
    'deepseek-v41-flash-1214-engram': ('', 'Engram IQ4_NL'),
}
GPU = {'RTX 3090': 'rtx3090', 'RTX 4090': 'rtx4090', 'RTX 5080': 'rtx5080', 'RTX 5090': 'rtx5090',
       'RTX PRO 6000': 'pro6000', 'RTX 3090 Ti': 'rtx3090ti'}
catalog, previous, trials, evidence, files = {}, {}, [], {}, []


def read(path, cache, commit=CURRENT):
    url = f'https://raw.githubusercontent.com/{REPO}/{commit}/{path}'
    return checks.get(url, cache, as_text=True).decode('utf-8')


def packed(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))


def verify(cache, a):
    matches = checks.registry_files(a['repo'], a['verified_commit'], cache)
    obj = next((d for d in matches if d['rfilename'] == a['file']), {})
    require(obj.get('size') == a['bytes'] and obj.get('lfs', {}).get('sha256') == a['sha256'], a['id'])


GLIMMER = 'docs/muse-glimmer.md'
GLIMMER_GSQ = ['iq2_xs', 'iq2_s', 'iq3_xxs']


def text_budgets(cache):
    lines = read(GLIMMER, cache).splitlines()
    require(fields(lines[1250])[1:] == [q.upper() for q in GLIMMER_GSQ], 'GSQ order')
    require('the drafter 1.7 GiB' in lines[1091] and '2.5 GiB token' in lines[1091] and
            'same BF16 token table' in lines[1247], 'Glimmer components')
    cols = {}
    for j, q in enumerate(GLIMMER_GSQ, 1):
        ident = MUSE+'gsq-rco-'+q
        bits, gpu, full, nll = (float(fields(lines[n-1])[j].split()[0]) for n in (1253, 1254, 1255, 1256))
        require(bits == MODELS[ident][3] and abs(full-catalog[ident]['bytes']/2**30) < .01, ident)
        require('2,013 text tokens' in lines[1255] and 'RTX 4090' in lines[1260], 'NLL source')
        cols[ident] = dict(niTextGiB=gpu, study='niMuse', logPpl=nll, targets=2013,
                           mix=f'{bits:.2f} bits per text weight. Keep the 2.5 GiB token embedding in host RAM')
    # The answers may favor both STQ and NVFP4. Use the separate text
    # and code corpus for the common three-way comparison, and publish
    # the wider answer test beside it without counting it twice.
    require('127,849 tokens' in lines[1313] and '81,920 tokens' in lines[1333] and
            '0.0575 with 3.3 bits, 0.0173 with 4 and 0.0350 for the NVFP4' in lines[1334] and
            '91.6 %, 95.2 % and 93.2 %' in lines[1335], 'OrbitQuant quality')
    for n, code, name, loss, agree in (
            (1323, 'gsq-rco-iq2_xs', 'GSQ-RCO IQ2_XS', None, None),
            (1325, 'orbitquant-stq-3.3bit', 'OrbitQuant STQ, 3.3 bits', .0575, 91.6),
            (1326, 'gsq-rco-iq3_xxs', 'GSQ-RCO IQ3_XXS', None, None),
            (1330, 'orbitquant-stq-4bit', 'OrbitQuant STQ, 4 bits', .0173, 95.2),
            (1332, 'nvfp4', "Meta's NVFP4", .0350, 93.2)):
        key = MUSE+code
        title, mem, kl, same = fields(lines[n-1].replace('**', ''))
        require(title == name and mem.endswith(' GB'), title)
        values = cols.setdefault(key, {})
        values['additional'] = [dict(study='niAnswers', targets=127849, kl=float(kl), agree=float(same.split()[0]))]
        if loss:
            values.update(kl=loss, agree=agree, study='niSTQ', targets=81920)
            if code.startswith('orbitquant'):
                values.update(niDecoderGB=float(mem.split()[0]), mix='STQ weights with INT8 inputs and a 3-bit drafter')
    return cols


def generate_catalog(cache):
    manifest = json.loads(read('catalog/models.json', cache))
    index = {a['id']: a for a in manifest['artifacts']}
    require(len(index) == len(manifest['artifacts']), 'Repeated artifact ID')
    catalog.update({k: index[k] for k in [*MODELS, *TABLES]})
    budgets = text_budgets(cache)
    quant_scores = metrics(read(GUIDE, cache), require)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda a: verify(cache, a), catalog.values()))
        originals = [dict(catalog[MUSE+k], verified_commit=rev) for k, rev in INITIAL.items()]
        list(pool.map(lambda a: verify(cache, a), originals))
    for version, commit in VERSIONS.items():
        lines = read('scripts/model-catalog.txt', cache, commit).splitlines()
        previous[version] = {a[0]: a for a in (line.split('|') for line in lines if line and line[0] != '#')}
    revs, quant, builds = {}, {}, {}
    for ident, a in catalog.items():
        require(a['file'].endswith('.ninfer') and a['kind'] == ('model' if ident in MODELS else 'table'), ident)
        require(revs.setdefault(a['repo'], a['verified_commit']) == a['verified_commit'], a['repo'])
        matches = []
        for ver, published in previous.items():
            if ident in published and published[ident][6] == a['sha256']:
                matches.append(ver)
        files.append(dict(artifact=ident, file=a['file'], bytes=a['bytes'], sha256=a['sha256'],
                          release=DOCS+'catalog/models.json', same_digest=' '.join(matches),
                          checked_initial_digest=INITIAL.get(ident.removeprefix(MUSE)),
                          url='https://huggingface.co/'+a['repo']+'/blob/'+a['verified_commit']+'/'+a['file']))
        if ident not in MODELS:
            continue
        m, base, label, bits = MODELS[ident]
        needed = a['needs']
        require(len(needed) == int(m in ('qwen4', 'ds41', 'flash')), ident)
        for table in [*needed, *manifest['tables'].get(needed[0], [])] if needed else [None]:
            suffix, title = TABLES[table] if table else ('', '')
            # A single weight file plus a different table is a different build.
            # Include a model marker for the two families with selectable tables.
            f = base+({'qwen4': 'q', 'flash': 'f'}.get(m, ''))+suffix
            details = dict(listed='ninfer', niArtifact=ident)
            details.update(budgets.get(ident, {}))
            if m == 'qwen4' and f in quant_scores:
                require(table == Q4+'ngram-bf16', f)
                details.update(quant_scores.pop(f))
            total = a['bytes']
            if ident == 'qwen36-35b-a3b-nvfp4':
                details['blackwell'] = True
            if table:
                t = catalog[table]
                total += t['bytes']
                details.update(extra=t['file'], extraRepo=t['repo'], table=t['bytes'], lazy='ninfer',
                               niTable=table, variant=title+' lookup')
                if suffix:
                    details['manual'] = 'ninfer'
                    details['mix'] = 'Use the preferred '+TABLES[needed[0]][1]+' table when possible'
                    if m == 'qwen4' and 'GSQ' in label:
                        details['mix'] = ('The authors advise against this 4-bit table. Use BF16 for GSQ-RCO' if
                                          suffix == 't4' else 'The authors warn that Q8_0 can degrade GSQ-RCO. Use BF16')
            row = [label+(' · '+title if title and m != 'ds41' else ''), bits, 'NInfer-all']
            require(quant.setdefault(f, row) == row and (m, f) not in builds, (m, f))
            builds[m, f] = ['ninfer', total, a['repo'], a['file'], details]
    require(not quant_scores, quant_scores)
    # The engine explicitly supports this run with the table disabled.
    # Keep it manual. No BF16 quality score transfers to this variant.
    stq = catalog[Q4+'orbitquant-stq-3bit']
    quant['nist3qnone'] = ['STQ 3.0 · no table', 3, 'NInfer-all']
    builds['qwen4', 'nist3qnone'] = ['ninfer', stq['bytes'], stq['repo'], stq['file'],
        dict(listed='ninfer', niArtifact=stq['id'], manual='ninfer', niNoTable=True,
             mix='Speed experiment with the n-gram table disabled. The quality study uses the BF16 table')]
    require((len(files), len(builds)) == (47, 72), (len(files), len(builds)))
    return ['Object.assign(REVISIONS,'+packed(revs)+');', 'Object.assign(FORMATS,'+packed(quant)+');']+[
        'BUILDS.'+m+'.'+f+'='+packed(row)+';' for (m, f), row in builds.items()]


def fields(line):
    return [x.strip() for x in line.strip('|').split('|')]


def number(token):
    return float(token.replace(',', '').replace('†', '').split()[0])


def same_file(version, key):
    old = previous[version][key]
    a = catalog[key]
    return old[2] == a['repo'] and old[4] == a['file'] and int(old[5]) == a['bytes'] and old[6] == a['sha256']


def record(version, key, gpu, task, ctx, speed, residency, draft, line, *, kv='INT8',
           table=None, steps=None, floor=None, limit=None, ttft=None, prompt=None, memory=None,
           accepted=None, span=None, exclude=None, alternate=False):
    modern = version == '2026-12-28.8'
    m, base, _, _ = MODELS[key]
    pack = catalog[key]
    if pack['needs']:
        table = table or pack['needs'][0]
    require(same_file(version, key) and (not table or same_file(version, table)), (key, table))
    f = base+('q'+TABLES[table][0] if table else '')
    require(m in ('qwen4', 'qwen27', 'gem26', 'gem31', 'ink', 'muse30', 'nano'), key)
    require(residency in ('GPU', 'RAM', 'disk') and speed > 0, line)
    if accepted == '—':
        accepted = None
    if accepted:
        used, proposed = map(int, accepted.split('/'))
        require(0 <= used <= proposed, accepted)
    source = DOCS+(MISTRAL if m == 'nano' else MODERN if modern else LEGACY)+f'#L{line}'
    # The headings abbreviate both variants to "RTX PRO 6000". The
    # hardware sections say Workstation (Dec 28) and Server (Dec 16).
    device = 'pro6000server' if gpu == 'RTX PRO 6000' and not modern else GPU.get(gpu)
    ext = dict(h=device, m=m, e='ninfer', f=f)
    if gpu == 'RTX PRO 6000':
        gpu += ' Workstation' if modern else ' Server'
    placement = {'GPU': 'GPU', 'RAM': 'Host', 'disk': 'Disk'}[residency]
    if not ext['h']:
        require(gpu in ('Tesla P40', 'Tesla V100'), gpu)
        exclude = 'GPU outside device list'
    trial = dict(**ext, version=version, gpu=gpu, file=key, table=table, kv=kv, placement=residency,
                 draft=draft, steps=steps, min_probability=floor, task=task, prompt_tokens=ctx,
                 output_limit=limit, output_tokens=None if modern else 129, decode_tps=speed,
                 min_tps=span[0] if span else None, max_tps=span[1] if span else None,
                 median_first_token_ms=ttft if not modern else None, first_token_ms=ttft if modern else None,
                 prompt_over_first_token_s=prompt, memory_after_suite_mib=memory,
                 accepted=accepted, excluded=exclude, source=source)
    trials.append(trial)
    if not ext['h'] or exclude == 'Duplicate aggregate':
        return
    kind = {'Guide': 'prose', 'Python': 'coding', 'C++': 'coding', 'Tests': 'coding',
            'Summary': 'summary', 'Three-task median': 'mixed'}[task]
    test = task+(' · '+placement+' experts' if m in ('ink', 'qwen4', 'gem26', 'nano') else '')
    if floor is not None:
        test += f' · floor {floor}'
    item = dict(**ext, ver=version, study='github/iamwavecut', niRun='dec28' if modern else 'dec16',
                niTask=task, niPlace=placement, work=kind, test=test, ctx=ctx,
                window=65536 if modern else 33792, kvType=kv, tps=speed, draft=bool(draft))
    if modern:
        item['outputLimit'] = limit
        if ttft and ctx != 1024:
            item['niTTFT'] = ttft
    else:
        item.update(outputTokens=129, earlier=True)
        if task == 'Three-task median':
            item.update(trials=3, range=span)
    if ctx > 8192:
        item['long'] = True
    if alternate or residency == 'disk':
        item['otherProtocol'] = True
    if residency == 'RAM':
        item['offload'] = True
    if residency == 'disk':
        item['ssdExperts'] = True
    if table and not modern and table.endswith('iq4_nl'):
        item['hostTable'] = True
    if draft:
        item['method'] = draft
        if steps:
            item['draftSteps'] = steps
        if floor is not None:
            item['niFloor'] = floor
    if exclude:
        item['reason'] = exclude
    evidence[f'niSpeed{len(trials)}'] = [item, [f'NInfer-all · {gpu} · {task}', source]]


# Only the per-model sections contain full placement and timing metadata.
# The top-of-page leaderboards repeat those measurements.
SWEEPS = {
    77: (Q4+'ud-iq4_xs', 'BF16', 'MTP'),
    109: (Q4+'iq2_s', 'BF16', 'MTP'),
    133: (INK+'ud-iq4_xs', 'MXFP8', 'DSpark'),
    161: ('qwen38-27b-iq3_s', 'BF16', 'DFlash2'),
    177: ('qwen38-27b', 'BF16', 'DFlash2'),
    196: None,
    229: ('gemma4-26b-a4b', 'F16', 'Gemma assistant'),
    252: ('gemma4-31b', 'F16', 'Gemma assistant'),
    271: None,
    296: (MUSE+'nvfp4', 'F16', 'DFlash2'),
    310: None,
}
WORKLOADS = [('Tests', 1024, 1024), ('Guide', 1024, 8192),
             ('Summary', 8192, 1024), ('Summary', 64000, 1024)]


def gpu_tests(text):
    version = '2026-12-28.8'
    require(all(s in text for s in (version, 'the Blackwell Workstation Edition', 'MTP drafts',
                                    'with experts on disk, the server picks no drafts',
                                    'quarter or more of this answer repeats', 'with the release\'s DFlash2 drafter',
                                    'the server picks five DFlash2', 'three MTP drafts', 'BF16 n-gram table')),
            'December 28 conditions')
    current = None
    lines = text.splitlines()
    for i, line in enumerate(lines, 1):
        if i in SWEEPS:
            current = SWEEPS[i]
            require(line.startswith('##'), line)
            if current:
                require(catalog[current[0]]['repo'] in lines[i+1], (line, current))
        if not current or not line.startswith('| ') or 'MiB' not in line:
            continue
        key, kv, draft = current
        cells = fields(line)
        card, *rest = cells
        gpu = card.split(',')[0]
        residency = rest.pop(0) if len(rest) == 11 else 'GPU'
        require(len(rest) == 10, line)
        mem, t1, t8, t64, p8, p64, *rates = rest
        steps = None
        if key.startswith(Q4) and residency == 'disk':
            draft = None
        if key.startswith('qwen38'):
            if gpu == 'RTX 5080' or key == 'qwen38-27b' and gpu in ('RTX 3090', 'RTX 4090'):
                draft = 'MTP'
            if gpu == 'Tesla P40':
                draft = None
            if gpu == 'Tesla V100' and key.endswith('iq3_s'):
                draft = 'MTP'
            steps = 3 if draft == 'MTP' else 5 if draft else None
            if gpu == 'RTX 5080':
                require('int8' in card, line)
                kv = 'INT8'
        for j, (task, ctx, limit) in enumerate(WORKLOADS):
            repeated = '†' in rates[j]
            # The guide is the general generation example. When flagged,
            # prefer the uncontaminated 8K summary to a code-only result.
            alt = j != (2 if '†' in rates[1] else 1)
            # The paper gives one 1K first-token result for two requests.
            # Retain it once at the suite level in the CSV.
            ttft = [t1, None, t8, t64][j]
            pp = [None, None, p8, p64][j]
            record(version, key, gpu, task, ctx, number(rates[j]), residency, draft, i,
                   kv=kv, steps=steps, limit=limit, ttft=round(number(ttft)*1000) if ttft else None,
                   prompt=number(pp) if pp else None, memory=int(number(mem)), alternate=alt,
                   exclude='At least 25% of this answer repeated earlier text' if repeated else None)


def nano_tests(text):
    version = '2026-12-28.8'
    lines = text.splitlines()
    require(version in lines[331] and 'two MTP drafts' in lines[333] and
            'only cards of at least 30 GiB draft by default' in lines[355] and
            'Workstation Edition' in lines[350] and catalog[NANO]['file'] in lines[368] and
            '--max-context 65536 --max-concurrency 1' in lines[369] and
            '--kv-dtype fp8`, the default' in text, 'Nano conditions')
    for i in range(339, 347):
        gpu, residence, mem, t1, t8, t64, p8, p64, *rates = fields(lines[i-1])
        require(len(rates) == 4 and gpu in GPU, (i, gpu))
        draft = residence != 'disk' or gpu in ('RTX 5090', 'RTX PRO 6000')
        for j, (task, ctx, limit) in enumerate(WORKLOADS):
            # Keep the 1K first-token figure once in the audit, with
            # no attribution to a particular 1K workload in the UI.
            first = [t1, None, t8, t64][j]
            ttft = round(float(first.split()[0])*1000) if first else None
            prompt = number([p8, p64][j-2]) if j >= 2 else None
            record(version, NANO, gpu, task, ctx, number(rates[j]), residence, 'MTP' if draft else None, i,
                   limit=limit, ttft=ttft, prompt=prompt, memory=number(mem.split()[0]),
                   kv='FP8', steps=2 if draft else None, alternate=j != 1)


def legacy_tests(text):
    version = '2026-12-15.2'
    require(all(x in text for x in [version, 'The RTX PRO 6000 is the Blackwell Server Edition.',
                                    'All tests used INT8 KV', 'keep the output at 129 tokens',
                                    'covers the next 128 tokens', '--spec dspark --draft-tokens 3',
                                    '--expert-residency host --expert-cache-mib 8192']), 'December 16 settings')
    iq4, bf16 = Q4+'ngram-iq4_nl', Q4+'ngram-bf16'
    # Do not import peak recaps, only the rows that identify the actual
    # latency, placement, quant, drafting parameters and output protocol.
    sweeps = {76: (Q4+'ud-iq4_xs', iq4), 107: (Q4+'ud-iq4_xs', bf16),
              140: (Q4+'iq2_s', iq4), 175: (Q4+'iq2_s', bf16),
              212: ('qwen38-27b-iq3_s', None)}
    detail = {}
    key = table = ctx = None
    lines = text.splitlines()
    for i, line in enumerate(lines[:241], 1):
        if i in sweeps:
            key, table = sweeps[i]
            require(line.startswith('<summary>') and bool('IQ4_NL in RAM' in line) == (table == iq4), line)
            ctx = None
        if line.startswith('**512 prompt'):
            ctx = 512
        if line.startswith('**32,768 prompt'):
            ctx = 32768
        if not key or not line.startswith('| RTX '):
            continue
        gpu, mode, guide, cpp, python, med, ratio, ttft, accepted = fields(line)
        require(ctx and gpu in ('RTX 4090', 'RTX 5090'), line)
        values = list(map(number, (guide, cpp, python)))
        require(median(values) == number(med), line)
        draft = steps = floor = None
        if mode != 'No drafts':
            match = re.fullmatch(r'(MTP|DFlash2) (\d+)(?: / ([\d.]+))?', mode)
            require(match, line)
            draft = match[1]
            steps = int(match[2])
            floor = float(match[3]) if match[3] else None
        detail[key, table, gpu, ctx, draft, steps, floor] = (values, number(ttft), accepted)
        # Keep the standard 3-token MTP setting for UD. IQ2_S has no
        # such arm, use the first 6-token MTP setting from the study.
        main = mode in ('MTP 3', 'No drafts') or (key.endswith('iq2_s') and mode == 'MTP 6 / 0.9')
        for task, rate in zip(['Guide', 'C++', 'Python'], values):
            record(version, key, gpu, task, ctx, rate, 'GPU', draft, i, table=table, steps=steps, floor=floor,
                   ttft=number(ttft), accepted=accepted, alternate=not main or task != 'Guide')

    count = 0
    for i, line in enumerate(lines[:633], 1):
        if i < 307:
            continue
        if line.startswith('<summary>'):
            key = Q4+'ud-iq4_xs' if i < 501 else INK+'ud-iq4_xs' if i < 599 else 'qwen38-27b-iq3_s'
            table = iq4 if i < 399 else bf16 if i < 501 else None
            residency = 'RAM' if 'Host experts' in line else 'GPU'
            draft = 'MTP' if 'with MTP' in line else 'DSpark' if 'with DSpark' in line else None
            require(draft or 'without drafts' in line, line)
            ctx = None
        if line.startswith('**512 prompt'):
            ctx = 512
        if line.startswith('**32,768 prompt'):
            ctx = 32768
        if not line.startswith(('| RTX ', '| Tesla ')):
            continue
        gpu, med, span, ttft, prompt, *other = fields(line)
        low, high = map(number, span.split('–'))
        require(ctx and 0 < low <= number(med) <= high, line)
        accepted = other[-1] if draft else None
        steps = 3 if draft else None
        summary = detail.get((key, table, gpu, ctx, draft, steps, None))
        if summary:
            # Both tables describe the same three answers.
            values, first, accept = summary
            require((low, number(med), high) == tuple(sorted(values)) and first == number(ttft) and
                    (accepted or '—') == accept, line)
            count += 1
        record(version, key, gpu, 'Three-task median', ctx, number(med), residency, draft, i,
               table=table, steps=steps, ttft=number(ttft), prompt=number(prompt), accepted=accepted,
               span=[low, high], exclude='Duplicate aggregate' if summary else None)
    require(count == 20 and len(detail) == 88, (count, len(detail)))


def add_glimmer(text):
    for i, variant, trial in glimmer_tests(text, require):
        key = MUSE+variant
        m, f, _, _ = MODELS[key]
        task, protocol, ctx = trial['task'], trial['protocol'], trial['prompt_tokens']
        source = DOCS+GLIMMER+f'#L{i}'
        trial.update(file=key, f=f, source=source)
        trials.append(trial)
        if trial['excluded']:
            continue
        work = {'Story': 'prose', 'Code': 'coding', 'Document': 'summary'}[task]
        item = dict(h=trial['h'], m=m, e='ninfer', f=f, study='github/iamwavecut', niRun=protocol, niTask=task,
                    niPlace='GPU', work=work, test=task+' · '+DESCRIPTION[protocol],
                    window=trial['window'], draft=bool(trial['draft']), tps=trial['decode_tps'])
        for column, field in [('version', 'ver'), ('draft', 'method'), ('kv', 'kvType'), ('prompt_tokens', 'ctx'),
                              ('output_tokens', 'outputTokens'), ('first_token_ms', 'niTTFT'), ('prompt_tps', 'pp'),
                              ('gpu_memory_gib', 'niMemory')]:
            if trial.get(column) is not None:
                item[field] = trial[column]
        if ctx and ctx > 8192:
            item['long'] = True
        if protocol in ('museGSQ', 'museServer'):
            item['earlier'] = True
        if protocol == 'museSTQ' and (task == 'Document' or variant == 'nvfp4'):
            item['otherProtocol'] = True
        if trial['h'] == 'rtx3090' and protocol == 'museSTQ':
            item['test'] += ' · temperature limited'
        if trial.get('output_tokens') == 256:
            item['test'] += ' · slower of two'
        evidence[f'niSpeed{len(trials)}'] = [item, [f'NInfer-all · {trial["gpu"]} · {task}', source]]


def field_tests(cache):
    verify_original(checks, cache)
    builds = {(a[0], a[1]+('q' if a[0] == 'qwen4' else '')): k for k, a in MODELS.items()}
    for i, author, r in field_records(read(FIELD, cache), require):
        ref = DOCS+FIELD+f'#L{i}'
        key = r['f'].removesuffix('t4')
        file = Q27_FILE if r['e'] == 'llama' else builds[r['m'], key]
        if r['e'] == 'ninfer':
            require(MODELS[file][0] == r['m'], r)
        trial = {k: r[k] for k in ('h', 'm', 'e', 'f')}
        trial.update(version=r.get('ver') or r.get('commit'), file=file, gpu=r['h'], task=r['test'],
                     table=Q4+'ngram-iq4_nl' if r.get('hostTable') else None, kv=r.get('kvType'),
                     converted=r.get('niConverted'), placement=r.get('niPlace'), window=r.get('window'),
                     draft=r.get('method'), steps=r.get('draftSteps'), min_probability=r.get('niFloor'),
                     prompt_tokens=r.get('ctx'), reported_length=r.get('niLength'), output_tokens=r.get('outputTokens'),
                     output_limit=r.get('outputLimit'), prompt_tps=r.get('pp'), first_token_ms=r.get('niTTFT'),
                     decode_tps=None if r.get('onlyRange') else r['tps'], author=author, report=r['reportOrigin'],
                     excluded=r.get('reason'), protocol='field', source=ref)
        if r.get('range'):
            trial.update(min_tps=r['range'][0], max_tps=r['range'][1])
        trials.append(trial)
        evidence[f'niSpeed{len(trials)}'] = [r, [f'{author} · {r["niTask"]}', ref]]


def qwen4_results(cache):
    files_by_format = {a[1]+'q': k for k, a in MODELS.items() if a[0] == 'qwen4'}
    for i, trial in qwen4_tests(read(GUIDE, cache), require):
        source = DOCS+GUIDE+f'#L{i}'
        f, task, loc = trial['f'], trial['task'], trial['placement']
        table = None if f == 'nist3qnone' else Q4+('ngram-iq4_nl' if f == 'nist3qt4' else 'ngram-bf16')
        if f:
            trial['file'] = files_by_format[f.removesuffix('none').removesuffix('t4')]
        trial.update(table=table, source=source, protocol='Qwen4 STQ')
        trials.append(trial)
        if trial['excluded']:
            continue
        work = {'Story': 'prose', 'Code': 'coding', 'Document': 'summary', 'Seven answers': 'mixed'}[task]
        item = dict(h=trial['h'], e='ninfer', m='qwen4', f=f, study='github/iamwavecut',
                    niRun='stq4', niTask=task, work=work, niPlace=loc, window=trial['window'],
                    draft=bool(trial['draft']), tps=trial['decode_tps'], test=task)
        if trial['draft']:
            item['method'] = 'Automatic'
        if f == 'nist3qt4':
            share, cap = trial['dma_share'], trial['expert_cache']
            item.update(niShare=share, niCache=cap, trial=trial['run'], offload=loc=='Host', ssdExperts=loc=='Disk',
                        otherProtocol=share!='auto' or cap!='auto' or loc!='Host',
                        test=f'Seven answers · {loc} · cache {cap} · DMA {share} · run {trial["run"]}')
            item['hardwareNote'] = 'Ryzen 9 9900X · PCIe 4.0 ×8' if trial['h'] == 'rtx5060' else 'Ryzen 9 7900X · PCIe 5.0 ×16'
        else:
            if task != 'Story' or f == 'niud4xsq':
                item['otherProtocol'] = True
            if f == 'nist3qnone':
                item['test'] += ' · no lookup table'
                if trial['h'] == 'rtx3090':
                    item['test'] += ' · temperature limited'
                if task == 'Document':
                    item['reason'] = 'Output repeats parts of the prompt'
                    trial['excluded'] = item['reason']
            else:
                item['test'] += ' · slower of two · reasoning closure can raise the rate'
        for name, key in [('prompt_tokens', 'ctx'), ('output_limit', 'outputLimit'), ('first_token_ms', 'niTTFT'),
                          ('prompt_tps', 'pp'), ('gpu_memory_gib', 'niMemory')]:
            if trial[name] is not None:
                item[key] = trial[name]
        if item.get('ctx', 0) > 8192:
            item['long'] = True
        evidence[f'niSpeed{len(trials)}'] = [item, ['NInfer-all · '+trial['gpu'].split(' (')[0]+' · '+task, source]]


def csv_text(rows):
    result = io.StringIO()
    w = csv.DictWriter(result, fieldnames=list(dict.fromkeys(k for r in rows for k in r)), lineterminator='\n')
    w.writeheader()
    w.writerows(rows)
    return result.getvalue()


def replace_section(path, name, lines, write):
    head = '// '+name+'. Generated by tools/import-ninfer.py.'
    tail = '// End '+name+'.'
    before = path.read_text(encoding='utf-8')
    if head not in before:
        require(write, 'missing section '+name)
        before = before.rstrip()+'\n\n'+head+'\n'+tail+'\n'
    require(before.count(head) == before.count(tail) == 1, head)
    return before.split(head)[0]+'\n'.join([head, *lines, tail])+before.split(tail)[1]


def emit(catalog_lines, write):
    quality = ['NInfer-all · RTX 4090', 'Muse text NLL', DOCS+GLIMMER+'#L1251-L1263']
    entries = ['QUALITY_SOURCES.niMuse='+packed(quality)+';']
    reference = ['NInfer-all · PyTorch', 'BF16 · model answers', DOCS+GUIDE+'#L339-L363']
    entries.append('QUALITY_SOURCES.niQ4='+packed(reference)+';')
    for key, context in [('niSTQ', 'text and code'), ('niAnswers', 'model answers')]:
        values = ['NInfer-all · PyTorch', 'BF16 · '+context, DOCS+GLIMMER+'#L1314-L1338']
        entries.append('QUALITY_SOURCES.'+key+'='+packed(values)+';')
    for key, (row, source) in evidence.items():
        entries += ['SRC.'+key+'='+packed(source)+';', 'EVIDENCE.push('+packed(dict(row, src=key))+');']
    output = {
        ROOT/'catalog.js': replace_section(ROOT/'catalog.js', 'NInfer-all catalog', catalog_lines, write),
        ROOT/'evidence.js': replace_section(ROOT/'evidence.js', 'NInfer-all comparisons', entries, write),
        ROOT/'audit/ninfer-files.csv': csv_text(files),
        ROOT/'audit/ninfer.csv': csv_text(trials)
    }
    for f, text in output.items():
        if write:
            f.write_bytes(text.encode())
        require(f.read_bytes() == text.encode(), f'Changed data in {f}. Review before using --write.')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache', type=Path)
    cli.add_argument('--write', action='store_true')
    args = cli.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True, exist_ok=True)
    catalog_lines = generate_catalog(args.cache)
    gpu_tests(read(MODERN, args.cache))
    legacy_tests(read(LEGACY, args.cache))
    add_glimmer(read(GLIMMER, args.cache))
    nano_tests(read(MISTRAL, args.cache))
    field_tests(args.cache)
    qwen4_results(args.cache)
    choices = {(r['h'], r['m'], r['e'], r['f']) for r, _ in evidence.values() if not r.get('reason')}
    print(len(files), 'file digests,', len(trials), 'trials,', len(evidence), 'timings,', len(choices), 'choices')
    print(dict(Counter(r['excluded'] or 'Eligible' for r in trials)))
    require((len(trials), len(evidence), len(choices)) == (994, 792, 80), 'Scope changed')
    require(sum(bool(r.get('reason')) for r, _ in evidence.values()) == 12, 'Repetition or patch flags')
    emit(catalog_lines, args.write)


if __name__ == '__main__':
    main()
