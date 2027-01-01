{
const $ = id => document.getElementById(id);
const fmt = n => n >= 100 ? Math.round(n).toString() : n >= 10 ? n.toFixed(1).replace(/\.0$/, '') : n >= .95 ? n.toFixed(1) : n.toFixed(2);
const gbs = n => n >= 1000 ? (n / 1000).toFixed(2) + ' TB' : n >= 100 ? Math.round(n) + ' GB' : n.toFixed(1).replace('.0', '') + ' GB';
const link = k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]}</a>`;
const hot = self.claude?.hot;
const S = {t: 'gpu', h: 'rtx4090', e: 'llama', m: 'qwen27', q: 'q4m', bits: 4, ram: 64, tab: 'quant', b: 'all', view: 'chart', pin: null, force: null, os: /Mac/.test(navigator.platform) ? 'mac' : /Win/.test(navigator.platform) ? 'win' : 'linux', motion: !matchMedia('(prefers-reduced-motion: reduce)').matches};
// Only one format in a list is called recommended, and the engine's own file wins
const badge = (f, L) => F[f].b !== 'Recommended' || f === ['sb','ms','fitq','nv','iq4nl','o4','e4','q4xl'].find(x => L.includes(x)) ? F[f].b : '';
const P = (m, q = S.q, e = S.e) => plan(S.t, S.h, m, q, e, S.ram);
let cur, best, playing = true;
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

// What the page would run for a model: the engine you picked if it can, otherwise the recommended one
const bestOf = m => bestEngine(S.t, S.h, m, S.q, S.ram), tryOn = (e, m) => tryEngine(S.t, S.h, m, S.q, e, S.ram);
function choose(m, b) {
  if (S.pin) { const p = tryOn(S.pin, m); if (p.place !== 'no') return {e: S.pin, p}; }
  return b || bestOf(m) || {e: TYPES[S.t].home[1], p: tryOn(TYPES[S.t].home[1], m)};
}
// Everything above the engine was changed, so pick the engine again
function settle(p) {
  Object.assign(S, p, {force: null});
  if (!enginesOf(S.t, S.h).includes(S.pin)) S.pin = null;
  S.e = choose(S.m).e; render();
}
function setType(t) {
  S.t = t; const T = TYPES[t]; S.h = T.home[0]; if (T.ram) S.ram = T.ram;
  if (t === 'mac') S.os = 'mac'; else if (S.os === 'mac') S.os = 'win';
  if (!enginesOf(t, S.h).includes(S.pin)) S.pin = null;
  settle({m: choose(S.m).p.place === 'no' ? T.home[2] : S.m}); // keep the model when it still runs
}
function setEngine(e) { S.pin = e === best?.e ? null : e; S.e = e; S.force = null; render(); }

// ---------- the model grid: developers down, size tiers across, newest on top ----------
const tierOf = m => TIERS.findIndex(t => MODELS[m].size < t[2]), newest = (a, b) => MODELS[b].rel.localeCompare(MODELS[a].rel);
const MONTH = m => new Date(MODELS[m].rel + 'T12:00').toLocaleDateString('en-US', {month: 'short', year: 'numeric'});
{
  const rows = Object.values(DEVS).map(d => [d, PICK.filter(m => MODELS[m].by === d).sort(newest)]).sort((a, b) => newest(a[1][0], b[1][0]));
  $('grid').innerHTML = `<div class="dr dh"><span></span>${TIERS.map(t => `<div><b>${t[0]}</b><small>${t[1]}</small></div>`).join('')}</div>` + rows.map(([d, L]) => `<div class="dr" role="group" aria-label="${d}"><div class="dn">${Art.svg(d)}<b>${d}</b></div>${TIERS.map((t, i) => `<div class="dc">${L.filter(m => tierOf(m) === i).map(m => btn(m, false, '', `<span class="w"><b>${MODELS[m].n}</b><span class="v"></span><small></small></span>`)).join('')}</div>`).join('')}</div>`).join('');
}
const mapOf = id => Object.fromEntries([...$(id).querySelectorAll('[data-k]')].map(b => [b.dataset.k, b]));

// ---------- the model chart: Epoch score up, total parameters across ----------
const BY_SIZE = [...PICK].sort((a, b) => MODELS[a].size - MODELS[b].size), count = n => n >= 1000 ? n / 1000 + 'T' : n + 'B';
$('labels').innerHTML = BY_SIZE.map(m => `<button type="button" class="pt" data-k="${m}">${modelArt(m)}</button>`).join('');
const MB = {grid: mapOf('grid'), chart: mapOf('labels')}, AT = {};
let GEO;
function layout() {
  const W = $('chart').clientWidth; if (!W) return;
  const phone = W < 560, H = 520, L = phone ? 32 : 44, R = 10, T = 30, B = T + H, strip = B + 72, GAP = phone ? 37 : 42;
  const ys = Object.values(ECI).map(e => e[0]), y0 = Math.floor((Math.min(...ys) - 1) / 5) * 5, y1 = Math.ceil((Math.max(...ys) + 1) / 5) * 5;
  const x0 = Math.log10(10), x1 = Math.log10(4000), X = n => L + (Math.log10(n) - x0) / (x1 - x0) * (W - L - R), Y = v => B - (v - y0) / (y1 - y0) * H;
  let s = '';
  for (let v = y0; v <= y1; v += 5) s += `<line class="gl" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  for (const n of [10, 30, 100, 300, 1000, 3000]) s += `<line class="gl" x1="${X(n)}" x2="${X(n)}" y1="${T}" y2="${B}"/><text x="${X(n)}" y="${B + 19}" text-anchor="${n === 10 ? 'start' : 'middle'}">${count(n)}</text>`;
  s += `<text class="at" x="0" y="14">Epoch AI score</text><text class="at" x="${W - R}" y="${B + 41}" text-anchor="end">Total parameters, log scale</text><text class="at" x="0" y="${B + 41}">${phone ? 'No score yet' : 'No Epoch score yet'}</text>`;
  // Each icon sits on its exact point. Icons that would cover each other move apart, with a line back to the point
  const P = BY_SIZE.map(m => { const e = ECI[m], x = X(MODELS[m].size), y = e ? Y(e[0]) : strip; return {m, e, x, y, l: x, t: y}; }), up = P.filter(p => p.e);
  for (let i = 0; i < 400; i++) {
    if (i < 300) for (const p of up) { p.l += (p.x - p.l) * .04; p.t += (p.y - p.t) * .04; }
    up.forEach((p, j) => { for (const q of up.slice(j + 1)) { let dx = q.l - p.l, dy = q.t - p.t, d = Math.hypot(dx, dy); if (d >= GAP) continue; if (d < .5) dx = d = 1; const k = (GAP - d) / d / 2; p.l -= dx * k; q.l += dx * k; p.t -= dy * k; q.t += dy * k; } });
    for (const p of up) { p.l = Math.max(L + 18, Math.min(W - 22, p.l)); p.t = Math.max(T + 18, Math.min(B - 20, p.t)); }
  }
  for (const p of P) {
    const b = MB.chart[p.m]; AT[p.m] = p; b.style.left = p.l - 22 + 'px'; b.style.top = p.t - 22 + 'px';
    if (p.e) s += `<path class="ci" data-k="${p.m}" d="M${p.x} ${Y(p.e[2])}V${Y(p.e[1])}"/>`;
    if (Math.hypot(p.l - p.x, p.t - p.y) > 5) s += `<path class="ld" d="M${p.x} ${p.y}L${p.l} ${p.t}"/><circle class="pin" cx="${p.x}" cy="${p.y}" r="3.5"/>`;
  }
  const end = strip + 26; $('plot').setAttribute('viewBox', `0 0 ${W} ${end}`); $('plot').style.height = $('labels').style.height = end + 'px'; $('plot').innerHTML = s;
  GEO = {X, L, T, B, right: W - R, strip}; bands(); marks(S.m);
}
// Color the chart by what fits at the chosen bit width
function bands() {
  if (!GEO) return;
  const {X, L, T, B, right, strip} = GEO, at = n => Math.max(L, Math.min(right, n === Infinity ? right : X(Math.max(1, n)))), [fit, ram] = limits(S.t, S.h, S.ram, S.bits), a = at(fit), b = at(ram), size = n => n >= 1000 ? (n / 1000).toFixed(1) + 'T' : Math.round(n) + 'B';
  const names = S.t === 'gpu' ? [['Fits on the card', 'Fits'], ['RAM offloading', 'RAM'], ['Too big', 'Too big']] : [['Fits in memory', 'Fits'], ['Streams from the SSD', 'SSD'], ['Too big for memory', 'Too big']];
  [[L, a, fit], [a, b, ram], [b, right]].forEach(([x, y, max], i) => {
    const w = y - x, el = $('bands').children[i], n = names[i][w > 132 ? 0 : 1];
    el.style.cssText = `left:${x}px;width:${w}px;top:${T}px;height:${B - T}px;--s:${strip - 24 - T}px`; el.firstChild.innerHTML = w < 58 ? '' : n + (max && max !== Infinity && w > 66 ? `<small>up to ${size(max)}</small>` : '');
  });
}
// Name one model next to its icon, and say what the chart shows for it
function marks(m) {
  for (const k in MB.chart) MB.chart[k].classList.toggle('on', k === m);
  for (const l of $('plot').querySelectorAll('.ci')) l.classList.toggle('on', l.dataset.k === m);
  const M = MODELS[m], e = ECI[m], b = MB.chart[m], tip = $('tip'), p = AT[m], W = $('chart').clientWidth, active = M.moe ? `, ${M.act}B of them active at a time` : '';
  tip.dataset.p = b.dataset.p; tip.classList.toggle('me', m === S.m); tip.innerHTML = `<b>${M.n}</b><span>${ic(ICP[b.dataset.p])}<span>${b.dataset.v}</span>${b.dataset.f ? `<small>${b.dataset.f}</small>` : ''}</span>`;
  // Use the side of the icon that hides the fewest other icons
  const w = tip.offsetWidth, h = tip.offsetHeight, spots = [[p.l - w / 2, p.t - 27 - h], [p.l + 27, p.t - h / 2], [p.l - 27 - w, p.t - h / 2], [p.l - w / 2, p.t + 27], [p.l + 66, p.t - h / 2], [p.l + 22, p.t - 22 - h], [p.l + 22, p.t + 22]].map(([x, y]) => {
    const l = Math.max(0, Math.min(W - w, x)), hides = Object.values(AT).filter(q => q !== p && q.l > l - 16 && q.l < l + w + 16 && q.t > y - 16 && q.t < y + h + 16).length; return {l, y, c: hides * 50 + Math.hypot(x + w / 2 - p.l, y + h / 2 - p.t) / 4 + (y < 18 ? 50 : 0) + Math.abs(l - x)}; });
  const at = spots.reduce((a, q) => q.c < a.c ? q : a); tip.style.left = at.l + 'px'; tip.style.top = at.y + 'px';
  $('read').innerHTML = `<b>${M.n}</b> has ${M.size.toLocaleString('en-US')}B parameters${active}. ${e ? `Its Epoch score is ${e[0].toFixed(1)}, with a likely range of ${e[1].toFixed(1)} to ${e[2].toFixed(1)}.` : 'Epoch has not scored it yet.'}<small>The score combines over 50 benchmarks, and GPT-5 is set to 150. Source: ${link('eci')}. Parameter counts leave out the lookup tables in Qwen4 (20B) and Flash-Next (51B). Bands assume a typical file at the chosen bit width. Rings use the files each model really has, and some engines can also stream from the SSD. Icons that would overlap are moved slightly apart.</small>`;
}
{
  const c = $('labels'), at = e => e.target.closest('[data-k]')?.dataset.k;
  c.onclick = e => { const k = at(e); if (k) settle({m: k}); };
  c.onpointerover = e => { if (e.pointerType === 'mouse' && at(e)) marks(at(e)); }; c.onpointerout = e => { if (e.pointerType === 'mouse' && at(e)) marks(S.m); };
  c.onfocusin = e => { if (at(e) && e.target.matches(':focus-visible')) marks(at(e)); }; c.onfocusout = () => marks(S.m);
}
const ICP = {fit: 'fit', ram: 'ram', ssd: 'ssd', no: 'no'}, short = p => p.place === 'no' ? (p.why === 'engine' ? 'Not supported' : tooSlow(p) ? 'Too slow' : 'Too big') : `${p.kind === 'run' ? '' : '~'}${fmt(p.tps)} <small>tok/s</small>`;
function models() {
  const T = TYPES[S.t], spill = S.t === 'gpu' ? [['ram', T.g[1]], ['ssd', 'Also needs the SSD']] : [['ssd', T.g[1]]];
  for (const m of PICK) {
    const p = m === S.m ? cur : choose(m).p, sig = p.place + short(p), b = MB.grid[m], v = b.querySelector('.v'), c = MB.chart[m];
    c.setAttribute('aria-pressed', String(m === S.m)); c.dataset.p = p.place; c.dataset.v = short(p); c.dataset.f = p.q ? F[p.q].n : ''; c.setAttribute('aria-label', `${MODELS[m].n}, ${short(p).replace(/<[^>]+>/g, '')}`);
    b.setAttribute('aria-pressed', String(m === S.m)); b.dataset.p = p.place;
    b.querySelector('.w > small').innerHTML = `<i>${TIERS[tierOf(m)][0]}, </i>${gbs(p.gb || sizeOf(m, formatsOf(S.t === 'mac' ? 'mlx' : 'llama', m, S.h)[0])).replace(/\.\d GB/, ' GB')}, ${MONTH(m)}`;
    if (b.dataset.sig === sig) continue;
    v.innerHTML = ic(ICP[p.place]) + `<span>${short(p)}</span>`;
    if (S.motion && b.dataset.sig) v.animate([{opacity: 0, transform: 'translateX(-8px)'}, {opacity: 1, transform: 'none'}], {duration: 320, easing: 'cubic-bezier(.2,.9,.2,1)'});
    b.dataset.sig = sig;
  }
  $('key').innerHTML = [['fit', T.g[0]], ...spill, ['no', T.g[2]]].map(([k, n]) => `<span class="k-${k}">${ic(ICP[k])}<i class="ring" data-p="${k}"></i>${n}</span>`).join('') + `<p>${S.pin ? `Speeds use ${ENG[S.pin].n} where it can run the model.` : 'Speeds use the recommended engine for each model.'}</p>`;
}

// ---------- the circuit trace from tier to tier ----------
function trace(redraw) {
  const box = $('picker'), at = el => { let x = 0, y = 0, n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } const w = el.offsetWidth; return {x: el === MB.grid[S.m] ? x + w - 20 : el === MB.chart[S.m] ? x + w / 2 : x + Math.min(w / 2, 60), t: y, b: y + el.offsetHeight}; };
  const row = el => { let y = 0, n = el.closest('.tier'); while (n && n !== box) { y += n.offsetTop; n = n.offsetParent; } return y; };
  const on = ['t1', 't2'].map(id => $(id).querySelector('[aria-pressed=true]')).concat(MB[S.view][S.m], $('t3').querySelector('[aria-pressed=true]'), $('bitBox').hidden ? null : $('bit').querySelector('[aria-pressed=true]')).filter(Boolean), pts = on.map(at);
  const d = pts.slice(1).map((p, i) => { const a = pts[i], y = row(on[i + 1]) - 13, dx = p.x - a.x, c = Math.min(8, Math.abs(dx) / 2), s = Math.sign(dx);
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
const TOK = TEXT.match(/\s*[A-Za-z]{1,7}|\s*[^A-Za-z\s]|\s+/g), GOAL = 500, REST = 1.6, sim = {t: 0, n: 0, tps: 0, rest: 0};
const words = (a, b) => { let s = ''; for (let i = a; i < b; i++) s += TOK[i % TOK.length]; return s; };
function restart() { sim.t = sim.n = sim.rest = 0; $('old').textContent = $('hot').textContent = ''; const d = $('dockT'); if (d) d.textContent = ''; $('prog').style.transform = 'scaleX(0)'; }
// The text is the result itself, so it streams on every screen and also with motion turned off. Pause stops it.
function tick(dt) {
  if (!sim.tps || !playing) return;
  if (sim.n >= GOAL) { if ((sim.rest += dt) > REST) restart(); return; }
  sim.t += Math.max(0, dt); const want = Math.min(GOAL, Math.floor(sim.t * sim.tps));
  if (want > sim.n) { sim.n = want; const from = Math.max(0, want - 130), cut = Math.max(from, want - Math.max(1, Math.ceil(sim.tps / 14)));
    $('old').textContent = words(from, cut); $('hot').textContent = words(cut, want); $('prog').style.transform = `scaleX(${want / GOAL})`; $('dockT').textContent = words(Math.max(0, want - 26), want).replace(/\s+/g, ' '); }
  $('phase').textContent = sim.n >= GOAL ? `500 tokens in ${dur(GOAL / sim.tps)}` : `${sim.n} of 500 tokens, ${sim.t.toFixed(1)} s`;
}
const dur = s => s >= 5400 ? (s / 3600).toFixed(1) + ' hours' : s >= 90 ? (s / 60).toFixed(1) + ' minutes' : s.toFixed(1) + ' seconds';
function tween(el, to) { cancelAnimationFrame(el._r); const from = el._v || 0, t0 = performance.now(); el._v = to; if (!S.motion) { el.textContent = fmt(to); return; }
  const f = t => { const p = Math.min(1, Math.max(0, (t - t0) / 500)), k = 1 - (1 - p) ** 3; el.textContent = fmt(from + (to - from) * k); if (p < 1) el._r = requestAnimationFrame(f); }; f(t0); }

// ---------- the result ----------
function result() {
  const p = cur, M = MODELS[S.m], ok = p.place !== 'no', H = HW[S.h], n = name(S.h), E = ENG[S.e];
  $('out').className = p.place;
  $('who').innerHTML = `<span>${n}</span><span>${M.n}</span><span>${E.n}${p.q ? ', ' + F[p.q].n : ''}</span>`;
  $('unit').hidden = !ok; $('unit').textContent = 'tokens per second' + (p.kind === 'run' ? '' : ', estimated');
  if (ok) tween($('num'), p.tps); else { cancelAnimationFrame($('num')._r); $('num')._v = 0; $('num').textContent = p.why === 'engine' ? 'Not supported' : tooSlow(p) ? 'Too slow' : 'Too big'; }
  const r = p.run, c = p.cold;
  let k, note = '';
  if (!ok) k = ic('no') + `<span>${p.why === 'engine' ? `${E.n} does not list ${M.n}. Pick another engine above.` : p.why === 'slow' ? (!tooSlow(p) ? `It is bigger than the memory here. Streaming it from the SSD would take ${p.tps ? 'about ' + dur(1 / p.tps) : 'many seconds'} for each token.` : p.tps ? `It would take about ${dur(1 / p.tps)} for each token.` : 'It would take many seconds for each token.') : `It needs ${gbs(p.need)} and this setup has about ${gbs(p.got)} to give it.`}</span>`;
  else if (p.kind === 'run') k = ic('run') + `<span>Reported in ${link(r ? r[7] : c[6])}, with ${(r ? r[3] : c[3]).replace('not stated', 'an unstated quant')}${(r ? r[9] : c[7]) ? `. Note: ${r ? r[9] : c[7]}` : ''}.</span>`;
  else if (p.kind === 'scaled' && (r || c)) k = ic('est') + `<span>Estimate, scaled from ${fmt(r ? r[5] : c[5])} tokens per second with ${ENG[r ? r[4] : c[4]]?.n || 'an unstated engine'} and ${F[(r || c).f].n} in ${link(r ? r[7] : c[6])}.</span>`;
  else k = ic('est') + `<span>Rough estimate from memory${p.place === 'ssd' ? ' and SSD' : ''} bandwidth. Nobody I found has published this exact setup.</span>`;
  $('kind').innerHTML = k;
  if (ok && E.d) note = `${E.n} guesses several tokens ahead by default, so its numbers are not like for like with llama.cpp.`;
  const sp = ok && !E.d && H && RUNS.find(x => x[0] === S.h && x[1] === S.m && x[4] === S.e && has(x, 's'));
  if (sp) note = `With speculative decoding turned on, ${fmt(sp[5])} tokens per second was reported in ${link(sp[7])}.`;
  if (S.t === 'ssd' && NEAR[S.m]) note = `${NEAR[S.m][0]} Source: ${link(NEAR[S.m][1])}.`;
  if (S.t === 'gpu' && p.why === 'memory') note = ['maya', 'mag'].some(e => plan('gpu', S.h, S.m, S.q, e, S.ram).place === 'ssd') ? 'Magnitude or Project Maya can still run it by adding the SSD.' : 'Try more system RAM.';
  if (p.why === 'memory') { const b = [6, 5, 4, 3, 2].find(b => b < Q[F[p.q].c] && (bestEngine(S.t, S.h, S.m, CLASS_FILE['q' + b], S.ram)?.p.gb || 1e9) < p.gb); if (b) note += ` It does run at ${b} bits, so try moving the quant slider down.`; }
  $('note').innerHTML = note;
  const a = p.parts || [0, 0, 0], cap = S.t === 'ssd' || S.t === 'cpu' ? Math.max(p.gb || 0, (DEV[S.h].ram || S.ram) - 6) : Math.max(p.gb || 0, H.use), miss = p.why === 'memory' ? 'Does not fit' : 'SSD';
  if (!$('memBar').childElementCount) $('memBar').innerHTML = '<i></i><i></i><i></i><i></i>';
  a.forEach((g, i) => { $('memBar').children[i].style.flexBasis = `${g / cap * 100}%`; $('memBar').children[i].hidden = !g; });
  const nm = [S.t === 'gpu' ? 'Card' : 'Shared memory', 'RAM', miss], col = ['--c', '--a', '--r'];
  $('memT').innerHTML = p.gb ? a.map((g, i) => g > .05 ? `<span style="--x:var(${col[i]})">${nm[i]} ${gbs(g)}</span>` : '').filter(Boolean).join(' &nbsp; ') : '';
  $('memBar').parentElement.hidden = !p.gb;
  // The three parts of the setup, each with a few words
  const head = (art, kind, title, facts) => `${art}<div><small>${kind}</small><b>${title}</b><small>${facts.filter(Boolean).join(', ')}</small></div>`, d = DEV[S.h];
  $('hH').innerHTML = head(Art.svg(S.h), 'Hardware', n, H ? [`${H.mem} GB`, `${H.bw.toLocaleString('en-US')} GB/s`, H.p] : [d.mem]);
  const [onFast, onRam, onSsd] = p.parts || [], pool = H ? (H.uni ? H.use : H.mem) : (d.ram || S.ram) - 6, used = onFast + onRam;
  let th = ABOUT[S.h];
  if (!p.gb) th += '';
  else if (p.place === 'fit') th += ` ${M.n} takes ${gbs(p.gb)} of the ${gbs(pool)} a model can use here${pool - p.gb > 1 ? `, which leaves about ${gbs(pool - p.gb)} for context` : ', so there is little room for context'}.`;
  else if (p.place === 'ram') th += ` Only ${gbs(onFast)} of ${M.n} fits on the card. The other ${gbs(onRam)} waits in system RAM, which is about ${Math.round(H.bw / 90)} times slower.`;
  else if (p.place === 'ssd') th += ` ${gbs(onSsd)} of ${M.n} does not fit in memory and has to come from the SSD.`;
  else th += ` ${M.n} needs ${gbs(p.gb)}, which is too much for it.`;
  $('tH').textContent = th;
  const B = best, same = B && B.e === S.e, X = B && B.p;
  $('hE').innerHTML = head(Art.svg(S.e), 'Engine', E.n, [p.q && `${F[p.q].n} format`, same ? 'recommended here' : '']);
  let te = ABOUT[S.e];
  if (B && same) te += B.home ? ` I recommend it here because ${X.kind === 'run' ? /vendor/.test(X.run?.[9] || '') ? 'its makers report' : 'it is reported at' : 'I estimate'} ${fmt(X.tps)} tokens per second, next to ${B.home.p.kind === 'run' ? '' : 'about '}${fmt(B.home.p.tps)} for ${ENG[B.home.e].n}.${E.d ? ` ${ENG[B.home.e].n} is older software and simpler to start with.` : ''}` : ' I recommend it here because no engine with published speeds for this model is clearly faster.';
  $('tE').textContent = te;
  const offer = B && !(same && p.q === X.q); $('rec').hidden = !offer;
  $('rec').innerHTML = !offer ? '' : `${same ? '' : `<p>${ic('rec')}<span>I recommend ${ENG[B.e].n} for this model, at ${X.kind === 'run' ? '' : 'about '}${fmt(X.tps)} tokens per second.</span></p>`}<button type="button" class="b" id="use">Use ${same ? F[X.q].n : ENG[B.e].n + ' with ' + F[X.q].n}</button>`;
  $('hM').innerHTML = head(modelArt(S.m), 'Model', M.n, [M.arch, M.ctx && `${M.ctx} context`, M.lic]);
  $('tM').innerHTML = `${M.d} ${ECI[S.m] ? `Epoch AI scores it ${ECI[S.m][0].toFixed(1)}. ` : ''}Released by ${M.by} in <a href="${SRC[M.rs][1]}" target="_blank" rel="noopener">${new Date(M.rel + 'T12:00').toLocaleDateString('en-US', {month: 'long', year: 'numeric'})}</a>.${p.gb ? ` ${M.moe ? `Only ${Math.round(M.act / M.tot * 100) || 1}% of it is active at a time, so each token reads about ${gbs(readGB(S.m, p.q))}` : `Each token reads all ${gbs(p.gb)}`} at ${F[p.q].n}.` : ''}`;
  $('score').innerHTML = Object.entries(SCORES).map(([k, x]) => { const v = score(S.m, k); return `<div><span>${Art.svg(k)}${x.n}</span><div class="meter"><i style="--w:${v ? v.v : 0}%"></i></div><b>${v ? v.v + (v.part ? '*' : '') : 'No test'}</b></div>`; }).join('');
  sim.tps = ok ? p.tps : 0; $('dock').innerHTML = `<span class="dl">${modelArt(S.m)}<span>${M.n}</span><b>${ok ? (p.kind === 'run' ? '' : '~') + fmt(p.tps) + ' tok/s' : $('num').textContent}</b></span><span class="dt"><span id="dockT"></span></span>`;
  restart(); if (!ok) $('phase').textContent = 'Nothing to play'; $('again').hidden = !ok;
}
const label = () => { $('again').innerHTML = playing ? ic('pause') + 'Pause' : ic('play') + 'Play'; };
$('again').onclick = () => { playing = !playing; label(); }; label();
$('rec').onclick = e => { if (e.target.closest('#use')) setEngine(best.e); };

// ---------- details ----------
const TABS = {quant: 'Quantization', bench: 'Benchmarks', setup: 'Setup', src: 'Sources'};
const V = {
  quant() {
    const M = MODELS[S.m], E = ENG[S.e], rows = formatsOf(S.e, S.m, S.h).map(f => [f, P(S.m, f)]), max = Math.max(1, ...rows.map(r => r[1].place === 'no' ? 0 : r[1].tps));
    if (!rows.length) return `<h3>${E.n} does not run ${M.n}</h3><p class="lead">Pick another engine above to see its formats.</p>`;
    // Quality was measured on GGUF files of Qwen3.8 27B. Sizes in between are read off the curve.
    const L = LADDER.filter(l => l.top), near = f => { const g = F[f].r * 54.7, i = L.findIndex(l => l.gb >= g - .1), b = L[i], a = L[i - 1]; if (!a) return `&lt;${b.top}%`; return Math.abs(b.gb - g) < .2 ? b.top + '%' : '~' + Math.round(a.top + (b.top - a.top) * (g - a.gb) / (b.gb - a.gb)) + '%'; }, gguf = f => F[f].tag && f !== 'mx' && !M.gbs && !M.only4;
    return `<h3>${rows.length > 1 ? `Formats ${E.n} can load for ${M.n}` : `${E.n} runs ${M.n} in one format, ${F[rows[0][0]].n}`}</h3><p class="lead">Smaller formats save memory and usually run faster, but lose some accuracy. The list changes with the engine and the model. ${rows.some(r => gguf(r[0])) ? `The last column was measured on Qwen3.8 27B: how often the smaller file picks the same next word as the 16-bit original. Other models differ, and big mixtures often lose more at 2 and 3 bits. Quality data: ${link('vc')}.` : ''}</p>
    <div class="wrap"><table class="tb"><thead><tr><th>Format</th><th>Size</th><th class="wh">Where it runs</th><th class="wm">Tokens per second</th><th></th><th>${rows.some(r => gguf(r[0])) ? 'Same pick as 16-bit' : ''}</th></tr></thead><tbody>${rows.map(([f, p]) => `<tr class="${f === cur.q ? 'me' : ''}"><td><b>${F[f].n}</b>${rows.length > 1 && badge(f, rows.map(r => r[0])) ? ` <em>${F[f].b}</em>` : ''}<small>${F[f].d}</small></td><td style="white-space:nowrap">${gbs(sizeOf(S.m, f))}</td><td class="wh">${{fit: 'Fits fully', ram: 'Card and RAM', ssd: 'Streams from SSD', no: tooSlow(p) ? 'Too slow' : 'Will not fit'}[p.place]}</td><td class="wm"><div class="meter ${p.place === 'fit' ? '' : 'am'}"><i style="--w:${p.place === 'no' ? 0 : p.tps / max * 100}%"></i></div></td><td>${p.place === 'no' ? '' : (p.kind === 'run' ? '' : '~') + fmt(p.tps)}</td><td>${gguf(f) ? near(f) : ''}</td></tr>`).join('')}</tbody></table></div>
    <p class="lead" style="margin-top:14px">Format lists come from ${[...new Set([{vllm: 'vfmt', strata: 'strr', basalt: 'basr', ada: 'ada', maya: 'maya', ds4: 'ds4', colibri: 'coli', mag: 'magr', pulsar: 'pulsar', infer: 'infer'}[S.e], S.e === 'vllm' && 'vhw', E.fm === 'gguf' && 'ud', E.fm === 'gguf' && 'qpop'].filter(Boolean))].map(link).join(', ') || 'the files people share for this engine'}. Sizes without a published file are worked out from the bit width.</p>`;
  },
  bench() {
    const pick = `<div class="picks" id="bp">${btn('all', S.b === 'all', Art.svg('all'), 'Combined')}${Object.entries(BENCH).map(([k, b]) => btn(k, k === S.b, Art.svg(k), b.n)).join('')}</div>`;
    if (S.b === 'all') {
      const sum = m => Object.keys(SCORES).reduce((t, k) => t + (score(m, k)?.v || 0), 0), L = [...PICK].sort((a, b) => sum(b) - sum(a)), by = k => SCORES[k].of.map(x => BENCH[x].n).join(' and ');
      return `${pick}<h3>Three combined scores</h3><p class="lead">100 means the best result among the models on this page, not a perfect score. General uses ${by('gen')}. Tool calling uses ${by('tool')}. Coding uses ${by('code')}. I do the averaging, and the test results come from Artificial Analysis.</p>
      <div class="trio th"><span></span><span>Model</span>${Object.entries(SCORES).map(([k, x]) => `<span>${x.n}</span>`).join('')}</div>
      ${L.map(m => `<div class="trio ${m === S.m ? 'me' : ''}">${modelArt(m)}<span>${MODELS[m].n}</span>${Object.keys(SCORES).map(k => { const v = score(m, k); return `<div class="cell"><div class="meter"><i style="--w:${v ? v.v : 0}%"></i></div><b>${v ? v.v + (v.part ? '*' : '') : ''}</b></div>`; }).join('')}</div>`).join('')}
      <p class="lead" style="margin-top:14px">A star means some of the tests were not run on that model, so compare it loosely. Without AutomationBench, tool calling falls back on τ³-Banking and EnterpriseOps-Gym. A blank means no result. Scores are for the full size model at its highest thinking setting, and small formats can score lower.</p>
      <h3>Using it with Hermes Agent</h3><p class="lead">Look at tool calling first. Hermes Agent also needs at least 64,000 tokens of context, which takes extra memory on top of the model. The Setup tab has the settings. Source: ${link('hermes')}.</p>`;
    }
    const B = BENCH[S.b], L = Object.entries(B.v).filter(([m]) => PICK.includes(m)).sort((a, b) => b[1][0] - a[1][0]), none = PICK.filter(m => !B.v[m]).map(m => MODELS[m].n);
    return `${pick}<h3>${B.n}</h3><p class="lead">${B.g ? `Part of the ${SCORES[B.g].n.toLowerCase()} score${SCORES[B.g].alt.includes(S.b) ? ', but only for models without AutomationBench' : ''}. ` : ''}${B.d} ${L.some(x => x[1][1] === 'l') ? 'A star marks a score the lab reported for its own model. ' : ''}Scores are for the full size model.</p>
    ${L.map(([m, [v, w]]) => `<div class="brow ${m === S.m ? 'me' : ''}">${modelArt(m)}<span>${MODELS[m].n}</span><div class="meter"><i style="--w:${v / B.max * 100}%"></i></div><span>${v}${B.u}${w === 'l' ? '*' : ''}</span></div>`).join('')}
    <p class="lead" style="margin-top:14px">${none.length ? `I found no score for ${none.join(', ')}. ` : ''}Sources: ${B.src.map(link).join(', ')}.</p>`;
  },
  setup() {
    const s = steps();
    return `<div class="picks" id="op">${[['win', 'win', 'Windows'], ['mac', 'apple', 'macOS'], ['linux', 'linux', 'Linux']].map(([k, i, n]) => btn(k, k === S.os, Art.svg(i), n)).join('')}</div><h3>${ENG[S.e].n} with ${MODELS[S.m].n}</h3><p class="lead">${s.lead} I have not run these commands on every machine here, so check the project page if one fails.</p><ol class="steps">${s.list.map(([t, p, c]) => `<li><div><b>${t}</b><p>${p}</p></div>${c ? `<div class="code"><pre>${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre><button type="button" class="mini copy">${ic('copy')}<span>Copy</span></button></div>` : ''}</li>`).join('')}</ol>`;
  },
  src() {
    const mine = HW[S.h] ? RUNS.filter(r => r[0] === S.h && PICK.includes(r[1])).map(r => [r[1], r[3], r[4], r[5], r[7], [has(r, 's') && 'speculative decoding', has(r, 'd') && 'drafting on', has(r, 'r') && 'not fully on the card', r[9]].filter(Boolean).join(', ')]) : COLD.filter(r => r[0] === S.h).map(r => [r[1], r[3], r[4], r[5], r[6], r[7]]);
    const e = [], seen = new Set();
    for (const r of RUNS) { if (/[srd]/.test(r[8] || '') || seen.has(r[0] + r[1])) continue; seen.add(r[0] + r[1]); const g = bandwidthGuess(r[0], r[1], r[0]); if (g) e.push(Math.abs(g / median(RUNS.filter(x => x[0] === r[0] && x[1] === r[1] && !/[srd]/.test(x[8] || '')).map(norm)) - 1)); }
    return `<h3>Published runs on ${name(S.h)}</h3><p class="lead">${mine.length ? 'These come from public posts and project pages with different prompts and builds, so small gaps mean little.' : 'I found no published run that used only this drive or memory, so every number here is an estimate.'}</p>
    ${mine.length ? `<div class="wrap"><table class="tb"><thead><tr><th>Model</th><th>Quant</th><th>Engine</th><th>Tok/s</th><th>Source</th><th>Notes</th></tr></thead><tbody>${mine.sort((a, b) => b[3] - a[3]).map(r => `<tr class="${r[0] === S.m ? 'me' : ''}"><td>${MODELS[r[0]].n}</td><td>${r[1]}</td><td>${ENG[r[2]]?.n || 'Not stated'}</td><td>${fmt(r[3])}</td><td>${link(r[4])}</td><td>${r[5] || ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <details><summary>${ic('est')}How estimates work</summary><p class="lead">If someone ran the same model on the same machine with another format or engine, I scale that run. Otherwise I take other machines and adjust for memory bandwidth. Hiding each machine and guessing it from the rest gave a typical error of ${Math.round(median(e) * 100)}% across ${e.length} pairs, and the worst was off by ${Math.round(Math.max(...e) * 100)}%. Offloading and SSD numbers are much rougher and can be off by half or more, because they depend on how well an engine guesses which experts come next. They assume a DDR5 desktop and a 7 GB/s drive.</p></details>
    <details><summary>${ic('src')}All ${Object.keys(SRC).length} sources</summary><ul class="srcs">${Object.keys(SRC).map(k => `<li>${link(k)}</li>`).join('')}</ul></details>`;
  }
};
function steps() {
  const M = MODELS[S.m], os = S.os, e = S.e, w = os === 'win', q = cur.q || S.q, mac = S.t === 'mac', nv = S.t === 'gpu' || S.h === 'spark';
  const tag = M.only4 || !M.gg || !F[q].tag ? '' : ':' + (M.gbs || M.gguf?.[0] === 'iq4nl' ? F[q].tag.replace('UD-', '') : F[q].tag), repo = M.gg + tag, git = (u, d, c) => `git clone https://github.com/${u}\ncd ${d}\n${c}`;
  const hub = t => `<a href="https://huggingface.co/models?search=${encodeURIComponent(t)}" target="_blank" rel="noopener">Find one on Hugging Face</a>`, short = (M.hf || M.gg || M.n).split('/').pop().replace('-GGUF', '');
  const tagTip = 'The first run downloads the model. If the tag is not found, copy one from the file list on the model page.';
  const I = {
    llama: [w ? 'winget install llama.cpp' : 'curl -LsSf https://llama.app/install.sh | sh', '', `llama serve -hf ${repo} -c 64000`, tagTip + ' A chat page opens at localhost:8080.'],
    ik: [git('ikawrakow/ik_llama.cpp', 'ik_llama.cpp', 'cmake -B build\ncmake --build build --config Release -j'), 'You need Git, CMake and a C++ compiler.', `./build/bin/llama-server -m PATH_TO_MODEL.gguf`, `Download a GGUF file first. ${hub(short + ' GGUF')}.`],
    ollama: [w ? 'winget install Ollama.Ollama' : os === 'mac' ? 'brew install ollama\nollama serve' : 'curl -fsSL https://ollama.com/install.sh | sh', '', M.only4 ? `ollama run gpt-oss:${S.m === 'oss20' ? '20b' : '120b'}` : `ollama run hf.co/${repo}`, tagTip],
    vllm: [S.h === 'halo' ? 'uv venv --python 3.14 --seed\nsource .venv/bin/activate\nuv pip install vllm --extra-index-url https://wheels.vllm.ai/rocm/' : 'uv venv --python 3.14 --seed\nsource .venv/bin/activate\nuv pip install vllm --torch-backend=auto', 'vLLM needs Linux, or WSL 2 on Windows.', `vllm serve ${q === 'bf16' && M.hf || M.only4 && M.hf || 'PASTE_REPO_NAME'} --max-model-len 64000`, `vLLM reads the format from the checkpoint. ${hub(short + ' ' + F[q].n)}.`],
    exl: [git('theroyallab/tabbyAPI', 'tabbyAPI', w ? 'start.bat' : './start.sh'), 'TabbyAPI is the usual server for ExLlamaV3.', `${w ? 'start.bat' : './start.sh'} --model-name PASTE_FOLDER_NAME`, `You need an EXL3 file. ${hub(short + ' exl3')}.`],
    mlx: ['python3 -m venv ~/mlx\nsource ~/mlx/bin/activate\npip install mlx-lm', '', `mlx_lm.server --model ${M.mlx && q === 'm4' ? M.mlx : 'PASTE_REPO_NAME'}`, `You need the ${F[q].n} version. ${hub((q[0] === 'o' ? 'oQ ' : 'mlx-community ') + short)}.`],
    pulsar: ['', `Download the latest Mac build from <a href="https://github.com/loopai-hq/pulsar/releases" target="_blank" rel="noopener">its releases page</a> and unpack it. It needs an M3 or newer.`, './pulsar serve', 'Each release page lists the models it supports and the exact command.'],
    strata: [w ? 'irm -TimeoutSec 120 https://github.com/Niko1221/Strata/releases/latest/download/install.ps1 | iex' : '', w ? 'Open a new terminal afterwards.' : `Get the installer from the <a href="https://github.com/Niko1221/Strata/releases/latest" target="_blank" rel="noopener">latest release</a>.`, 'strata launch', `It offers model packs that suit your memory. You picked ${F[q].n}.`],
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
  // Hermes Agent talks to any OpenAI style server
  const port = {llama: 8080, ik: 8080, ollama: 11434, vllm: 8000, mlx: 8080}[e];
  if (port && cur.place !== 'no') L.push(['Connect Hermes Agent', `Optional. It needs at least 64,000 tokens of context.${e === 'ollama' ? ' Start Ollama with OLLAMA_CONTEXT_LENGTH=64000.' : e === 'vllm' ? ' Also turn on tool calling in vLLM with the parser for your model.' : e === 'ik' ? ' Add -c 64000 to the start command.' : ''} Put this in ~/.hermes/config.yaml. Source: ${link('hermes')}.`, `model:\n  default: "${e === 'ollama' ? (M.only4 ? `gpt-oss:${S.m === 'oss20' ? '20b' : '120b'}` : 'hf.co/' + repo) : 'MODEL_NAME_FROM_YOUR_SERVER'}"\n  provider: custom\n  base_url: "http://localhost:${port}/v1"\n  context_length: 64000`]);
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

// ---------- the quant slider ----------
$('ticks').innerHTML = [1, 2, 3, 4, 5, 6, 8, 16].map(n => `<span style="--n:${n}">${n}</span>`).join('');
function quant() {
  const real = Q[classOf(S.bits)]; $('bits').value = S.bits; $('bits').setAttribute('aria-valuetext', `${S.bits} bits`); $('bits').style.setProperty('--n', S.bits);
  $('bitsN').textContent = S.bits + '-bit'; $('bitsT').textContent = S.bits === 1 ? 'Few models have 1-bit files, so most use 2-bit ones here.' : real === S.bits ? '' : `The closest files are ${real}-bit, so speeds use those.`;
}
let moved = 0;
$('bits').oninput = () => { S.bits = +$('bits').value; cancelAnimationFrame(moved); moved = requestAnimationFrame(() => {
  const c = classOf(S.bits); quant(); bands(); if (c !== F[S.q].c) { S.q = CLASS_FILE[c]; settle({}); }
}); };

// ---------- draw everything ----------
function render() {
  const T = TYPES[S.t];
  if (classOf(S.bits) !== F[S.q].c) S.bits = Q[F[S.q].c]; // a format was picked below, so the slider follows
  quant();
  best = bestOf(S.m); cur = S.force ? P(S.m, S.force) : tryOn(S.e, S.m);
  fill('t1', Object.keys(TYPES), S.t, k => btn(k, false, Art.svg(k), two(TYPES[k].n, TYPES[k].d)));
  fill('t2', T.dev, S.h, k => btn(k, false, Art.svg(k), two(name(k).replace(/^Mac /, ''), DEV[k] ? DEV[k].mem : `${HW[k].mem} GB`)));
  fill('t3', enginesOf(S.t, S.h), S.e, k => btn(k, false, Art.svg(k), two(ENG[k].n, ENG[k].t) + '<span class="v"></span>'));
  const ram = T.rams && !DEV[S.h]?.ram; $('ramBox').hidden = !ram;
  if (ram) fill('ram', T.rams, S.ram, k => btn(k, false, Art.svg('ram'+k), k + ' GB'));
  for (const b of $('t3').children) {
    const k = b.dataset.k, on = best?.e === k, p = k === S.e ? cur : tryOn(k, S.m);
    b.classList.toggle('pick', on); b.dataset.p = p.place; b.querySelector('.v').innerHTML = short(p);
    if (on !== !!b.querySelector('.tagb')) on ? b.insertAdjacentHTML('beforeend', `<span class="tagb">${ic('rec')}Recommended</span>`) : b.querySelector('.tagb').remove();
  }
  // Formats follow the engine, the model and the card
  const L = formatsOf(S.e, S.m, S.h); $('bitBox').hidden = !L.length;
  if (L.length) { const sig = S.e + S.m; if ($('bit').dataset.own !== sig) { $('bit').dataset.own = sig; $('bit').dataset.sig = ''; }
    fill('bit', L, cur.q, k => btn(k, false, Art.svg(F[k].c), `<span class="w"><b>${F[k].n}</b><small>${gbs(sizeOf(S.m, k))}${L.length > 1 && badge(k, L) ? `, ${badge(k, L).toLowerCase()}` : ''}</small></span>`, L.length > 1 && badge(k, L) ? 'star' : '')); }
  fill('view', ['chart', 'grid'], S.view, k => btn(k, false, Art.svg(k), k === 'chart' ? 'Chart' : 'Grid'));
  $('chart').hidden = S.view !== 'chart'; $('grid').hidden = S.view !== 'grid';
  models(); if (S.view === 'chart') AT[S.m] ? (bands(), marks(S.m)) : layout(); $('key').classList.toggle('rings', S.view === 'chart'); result(); pane(); trace(true);
}
click('t1', k => k !== S.t && setType(k)); click('t2', k => settle({h: k})); click('ram', k => settle({ram: +k})); click('grid', k => settle({m: k})); click('view', k => { S.view = k; render(); }); click('t3', setEngine); click('bit', k => { S.q = S.force = k; render(); });
$('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => btn(k, false, Art.svg(k), n).replace('aria-pressed="false"', 'role="tab"')).join('');
click('tabs', k => { S.tab = k; pane(true); });
function motion() { document.body.classList.toggle('move', S.motion); $('motion').innerHTML = ic('motion') + (S.motion ? 'Motion on' : 'Motion off'); $('motion').setAttribute('aria-pressed', String(S.motion)); }
$('motion').onclick = () => { S.motion = !S.motion; motion(); trace(false); };
function boot(d) {
  if (d && TYPES[d.t]) Object.assign(S, d); if (!F[S.q]) S.q = 'q4m'; if (!(S.bits >= 1 && S.bits <= 16)) S.bits = 4; if (!MB[S.view]) S.view = 'chart'; if (!F[S.force]) S.force = null; if (S.b !== 'all' && !BENCH[S.b]) S.b = 'all';
  motion(); render();
  let w = 0; new ResizeObserver(() => { const n = $('picker').offsetWidth + $('picker').offsetHeight * 1e4; if (n !== w) { w = n; trace(false); } }).observe($('picker'));
  let cw = 0; new ResizeObserver(() => { const n = $('chart').clientWidth; if (n && n !== cw) { cw = n; layout(); trace(false); } }).observe($('chart'));
  document.fonts?.ready.then(() => { layout(); trace(false); });
  new IntersectionObserver(e => $('dock').classList.toggle('on', !e[0].isIntersecting), {rootMargin: '0px 0px -120px'}).observe($('out'));
  let last = performance.now(); const loop = t => { const dt = Math.min(.1, (t - last) / 1000); last = t; tick(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
hot?.snapshot(() => ({...S}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
}
