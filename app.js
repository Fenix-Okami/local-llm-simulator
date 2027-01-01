{
const $ = id => document.getElementById(id);
const fmt = n => n >= 100 ? Math.round(n).toString() : n >= 10 ? n.toFixed(1).replace(/\.0$/, '') : n >= .95 ? n.toFixed(1) : n.toFixed(2);
const gbs = n => n >= 1000 ? (n / 1000).toFixed(2) + ' TB' : n >= 100 ? Math.round(n) + ' GB' : n.toFixed(1) + ' GB';
const link = k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]}</a>`;
const hot = self.claude?.hot;
const S = {t: 'gpu', h: 'rtx4090', e: 'llama', m: 'qwen27', q: 'q4', ram: 64, tab: 'quant', b: 'gpqa', os: /Mac/.test(navigator.platform) ? 'mac' : /Win/.test(navigator.platform) ? 'win' : 'linux', motion: !matchMedia('(prefers-reduced-motion: reduce)').matches};
const P = (m, q = S.q) => plan(S.t, S.h, m, q, S.e, S.ram);
let cur, playing = true;
const tooSlow = p => p.why === 'slow' && (S.t === 'ssd' || !(p.parts?.[2] > 0));

// ---------- buttons ----------
const btn = (k, on, art, body, cls = '') => `<button type="button" class="b ${cls}" data-k="${k}" aria-pressed="${on}">${art}${body}</button>`;
const two = (a, b) => `<span class="w"><b>${a}</b><small>${b}</small></span>`;
// Redraw a row only when its choices change, so pressing a button never rebuilds it
function fill(id, keys, on, make) {
  const el = $(id), sig = keys.join();
  if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.innerHTML = keys.map(make).join(''); [...el.children].forEach((c, i) => { c.classList.add('in'); c.style.animationDelay = i * 35 + 'ms'; }); }
  for (const c of el.children) c.setAttribute('aria-pressed', String(c.dataset.k === String(on)));
}
const click = (id, f) => { $(id).onclick = e => { const b = e.target.closest('.b'); if (b) f(b.dataset.k); }; };

function set(p) {
  Object.assign(S, p);
  const T = TYPES[S.t];
  if (p.t) { [S.h, S.e, S.m] = T.home; if (T.ram) S.ram = T.ram; if (S.t === 'mac') S.os = 'mac'; else if (S.os === 'mac') S.os = 'win'; }
  if (!enginesOf(S.t, S.h).includes(S.e)) S.e = T.home[1];
  // A new engine may not support the model: move to the first one that runs
  if ((p.e || p.h) && P(S.m).why === 'engine') S.m = PICK.find(m => P(m).place === 'fit') || PICK.find(m => P(m).place !== 'no') || S.m;
  render();
}

// ---------- the model groups ----------
const ORDER = {fit: 'm1', ram: 'm2', ssd: 'm2', no: 'm3'};
for (const m of PICK) $('m3').insertAdjacentHTML('beforeend', btn(m, false, ic(MICON[m]), `${two(MODELS[m].n, '')}<span class="v"></span>`));
const MB = Object.fromEntries([...$('m3').children].map(b => [b.dataset.k, b]));
function models() {
  const T = TYPES[S.t], all = PICK.map(m => [m, P(m)]), was = new Map(PICK.map(m => [m, MB[m].getBoundingClientRect()]));
  const where = ([, p]) => p.why === 'engine' ? 'm4' : ORDER[p.place];
  for (const g of ['m1', 'm2', 'm3', 'm4']) {
    const L = all.filter(x => where(x) === g), el = $(g);
    L.forEach(([m], i) => { if (el.children[i] !== MB[m]) el.insertBefore(MB[m], el.children[i] || null); });
    el.parentElement.hidden = g === 'm4' && !L.length;
    $('n' + g[1]).textContent = L.length ? '' : 'None with this setup';
  }
  for (const [m, p] of all) {
    const b = MB[m]; b.setAttribute('aria-pressed', String(m === S.m));
    b.querySelector('small').textContent = p.gb ? `${gbs(p.gb)}${p.q && p.q !== S.q && !MODELS[m].only4 ? ' at ' + Q[p.q].n : ''}` : gbs(sizeOf(m, quantsOf(m).includes('q4') ? 'q4' : quantsOf(m)[0]));
    b.querySelector('.v').innerHTML = p.place === 'no' ? (p.why === 'engine' ? '' : tooSlow(p) ? 'Too slow' : 'Too big') : `${p.kind === 'run' ? '' : '~'}${fmt(p.tps)}<small>tok/s</small>`;
  }
  $('g1').textContent = T.g[0]; $('g2').textContent = T.g[1]; $('g3').textContent = T.g[2]; $('g4').textContent = `Not supported by ${ENG[S.e].n}`;
  $('g2i').innerHTML = ic(S.t === 'gpu' ? 'ram' : 'ssd');
  // Buttons that changed group slide from their old place to the new one
  if (S.motion && models.done) for (const m of PICK) { const a = was.get(m), z = MB[m].getBoundingClientRect(), x = a.left - z.left, y = a.top - z.top; if (a.width && (Math.abs(x) > 1 || Math.abs(y) > 1)) MB[m].animate([{transform: `translate(${x}px,${y}px)`}, {transform: 'none'}], {duration: 480, easing: 'cubic-bezier(.2,.9,.2,1)'}); }
  models.done = 1;
}
$('g1i').innerHTML = ic('fit'); $('g3i').innerHTML = ic('no'); $('g4i').innerHTML = ic('off');

// ---------- the circuit trace from tier to tier ----------
function trace(redraw) {
  const box = $('picker'), at = el => { let x = 0, y = 0, n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return {l: x, x: x + Math.min(el.offsetWidth / 2, 60), t: y, b: y + el.offsetHeight}; };
  const row = id => { const r = $(id).closest('.tier'); let y = 0, n = r; while (n && n !== box) { y += n.offsetTop; n = n.offsetParent; } return y; };
  const pts = ['t1', 't2', 't3'].map(id => $(id).querySelector('[aria-pressed=true]')).concat(MB[S.m]).map(at);
  const gap = ['t2', 't3', 'm1'].map(row), phone = innerWidth <= 760;
  // The last leg runs down the gutter beside the model list, so it never crosses a label
  const left = phone ? -8 : at($('m1').closest('.tier').lastElementChild).l - 9;
  const d = pts.slice(1).map((p, i) => { const a = pts[i];
    if (i === 2) { const y = gap[2] - (phone ? 12 : 15), side = p.l - left < 12, end = side ? `V${(p.t + p.b) / 2 - 8}L${left + 8} ${(p.t + p.b) / 2}H${p.l + 4}` : `V${p.t - 13}L${left + 8} ${p.t - 5}H${p.x - 4}L${p.x} ${p.t - 1}V${p.t + 4}`; return `M${a.x} ${a.b - 4}V${y - 8}L${a.x - 8} ${y}H${left + 8}L${left} ${y + 8}${end}`; }
    const y = gap[i] - (phone ? 12 : 15), dx = p.x - a.x, c = Math.min(8, Math.abs(dx) / 2), s = Math.sign(dx);
    return Math.abs(dx) < 2 ? `M${a.x} ${a.b - 4}V${p.t + 4}` : `M${a.x} ${a.b - 4}V${y - c}L${a.x + c * s} ${y}H${p.x - c * s}L${p.x} ${y + c}V${p.t + 4}`; });
  const T = $('trace'); T.innerHTML = d.map(x => `<path d="${x}"/><path class="pulse" d="${x}" visibility="hidden"/>`).join('');
  if (!S.motion) return;
  const speed = cur.tps ? Math.min(2600, Math.max(420, 2600 - 750 * Math.log10(Math.max(1, cur.tps)))) : 0;
  T.querySelectorAll('path').forEach((p, i) => { const L = p.getTotalLength(), k = i >> 1;
    if (i % 2 === 0) { if (redraw) { p.style.strokeDasharray = L; p.animate([{strokeDashoffset: L}, {strokeDashoffset: 0}], {duration: 260, delay: k * 150, fill: 'backwards'}); } }
    else if (speed) { p.setAttribute('visibility', 'visible'); p.style.strokeDasharray = `10 ${L + 20}`; p.animate([{strokeDashoffset: 10}, {strokeDashoffset: -L}, {strokeDashoffset: -L}], {duration: speed * 3, iterations: Infinity, delay: k * speed + 500, fill: 'backwards', easing: 'linear'}); p.getAnimations()[0]?.effect.setKeyframes([{strokeDashoffset: 10, offset: 0}, {strokeDashoffset: -L - 10, offset: .34}, {strokeDashoffset: -L - 10, offset: 1}]); } });
}

// ---------- the simulator ----------
const TEXT = `When you press enter, your words are split into tokens. A token is a short piece of text, often a whole word and sometimes part of one. The model first reads your prompt, then it writes.

To pick each new token, the processor reads every active weight of the model from memory. That is why memory bandwidth, and not the number of cores, usually sets the speed you see here.

You can go faster in three ways. Use memory with more bandwidth. Store each weight in fewer bits, so there is less to read. Or choose a mixture of experts, which has many weights but uses only a few of them for each token.

When the model does not fit next to the processor, part of it waits in system memory or on the SSD. Good engines keep the busy experts close and fetch the rest only when they are needed.

Nothing here leaves your machine. There is no account, no queue and no monthly bill.

`;
const TOK = TEXT.match(/\s*[A-Za-z]{1,7}|\s*[^A-Za-z\s]|\s+/g), GOAL = 500, sim = {t: 0, n: 0, tps: 0};
function restart() { sim.t = sim.n = 0; $('old').textContent = $('hot').textContent = ''; $('prog').style.transform = 'scaleX(0)'; }
function tick(dt) {
  if (!sim.tps || !playing || sim.n >= GOAL) return;
  sim.t += Math.max(0, dt); const want = Math.min(GOAL, Math.floor(sim.t * sim.tps));
  if (want > sim.n) { sim.n = want; const from = Math.max(0, want - 130), cut = Math.max(from, want - Math.max(1, Math.ceil(sim.tps / 14))), j = (a, b) => { let s = ''; for (let i = a; i < b; i++) s += TOK[i % TOK.length]; return s; };
    $('old').textContent = j(from, cut); $('hot').textContent = j(cut, want); $('prog').style.transform = `scaleX(${want / GOAL})`; }
  $('phase').textContent = sim.n >= GOAL ? `500 tokens in ${dur(GOAL / sim.tps)}` : `${sim.n} of 500 tokens, ${sim.t.toFixed(1)} s`;
}
const dur = s => s >= 5400 ? (s / 3600).toFixed(1) + ' hours' : s >= 90 ? (s / 60).toFixed(1) + ' minutes' : s.toFixed(1) + ' seconds';
function tween(el, to) { cancelAnimationFrame(el._r); const from = el._v || 0, t0 = performance.now(); el._v = to; if (!S.motion) { el.textContent = fmt(to); return; }
  const f = t => { const p = Math.min(1, Math.max(0, (t - t0) / 500)), k = 1 - (1 - p) ** 3; el.textContent = fmt(from + (to - from) * k); if (p < 1) el._r = requestAnimationFrame(f); }; f(t0); }

// ---------- the result ----------
function result() {
  const p = cur, M = MODELS[S.m], ok = p.place !== 'no', H = HW[S.h], n = name(S.h), E = ENG[S.e];
  $('out').className = p.place;
  $('who').innerHTML = `<span>${devArt(S.h)}${n}</span><span>${ic(S.e)}${E.n}</span><span>${ic(MICON[S.m])}${M.n}${p.q ? ', ' + Q[p.q].n : ''}</span>`;
  $('unit').hidden = !ok;
  if (ok) tween($('num'), p.tps); else { cancelAnimationFrame($('num')._r); $('num')._v = 0; $('num').textContent = p.why === 'engine' ? 'Not supported' : tooSlow(p) ? 'Too slow' : 'Too big'; }
  const r = p.run, c = p.cold;
  let k, note = '';
  if (!ok) k = ic('no') + `<span>${p.why === 'engine' ? `${E.n} does not list ${M.n}. Pick another engine above.` : p.why === 'slow' ? (!tooSlow(p) ? `It is bigger than the memory here. Streaming it from the SSD would take ${p.tps ? 'about ' + dur(1 / p.tps) : 'many seconds'} for each token.` : p.tps ? `It would take about ${dur(1 / p.tps)} for each token.` : 'It would take many seconds for each token.') : `It needs ${gbs(p.need)} and this setup has about ${gbs(p.got)} to give it.`}</span>`;
  else if (p.kind === 'run') k = ic('run') + `<span>Reported in ${link(r ? r[7] : c[6])}, with ${(r ? r[3] : c[3]).replace('not stated', 'an unstated quant')}${(r ? r[9] : c[7]) ? `. Note: ${r ? r[9] : c[7]}` : ''}.</span>`;
  else if (p.kind === 'scaled' && (r || c)) k = ic('est') + `<span>Estimate, scaled from ${fmt(r ? r[5] : c[5])} tokens per second with ${ENG[r ? r[4] : c[4]]?.n || 'an unstated engine'} at ${Q[(r || c)[2]].n} in ${link(r ? r[7] : c[6])}.</span>`;
  else k = ic('est') + `<span>Rough estimate from memory${p.place === 'ssd' ? ' and SSD' : ''} bandwidth. Nobody I found has published this exact setup.</span>`;
  $('kind').innerHTML = k;
  if (ok && E.d) note = `${E.n} guesses several tokens ahead by default, so its numbers are not like for like with llama.cpp.`;
  const sp = ok && !E.d && H && RUNS.find(x => x[0] === S.h && x[1] === S.m && x[4] === S.e && has(x, 's'));
  if (sp) note = `With speculative decoding turned on, ${fmt(sp[5])} tokens per second was reported in ${link(sp[7])}.`;
  if (S.t === 'ssd' && NEAR[S.m]) note = `${NEAR[S.m][0]} Source: ${link(NEAR[S.m][1])}.`;
  if (S.t === 'gpu' && p.why === 'memory') note = ['maya', 'mag'].some(e => plan('gpu', S.h, S.m, S.q, e, S.ram).place === 'ssd') ? 'Magnitude or Project Maya can still run it by adding the SSD.' : 'Try fewer bits or more system RAM.';
  $('note').innerHTML = note;
  const a = p.parts || [0, 0, 0], cap = S.t === 'ssd' || S.t === 'cpu' ? Math.max(p.gb || 0, (DEV[S.h].ram || S.ram) - 6) : Math.max(p.gb || 0, H.use), miss = p.why === 'memory' ? 'Does not fit' : 'SSD';
  if (!$('memBar').childElementCount) $('memBar').innerHTML = '<i></i><i></i><i></i><i></i>';
  a.forEach((g, i) => { $('memBar').children[i].style.flexBasis = `${g / cap * 100}%`; $('memBar').children[i].hidden = !g; });
  const nm = [S.t === 'gpu' ? 'Card' : 'Shared memory', 'RAM', miss], col = ['--c', '--a', '--r'];
  $('memT').innerHTML = p.gb ? a.map((g, i) => g > .05 ? `<span style="--x:var(${col[i]})">${nm[i]} ${gbs(g)}</span>` : '').filter(Boolean).join(' &nbsp; ') : '';
  $('memBar').parentElement.hidden = !p.gb;
  sim.tps = ok ? p.tps : 0; restart(); playing = true; $('phase').textContent = ok ? '' : 'Nothing to play'; $('again').hidden = !ok;
  if (ok && !S.motion) { playing = false; sim.n = GOAL; $('old').textContent = TOK.slice(0, 120).join(''); $('phase').textContent = `500 tokens in ${dur(GOAL / p.tps)}`; }
  $('dock').innerHTML = `${ic(MICON[S.m])}<span>${M.n}</span><b>${ok ? (p.kind === 'run' ? '' : '~') + fmt(p.tps) + ' tok/s' : $('num').textContent}</b>`;
}
$('again').innerHTML = ic('replay') + 'Play again'; $('again').onclick = () => { playing = true; restart(); };

// ---------- details ----------
const TABS = {quant: ['bits', 'Quantization'], bench: ['bench', 'Benchmarks'], setup: ['term', 'Setup'], src: ['src', 'Sources']};
const V = {
  quant() {
    const M = MODELS[S.m], rows = quantsOf(S.m).filter(q => ENG[S.e].q.includes(q)).map(q => [q, P(S.m, q)]), max = Math.max(1, ...rows.map(r => r[1].place === 'no' ? 0 : r[1].tps)), L = Object.fromEntries(LADDER.map(l => [l.q, l]));
    return `<h3>Fewer bits make ${M.n} smaller and usually faster</h3><p class="lead">${M.only4 ? 'This model ships in 4 bit only, so there is nothing to choose. ' : ''}Speed is for your setup above. Quality was measured on Qwen3.8 27B: how often the smaller file picks the same next word as the 16-bit original. Other models differ, and big mixtures often lose more at 2 and 3 bits. Quality data: ${link('vc')}.</p>
    <div class="wrap"><table class="tb"><thead><tr><th>Bits</th><th>Size</th><th class="wh">Where it runs</th><th style="width:34%">Tokens per second</th><th></th><th>Same pick as 16-bit</th></tr></thead><tbody>${rows.map(([q, p]) => `<tr class="${q === cur.q ? 'me' : ''}"><td>${Q[q].bits}</td><td style="white-space:nowrap">${gbs(sizeOf(S.m, q))}</td><td class="wh">${{fit: 'Fits fully', ram: 'Card and RAM', ssd: 'Streams from SSD', no: p.why === 'engine' ? 'Not supported' : tooSlow(p) ? 'Too slow' : 'Will not fit'}[p.place]}</td><td><div class="meter ${p.place === 'fit' ? '' : 'am'}"><i style="--w:${p.place === 'no' ? 0 : p.tps / max * 100}%"></i></div></td><td>${p.place === 'no' ? '' : (p.kind === 'run' ? '' : '~') + fmt(p.tps)}</td><td>${L[q] ? L[q].top + '%' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  },
  bench() {
    const B = BENCH[S.b], L = Object.entries(B.v).filter(([m]) => PICK.includes(m)).sort((a, b) => b[1][0] - a[1][0]), none = PICK.filter(m => !B.v[m]).map(m => MODELS[m].n);
    return `<div class="picks" id="bp">${Object.entries(BENCH).map(([k, b]) => btn(k, k === S.b, ic(k), b.n)).join('')}</div><h3>${B.n}</h3><p class="lead">${B.d} A star marks a score the lab reported for its own model. The others were run by Artificial Analysis. Scores are for the full size model.</p>
    ${L.map(([m, [v, w]]) => `<div class="brow ${m === S.m ? 'me' : ''}">${ic(MICON[m])}<span>${MODELS[m].n}</span><div class="meter"><i style="--w:${v / B.max * 100}%"></i></div><span>${v}${B.u}${w === 'l' ? '*' : ''}</span></div>`).join('')}
    <p class="lead" style="margin-top:14px">I found no score for ${none.join(', ')}. Sources: ${B.src.map(link).join(', ')}.</p>`;
  },
  setup() {
    const s = steps();
    return `<div class="picks" id="op">${[['win', 'win', 'Windows'], ['mac', 'apple', 'macOS'], ['linux', 'linux', 'Linux']].map(([k, i, n]) => btn(k, k === S.os, ic(i), n)).join('')}</div><h3>${ENG[S.e].n} with ${MODELS[S.m].n}</h3><p class="lead">${s.lead} I have not run these commands on every machine here, so check the project page if one fails.</p><ol class="steps">${s.list.map(([t, p, c]) => `<li><div><b>${t}</b><p>${p}</p></div>${c ? `<div class="code"><pre>${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre><button type="button" class="mini copy">${ic('copy')}<span>Copy</span></button></div>` : ''}</li>`).join('')}</ol>`;
  },
  src() {
    const mine = HW[S.h] ? RUNS.filter(r => r[0] === S.h && PICK.includes(r[1])).map(r => [r[1], r[3], r[4], r[5], r[7], [has(r, 's') && 'speculative decoding', has(r, 'd') && 'drafting on', has(r, 'r') && 'not fully on the card', r[9]].filter(Boolean).join(', ')]) : COLD.filter(r => r[0] === S.h).map(r => [r[1], r[3], r[4], r[5], r[6], r[7]]);
    const e = [], seen = new Set();
    for (const r of RUNS) { if (/[srd]/.test(r[8] || '') || seen.has(r[0] + r[1])) continue; seen.add(r[0] + r[1]); const g = bandwidthGuess(r[0], r[1], r[0]); if (g) e.push(Math.abs(g / median(RUNS.filter(x => x[0] === r[0] && x[1] === r[1] && !/[srd]/.test(x[8] || '')).map(norm)) - 1)); }
    return `<h3>Published runs on ${name(S.h)}</h3><p class="lead">${mine.length ? 'These come from public posts and project pages with different prompts and builds, so small gaps mean little.' : 'I found no published run that used only this drive or memory, so every number here is an estimate.'}</p>
    ${mine.length ? `<div class="wrap"><table class="tb"><thead><tr><th>Model</th><th>Quant</th><th>Engine</th><th>Tok/s</th><th>Source</th><th>Notes</th></tr></thead><tbody>${mine.sort((a, b) => b[3] - a[3]).map(r => `<tr class="${r[0] === S.m ? 'me' : ''}"><td>${MODELS[r[0]].n}</td><td>${r[1]}</td><td>${ENG[r[2]]?.n || 'Not stated'}</td><td>${fmt(r[3])}</td><td>${link(r[4])}</td><td>${r[5] || ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <details><summary>${ic('est')}How estimates work</summary><p class="lead">If someone ran the same model on the same machine at another bit width or engine, I scale that run. Otherwise I take other machines and adjust for memory bandwidth. Hiding each machine and guessing it from the rest gave a typical error of ${Math.round(median(e) * 100)}% across ${e.length} pairs, and the worst was off by ${Math.round(Math.max(...e) * 100)}%. Offloading and SSD numbers are much rougher and can be off by half or more, because they depend on how well an engine guesses which experts come next. They assume a DDR5 desktop and a 7 GB/s drive.</p></details>
    <details><summary>${ic('src')}All ${Object.keys(SRC).length} sources</summary><ul class="srcs">${Object.keys(SRC).map(k => `<li>${link(k)}</li>`).join('')}</ul></details>`;
  }
};
function steps() {
  const M = MODELS[S.m], os = S.os, e = S.e, w = os === 'win', q = cur.q || S.q, mac = S.t === 'mac', nv = S.t === 'gpu' || S.h === 'spark';
  const tag = M.only4 || !M.gg ? '' : ':' + (M.gbs ? {q2: 'Q2_K', q3: 'Q3_K_M', q4: 'Q4_K_M', q5: 'Q5_K_M', q6: 'Q6_K', q8: 'Q8_0', bf16: 'BF16'}[q] : Q[q].tag), repo = M.gg + tag, git = (u, d, c) => `git clone https://github.com/${u}\ncd ${d}\n${c}`;
  const hub = t => `<a href="https://huggingface.co/models?search=${encodeURIComponent(t)}" target="_blank" rel="noopener">Find one on Hugging Face</a>`, short = (M.hf || M.gg || M.n).split('/').pop().replace('-GGUF', '');
  const tagTip = 'The first run downloads the model. If the tag is not found, copy one from the file list on the model page.';
  const I = {
    llama: [w ? 'winget install llama.cpp' : 'curl -LsSf https://llama.app/install.sh | sh', '', `llama serve -hf ${repo}`, tagTip + ' A chat page opens at localhost:8080.'],
    ik: [git('ikawrakow/ik_llama.cpp', 'ik_llama.cpp', 'cmake -B build\ncmake --build build --config Release -j'), 'You need Git, CMake and a C++ compiler.', `./build/bin/llama-server -m PATH_TO_MODEL.gguf`, `Download a GGUF file first. ${hub(short + ' GGUF')}.`],
    ollama: [w ? 'winget install Ollama.Ollama' : os === 'mac' ? 'brew install ollama\nollama serve' : 'curl -fsSL https://ollama.com/install.sh | sh', '', M.only4 ? `ollama run gpt-oss:${S.m === 'oss20' ? '20b' : '120b'}` : `ollama run hf.co/${repo}`, tagTip],
    vllm: [S.h === 'halo' ? 'uv venv --python 3.14 --seed\nsource .venv/bin/activate\nuv pip install vllm --extra-index-url https://wheels.vllm.ai/rocm/' : 'uv venv --python 3.14 --seed\nsource .venv/bin/activate\nuv pip install vllm --torch-backend=auto', 'vLLM needs Linux, or WSL 2 on Windows.', `vllm serve ${q === 'bf16' && M.hf || M.only4 && M.hf || 'PASTE_REPO_NAME'} --max-model-len 16384`, `vLLM reads the bit width from the checkpoint. ${hub(short + (q === 'q8' ? ' FP8' : ' INT4'))}.`],
    exl: [git('theroyallab/tabbyAPI', 'tabbyAPI', w ? 'start.bat' : './start.sh'), 'TabbyAPI is the usual server for ExLlamaV3.', `${w ? 'start.bat' : './start.sh'} --model-name PASTE_FOLDER_NAME`, `You need an EXL3 file. ${hub(short + ' exl3')}.`],
    mlx: ['python3 -m venv ~/mlx\nsource ~/mlx/bin/activate\npip install mlx-lm', '', `mlx_lm.server --model ${M.mlx && q === 'q4' ? M.mlx : 'PASTE_REPO_NAME'}`, `You need an MLX version at ${Q[q].n}. ${hub('mlx-community ' + short)}.`],
    strata: [w ? 'irm -TimeoutSec 120 https://github.com/Niko1221/Strata/releases/latest/download/install.ps1 | iex' : '', w ? 'Open a new terminal afterwards.' : `Get the installer from the <a href="https://github.com/Niko1221/Strata/releases/latest" target="_blank" rel="noopener">latest release</a>.`, 'strata launch', 'It offers a model pack that suits your memory.'],
    basalt: [git('jesdga95/basalt', 'basalt', 'cmake --workflow --preset release\nbin/basalt doctor'), 'Needs CUDA 13, a 580 or newer driver and CMake 3.30. Ready-made releases are on GitHub too.', 'bin/basalt serve --config basalt_config.json', `Basalt uses its own .basalt files. ${hub('jesdga Basalt')}, then put its path in the config file.`],
    ada: [git('KurrynDev13/Basalt-Ada', 'Basalt-Ada', 'cmake -S . -B build-ada -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_CUDA_ARCHITECTURES=89\ncmake --build build-ada -j\npip install -r requirements.txt'), 'The original Basalt does not run on the RTX 4090, so use this port. Windows builds are on its releases page.', `${w ? '.\\bin\\basalt.exe' : './bin/basalt'} serve PATH_TO_MODEL.basalt --port 8080 --kv int8 --spec 8`, `It uses .basalt files. ${hub('jesdga Basalt')}.`],
    maya: [git('mw00/project-maya.git', 'project-maya', w ? 'START-MAYA.bat' : './setup.sh'), 'Setup asks which model you want and downloads it.', w ? 'START-MAYA.bat' : './maya.sh --calibrate', 'Calibrating once tunes it to your card. Then open 127.0.0.1:8080.'],
    mag: [w ? 'irm https://magnitude.dev/install.ps1 | iex' : 'curl -fsSL https://magnitude.dev/install.sh | sh', '', '', 'Start it and pick the model from its list. See <a href="https://github.com/magnitudedev/magnitude" target="_blank" rel="noopener">the project page</a>.'],
    ds4: [git('antirez/ds4.git', 'ds4', S.h === 'spark' ? 'make cuda-spark' : S.h === 'halo' ? 'make strix-halo' : 'make'), '', S.m === 'nano' ? 'hf download antirez/mistral-5-nano-gguf NemoChonk-Nano-95B-A7B-Preview-Q8_0-MXFP4.gguf --local-dir gguf\n./ds4 -m gguf/NemoChonk-Nano-95B-A7B-Preview-Q8_0-MXFP4.gguf' : S.m === 'flash' ? './download_model.sh qwen38-q2\n./ds4 --ctx 8192' : './download_model.sh\n./ds4', S.m === 'nano' || S.m === 'flash' ? '' : 'Run the download script without a name to see the available files.'],
    colibri: [w ? '' : git('JustVugg/colibri', 'colibri', './start-here.sh'), w ? 'Download the ZIP from <a href="https://github.com/JustVugg/colibri" target="_blank" rel="noopener">GitHub</a> and double-click START-HERE.bat.' : 'Put the model on your fastest drive.', './coli chat --model /path/to/model', 'Run this from the c folder after the model is converted.'],
    infer: [w ? "irm https://github.com/wici-ai/inferssd/releases/latest/download/install.ps1 | iex" : 'curl -fsSL https://github.com/wici-ai/inferssd/releases/latest/download/install.sh | sh', '', `inferssd serve -hf ${S.m === 'ds41' ? 'mrfakename/DeepSeek-V4.1-Flash-1017-GGUF' : M.gg}`, 'Opens a chat page at 127.0.0.1:8080.']
  }[e];
  let lead = cur.place === 'no' ? 'This combination does not run, so pick another model first.' : `Needs ${gbs(cur.gb)} of free disk space for the download.`;
  if (mac !== (os === 'mac')) lead += mac ? ' You picked a Mac, so choose macOS below.'.replace('below', 'above') : ' You picked a PC, so choose Windows or Linux above.';
  const L = [[`Install ${ENG[e].n}`, I[1], I[0]], ['Start the model', I[3], I[2]]];
  if (nv && S.t === 'gpu') L.unshift(['Check your card', `You should see ${HW[S.h].mem} GB of memory.`, 'nvidia-smi']);
  if (cur.place === 'ram' && e === 'llama' && M.moe) L.push(['Keep experts in RAM', 'Add this to the start command if the card runs out of memory.', '-cmoe']);
  return {lead, list: L};
}
function pane(fresh) { const el = $('pane'); el.innerHTML = V[S.tab](); if (fresh && S.motion) el.animate([{opacity: 0, transform: 'translateY(10px)'}, {opacity: 1, transform: 'none'}], {duration: 300, easing: 'ease-out'});
  for (const b of $('tabs').children) b.setAttribute('aria-selected', String(b.dataset.k === S.tab)); }
$('pane').onclick = e => {
  const b = e.target.closest('#bp .b, #op .b, .copy'); if (!b) return;
  if (b.closest('#bp')) { S.b = b.dataset.k; pane(); $('bp').querySelector(`[data-k=${S.b}]`).focus(); } else if (b.closest('#op')) { S.os = b.dataset.k; pane(); $('op').querySelector(`[data-k=${S.os}]`).focus(); }
  else { const pre = b.parentElement.querySelector('pre'), say = t => { b.lastChild.textContent = t; setTimeout(() => { b.lastChild.textContent = 'Copy'; }, 1600); }, pickText = () => { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say('Selected'); };
    try { navigator.clipboard.writeText(pre.textContent).then(() => say('Copied'), pickText); } catch { pickText(); } }
};

// ---------- draw everything ----------
function render() {
  const T = TYPES[S.t];
  cur = P(S.m);
  fill('t1', Object.keys(TYPES), S.t, k => btn(k, false, typeArt(k), two(TYPES[k].n, TYPES[k].d)));
  fill('t2', T.dev, S.h, k => btn(k, false, devArt(k), two(name(k).replace(/^Mac /, ''), DEV[k] ? DEV[k].mem : `${HW[k].mem} GB`)));
  fill('t3', enginesOf(S.t, S.h), S.e, k => btn(k, false, ic(k), two(ENG[k].n, ENG[k].t)));
  const ram = T.rams && !DEV[S.h]?.ram; $('ramBox').hidden = !ram;
  if (ram) fill('ram', T.rams, S.ram, k => btn(k, false, ramBtnArt(Math.log2(k / 8)), k + ' GB'));
  fill('bit', Object.keys(Q), S.q, k => btn(k, false, bitArt(Q[k].bits), Q[k].bits));
  models(); result(); pane(); trace(true);
}
click('t1', k => k !== S.t && set({t: k})); click('t2', k => set({h: k})); click('t3', k => set({e: k})); click('ram', k => set({ram: +k})); click('bit', k => set({q: k})); click('groups', k => set({m: k}));
$('tabs').innerHTML = Object.entries(TABS).map(([k, [i, n]]) => btn(k, false, ic(i), n).replace('aria-pressed="false"', 'role="tab"')).join('');
click('tabs', k => { S.tab = k; pane(true); });
function motion() { document.body.classList.toggle('move', S.motion); $('motion').innerHTML = ic('motion') + (S.motion ? 'Motion on' : 'Motion off'); $('motion').setAttribute('aria-pressed', String(S.motion)); }
$('motion').onclick = () => { S.motion = !S.motion; motion(); render(); };
function boot(d) {
  if (d && TYPES[d.t]) Object.assign(S, d);
  motion(); render();
  let w = 0; new ResizeObserver(() => { const n = $('picker').offsetWidth + $('picker').offsetHeight * 1e4; if (n !== w) { w = n; trace(false); } }).observe($('picker'));
  document.fonts?.ready.then(() => trace(false));
  let see = true; new IntersectionObserver(e => { see = e[0].isIntersecting; $('dock').classList.toggle('on', !see); }).observe($('out'));
  let last = performance.now(); const loop = t => { const dt = Math.min(.1, (t - last) / 1000); last = t; if (see) tick(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
hot?.snapshot(() => ({...S}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
}
