"""Independent single-GPU tests collected in the pinned NInfer-all guide.

The same quant can be repacked with a different vision encoder or drafter.
Retain that distinction. Workstation names, forks and multiple GPUs are not
substituted for hardware and engines in the selector.
"""
import re

FIELD = 'docs/performance/field-reports.md'
Q27 = 'ISTA-DASLab/Qwen3.8-27B-GSQ-RCO-GGUF'
Q27_FILE = 'Qwen3.8-27B-GSQ-RCO-IQ3_S-mtp.gguf'
Q27_SHA = '58fd826723939933dc86f45b7fe04545cbc2de1c70f6fe2cdd3858c87a98c12f'


def verify_original(checks, cache):
    for rev in ['d562806dbafae37109975e970aae91b43e73b440', 'b00a77081c17303af762b6166ebfe0f07d0bfc90']:
        entries = checks.registry_files(Q27, rev, cache)
        entry = next(x for x in entries if x['rfilename'] == Q27_FILE)
        checks.require(entry['lfs']['sha256'] == Q27_SHA and entry['size'] == 12120016960, rev)


def num(s):
    return float(s.replace(',', ''))


def field_records(text, require):
    lines = text.splitlines()
    records = []

    def cells(i):
        line = lines[i-1]
        require(line.startswith('|') and line.endswith('|'), i)
        return [field.strip() for field in line.strip('|').split('|')]

    def check(i, *tokens):
        require(all(token in lines[i-1] for token in tokens), (i, tokens))

    def report(i, tps, task, *, work='mixed', method=None, steps=None, window=None,
               timing=None, ctx=None, where=None, kv=None, label=None, **details):
        require(tps > 0 and (ctx is None or not window or ctx < window), (i, tps, ctx, window))
        row = dict(m=m, e='ninfer', h=h, f=f, study='github/'+author.lower(), niField=issue, niTask=task,
                   reportOrigin=f'https://github.com/iamwavecut/ninfer-all/issues/{issue}', tps=tps,
                   work=work, draft=bool(method), test=label or task, **details)
        for key, value in (('ctx', ctx), ('pp', timing), ('kvType', kv), ('window', window), ('niPlace', where),
                           ('method', method), ('draftSteps', steps)):
            if value is not None:
                row[key] = value
        if ctx and ctx > 8192:
            row['long'] = True
        if where == 'Host':
            row['offload'] = True
        records.append((i, author, row))
        return row

    # The 5070 Ti author converted the text and MTP sections. The 5080
    # author included more components. They tested the same GSQ text quant.
    for issue, author, h, first, last, windows, kv, binary in [
            (111, 'NickWalters', 'rtx5070', 102, 107, [98304, 122880, 122880], 'RK4V4-E8', 'c04ea31'),
            (270, 'dzaurov', 'rtx5080', 227, 233, [106496, 163840], 'RK4V4', 'bdb141f4')]:
        win = issue == 111
        m = 'qwen27'
        check(78 if win else 209, Q27_FILE)
        check(76 if win else 207, binary)
        check(86 if win else 216, kv.lower())
        check(93, 'same GGUF', 'q4_0', 'no MTP')
        for i in range(first, last+1):
            length, *cols = cells(i)
            require(len(cols) == len(windows) and length.endswith('K'), i)
            # The published K labels are rounded. Never use them as
            # exact counts for memory or interpolation checks.
            for j, (col, window) in enumerate(zip(cols, windows)):
                if not col:
                    continue
                llama = j == 2
                f = 'gs3mtp' if llama else 'nigs3'
                for repeat, rates in enumerate(col.split(' · '), 1):
                    pp, speed = map(num, rates.split(' / '))
                    note = 'Windows 11' if win else 'WSL2 · other CPU tasks running'
                    row = report(i, speed, 'Code summary', work='summary', label='Code summary · '+length+' input',
                                 timing=pp, window=window, where='GPU', kv='Q4_0' if llama else kv,
                                 method='MTP' if j == 0 else None, steps=3 if j == 0 else None,
                                 trial=repeat, niLength=length, long=float(length[:-1]) > 8,
                                 hardwareNote=note, earlier=not win, outputTokens=512, ram=32 if win else 24)
                    if llama:
                        row.update(e='llama', ver='b10930')
                    else:
                        row.update(commit=binary, niConverted=True)
    # Only the stock WSL2 image is a point observation. Published ranges
    # have no inferred average. Custom serving patches stay out of ranking.
    m, h, f, issue, author = 'ink', 'rtx3060', 'nigs2', 500, 'NeuroCloud-Activate'
    check(767, 'GSQ-RCO IQ2_S')
    check(772, '--loop-kv last-full', '--expert-cache-mib 4480')
    check(776, '3,038-token prompt')
    for i in range(780, 784):
        name, prefill, first, rate = cells(i)
        parts = list(map(num, rate.split(' to ')))
        row = report(i, sum(parts)/len(parts), 'WSL2 prompt', ctx=3038, where='Host', window=32768, kv='RK4V4',
                     method='DFlash2', steps=6, niConverted=True, niLoop='last-full' if i < 782 else 'per-pass',
                     commit=re.search(r'[a-f0-9]{12}', name)[0], expertMiB=4480, label='WSL2 · '+name.replace('`', ''))
        if len(parts) == 1:
            row.update(pp=num(prefill), niTTFT=round(num(first)*1000))
        else:
            row.update(range=parts, onlyRange=True)
        if i >= 782:
            row['reason'] = 'Custom server patch'
    h, f, issue, author = 'rtx3070ti', 'niud4xs', 451, 'cedrik-fuoco'
    check(737, 'Inkling-2-Mini-UD-IQ4_XS-ninfer-v3.ninfer')
    check(751, '52.4 tok/s', '512-token answer')
    check(753, '409 tok/s', '20 to 33 tok/s')
    for i, rate in [(751, 52.4), (753, 26.5)]:
        row = report(i, rate, 'Windows 11', where='Host', kv='RK4V4', window=243200, commit='83e37de',
                     ctx=168201 if i == 753 else None, label='Windows 11 · older build without CUDA Graphs')
        if i == 753:
            row.update(range=[20, 33], onlyRange=True, pp=409, work='retrieval')
        else:
            row['outputTokens'] = 512
    h, f, issue, author = 'rtx5070-12gb', 'niud4xs', 444, 'Vikrant-Aleph'
    check(802, 'Inkling-2-Mini-UD-IQ4_XS-ninfer-v3.ninfer')
    check(822, '16,494,910,976', '17,230,821,888')
    for i, ctx in [(819, 0), (820, 10000)]:
        for j, cell in enumerate(cells(i)[1:]):
            mean, *sd = map(num, cell.split(' ± '))
            row = report(i, mean, 'Eager decode', ctx=ctx, where='Host', kv='BF16', window=10240, outputTokens=128,
                         ver=['2026-11-22.5', '2026-11-27.5'][j], earlier=not j, ram=32,
                         label='CUDA Graphs off · '+('without drafter in file' if not j else 'three runs · ±'+str(sd[0])))
            if j:
                row['trials'] = 3
    # The second author used a different file, UD-Q4_K_XL. It is
    # absent from the current catalog and does not map to UD-IQ4_XS.
    h, f, issue, author = 'rtx4080s', 'niud3xl', 562, 'phyrexia'
    check(930, 'Inkling-2-Mini-UD-Q3_K_XL-ninfer-v3.ninfer')
    check(938, 'Medians of the three repeats')
    for i, spec in enumerate((None, 'DSpark', 'DFlash2'), 942):
        kind, short, long, peak = cells(i)
        require((spec or 'none') in kind, kind)
        for ctx, cell in [(512, short), (4096, long)]:
            pp, rate = map(num, cell.split(' / '))
            report(i, rate, 'Code review', work='coding', ctx=ctx, where='GPU', window=8192, kv='MXFP8',
                   timing=pp, method=spec, steps=5 if spec else None, serverMiB=int(num(peak.split()[0])),
                   outputLimit=129, trials=3, ver='2026-11-29.6', hardwareNote='PCIe 3.0 ×4',
                   label='Synthetic review · median of three', otherProtocol=ctx == 512)
    m, h, f, issue, author = 'qwen4', 'rtx5070-12gb', 'nigs3qt4', 693, 'dev-gvs'
    check(1034, 'GSQ-RCO IQ3_S', 'IQ4_NL')
    check(1035, 'rk8v4', '8192', '409600')
    check(1038, '384 greedy tokens')
    for i, method, steps, floor in [(1043, None, None, None), (1044, 'DFlash2', 6, .6), (1045, 'MTP', 3, .5)]:
        kind, v3, v4 = cells(i)
        require((method or 'none') in kind, kind)
        for j, cell in enumerate((v3, v4)):
            row = report(i, num(cell), 'Greedy answer', method=method, steps=steps, kv='RK8V4', where='Host',
                         window=409600, trials=2, ver=f'2026-12-07.{j+3}', earlier=not j, outputTokens=384,
                         hostTable=True, ram=96, label='Mean of two · table and experts in RAM')
            if floor:
                row['niFloor'] = floor
    m, h, f, issue, author = 'nano', 'rtx5090', 'nimx', 955, 'sersol-ai'
    check(1253, 'NemoChonk-Nano-95B-A7B-Preview-MXFP4-ninferall-v4.ninfer')
    check(1260, 'three runs', '--no-thinking')
    for i in (1265, 1266):
        mode, rates, pp, ttf = cells(i)
        decode, prompt, latency = [list(map(num, s.rsplit(' ', 1)[0].split(' / '))) for s in (rates, pp, ttf)]
        for j, length in enumerate(['4K', '32K', '128K']):
            report(i, decode[j], 'Filler prompt', where='Host', window=262144, outputTokens=256, trials=3,
                   method='MTP' if mode == 'MTP 2' else None, steps=2 if mode == 'MTP 2' else None,
                   niTTFT=round(latency[j]*1000), timing=prompt[j], niLength=length, long=j > 0,
                   ver='2026-12-17.5', ram=64, earlier=True, hardwareNote='500 W · four slots, one request',
                   label=length+' input · median of three · thinking disabled')
    h, f, issue, author = 'rtx4090', 'nist3', 1574, 'ppgsew'
    check(1395, 'OrbitQuant STQ 3-bit')
    check(1413, '64K window', '4,281-token prompt')
    check(1414, '256-token answer', '130 of 189 drafts')
    report(1414, num(re.search(r'([\d.]+) tok/s', lines[1413])[1]), 'Low effort', method='Drafting', ctx=4281,
           where='Host', window=65536, ver='2026-12-28.13', ram=96, outputTokens=256, niTTFT=1200,
           label='Windows 11 · 130/189 drafts accepted · method unspecified')
    for i, ver in [(1406, '2026-12-28.13'), (1428, '2026-12-28.15')]:
        report(i, num(cells(i)[-1]), 'Repeated text', where='Host', kv='FP8', ctx=135504, window=262144,
               ver=ver, ram=96, label='Vision enabled · median of three repeats', otherProtocol=True)
    for line, author, row in records:
        section = text.split(f'issues/{row["niField"]})')[0]
        require(len(section) < len(text) and author.lower() in section[-400:].lower(), (author, line))
    return records
