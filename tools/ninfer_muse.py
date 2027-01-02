"""Read the single-user Muse Glimmer tables in NInfer-all's engine guide.

Server runs and CLI runs have different output protocols. Keep the latter
in the audit with the publisher's warning about prewritten control tokens.
"""
from collections import Counter
import re

# Earliest releases of the named artifacts. Check both the original and
# current downloads. A test that names only a date has no binary version.
INITIAL = {
    'gsq-rco-iq2_xs': 'a782291922e79ba685e73df1ed38ac187c7f7676',
    'gsq-rco-iq2_s': '0409ea5990956405bb798e22482aecc5171e5024',
    'gsq-rco-iq3_xxs': '72b5daee362d11aa999b7fe622607fba7b1cb240',
    'nvfp4': 'c3a27c8457513ec4b5a8eb5a1c33af1f8a5b8118',
    'orbitquant-stq-3.3bit': '1b94183ea70d5498b59fd5d2a7aedb60745dac80',
    'orbitquant-stq-4bit': 'c07ae28e1fe8dc53ce2720d26dd7551aa7e92a5c',
}
CHIPS = {
    'RTX 3060': 'rtx3060', 'RTX 3090': 'rtx3090', 'RTX 4090': 'rtx4090',
    'RTX 5090': 'rtx5090', 'RTX PRO 6000 Server': 'pro6000server', 'RTX 4080 SUPER 16 GB': 'rtx4080s',
}
STQ = {'STQ, 3.3 bits': 'orbitquant-stq-3.3bit', 'STQ, 4 bits': 'orbitquant-stq-4bit',
       'NVFP4': 'nvfp4', 'GSQ-RCO IQ3_XXS': 'gsq-rco-iq3_xxs'}
DESCRIPTION = {
    'museCli': 'December 22 · CLI', 'museServer': 'December 22–23 · server',
    'museGSQ': 'December 23 · GSQ', 'museSTQ': 'December 27–28 · STQ',
}


def num(s):
    return float(s.replace(',', ''))


def elapsed(s):
    total = sum(float(count)*{'h': 3600, 'min': 60, 's': 1}[unit]
                for count, unit in re.findall(r'([\d.]+) (h|min|s)', s))
    return round(total*1000)


def glimmer_tests(text, require):
    lines = text.splitlines()
    rows = []

    def cells(i):
        return [x.strip().strip('`') for x in lines[i-1].strip('|').split('|')]

    def add(i, protocol, chip, build, assisted, speed, ctx=None, *, task='Document', version=None,
            window=65536, output=256, first=None, prompt=None, memory=None, kv=None, steps=None):
        gpu = re.split(r', | \(', chip)[0]
        card = CHIPS.get(gpu)
        if not card:
            require(gpu.startswith(('Tesla ', 'A100 ')), chip)
        if speed == '—':
            return
        require(build in INITIAL and num(speed) > 0 and (not ctx or ctx < window), (i, build, speed))
        excluded = 'GPU outside device list' if not card else None
        if protocol == 'museCli':
            excluded = '25 of 128 tokens were control tokens written in one pass'
        trial = dict(h=card, m='muse30', e='ninfer', version=version, gpu=chip, kv=kv,
                     placement='GPU', draft='DFlash2' if assisted else None, steps=steps,
                     task=task, prompt_tokens=ctx, output_tokens=output, decode_tps=num(speed),
                     first_token_ms=elapsed(first) if first else None, prompt_tps=num(prompt) if prompt else None,
                     window=window, gpu_memory_gib=memory, protocol=protocol, excluded=excluded)
        require(first is None or trial['first_token_ms'] > 0, i)
        rows.append((i, build, trial))

    # December 22. The vendor explicitly warns against treating these as steady decode.
    require('25 of the 128 tokens' in lines[1145] and 'in one pass' in lines[1146] and
            'Four drafts' in lines[1110], 'CLI control tokens')
    for i in range(1113, 1136):
        title, kv, n, first, prompt, plain, draft = cells(i)
        chip = title or chip
        ctx = int(num(n))
        for assisted, speed in enumerate((plain, draft)):
            add(i, 'museCli', chip, 'gsq-rco-iq3_xxs', assisted, speed, ctx,
                kv=kv.upper(), window=65536 if ctx < 65536 else 1048576, output=128,
                steps=4 if assisted else None, first=None if assisted else first, prompt=None if assisted else prompt)
    require('slower decode shown' in lines[1147] and 'F16 cache' in lines[1147], 'Server conditions')
    for i in range(1153, 1160):
        title, n, first, prompt, plain, draft = cells(i)
        chip = title or chip
        for assisted, speed in enumerate((plain, draft)):
            add(i, 'museServer', chip, 'gsq-rco-iq3_xxs', assisted, speed, int(num(n)), kv='F16',
                first=None if assisted else first, prompt=None if assisted else prompt)

    require('release 2026-12-23.1' in lines[1265] and 'the slower decode shown' in lines[1265] and
            'the same requests and release' in lines[1283], 'GSQ conditions')
    for i in range(1270, 1277):
        title, window, spec, mem, n, first, prompt, speed = cells(i)
        if title:
            build, assisted = 'gsq-rco-'+title.lower(), spec == 'default'
            size, memory = int(num(window)), num(mem.split()[0])
            require(spec in ('default', 'none'), i)
        add(i, 'museGSQ', 'RTX 3060, 170 W', build, assisted, speed, int(num(n)), version='2026-12-23.1',
            window=size, first=first, prompt=prompt, memory=memory)
    for i in range(1288, 1294):
        title, mem, n, first, prompt, plain, draft = cells(i)
        if title:
            build = 'gsq-rco-'+title.lower()
            with_draft, without = map(float, mem.removesuffix(' GiB').split(' and '))
        for assisted, speed in enumerate((plain, draft)):
            add(i, 'museGSQ', 'RTX 4090, 450 W', build, assisted, speed, int(num(n)), version='2026-12-23.1',
                first=None if assisted else first, prompt=None if assisted else prompt,
                memory=with_draft if assisted else without)

    require('slower of two runs' in lines[1344] and '4,226 tokens' in lines[1346] and
            '64,130 tokens' in lines[1346] and 'Story' in lines[1346] and 'Code' in lines[1346], 'STQ conditions')
    for i in range(1349, 1357):
        title, spec, mem, f1, p1, t1, f2, p2, t2, story, code = cells(i)
        require(spec in ('default', 'none'), i)
        for task, ctx, first, prompt, speed in (
            ('Document', 4226, f1, p1, t1), ('Document', 64130, f2, p2, t2),
            ('Story', None, None, None, story), ('Code', None, None, None, code),
        ):
            add(i, 'museSTQ', 'RTX 4090, 450 W', STQ[title], spec == 'default', speed, ctx,
                task=task, first=first, prompt=prompt, memory=num(mem.split()[0]))
    require('4-bit build with 16,384' in lines[1364] and 'After 4,000 tokens' in lines[1366], 'STQ 4-bit')
    for i in range(1369, 1373):
        chip, spec, story, code, doc, prompt = cells(i)
        require(spec in ('default', 'none'), i)
        for task, speed in (('Story', story), ('Code', code), ('Document', doc)):
            add(i, 'museSTQ', chip, STQ['STQ, 4 bits'], spec == 'default', speed, 4000 if task == 'Document' else None,
                task=task, prompt=prompt if task == 'Document' else None, window=16384, output=None)
    counts = Counter(t['protocol'] for _, _, t in rows)
    require(counts == dict(museGSQ=19, museCli=43, museServer=14, museSTQ=44), counts)
    return rows
