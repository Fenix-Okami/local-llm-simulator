#!/usr/bin/env python3
"""Rebuild the Atomic Engine comparison from pinned, per-request records.

Use --cache for a local copy of the release tree. Only small CSV, JSON and
documentation files are read. No binaries, weights or prompts are executed.
"""
import argparse
import csv
import hashlib
import io
import json
import math
import re
import statistics
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REV = "7e54cce8b0fa5828986a49d7c2e3695857c7f4c6"
REPO = "AtomicBot-ai/atomic-engine"
WEB = f"https://github.com/{REPO}/blob/{REV}/"
RAW = f"https://raw.githubusercontent.com/{REPO}/{REV}/"
PREFIX = 'docs/bench-results/2026-12-'
SEVEN = PREFIX + '05-qwen4-35b-7-nvidia/'
AUTO = PREFIX + '17-qwen4-auto3/'
PLE = PREFIX + '17-qwen4-auto3-ple/'
RAM = PREFIX + '30-ds41-ram/'
QUALITY = PREFIX + '31-ds41-micro-quality/'
MUSE = PREFIX + '28-muse-glimmer/'
R21 = PREFIX + '30-r21/'
ORIGINAL = '68efc5e44f4c93ea83c72e6716c3e5d6d097511d'
AC = '8e0c58c2d6f9e7d6702cf4b4e00803530802c250'
MUSE_REV = '2c196a1998a5cc4555840d64655386d1014014ea'
RADIX = '50dd263ecee4e8e8ec26c1a7c3d3b9630450305483c35cad2f4b60cb7ad3dc9d'
QUANTS = {'AD-IQ2_XS': 'ac2', 'AD-IQ3_S': 'ac3', 'AD-Q4_K_M-Compact': 'ac4c'}
ENGINE = {'atomic-engine': 'atomic', 'llama.cpp': 'llama', 'Strata': 'strata',
          'Magnitude': 'mag', 'Basalt': 'basalt'}
DEVICES = {'RTX 5090': 'rtx5090', 'RTX 4090': 'rtx4090', 'RTX 3090': 'rtx3090',
           'RTX 3070': 'rtx3070', 'RTX 3060': 'rtx3060', 'RTX 4070': 'rtx4070',
           'RTX 5060 Ti': 'rtx5060', 'RTX 4060 Ti': 'rtx4060ti-8gb', 'RTX 4060': 'rtx4060',
           'NVIDIA GB10': 'spark', 'M4 Max': 'm4max'}
VRAM = {'rtx5090': 32, 'rtx4090': 24, 'rtx3090': 24, 'rtx3070': 8, 'rtx3060': 12,
        'rtx4070': 12, 'rtx5060': 16, 'rtx4060ti-8gb': 8, 'rtx4060': 8, 'spark': 128, 'm4max': 48}
# File digests bind numeric checks to the reviewed publication.
DIGESTS = {
    'docs/MUSE_GLIMMER.md': 'c50da5caf6c8e2cbd78ea4107bafdbbaa57ce1d73d7f35a7108b9ef0ae1a9be9',
    'docs/QWEN4_POLY.md': 'ae1391141ec9d7e4d47fdf33139733b4ac63258de73061173172228bb683dba7',
    SEVEN+'README.md': '894bd763dcfa75395499cbfb5183cbf0818573f1919d383bad3fa9dbd814fa28',
    SEVEN+'results.csv': '14f10cc3ade05daecb64c0a5a4adda99d1982708134c48869fecdd6730a43cdb',
    PLE+'README.md': '5a97740c72ac1f7c7b3a9f91a6abf52183590db282f0473db6fdd9b261c09fb6',
    PLE+'checksums.json': '3712c092b508cabac17bba93f9cab9602421f22d7634f71cfbbeca675ef78e4b',
    PLE+'runs.csv': 'ecb34fb55e3ae7984ea6abc187a8bbe7b3759039768d430e873b2324f02f031c',
    AUTO+'README.md': 'bf5f81a714d7bc6eded5054ee7568ad2fd1e81741232dabf29454addc829f0d4',
    AUTO+'checksums.json': '6b110f60a1a07cfeabbf07f29c07c7d0ca100b635476ce689ffcb3ac80fa33b1',
    AUTO+'runs.csv': '0455d55ce2600a8063bda208d8d899af7470838357752357769366fa5f58a3c6',
    MUSE+'README.md': '95e0052388b72e7b89cce28a41d8ec839f84399f3ea57953931dd77701dbbb44',
    MUSE+'SHORT.md': '0b4d69fd167ec810a521c8cc35977c7e5a8d750443e043fe2a741dfd9fe7a2ef',
    MUSE+'requests.csv': 'e073edc7638b05e625ae4432c7dcb52b136ab0b21f25f56ee8be023d643886ad',
    MUSE+'results.csv': 'a69ec67404bb702e8a13bb386b446fce1f26134cdb94a1370f56262040678dde',
    MUSE+'short-requests.csv': 'f4a8c278058811e68349ef420a605f1e154cfa82e4f0035c43fb5b7c980fbca6',
    MUSE+'short.csv': '221e916c73069d4168ee05db1384ec83759ea95a71b1c8bdbe00e0869a6599fe',
    'docs/bench-results/2026-12-30-ds41-ram/README.md': '8e516a9c044c65c52b0ab2f04f47d078c7140b3585bd0ff9ff31b15364b2c7b9',
    'docs/bench-results/2026-12-30-ds41-ram/requests.csv': 'ea3b54043b05cc9cbe8a681010bcf2807692507787bb98baa37a9f103a103395',
    R21+'README.md': '26c661e4e05805e895ae48720f0e73281c1deb1a9cedb039be7505d05fbeb1d1',
    R21+'deepseek.csv': 'a1cfbc5578eb676a78ef38c73509e942c277624005a77ce1b7fd86c57a70cf21',
    R21+'qwen4-linux.csv': '28291e7f48dd7d35705531e68d209f8830fab8ce1668af18fd021b2d61e4d1e7',
    'docs/bench-results/2026-12-31-ds41-micro-quality/model.json': '327cb55700ab52772b2093c576ae0e926606efa7d6bb3d739ca9afdc38b8bba9',
    'docs/bench-results/2026-12-31-ds41-micro-quality/paired.csv': 'ac99500a10251d17d9a7eb028994ef6b34601d4e3d27b875530438aaef53ef10',
    'docs/ds41-r2-weights.json': 'c9f7792c077f99d3c6530f5f09834ba98a327228c546ef73844cdec94a6a86a8',
    'docs/qwen4-cuda-auto.csv': 'a309ef018ac380ca84787b19813db70325ebcf99119e89279939a947096a3cd3',
    'docs/qwen4-metal-mtp.csv': '5aab7d410bf06fa44e4e841ab8d4621c2d75cc0773728e3b7c0e44dd47ede1cc',
    'docs/qwen4-metal-optimized.csv': 'ab2594137d6f240299eaf129780b25d8ef84f3691046187f78034e32ce18f45f',
    'docs/qwen4-metal.csv': 'b69472a19c050bd94865c6602e771dd580eb6393c1482c3ec11e66901d2da421',
    'docs/qwen4-msi-iq3-context.csv': '88195d0f6c9dd7408900010af1594f86913d209b8fcc25a3f2f9eb7c288c09a7',
}

def check(ok, message):
    if not ok:
        raise ValueError(message)


def source(path):
    if path in cached:
        return cached[path]
    file = args.cache / path if args.cache else None
    if file and file.is_file():
        data = file.read_bytes()
    else:
        data = subprocess.check_output([
            'curl', '--fail', '--silent', '--show-error', '--location',
            '--compressed', '--max-time', '45', '--retry', '2', RAW+path])
    check(hashlib.sha256(data).hexdigest() == DIGESTS[path], path)
    if file and not file.exists():
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(data)
    cached[path] = data.decode('utf-8-sig')
    return cached[path]


def data(path):
    table = list(csv.DictReader(io.StringIO(source(path))))
    check(len(source(path).splitlines()) == len(table)+1, 'multiline fields in '+path)
    return [dict(item, file=path, line=line) for line, item in enumerate(table, 2)]


def group(rows, *keys):
    groups = defaultdict(list)
    for row in rows:
        groups[tuple(row[k] for k in keys)].append(row)
    return groups


def near(actual, expected, delta=.00001):
    check(abs(float(actual) - float(expected)) <= delta, f'{actual} vs {expected}')


def brief(value):
    return round(float(value), 6)


def emit(records, label, *, h, e, f, tps, test, m='qwen4', method=None, steps=None,
         selected=True, **kw):
    first = records[0]
    path = first['file']
    check(all(r['file'] == path for r in records), label)
    lines = sorted(r['line'] for r in records)
    key = 'atom_' + Path(path).parent.name.removeprefix('2026-12-').replace('-', '_')
    key += '_' + Path(path).stem.replace('-', '_') + '_' + str(lines[0])
    url = WEB+path+'#L'+str(lines[0])
    if len(lines)>1:
        url += '-L'+str(lines[-1])
    check(key not in sources and tps > 0 and math.isfinite(tps), key)
    sources[key] = ['Atomic · '+label, url]
    row = dict(src=key, study='atomic-engine', atomicTrial=True, h=h, m=m, e=e, f=f,
               tps=brief(tps), test=test, **kw)
    if method:
        row.update(draft=True, method=method)
        if steps:
            row['draftSteps'] = steps
    if not selected:
        row['otherProtocol'] = True
    if len(records)>1:
        row['trials'] = len(records)
    observations.append(row)
    for r in records:
        identifier = (path, r['line'])
        check(identifier not in used, f'Reused trial {identifier}')
        used.add(identifier)
        trials.append([key, h, m, e, f or '', kw.get('ver',''), method or '', steps or '',
                       r.get('task',r.get('input',r.get('tag',''))),
                       r.get('prompt',r.get('n',kw.get('ctx',''))), r.get('output',r.get('out',kw.get('outputTokens',''))),
                       r.get('tg_ms',r.get('decode_ms','')), r.get('tps',r.get('decode_tps',r.get('decode_tok_s',tps))),
                       r.get('cold_decode_tps',''), brief(tps), test, kw.get('reason',''),
                       'Standard' if selected else 'Alternative', WEB+path+'#L'+str(r['line'])])
    return row


def seven():
    check('80 tokens' in source(SEVEN+'README.md'), 'prompt')
    rows = data(SEVEN+'results.csv')
    check(len(rows) == 27 and len({r['prompt_sha256'] for r in rows}) == 1, '7-card protocol')
    for r in rows:
        h, variant = DEVICES[r['card']], r['engine']
        check(int(r['vram_gb']) == VRAM[h] and int(r['warm_tokens']) == 512, h)
        kw = dict(ver=r['revision'], ctx=80, window=32768, outputTokens=512, work='coding',
                  peakMiB=round(float(r['peak_vram_gib'])*1024,1))
        if variant == 'strata':
            # Not the UD-IQ3_XXS revision in today's installer.
            check(r['quant'] == 'UD-IQ3_XXS' and r['model_sha256'].startswith('5dd9d1b30'), h)
            kw.update(e='strata', f=None, method='Drafting', revision='85a51187d937d87d799be9a10fa30732ee31432c',
                      reason='Archived Strata UD-IQ3_XXS pack outside the current installer',
                      packRef='https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF/tree/85a51187d937d87d799be9a10fa30732ee31432c/UD-IQ3_XXS')
        else:
            check(r['quant'] == 'AD-IQ3_S' and r['model_sha256'].startswith('662ef4b8404f8c6246d0bc491f6810bfd'), h)
            check(variant in {'atomic-engine','llama.cpp','llama.cpp-mtp2'}, variant)
            kw.update(e='atomic' if variant=='atomic-engine' else 'llama', f='ac3', revision=ORIGINAL,
                      commit=r['revision'])
            if variant != 'llama.cpp':
                kw['method'] = 'MTP'
            if variant == 'llama.cpp-mtp2':
                kw['steps'] = 2
        check(bool(r['mtp_accept']) == ('method' in kw), variant)
        emit([r], '7 cards', h=h, tps=float(r['warm_decode_tps']), coldRate=float(r['cold_decode_tps']),
             test='One warm coding request · cold '+r['cold_decode_tps']+' tok/s · thinking off', **kw)


def five_linux():
    guide = source(R21+'README.md')
    hosts = {'d8': ('rtx3060ti','Threadripper PRO 3945WX'), 'r11': ('rtx3060ti','Xeon E5-2699 v4'),
             'r8': ('rtx3060','Xeon E5-2680 v4'), 'p16': ('rtx5070-12gb','Core i7-11700KF'),
             'r16': ('rtx5060','Ryzen 5 3600')}
    rates = {}
    for (host,engine), rs in group(data(R21+'qwen4-linux.csv'), 'host', 'engine').items():
        h, cpu = hosts[host]
        check({r['tag']:(int(r['n']),int(r['out'])) for r in rs} ==
              {'code':(103,65), 'log':(3135,16), 'design':(173,65)}, host)
        intervals = sum(int(r['out'])-1 for r in rs)
        check(intervals==143 and len(rs)==3, host)
        for r in rs:
            r['tps'] = brief((int(r['out'])-1)*1000/float(r['tg_ms']))
        tps = round(intervals*1000/sum(float(r['tg_ms']) for r in rs),2)
        rates[host,engine] = tps
        atomic = engine == 'atomic-engine'
        emit(rs, '5 Linux systems', h=h, e=ENGINE[engine], f='acviq2xsple', window=8192,
             ver='c59051560' if atomic else 'b13813', revision=AC, tps=tps, method='MTP',
             steps=4 if atomic else 3, work='mixed', linuxHost=host, hostCPU=cpu,
             test=f'{cpu} · code, log and design · 143 timed intervals · 103–3,135 input tokens')
    check(len(rates)==10,'five Linux hosts')
    for host, (_, cpu) in hosts.items():
        match = f"| {cpu} | {rates[host,'atomic-engine']:.2f} tok/s | {rates[host,'llama.cpp']:.2f} tok/s |"
        check(match in guide,match)


def laptops():
    guide = source('docs/QWEN4_POLY.md')
    check('3ecf0da55' in guide and '127 intervals' in guide, 'laptop measurement protocol')
    rows = data('docs/qwen4-cuda-auto.csv')
    check(len(rows)==24, 'Windows Auto count')
    for r in rows:
        legion = r['machine']=='Legion'
        wide = r['run']=='wide'
        check(r['run'] in {'base', 'baseclean', 'wide'} and int(r['offered']) > 0, r)
        check(int(r['input_tokens']) in (2048,32768),r)
        commit = '3ecf0da55' if wide else 'cea172d10'
        emit([r], 'Windows Auto', h='laptop4070' if legion else 'laptop5090', ram=16 if legion else 32,
             e='atomic', f=QUANTS[r['quant']], tps=float(r['decode_tps']), pp=brief(r['prefill_tps']),
             work='repeated text', ver=commit, commit=commit, ctx=int(r['input_tokens']), outputTokens=128,
             revision=ORIGINAL, method='MTP', selected=wide, earlier=not wide,
             test='Windows · repeated text · no prefix reuse · '+('Auto' if wide else 'previous worker'))
    # One standard row per depth and engine. Keep the repeated trials of the
    # same revision together. Intermediate tuning ablations remain in the CSV.
    rows = data('docs/qwen4-msi-iq3-context.csv')
    repeats = [r for r in rows if r['revision']=='96b0aac5b' and r['trial'].startswith('repeat-')]
    check(len(repeats)==6, 'MSI repetitions')
    for (ctx,),rs in group(repeats,'prompt_tokens').items():
        check(len(rs)==3 and all(r['reused']=='0' and r['output_tokens']=='128' for r in rs),ctx)
        result = [float(r['decode_tps']) for r in rs]
        emit(rs,'5090 Laptop',h='laptop5090',ram=32,e='atomic',f='ac3',work='repeated text',
             revision=ORIGINAL, ver='96b0aac5b',commit='96b0aac5b',method='MTP',steps=1,selected=False,
             ctx=int(ctx),window=33792,outputTokens=128,tps=statistics.median(result),
             range=[min(result),max(result)],pp=statistics.median(float(r['prefill_tps']) for r in rs),
             test='Windows · resident experts · FP16 KV · 1 guess · median of 3')
    for r in rows:
        if r['engine']=='llama.cpp' and r['trial']=='earlier-http':
            emit([r],'5090 Laptop',h='laptop5090',ram=32,e='llama',f='ac3',work='repeated text',
                 ver='Earlier HTTP run',revision=ORIGINAL,method='MTP',steps=1,ctx=int(r['prompt_tokens']),
                 outputTokens=int(r['output_tokens']), tps=float(r['decode_tps']),pp=brief(r['prefill_tps']),
                 test='Windows · earlier HTTP comparison · reported draft acceptance')


def mac():
    rows = data('docs/qwen4-metal.csv')
    check(len(rows)==32,'metal protocols')
    for r in rows:
        # Strata packed the tensors into its own native file. Only direct
        # GGUF users are matched to the downloaded files here.
        if r['engine']=='strata':
            continue
        check(r['engine'] in ('llama','mtp','poly'),r)
        f=QUANTS[r['model'].removeprefix('Qwen4-35B-A3B-').removesuffix('.gguf')]
        mtp=r['engine']=='mtp'
        emit([r], 'Metal medians', h='m4max',ram=48,e='llama' if r['engine']=='llama' else 'atomic',f=f,
             ver='Metal · original test',revision=ORIGINAL,ctx=int(r['input']),outputTokens=int(r['output']),
             method='MTP' if mtp else None, steps=1 if mtp else None, window=9216,
             tps=float(r['decode_tps']),pp=brief(r['prefill_tps']),
             test='M4 Max · no prefix reuse · thinking off · median of 3')
    for r in data('docs/qwen4-metal-optimized.csv'):
        check(r['engine']=='poly' and 'Compact' in r['model'],r)
        emit([r], 'Metal optimized',h='m4max',ram=48,e='atomic',f='ac4c',ver='Metal · spin polling',
             revision=ORIGINAL,ctx=int(r['input']),outputTokens=int(r['output']),selected=False,
             tps=float(r['decode_tps']),pp=brief(r['prefill_tps']),test='Metal · optimized polling · no MTP')
    for r in data('docs/qwen4-metal-mtp.csv'):
        emit([r], 'Metal paired',h='m4max',ram=48,e='atomic',f='ac4c',ver='Metal · paired verification',
             revision=ORIGINAL,method='MTP',ctx=int(r['input']),outputTokens=int(r['output']),selected=False,
             tps=float(r['paired_mtp_tps']),range=[brief(r['min_tps']),brief(r['max_tps'])],
             test='Metal · paired verification · '+r['kv']+' KV')


def auto3():
    checks=json.loads(source(AUTO+'checksums.json'))
    check(checks['windows_GGUF']=='25aeccd8ed49780348d9f926efc6c87090d09f29e73f61d256cbf6a2be580f52','Legion file')
    check(checks['dflash2_model_safetensors']==RADIX,'RadixArk draft')
    check(checks['linux_GGUF'] != checks['windows_GGUF'],'Different MTP head')
    # A working-set limit on the process is not an installed RAM size.
    sums=json.loads(source(PLE+'checksums.json'))
    check(sums['sha256']['trunk'].startswith('6c9edd5ee7913f23') and
          sums['sha256']['ple_q8_0'].startswith('537fac733dd30320') and
          sums['sha256']['draft']==RADIX,'GSQ-RCO file set')
    check('RTX 4060 Ti 16 GB' in source(PLE+'README.md'),'16 GB 4060 Ti')
    check('RTX 4070 Laptop 8 GB' in source(AUTO+'README.md'),'mobile Ada')
    original=data(AUTO+'runs.csv')
    split=data(PLE+'runs.csv')
    check(len(original)==72 and len(split)==54,'trial counts')
    check(checks['linux_GGUF']=='2298949351f0f3ee9b2d8b4006fcc7618aa0fe9284c77f957106ba83faa31de6',
          'Linux file with the earlier MTP refresh')
    for r in original + split:
        single=r['file'].startswith(AUTO)
        win=single and r['host']=='legion'
        kw = {}
        if single:
            check(int(r['generated'])==129, r)
            near(128000/float(r['decode_ms']),r['decode_tps'],.0002)
            h={'legion':'laptop4070','4060':'rtx4060ti','4070':'rtx4070','3090':'rtx3090'}[r['host']]
            newer=r['version']!='r7'
            kw.update(ver=r['version'],earlier=not newer,auto3Trial=True,
                      decodeMs=float(r['decode_ms']),promptMs=float(r['prefill_ms']),
                      task=r['input'],window=8448,
                      commit=checks['auto3_commit' if newer else 'production_commit'])
            description=('Windows' if win else 'Linux')+' · '+('Auto 3' if newer else 'release r7')
            if win:
                kw.update(ram=64,revision=ORIGINAL)
            else:
                kw.update(quant='AD-IQ2_XS · 22989493',
                          reason='The tested MTP head differs from the linked single-file download.')
        else:
            h={'3090':'rtx3090','4060':'rtx4060ti','4070':'rtx4070'}[r['gpu']]
            check((r['budget_gib'], r['io']) in {('16','direct'),('32','mmap')},r)
            kw.update(revision=sums['revision'],ver='Auto 3 · PLE test')
            description='Linux · '+r['budget_gib']+' GiB process limit · '+r['io']
        method={'mtp':'MTP','dflash2':'DFlash2','native':None}[r['mode']]
        if method=='DFlash2':
            kw.update(companion=0)
        task={'events':'event log','manual':'technical manual','code':'Python'}[r['input']]
        rep=r.get('rep',r.get('repeat'))
        emit([r], 'Auto 3', h=h,e='atomic',f='ac2' if win else None if single else 'gsstd3xxs',method=method,**kw,
             work='coding' if r['input']=='code' else 'technical',ctx=8192,outputTokens=129,
             tps=float(r['decode_tps']),pp=brief(r['prefill_tps']),
             test=f'{description} · {task} · {rep}/3 · {r["kv"]} KV')


def muse_profile(engine, device, selector=''):
    e, h = ENGINE[engine], DEVICES[device]
    mac = h=='m4max'
    low = h=='rtx3070'
    f = 'st200' if e=='basalt' else 'atstd4xs' if mac else 'ag7460'
    version = {'atomic':'RC1 Metal' if mac else 'Auto · CUDA tuning', 'mag':'0.3.56',
               'strata':'0.2.42 · Glimmer 0.1.94', 'basalt':'0.11.0',
               'llama':'b10809' if mac else 'b13368'}[e]
    kw = dict(e=e, h=h, f=f, m='muse30', ver=version, window=4096)
    if e!='basalt':
        kw['revision']=MUSE_REV
    if h in ('m4max','spark'):
        kw['ram']=VRAM[h]
    if low and e=='mag':
        return kw  # The automatic draft did not fit and was skipped.
    if e=='atomic' and selector=='MUSERP01':
        kw['method']='MUSERP01'
    elif low and e=='llama':
        kw['method']='ngram-mod'
    else:
        kw['method']='DFlash2'
        if e=='basalt':
            kw['steps']=16
        elif e=='llama':
            kw['companion']=6
            if not mac:
                kw['steps']=7
        elif e=='mag':
            kw['companion']=0 if mac else 1
        elif e=='strata':
            kw['companion']=2
        else:
            kw['companion']=0
    return kw


def muse():
    check('GSQ-RCO-7460M-IQ2_XXS_XS' in source('docs/MUSE_GLIMMER.md'), 'Muse files')
    check('STQ-2.00bpw-Attn2.50' in source(MUSE+'README.md') and
          'DFlash2 spec 16' in source(MUSE+'SHORT.md'), 'Basalt protocol')
    fields = ('device','engine','profile','selector','selected')
    summaries = {tuple(r[k] for k in fields):r for r in data(MUSE+'short.csv')}
    groups = group(data(MUSE+'short-requests.csv'),*fields)
    check(len(summaries)==len(groups)==42,'short group count')
    order = ['code-115','mmlu-11927','gsm-268','dialog-0','json-0',
             'code-52','mmlu-374','gsm-704','dialog-3','json-6']
    inputs = [494,245,208,218,197,250,274,193,210,199]
    for key, rs in groups.items():
        summary = summaries[key]
        device,engine,profile,selector,selected = key
        check({r['task']:int(r['prompt']) for r in rs} == dict(zip(order,inputs)) and len(rs)==10, key)
        rs.sort(key=lambda r:order.index(r['task']))
        for r in rs:
            check(r['reuse']=='0' and 32<=int(r['output'])<=500, key)
            near((int(r['output'])-1)*1000/float(r['tg_ms']),r['decode_tps'],.000001)
            near(int(r['prompt'])*1000/float(r['pp_ms']),r['prefill_tps'],.000001)
        pp=[float(r['prefill_tps']) for r in rs]
        tg=[float(r['decode_tps']) for r in rs]
        near(statistics.median(tg),summary['decode'])
        near(statistics.median(pp),summary['prefill'])
        near(sum(int(r['output'])-1 for r in rs)*1000/sum(float(r['tg_ms']) for r in rs),summary['aggregate'])
        main = selected=='1' or engine!='atomic-engine'
        note = 'Median of 10 · code, knowledge, math, dialogue, JSON · 193–494 tokens in'
        if engine=='atomic-engine':
            note += ' · '+profile
        emit(rs, '10 short prompts',tps=float(summary['decode']), pp=float(summary['prefill']),
             work='mixed',range=[min(tg),max(tg)],test=note,selected=main,
             museSuite='short', promptRates=tg, outputCounts=[int(r['output']) for r in rs],
             **muse_profile(engine,device,selector))
    fields=('hardware','engine','version','quant')
    summaries={tuple(r[k] for k in fields):r for r in data(MUSE+'results.csv')}
    groups=group(data(MUSE+'requests.csv'),*fields)
    check(len(summaries)==len(groups)==41,'code group count')
    order=['BigCodeBench/764','BigCodeBench/760','BigCodeBench/885']
    for key,rs in groups.items():
        summary=summaries[key]
        device,engine,version,quant=key
        hardware,capacity=device.split(' · ')
        check(VRAM[DEVICES[hardware]]==int(capacity.split()[0]),device)
        check(sorted(r['task'] for r in rs)==sorted(order),key)
        rs.sort(key=lambda r:order.index(r['task']))
        for r in rs:
            check(int(r['prompt'])==3584 and r['output']==summary['output_'+r['task'].split('/')[1]],r)
        tg=[float(r['decode_tok_s']) for r in rs]
        pp=[float(r['prefill_tok_s']) for r in rs]
        near(statistics.median(tg),summary['decode_tok_s'],.00501)
        near(statistics.median(pp),summary['prefill_tok_s'],.00501)
        atomic=engine.startswith('atomic-engine')
        direct=engine=='atomic-engine Auto' and hardware!='M4 Max'
        selected=not atomic or direct==(hardware in ('RTX 3070','RTX 3060'))
        kw=muse_profile('atomic-engine' if atomic else engine,hardware,'MUSERP01' if direct else '')
        if atomic:
            kw['ver']=version
        check(quant=={'ag7460':'GSQ-RCO-7460M-IQ2_XXS_XS','atstd4xs':'IQ4_XS',
                      'st200':'STQ-2.00bpw-Attn2.50'}[kw['f']],key)
        note='Median of 3 · BigCodeBench 764, 760 and 885 · 500 token cap'
        if hardware=='RTX 3070' and engine=='Strata':
            note+=' · restarted for 885'
        emit(rs,'BigCodeBench',ctx=3584,tps=float(summary['decode_tok_s']),pp=float(summary['prefill_tok_s']),
             work='coding',range=[min(tg),max(tg)],test=note,selected=selected,museSuite='coding',
             promptRates=tg,outputCounts=[int(r['output']) for r in rs], **kw)
    for kind in ('short','coding'):
        check(len({(r['e'],r['h']) for r in observations if r.get('museSuite')==kind and not r.get('otherProtocol')})==35,kind)


def deepseek():
    # A reduced routing policy can change the answer. Only six-expert runs
    # can supply the headline and participate in ranking or calibration.
    weights=json.loads(source('docs/ds41-r2-weights.json'))
    study=json.loads(source(QUALITY+'model.json'))
    check(all(study[k]==weights[k] for k in ('repo','revision','base','draft')),'DS41 weight identity')
    qa=data(QUALITY+'paired.csv')
    check(len({r['id'] for r in qa})==len(qa)==1264,'DeepSeek paired IDs')
    for prefix,label,want in [('m','MMLU-Pro',(1000,660,627)),('h','HumanEval',(164,143,149)),('g','GSM8K',(100,98,97))]:
        items=[r for r in qa if r['id'].startswith(prefix)]
        counts=[sum(int(r[k+'_ok']) for r in items) for k in ('full','b40')]
        check((len(items),*counts)==want,label)
        lose=sum(r['full_ok']=='1' and r['b40_ok']=='0' for r in items)
        gain=sum(r['full_ok']=='0' and r['b40_ok']=='1' for r in items)
        check(counts[1]-counts[0]==gain-lose,label)
        quality.append(dict(task=label,n=len(items),full=counts[0],micro=counts[1],lost=lose,gained=gain))
    sources['atomicRouting']=['Paired quality study', WEB+QUALITY+'README.md']
    raw=data(R21+'deepseek.csv')
    check(len(raw)==192,'DeepSeek requests')
    pairs=group(raw,'series','task')
    check(len(pairs)==96,'DeepSeek pairs')
    for (name,task),rs in pairs.items():
        check(len(rs)==2 and rs[0]['prompt_sha256']==rs[1]['prompt_sha256'],task)
        check((rs[0]['output_sha256']==rs[1]['output_sha256'])==(name=='swap40'),task)
    for (name,gpu,mode),rs in group(raw,'series','gpu','mode').items():
        check(len(rs)==32 and gpu==('4090' if name=='all32' else '5090'),name)
        elapsed=intervals=0
        for r in rs:
            check(117<=int(r['prompt_tokens'])<=267 and 1<int(r['generated'])<=2048, r['line'])
            dt=(int(r['generated'])-1)/float(r['decode_tok_s'])
            near(1000*dt,float(r['done_ms'])-float(r['ttft_ms']),.7)
            elapsed+=dt
            intervals+=int(r['generated'])-1
            r.update(prompt=r['prompt_tokens'],output=r['generated'])
        rate=round(intervals/elapsed,2)
        expected={('rylong','full'):31.22,('rylong','b40'):46.41,('all32','full'):24.19,
                  ('all32','b40'):35.17,('swap40','off'):47.40,('swap40','on'):50.84}
        check(rate==expected[name,mode],(name,mode,rate))
        passed=sum(r['recovered']=='True' for r in rs)
        strict=sum(r['correct']=='True' for r in rs)
        total=round(statistics.mean(float(r['done_ms']) for r in rs)/1000,2)
        limits='279.1 GiB' if name=='all32' else '120.4 GiB'
        route={'full':'6 experts','b40':'MICRO B40','off':'B40 · cache refresh off','on':'B40 · cache refresh on'}[mode]
        alt={} if mode=='full' else {'reason':'MICRO changes expert selection and output quality'}
        emit(rs,'DeepSeek · 32 tasks',h='rtx'+gpu,m='ds41',e='atomic',f='air2xxs',revision=weights['revision'],
             ver='R2 development build',tps=rate,work='mixed',window=8192,method='DSpark',companion=0,
             routeTest=mode,finalAnswers=passed,strictAnswers=strict,totalTime=total,
             test=f'{route} · {limits} process limit · 32 tasks · {strict} strict, {passed} final answers · mean {total} s', **alt)

    # The second experiment reused neither requests nor prompts from the
    # paired trial. It has one excluded warmup per process and two tasks.
    notes=source(RAM+'README.md')
    check('254 token intervals' in notes,'RAM timing convention')
    check('up to five draft tokens' in notes and '--n-cpu-moe 36' in notes
          and '--n-cpu-moe 39' in notes, 'RAM study draft and CPU expert placement')
    rows=data(RAM+'requests.csv')
    check(len(rows)==108,'RAM trial count')
    for (gpu,mode,limit),items in group(rows,'gpu','mode','ram_limit_gib').items():
        if '48 GiB' in gpu:
            continue
        check(gpu in ('RTX 5090','RTX 4090 24 GiB'),gpu)
        rs=[r for r in items if r['warmup']=='0']
        check(len(items)==3 and sorted(int(r['input_tokens']) for r in rs)==[41,52],mode)
        for r in rs:
            check(int(r['output_tokens'])==128,mode)
            r.update(task=r['prompt'],prompt=r['input_tokens'],output=r['output_tokens'],
                     tps=brief(127000/float(r['decode_ms'])))
        tps=round(254000/sum(float(r['decode_ms']) for r in rs),2)
        kw={}
        if mode.startswith('Strata'):
            kw.update(e='strata',ver='0.2.46 · d339af10',companion=1)
        elif mode.startswith('llama'):
            kw.update(e='llama',ver='b13813',companion=0)
            if gpu.startswith('RTX 4090'):
                kw.update(cpuMoe=39)
            else:
                kw.update(cpuMoe=36,steps=5)
        else:
            kw.update(e='atomic',ver='0db72ac36' if mode=='baseline' else 'R2 experiment',
                      companion=0,reason='MICRO B40 · different expert selection')
        emit(rs,'RAM study',h='rtx5090' if gpu=='RTX 5090' else 'rtx4090',m='ds41',f='air2xxs',
             method='DSpark',work='mixed',window=8192,revision=weights['revision'],tps=tps,**kw,
             test=f'{mode} · {limit} GiB process limit · JSON and Python · 41 and 52 in · 128 out each')



def render():
    def dump(value):
        return json.dumps(value,ensure_ascii=False,separators=(',',':'), allow_nan=False)
    tag='// Atomic Engine. Generated by tools/import-atomic.py.'
    stop='// End Atomic Engine.'
    out=[tag,'const ATOMIC_QUALITY='+dump(quality)+';']+[f'SRC.{k}={dump(v)};' for k,v in sources.items()]+['EVIDENCE.push(']
    out.extend('  '+dump(r)+',' for r in observations)
    out+=[');',stop,'','']
    path=ROOT/'evidence.js'
    old=path.read_text()
    marker='// DGX Spark. Generated by tools/import-spark.py.'
    check(old.count(marker)==1,marker)
    previous=old[old.index(tag):old.index(marker)] if tag in old else ''
    body=old.replace(previous or marker,'\n'.join(out)+('' if previous else marker))
    dest=io.StringIO()
    table=csv.writer(dest,lineterminator='\n')
    table.writerow(['Result','Device','Model','Engine','Build','Version','Draft method','Steps',
                    'Task','Input tokens','Output tokens','Generation ms','Decode tok/s','Cold tok/s',
                    'Group tok/s','Test','Excluded because','Profile','Source'])
    table.writerows(trials)
    for file,text in [(path,body),(ROOT/'audit/atomic.csv',dest.getvalue())]:
        if args.write:
            file.write_text(text)
        else:
            check(file.exists() and file.read_text()==text,'Rebuild '+file.name+' with --write')
    print(len(trials),'records,',len(observations),'results from',len(cached),'pinned files.',
          dict(Counter(r['e'] for r in observations if not r.get('reason'))))


def main():
    seven()
    five_linux()
    laptops()
    mac()
    auto3()
    muse()
    deepseek()
    render()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,help='optional release tree or cache directory')
    parser.add_argument('--write',action='store_true',help='refresh the local evidence and CSV')
    args=parser.parse_args()
    quality=[]
    sources, observations, cached, trials, used = {}, [], {}, [], set()
    main()
