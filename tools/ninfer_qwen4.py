"""Qwen4 STQ tests. Only single-request measurements enter the comparison."""
import re

GUIDE = 'docs/qwen4-validation.md'
GENERIC = {'OrbitQuant STQ, 3 bits': 'nist3q', 'OrbitQuant STQ, 4.5 bits': 'nist45q',
           'GSQ-RCO IQ3_S': 'nigs3q', 'UD-IQ4_XS': 'niud4xsq', 'QUASAR IQ2_S': None}


def parts(s):
    return [x.strip() for x in s.strip('|').split('|')]


def number(x):
    return float(x.replace(',', ''))


def metrics(text, require):
    lines = text.splitlines()
    require('145,149 tokens' in lines[338] and 'BF16 table' in lines[339], 'Qwen4 quality protocol')
    results = {}
    for i, recipe, label in [
            (347, 'nigs2q', 'GSQ-RCO IQ2_S'), (349, 'nist3q', 'OrbitQuant STQ, 3 bits'),
            (353, 'nigs3q', 'GSQ-RCO IQ3_S'), (354, 'nigq3kq', 'GSQ-RCO Q3_K'),
            (355, 'niud4xsq', 'Unsloth UD-IQ4_XS'), (356, 'nist45q', 'OrbitQuant STQ, 4.5 bits'),
            (357, 'nigq4ksq', 'GSQ-RCO Q4_K_S'), (358, 'niud4kmq', 'Unsloth UD-Q4_K_M')]:
        title, _, kl, agree = parts(lines[i-1].replace('**', ''))
        require(title == label and agree.endswith(' %'), title)
        results[recipe] = dict(study='niQ4', kl=number(kl), agree=number(agree.split()[0]), targets=145149)
    return results


def qwen4_tests(text, require):
    lines = text.splitlines()
    out = []
    cards = {'RTX 4090': 'rtx4090', 'RTX 5090': 'rtx5090', 'RTX 3090': 'rtx3090',
             'RTX 5060 Ti 16 GB': 'rtx5060', 'RTX 5070': 'rtx5070-12gb'}

    def add(i, chip, quant, f, draft, task, speed, *, window, ctx=None, limit=None, pp=None, first=None,
            where='GPU', memory=None, cache=None, share=None, run=None):
        name = chip.split(' (')[0]
        excluded = 'GPU outside device list' if name not in cards else 'Build outside release catalog' if not f else None
        require(speed > 0 and draft in ('none', 'default') and (not ctx or ctx < window), (i, chip, f))
        out.append((i, dict(m='qwen4', h=cards.get(name), e='ninfer', f=f, gpu=chip, quant=quant,
                            placement=where, window=window, draft=draft if draft != 'none' else None,
                            task=task, prompt_tokens=ctx, output_limit=limit, decode_tps=speed,
                            first_token_ms=round(first*1000) if first else None, prompt_tps=pp,
                            gpu_memory_gib=memory, expert_cache=cache, dma_share=share, run=run, excluded=excluded)))

    require('BF16 table' in lines[374] and '256 new tokens' in lines[374] and
            '4,100 tokens' in lines[377] and '64,000 tokens' in lines[377], 'RTX 4090 STQ protocol')
    for i in range(380, 390):
        label, mode, mem, t1, p1, d1, t2, p2, d2, story, code = parts(lines[i-1])
        for task, ctx, first, pp, rate in [
                ('Story', None, None, None, story), ('Code', None, None, None, code),
                ('Document', 4100, t1, p1, d1), ('Document', 64000, t2, p2, d2)]:
            add(i, 'RTX 4090', label, GENERIC[label], mode, task, number(rate), window=65536, ctx=ctx,
                limit=256, pp=number(pp) if pp else None, first=number(first.split()[0]) if first else None,
                memory=number(mem.split()[0]))
    require('--no-ngram-table' in lines[397] and '16,384 tokens' in lines[397] and
            'repeat parts of the prompt' in lines[398], 'STQ no table')
    for i in range(403, 414):
        card, placement, mode, story, code, doc, pp = parts(lines[i-1])
        for task, speed in [('Story', story), ('Code', code), ('Document', doc)]:
            add(i, card, 'STQ 3 · no table', 'nist3qnone', mode, task, number(speed), window=16384,
                ctx=4000 if task == 'Document' else None, pp=number(pp) if task == 'Document' else None,
                where='GPU' if placement == 'GPU' else 'Host')
    # The IQ4_NL table, cache limit and expert placement are explicit.
    # Auto is a policy. On a fast bus it can choose the GPU alone.
    require('seven greedy answers' in lines[417] and 'IQ4_NL table' in lines[417] and
            '32,768 tokens' in lines[417] and 'January 2, 2027' in lines[418], 'STQ expert settings')
    for i in range(423, 429):
        title, placement, cache, gpu, auto = parts(lines[i-1])
        card = title if title != 'the same' else card
        require(cache in ('automatic', '3,500 MiB') and card.split(' (')[0] in cards, title)
        for share, cell in [('1', gpu), ('auto', auto)]:
            for run, rate in enumerate(cell.split(', '), 1):
                add(i, card, 'STQ 3 · IQ4_NL', 'nist3qt4', 'default', 'Seven answers', number(rate),
                    window=32768, where='Host' if placement == 'host memory' else 'Disk',
                    cache='auto' if cache == 'automatic' else '3500', share=share, run=run)
    require(len(out) == 96 and sum(not r['excluded'] for _, r in out) == 67, 'STQ scope')
    return out
