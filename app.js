{
const $ = id => document.getElementById(id);
const fmt = n => n>=100 ? Math.round(n).toString() : n>=1 ? (+n.toFixed(1)).toString()
  : n>=.01 ? (+n.toFixed(2)).toString() : n>0 ? '<0.01' : '0';
const exact = x => (+x.toFixed(4)).toString();
const gbs = n => n>=1000 ? (n/1000).toFixed(2)+' TB' : +(n.toFixed(1))+' GB';
const gib = n => (+n.toFixed(1))+' GiB';
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const external = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
const link = k => external(SRC[k][1], SRC[k][0]);
const repoBase = 'https://github.com/Fenix-Okami/local-llm-simulator/blob/main/';
const auditLink = external(repoBase+'AUDIT.md','Methods and validation');
const hot = self.claude?.hot;
const S = {t:'gpu', h:'rtx4090', m:'qwen27', e:'llama', ram:64, depth:4096,
  goal:'balanced', allowDraft:false, tab:'quant', b:'all', pin:null, force:null,
  os:/Mac/.test(navigator.platform) ? 'mac' : /Win/.test(navigator.platform) ? 'win' : 'linux',
  motion:!matchMedia('(prefers-reduced-motion: reduce)').matches};
let cur, best, comparison, playing = true;
const placeText = {fit:'Fits fully',ram:'GPU + RAM',ssd:'Streams from SSD',no:'Over budget'};
const blocked = p => p.why==='engine' ? 'No build' : 'Too big';
const rateText = p => p.place==='no' ? blocked(p) : p.kind==='range' ?
  fmt(p.lo)+'–'+fmt(p.hi) : (p.kind==='estimate'?'~':'')+fmt(p.tps);
const short = p => p.place==='no' ? blocked(p) :
  `${esc(rateText(p))} <small>tok/s${p.draft?' D':''}</small>`;
const interval = p => esc(fmt(p.lo))+'–'+esc(fmt(p.hi));
const speedLabel = p => ({report:'Reported',summary:'Median',range:'Reported range',estimate:'Estimated'})[p.kind];
const badge = p => p && p.e===best?.e && p.f===best?.f;
const buildName = p => ENG[p.e].n+' · '+F[p.f].n;
const draftURL = m => 'https://huggingface.co/'+PULSAR_DRAFT[m][0]+'/tree/'+PULSAR_DRAFT[m][1];
function fileLinks(p, full=false) {
  const pack = PACK[p.m][p.f];
  const title = pack.repo==='ollama' ? pack.file :
    full ? pack.file?.split('/').pop() || pack.repo.split('@')[0] :
    pack.file && pack.count>1 ? 'Shard 1 of '+pack.count : pack.file ? 'File' : 'Weights';
  const links = [external(fileURL(pack), title)];
  if (pack.extra) links.push(external(fileURL(pack,true),'Lookup table'));
  if (full && pack.addons) {
    for (const path of pack.addons) links.push(external(fileURL({...pack,file:path}),path));
  }
  if (p.e==='pulsar') links.push(external(draftURL(p.m),'Draft model'));
  if (p.companion) links.push(external(companionURL(p.companion),p.companion[0]+' draft'));
  return links.join(' · ');
}
const btn = (k,on,art,body,cls='') => `<button type="button" class="b ${cls}" data-k="${k}" aria-pressed="${on}">${art}${body}</button>`;
const two = (a,b) => `<span class="w"><b>${a}</b><small>${b}</small></span>`;
function fill(id, keys, on, make, extra='') {
  const el = $(id), sig = extra+'|'+keys.join();
  if (el.dataset.sig!==sig) {
    el.dataset.sig = sig;
    el.innerHTML = keys.map(make).join('');
    [...el.children].forEach((c,i)=>{
      c.classList.add('in');
      c.style.animationDelay = Math.min(i,9)*25+'ms';
    });
  }
  for (const c of el.children) c.setAttribute('aria-pressed',String(c.dataset.k===String(on)));
}
const click = (id,f) => { $(id).onclick = event => {
  const b = event.target.closest('.b');
  if (b) f(b.dataset.k);
}; };
let cacheKey = '', rankings;
function recompute() {
  const key = [S.t,S.h,S.ram,S.depth,S.goal,S.allowDraft].join('/');
  if (key!==cacheKey) {
    cacheKey = key;
    rankings = Object.fromEntries(PICK.map(m=>[m,evaluateModel(S.t,S.h,m,S.ram,S.depth,S.goal,S.allowDraft)]));
  }
  comparison = rankings[S.m];
  best = comparison.best;
  if (!comparison.choices[S.pin]) S.pin = null;
  const selected = chosen(S.m);
  S.e = selected.e;
  const current = comparison.choices[S.e].list.find(p=>p.f===S.force);
  if (!current) S.force = null;
  cur = current || selected;
}
function chosen(m) {
  const a = rankings[m];
  return a.choices[S.pin]?.selected || a.best || a.fallback;
}
function settle(p) {
  Object.assign(S,p,{force:null});
  render();
}
function setType(t) {
  const T = TYPES[t];
  if (t==='mac') S.os = 'mac';
  else if (S.os==='mac' || T.home[0]==='spark') S.os = 'linux';
  settle({t,h:T.home[0],ram:T.ram||HW[T.home[0]].mem,pin:null});
}
function setEngine(e) {
  settle({pin:e===S.pin ? null : e});
}
function selectFile(f) {
  if (!comparison.choices[S.e].list.some(p=>p.f===f)) return;
  S.force = f;
  render();
}

// ---------- the model grid: developers down, size tiers across, newest on top ----------
const tierOf = m => TIERS.findIndex(t => MODELS[m].size < t[2]), newest = (a, b) => MODELS[b].rel.localeCompare(MODELS[a].rel);
const MONTH = m => new Date(MODELS[m].rel + 'T12:00').toLocaleDateString('en-US', {month: 'short', year: 'numeric'});
{
  const rows = Object.values(DEVS).map(d => [d, PICK.filter(m => MODELS[m].by === d).sort(newest)]).sort((a, b) => newest(a[1][0], b[1][0]));
  $('grid').innerHTML = `<div class="dr dh"><span></span>${TIERS.map(t => `<div><b>${t[0]}</b><small>${t[1]}</small></div>`).join('')}</div>` + rows.map(([d, L]) => `<div class="dr" role="group" aria-label="${d}"><div class="dn">${Art.svg(d)}<b>${d}</b></div>${TIERS.map((t, i) => `<div class="dc">${L.filter(m => tierOf(m) === i).map(m => btn(m, false, '', `<span class="w"><b>${MODELS[m].n}</b><span class="v"></span><small></small></span>`)).join('')}</div>`).join('')}</div>`).join('');
}
const MB = Object.fromEntries([...$('grid').querySelectorAll('.b')].map(b => [b.dataset.k, b]));
function models() {
  const T = TYPES[S.t];
  for (const m of PICK) {
    const p = m===S.m ? cur : chosen(m);
    const b = MB[m], v = b.querySelector('.v'), sig = p.place+short(p);
    b.setAttribute('aria-pressed',String(m===S.m));
    b.dataset.p = p.place;
    b.title = p.f ? buildName(p)+' · '+(p.reason || speedLabel(p)) : p.reason;
    b.querySelector('.w > small').innerHTML = `<i>${TIERS[tierOf(m)][0]}, </i>${p.size?gbs(p.size)+', ':''}${MONTH(m)}`;
    if (b.dataset.sig===sig) continue;
    v.innerHTML = ic(p.place)+`<span>${short(p)}</span>`;
    if (S.motion && b.dataset.sig) v.animate([{opacity:0,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:300});
    b.dataset.sig = sig;
  }
  const spill = S.t==='gpu' ? [['ram',T.g[1]],['ssd','Also needs the SSD']] : [['ssd',T.g[1]]];
  $('key').innerHTML = [['fit',T.g[0]],...spill,['no','Unavailable']].map(([k,n])=>
    `<span class="k-${k}">${ic(k)}${n}</span>`).join('')+
    `<p>${S.pin ? ENG[S.pin].n+' pinned.' : GOALS[S.goal].name+' picks per model.'} ~ Estimate · D Drafting${S.depth===4096?' · Short uses a 4K memory budget':''}</p>`;
}


// ---------- the circuit trace from tier to tier ----------
function trace(redraw) {
  const box = $('picker'), at = el => { let x = 0, y = 0, n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } const w = el.offsetWidth; return {x: el === MB[S.m] ? x + w - 20 : x + Math.min(w / 2, 60), t: y, b: y + el.offsetHeight}; };
  const row = el => { let y = 0, n = el.closest('.tier'); while (n && n !== box) { y += n.offsetTop; n = n.offsetParent; } return y; };
  const on = ['t1', 't2'].map(id => $(id).querySelector('[aria-pressed=true]')).concat(MB[S.m], $('t3').querySelector('[aria-pressed=true]'), $('bitBox').hidden ? null : $('bit').querySelector('[aria-pressed=true]')).filter(Boolean), pts = on.map(at);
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

To pick each new token, the processor reads every active weight of the model from memory. For a single conversation, memory bandwidth often sets the pace.

You can go faster in three ways. Use memory with more bandwidth. Store each weight in fewer bits, so there is less to read. Or choose a mixture of experts, which has many weights but uses only a few of them for each token.

When the model does not fit next to the processor, part of it waits in system memory or on the SSD. Good engines keep the busy experts close and fetch the rest only when they are needed.

This sample plays at the displayed speed. Your prompts, settings and other workloads can change how fast your model writes.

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
const openTab = (k,title) => `<button type="button" class="inline" data-open="${k}">${title}</button>`;
function sourceSummary(p) {
  if (p.place==='no') return p.reason;
  if (p.report) {
    const r = p.report, rows = r.rows.filter(x=>!x.onlyRange), n = rows.length;
    const details = p.kind==='summary' ? `${n} results from ${r.n} ${r.n===1?'study':'studies'} · ${interval(p)} tok/s` :
      p.kind==='range' ? 'Playback uses the midpoint.' :
      [rows[0].ver,rows[0].ctx!=null ? rows[0].ctx.toLocaleString('en-US')+' context' : 'Depth unreported'].filter(Boolean).join(' · ');
    return [details,r.codeOnly?'Code only':'',r.tuned?'Tuned expert cache':'',openTab('src','View reports')].filter(Boolean).join(' · ');
  }
  const pred = p.prediction;
  const label = pred.anchor ? 'Scaled from this build at short context' :
    p.place==='ssd' ? 'Disk streaming is highly variable' :
    p.place==='ram' ? 'Host CPU and split matter' :
    pred.level<3 || p.t==='cpu' ? 'Limited comparable data' : 'Calibrated from related runs';
  const row = VALIDATION.find(v=>v[0]===({fit:'Resident',ram:'GPU with RAM',ssd:'Disk streaming'})[p.place]);
  const caveat = p.place==='ssd' ? 'Only '+row[1]+' disk tests.' :
    p.place==='ram' ? 'Median split error '+row[2]+'%.' : '';
  return `${label}. Rough range ${interval(p)} tok/s. ${caveat} ${openTab('src','Evidence')}`;
}
function memory(p) {
  $('memBar').parentElement.hidden = !p.need;
  if (!p.need) return;
  const fast = Math.min(p.fast,p.need), host = Math.min(p.need-fast,p.second);
  const amounts = [fast,host,Math.max(0,p.need-fast-host),Math.max(0,p.fast-p.need)];
  const labels = [S.t==='gpu'?'Card':S.t==='cpu'||S.t==='ssd'?'RAM':'Shared','RAM',p.place==='no'?'Short':'SSD','Free'];
  const colors = ['--c','--a','--r','--d'];
  $('memBar').innerHTML = amounts.map(x=>`<i style="flex-basis:${100*x/Math.max(p.fast,p.need)}%"${x<.001?' hidden':''}></i>`).join('');
  $('memT').innerHTML = amounts.map((x,i)=>x>=.05 ?
    `<span style="--x:var(${colors[i]})">${labels[i]} ${gib(x)}</span>`:'').filter(Boolean).join(' &nbsp; ');
}
function recommendation(p) {
  if (!best) return p.manual ? 'This setup requires manual review.' : 'No automatic pick for this device and model.';
  const kind = best.kind==='estimate'?'estimated':best.kind==='range'?'reported range':'reported';
  const why = best.place==='fit' ? 'fits in fast memory' : best.place==='ram' ? 'uses some system RAM' : 'needs disk streaming';
  const alternatives = Object.values(comparison.choices).flatMap(c=>c.list)
    .filter(x=>x.place!=='no' && !x.manual && !badge(x));
  const faster = alternatives.filter(x=>x.tps>best.tps*1.1 && x.quality.q+.035<best.quality.q)
    .sort((a,b)=>b.tps-a.tps)[0];
  const higher = alternatives.filter(x=>x.quality.q>best.quality.q+.04 && x.tps<best.tps*.8)
    .sort((a,b)=>b.tps-a.tps)[0];
  const other = S.goal==='speed' ? higher : faster || higher;
  const reason = best.tps<1 ? 'Allow over a second per token.' :
    best.quality.compared ? 'Uses a same-model quality test.' :
      best.quality.cap===4 ? 'The original weights already use 4-bit values.' : 'Quality is inferred from precision.';
  const comparisonText = other ? ' '+esc(buildName(other))+(other===faster?' is faster at lower estimated fidelity':' favors fidelity at a slower ')+
    (other===faster?' (':'')+esc(rateText(other))+' tok/s'+(other===faster?').':'.') : '';
  const flag = best.draft?' with drafting':'';
  return `<p>${ic('rec')}<span>${GOALS[S.goal].name} pick · ${esc(buildName(best))} ${why} at ${esc(rateText(best))} tok/s ${kind}${flag}. ${reason}${comparisonText}</span></p>`+
    (badge(p) && !S.pin && !S.force ? '' : `<button type="button" class="b" id="use">Use ${GOALS[S.goal].name.toLowerCase()} pick</button>`);
}
function result() {
  const p = cur, M = MODELS[S.m], ok = p.place!=='no', H = HW[S.h], E = ENG[S.e];
  const n=name(S.h), q=p.f && F[p.f].n;
  $('out').className = p.place;
  $('who').innerHTML = [n,M.n,E.n,q].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('');
  $('unit').hidden = !ok;
  $('unit').textContent = ok ? speedLabel(p)+' tok/s'+(p.draft?' · drafting':'') : '';
  $('num').classList.toggle('range',p.kind==='range');
  if (ok && p.kind!=='range') tween($('num'),p.tps);
  else {
    cancelAnimationFrame($('num')._r);
    $('num')._v = 0;
    $('num').textContent = ok ? rateText(p) : blocked(p);
  }
  $('kind').innerHTML = ic(!ok?'no':p.report?'run':'est')+`<span>${sourceSummary(p)}</span>`;
  const head = (art,kind,title,facts) => `${art}<div><small>${kind}</small><b>${esc(title)}</b><small>${facts.filter(Boolean).join(' · ')}</small></div>`;
  const capacityText = S.t==='gpu' ? p.ram+' GB RAM' : H ? '' : capacity(S.h,S.ram)+' GB RAM';
  $('hH').innerHTML = head(Art.svg(S.h),'Hardware',n,[H ? H.mem+' GB' : '',capacityText,(H || DEV[S.h]).bw+' GB/s']);
  $('tH').textContent = p.need ? `${gib(p.need)} budget for ${gib(p.weights)} of weights, ${gib(p.kv)} of cache and ${gib(p.reserve)} of runtime space.${p.table?' Another '+gib(p.table)+' of lookup data loads on demand.':''}` : ABOUT[S.h];
  memory(p);
  $('hE').innerHTML = head(Art.svg(S.e),'Engine',E.n,[external(releaseURL(S.e),versionOf(S.e)),q && supportLevel(S.e,S.m,p.f)]);
  $('tE').innerHTML = p.f ? `${gbs(p.size)} · ${fileLinks(p)} · ${openTab('setup','Setup')}` : openTab('support','Check compatibility');
  const notes = [];
  if (p.assisted && !p.draft) notes.push(`With drafting, ${p.assisted.rangeOnly ? interval(p.assisted) : fmt(p.assisted.tps)} tok/s was reported.`);
  if (p.draft && p.plain) notes.push(`Without drafting, ${p.plain.rangeOnly ? interval(p.plain) : fmt(p.plain.tps)} tok/s was reported.`);
  if (p.draft) notes.push('Drafting depends on prompt type and verification settings.');
  if (p.draft && !p.draftBytes) notes.push('Allow extra memory for any separate draft weights.');
  if (p.report?.other) notes.push((p.report.tuned?'Without the tuned expert cache':'With a tuned expert cache')+', '+esc(fmt(p.report.other.tps))+' tok/s was reported.');
  if (p.e==='pulsar' && ok && !p.draft) notes.push('Pulsar uses a drafter. Its speedup is unknown, so only the base rate is modeled.');
  if (p.conditional) notes.push('Read the setup notes before using this build.');
  $('note').innerHTML = notes.join(' ');
  $('rec').innerHTML = recommendation(p);
  $('hM').innerHTML = head(modelArt(S.m),'Model',M.n,[M.arch,M.ctx+' context',M.lic]);
  $('tM').innerHTML = `${M.d} ${external('https://huggingface.co/'+M.hf,M.by+' model card')} · ${external(CONFIG[S.m],'Config')}`;
  $('score').innerHTML = Object.entries(SCORES).map(([k,x])=>{
    const v=score(S.m,k);
    return `<div><span>${Art.svg(k)}${x.n}</span><div class="meter"><i style="--w:${v?v.v:0}%"></i></div><b>${v?v.v+(v.part?'*':''):'No test'}</b></div>`;
  }).join('');
  sim.tps = ok ? p.tps : 0;
  $('dock').innerHTML = `<span class="dl">${modelArt(S.m)}<span>${M.n}</span><b>${esc(rateText(p))}${ok?' tok/s':''}</b></span><span class="dt"><span id="dockT"></span></span>`;
  restart();
  $('phase').textContent = !ok?'Nothing to play':playing?'0 of 500 tokens':'Paused';
  $('again').hidden = !ok;
}
const label = () => { $('again').innerHTML = playing ? ic('pause')+'Pause' : ic('play')+'Play'; };
$('again').onclick = () => { playing=!playing; label(); };
label();
$('rec').onclick = event => { if (event.target.closest('#use')) settle({pin:null}); };


// ---------- quantization, compatibility and source details ----------
const TABS = {quant:'Quantization',support:'Engine support',src:'Speed reports',bench:'Benchmarks',setup:'Setup'};
const review = e => external(releaseURL(e),versionOf(e));
const formatButton = (p,label) => `<button type="button" class="inline select-file" data-engine="${p.e}" data-format="${p.f}" aria-pressed="${cur.f===p.f && S.e===p.e}">${esc(label)}</button>`;
function qualityCell(pack) {
  if (pack.kl==null) return '—';
  const [lab,ref,url] = QUALITY_SOURCES[pack.study||pack.m];
  const agree = pack.agree==null ? '' : ` · ${pack.agree}% agree`;
  return `${external(url,'KL '+pack.kl)}${agree}<small>${lab} · ${ref}</small>`;
}
const evidenceNote = 'A loader match means that the architecture and file type are present in the reviewed code. It does not establish a successful run on this hardware.';
function supportTable() {
  const rows = Object.keys(ENG).map(e=>{
    const E=ENG[e], list=comparison.choices[e]?.list||[], p=comparison.choices[e]?.selected;
    const fits=list.filter(x=>x.place!=='no').length;
    const info=E.docs.map((d,i)=>external(docsURL(e,d),d.split('/').pop())).join(' · ');
    const same=cur.f && list.find(x=>x.f===cur.f);
    const cell=same ? `${formatButton(same,F[same.f].n)}<small>${same.place==='no'?same.reason:supportLevel(e,S.m,same.f)}</small>` :
      cur.f && list.length ? 'Different builds' : '—';
    const packs=list.length ? `<button type="button" class="inline inspect" data-engine="${e}">${fits} of ${list.length} fit</button><small>${p && F[p.f].n} · ${esc(rateText(p))}${p.place!=='no'?' tok/s':''}</small>` : unavailable(e,S.m,S.h);
    return `<tr class="${e===S.e?'me':''}"><td><b>${E.n}</b><small>${review(e)} · ${E.date}</small></td><td>${packs}</td><td>${cell}</td><td>${E.note}<small>${info}</small></td></tr>`;
  }).join('');
  return `<h3>${MODELS[S.m].n} on ${name(S.h)}</h3>
    <p class="lead">Reviewed ${AS_OF}. Select a build count to compare files in that engine. A missing path means support is unconfirmed here. ${evidenceNote}</p>
    <div class="wrap"><table class="tb checks"><thead><tr><th>Engine and revision</th><th>Builds in budget</th><th>Selected build</th><th>Requirements and sources</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="lead foot">oMLX includes a release candidate. The stable release is ${external(releaseURL('omlx',ENG.omlx.stable),ENG.omlx.stable)}. The ik_llama.cpp and DwarfStar checks use source commits. ${auditLink} · ${external(repoBase+'audit/support.csv','All model and engine pairs')} · ${external(repoBase+'audit/builds.csv','All builds')}</p>`;
}
function quantTable() {
  const list = comparison.choices[S.e].list, M=MODELS[S.m], E=ENG[S.e];
  if (!list.length) return `<h3>No verified build for ${E.n} with ${M.n}</h3><p class="lead">${cur.reason} ${openTab('support','Compare engine support')}</p>`;
  const max = Math.max(1,...list.map(r=>r.tps||0));
  const any = list.some(p=>PACK[p.m][p.f].kl!=null);
  const qnote = any ? 'Lower KL means closer next-token probabilities. Agreement measures identical top choices. Compare only within one study and reference.' :
    'There are no matched quality measurements in this list. Precision guides the recommendation.';
  const rows = list.map(p=>{
    const pack=PACK[p.m][p.f], Fmt=F[p.f], good=p.place!=='no';
    const rate = good ? `${esc(rateText(p))}<small>${speedLabel(p)}${p.draft?' · drafting':''}${p.tuned?' · tuned cache':''}${p.report?.codeOnly?' · code':''}</small>` :
      `<small>${p.reason}</small>`;
    const label = badge(p)?'Pick':p.manual?'Manual':'';
    return `<tr class="${cur.f===p.f?'me':''}">
      <td>${formatButton(p,Fmt.n)}${label?' <em>'+label+'</em>':''}<small>${esc(pack.variant||Fmt.family)} · ${supportLevel(p.e,p.m,p.f)}</small></td>
      <td>${gbs(p.size)}<small>${fileLinks(p)}</small></td>
      <td>${gib(p.need)}<small>${placeText[p.place]}</small></td>
      <td class="wm"><div class="meter ${p.place==='fit'?'':'am'}"><i style="--w:${good ? p.tps/max*100 : 0}%"></i></div></td>
      <td>${rate}</td>${any?'<td>'+qualityCell(pack)+'</td>':''}</tr>`;
  }).join('');
  return `<h3>${list.length} ${list.length===1?'build':'builds'} for ${M.n} · ${E.n}</h3>
    <p class="lead">Select a format to try it. Download size includes required lookup files. Memory includes cache and runtime space. A tilde marks an estimate. ${qnote}</p>
    <div class="wrap"><table class="tb quants"><thead><tr><th>Format</th><th>Download</th><th>Memory</th><th class="wm">Decode speed</th><th>Tok/s</th>${any?'<th>Quality test</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="lead foot">${review(S.e)} · ${external(docsURL(S.e),'Engine docs')} · ${openTab('support','Other engines')} · ${auditLink}</p>`;
}
function runReason(r) {
  if (r.reason) return r.reason;
  if (!r.f || !r.e) return 'Incomplete setup';
  if (r.peak) return 'Peak only';
  if (r.work==='structured') return 'Structured output';
  if (r.e!==S.e) return 'Another engine';
  if (r.f!==cur.f) return 'Another build';
  if (cur.place==='no') return 'Outside current budget';
  if (r.offload && cur.place==='fit') return 'Forced split';
  if (!atDepth(r,cur.depth)) return 'Another context';
  if (!matchesReport(cur,r)) return 'Different host memory';
  return [r.draft?'Drafting':'Base',r.cache?'Tuned cache':'',r.work==='coding'?'Code':''].filter(Boolean).join(' · ');
}
function runTable(rows) {
  if (!rows.length) return '';
  return `<div class="wrap"><table class="tb runs"><thead><tr><th>Model and engine</th><th>Build</th><th>Decode<br>tok/s</th><th>Prefill<br>tok/s</th><th>Run conditions</th><th>Source</th></tr></thead><tbody>${rows.map(r=>{
    const used=cur.report?.rows.includes(r);
    const pack=PACK[r.m]?.[r.f];
    const helper=r.companion!=null && companionsOf(r.e,r.m)[r.companion];
    const build=(pack ? external(fileURL(pack),F[r.f].n) : esc(r.quant||'Unspecified'))+
      (helper?' + '+external(companionURL(helper),helper[0]):'');
    const value = r.onlyRange ? '' : exact(r.tps);
    const notes = [r.test,r.ctx!=null ? r.ctx.toLocaleString('en-US')+' context':'',r.ram?r.ram+' GB RAM':'',r.draft?'Assisted':'',r.peak?'Peak':''].filter(Boolean);
    return `<tr class="${used?'me':''}"><td>${MODELS[r.m].n}<small>${esc(ENG[r.e]?.n||r.runtime||'Unknown')} ${esc(r.ver||'')}</small></td>
      <td>${build}<small>${esc(runReason(r))}</small></td>
      <td>${value}${r.range?`<small>${r.range.map(exact).join('–')}</small>`:''}</td><td>${r.pp ? exact(r.pp) : '—'}</td>
      <td>${esc(notes.join(' · ')||'Settings unreported')}</td><td>${link(r.src)}${r.id?`<small>${esc(r.id)}</small>`:''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function reports() {
  const same = byDeviceModel.get(S.h+'/'+S.m)||[];
  const matches = [...allReportRows(cur.plain),...allReportRows(cur.assisted)];
  const adjacent = same.filter(r=>!matches.includes(r));
  const rest = EVIDENCE.filter(r=>r.h===S.h && r.m!==S.m);
  const desc = matches.length ? 'Highlighted runs feed the displayed rate. We take a median per study, then the median across studies. Coding results stay separate when a general test is available. Tuned expert caches are compared separately. A range alone uses its midpoint for playback.' :
    'No matching published speed in this review. Runs on other builds or with incomplete settings are listed separately when available.';
  const context = S.depth===4096 ? 'Short includes depths through 8K and unspecified depths.' : 'Long runs are matched within 13% of the selected depth.';
  const details = (label,rows) => rows.length ? `<details><summary>${label} (${rows.length})</summary>${runTable(rows)}</details>` : '';
  const ct = cur.prediction?.anchor;
  return `<h3>${name(S.h)} · ${MODELS[S.m].n} · ${ENG[S.e].n}</h3>
    <p class="lead">${desc} ${context} A window is the configured limit. The actual prompt can be shorter. Links identify the reviewed build. Versions and files may have changed since the run.</p>
    ${runTable(matches)}
    ${ct ? `<p class="lead">The projection starts from ${exact(ct.tps)} tok/s for this build at short context. ${link(ct.rows[0].src)}</p>` : ''}
    ${details('Other runs for this model',adjacent)}
    ${details('Other models on this device',rest)}
    <h3 class="foot">How reliable are the estimates?</h3>
    <p class="lead">The model estimates one conversation from active weights, cache traffic, bandwidth and placement. Related short runs adjust the result. Ranges are sensitivity guides. CPU offload assumes dual-channel DDR5. Disk streaming assumes a 7 GB/s drive unless you pick one.</p>
    ${validationSummary()}
    <p class="lead">${auditLink} · ${external(repoBase+'audit/validation.csv','Prediction errors')} · ${external(repoBase+'audit/recommendations.csv','Ranking checks')} · ${external(repoBase+'audit/legacy.csv','Original run review')}</p>
    <div class="exports"><button class="mini" type="button" id="reportCSV">Download all reports (CSV)</button><button class="mini" type="button" id="optionCSV">Download this comparison (CSV)</button></div>
    <p class="lead foot">Includes data from ${link('speedset')}, ${external('https://localllmadvisor.com','Local LLM Advisor')} and other contributors. ${external(repoBase+'AUDIT.md#credits','Sources, changes and licenses')}</p>
    <details><summary>${ic('src')}Source directory</summary><ul class="srcs">${Object.keys(SRC).map(k=>`<li>${link(k)}</li>`).join('')}</ul></details>`;
}
function validationSummary() {
  if (typeof VALIDATION==='undefined') return '';
  return `<div class="wrap"><table class="tb"><thead><tr><th>Held-out case</th><th>Tests</th><th>Median error</th><th>90th percentile</th></tr></thead><tbody>${VALIDATION.map(([label,n,mid,high])=>`<tr><td>${label}</td><td>${n}</td><td>${mid}%</td><td>${high}%</td></tr>`).join('')}</tbody></table></div><p class="lead foot">Errors are absolute percentages of reported decode speed. Disk data covers very few runs and does not validate the individual SSD options.</p>`;
}
const V = {
  quant:quantTable, support:supportTable, src:reports,
  bench() {
    const pick = `<div class="picks" id="bp">${btn('all', S.b === 'all', Art.svg('all'), 'Combined')}${Object.entries(BENCH).map(([k, b]) => btn(k, k === S.b, Art.svg(k), b.n)).join('')}</div>`;
    if (S.b === 'all') {
      const sum = m => Object.keys(SCORES).reduce((t, k) => t + (score(m, k)?.v || 0), 0), L = [...PICK].sort((a, b) => sum(b) - sum(a)), by = k => SCORES[k].of.map(x => BENCH[x].n).join(' and ');
      return `${pick}<h3>Three combined scores</h3><p class="lead">100 marks the highest result among the models on this page. General uses ${by('gen')}. Tool calling uses ${by('tool')}. Coding uses ${by('code')}. The simulator averages normalized scores from Artificial Analysis.</p>
      <div class="trio th"><span></span><span>Model</span>${Object.entries(SCORES).map(([k, x]) => `<span>${x.n}</span>`).join('')}</div>
      ${L.map(m => `<div class="trio ${m === S.m ? 'me' : ''}">${modelArt(m)}<span>${MODELS[m].n}</span>${Object.keys(SCORES).map(k => { const v = score(m, k); return `<div class="cell"><div class="meter"><i style="--w:${v ? v.v : 0}%"></i></div><b>${v ? v.v + (v.part ? '*' : '') : ''}</b></div>`; }).join('')}</div>`).join('')}
      <p class="lead" style="margin-top:14px">A star means some of the tests were not run on that model, so compare it loosely. Without AutomationBench, tool calling falls back on τ³-Banking and EnterpriseOps-Gym. A blank means no result. Scores are for the full size model at its highest thinking setting, and small formats can score lower.</p>
      <h3>Using it with Hermes Agent</h3><p class="lead">Look at tool calling first. Hermes Agent also needs at least 64,000 tokens of context, which takes extra memory on top of the model. The Setup tab has the settings. See ${link('hermes')}.</p>`;
    }
    const B = BENCH[S.b], L = Object.entries(B.v).filter(([m]) => PICK.includes(m)).sort((a, b) => b[1][0] - a[1][0]), none = PICK.filter(m => !B.v[m]).map(m => MODELS[m].n);
    return `${pick}<h3>${B.n}</h3><p class="lead">${B.g ? `Part of the ${SCORES[B.g].n.toLowerCase()} score${SCORES[B.g].alt.includes(S.b) ? ', but only for models without AutomationBench' : ''}. ` : ''}${B.d} ${L.some(x => x[1][1] === 'l') ? 'A star marks a score the lab reported for its own model. ' : ''}Scores are for the full size model.</p>
    ${L.map(([m, [v, w]]) => `<div class="brow ${m === S.m ? 'me' : ''}">${modelArt(m)}<span>${MODELS[m].n}</span><div class="meter"><i style="--w:${v / B.max * 100}%"></i></div><span>${v}${B.u}${w === 'l' ? '*' : ''}</span></div>`).join('')}
    <p class="lead" style="margin-top:14px">${none.length ? `I found no score for ${none.join(', ')}. ` : ''}See ${B.src.map(link).join(', ')}.</p>`;
  },
  setup() {
    const s = steps();
    return `<div class="picks" id="op">${[['win', 'win', 'Windows'], ['mac', 'apple', 'macOS'], ['linux', 'linux', 'Linux']].map(([k, i, n]) => btn(k, k === S.os, Art.svg(i), n)).join('')}</div><h3>${ENG[S.e].n} with ${MODELS[S.m].n}</h3><p class="lead">${s.lead} Check the linked version and platform instructions before running any commands.</p><ol class="steps">${s.list.map(([t, p, c]) => `<li><div><b>${t}</b><p>${p}</p></div>${c ? `<div class="code"><pre>${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre><button type="button" class="mini copy">${ic('copy')}<span>Copy</span></button></div>` : ''}</li>`).join('')}</ol>`;
  },
};

function steps() {
  const {e,m,f,depth,place} = cur;
  const engine = ENG[e], os = S.os, mac = S.t==='mac', win = os==='win';
  const docs = external(docsURL(e),'compatibility guide');
  if (place==='no') return {lead:cur.reason+' '+openTab('support','Check alternatives'),list:[]};
  const pack = PACK[m][f], list = [], label = F[f].n;
  const lead = `Allow ${gbs(cur.size)} for the listed weights and additional space for metadata, caches and any conversions. ${engine.note}`;
  if (mac!==(os==='mac') || (S.h==='spark' && os!=='linux')) return {
    lead:mac?'This is an Apple silicon configuration. Choose macOS.':S.h==='spark'?'DGX Spark uses Linux.':'Choose a matching desktop OS or change the device to a Mac.',list:[]
  };
  const guide = external('https://github.com/'+engine.repo+'/tree/'+engine.ref,'installation instructions');
  if (S.t==='gpu') list.push(['Check your card','Confirm that the selected GPU is visible and check its free VRAM.','nvidia-smi']);
  const setup = {
    llama:win?'winget install llama.cpp':'',
    ollama:win?'winget install Ollama.Ollama':mac?'brew install ollama':'',
    mlx:'python3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install mlx-lm=='+versionOf(e).slice(1),
    vllm:S.h==='spark'?'':'uv venv --seed\nsource .venv/bin/activate\nuv pip install vllm=='+versionOf(e).slice(1)+' --torch-backend=auto'
  }[e];
  const system = e==='vllm' && win ? 'Use a Linux shell under WSL 2. ' :
    e==='ds4' && win ? 'Use a supported Linux build. ' :
    S.h==='spark' ? 'Use the ARM64 CUDA build. ' : '';
  list.push(['Install '+engine.n,`${system}Use the ${guide} for ${review(e)} and verify the installed version. Check the ${docs} for backend requirements.`,setup]);
  const root = './models/'+m+'-'+f, path = '"'+root+(pack.file?'/'+pack.file:'')+'"';
  const chooser = ['maya','strata','pulsar','ollama','colibri','ds4'].includes(e);
  const [repo,branch] = pack.repo.split('@');
  const id = REVISIONS[pack.repo];
  const draft = e==='pulsar' ? ' Its installer also fetches '+external(draftURL(m),PULSAR_DRAFT[m][0])+' ('+gbs(cur.draftBytes/1e9)+').' : '';
  const info = [fileLinks(cur,true)+'.',branch && !/^[0-9a-f]{40}$/.test(branch) ? 'Branch '+esc(branch)+'.' : '',
    pack.count>1 ? 'Keep all '+pack.count+' weight shards together.' : '',
    pack.mix ? esc(pack.mix)+'.' : '',
    pack.manual===e ? 'The engine lists this family, but the built-in installer omits this branch. Use only with a matching local loader.' : '',
    pack.patch ? esc(pack.patch) : '',
    e==='ollama' ? (pack.mlxRuntime ? 'MLX runner. Use Apple silicon or a compatible CUDA 13 build.' : 'GGUF runner.')+
      (pack.min?' Requires Ollama '+pack.min+' or later.':'')+' Check the registry digest starting with '+pack.digest.slice(0,12)+'.' : '',
    pack.aliases ? 'Same weights in '+pack.aliases.map(file=>external(fileURL({...pack,file}),file)).join(', ')+'. Templates or defaults may differ.' : '',
    pack.legacy ? 'This loader uses the earlier file layout.' : '',
    pack.convert ? 'Convert the source weights using the GLM guide before serving.' : '',
    pack.bundled ? 'Bundled draft or projector files add '+gbs(pack.bundled/1e9)+', included in the download total.' : '',
    draft].filter(Boolean).join(' ');
  const companions = companionsOf(e,m).filter(c=>c!==cur.companion);
  if (companions.length) {
    const links=companions.map(c=>external(companionURL(c),c[0]+' · '+gbs(c[4]/1e9))).join(' · ');
    list.push(['Optional companion weights',links+'. Check the selected release and allocate extra memory when enabling these components.']);
  }
  const sources = [pack.file,pack.extra,cur.companion?.[3]].filter(Boolean);
  if (pack.count>1 && pack.file) {
    for (let i=2;i<=pack.count;i++) sources.push(pack.file.replace('-00001-of-','-'+String(i).padStart(5,'0')+'-of-'));
  }
  const fetch = pack.file ? sources.map(s=>'"'+s+'"').join(' ') : '';
  let download = !chooser ? `hf download ${repo} ${fetch} --revision ${id} --local-dir "${root}"` : '';
  if (e==='ollama') download = 'ollama pull '+pack.file;
  if (e==='ds4' && pack.target) download = './download_model.sh '+pack.target;
  const tool = !chooser ? 'Use the '+external('https://huggingface.co/docs/huggingface_hub/guides/cli','Hugging Face CLI')+
    (pack.file ? ' with this pinned file list.' : ' to fetch the full repository for the loader. It can contain optional files beyond the weight estimate.') :
    e==='ollama'?'Tags may change. Check the registry before downloading.':'Match the file and precision in the project installer.';
  list.push(['Get '+label,info+' '+tool,download]);
  if (pack.paired && !chooser) {
    const sibling = pack.file.replace('00001-of-00002','00002-of-00002');
    list.push(['Pair the lookup table','For a numbered-shard loader, place the selected table beside shard one with the second shard name. A hard link avoids duplicating the file on the same volume.',
      win ? `New-Item -ItemType HardLink -Path "${root}/${sibling}" -Target "${root}/${pack.extra}"` :
        `ln "${root}/${pack.extra}" "${root}/${sibling}"`]);
  }
  const table = pack.extra && !pack.paired ? ` --ple "${root}/${pack.extra}"` : '';
  const spec = cur.companion && {
    'EAGLE-3':['draft-eagle3',3], MTP:['draft-mtp',4], DSpark:['draft-dspark',3], DFlash:['draft-dflash',7]
  }[cur.companion[0]];
  const draftArgs = spec ? ` -md "${root}/${cur.companion[3]}" --spec-type ${spec[0]} --spec-draft-n-max ${spec[1]}` : '';
  const cacheRows = (cur.report || cur.prediction?.anchor)?.rows || [];
  const cacheSizes = cacheRows.map(r=>r.expertMiB).filter(Boolean);
  const cacheHint = cur.tuned && cacheSizes.length ?
    'The published runs used --moe-cache-mib '+[...new Set(cacheSizes)].sort((a,b)=>a-b).join(' or ')+'. Check the source for the matching CPU split and load mode.' : '';
  const pulseID = repo+(pack.file?':'+label.replace(/^(GSQ |Meta )/,''):'');
  const start = {
    llama:`llama serve -m ${path}${table} -c ${depth} -np 1${draftArgs}${cur.tuned || (place==='ssd' && S.t!=='ssd')?' --moe-cache-fit':''}`,
    ik:`llama-server -m ${path} -c ${depth}`,
    ollama:'ollama run '+pack.file,
    vllm:`vllm serve ${path} --max-model-len ${depth}`,
    mlx:`mlx_lm.server --model ${path} --port 8080`,
    pulsar:'./pulsar serve --model '+pulseID+(f==='m4text'?' --language-only':''),
    strata:'strata launch',
    basalt:pack.convert?'':`bin/basalt serve ${path} --max-context ${depth}`,
    ada:pack.convert?'':`${win?'.\\bin\\basalt.exe':'./bin/basalt'} serve ${path} --max-context ${depth}`,
    maya:win?'START-MAYA.bat launch':'./maya.sh launch',
    colibri:'colibri launch',
    infer:`inferssd serve -m ${path}${table}`,
    ds4:pack.target?'./ds4 -m "gguf/'+pack.file+'" --ctx '+depth:''
  }[e];
  const tips = {
    omlx:'Use the oMLX model directory and choose the downloaded checkpoint in the server. Check its architecture patches.',
    exl:'Load this local EXL3 directory with the server and verify the reported bitrate and CPU offload settings.',
    mag:'Run the local model assessment and select the downloaded GGUF.',
    maya:'Use setup to select the matching tier and install the model before launch.',
    ds4:'Verify the path printed by the download script and choose the documented backend for this model.',
    ollama:'Start the service, then run the exact tag below. Set num_ctx in the client and verify the loaded model with ollama ps.',
    strata:'Select this exact build, including its table if offered. Check the selected offload and draft settings.',
    colibri:'Select the same model and format in the launcher. Place streamed weights on the fastest drive available.',
    basalt:m==='q36'?'This is a deprecated opt-in path. Check the model guide for the release flag.':'',
    ada:m==='q36'?'This is a deprecated opt-in path. Check the model guide for the release flag.':''
  };
  const note = cur.draft || e==='pulsar' ? 'Match the draft settings and prompt in the speed report.' :
    'For base timings, disable drafting if the runtime enables it by default.';
  list.push(['Start the model',[tips[e],`Set a ${depth.toLocaleString('en-US')}-token window. ${note}`,cacheHint,
    place==='ram'?'Check how many layers or experts land in host RAM.':place==='ssd'?'Cold reads can be much slower than warm runs.':''].filter(Boolean).join(' '),pack.patch || pack.manual===e || pack.convert || (m==='q36' && ['ada','basalt'].includes(e))?'':start]);
  const port = {llama:8080,ik:8080,ollama:11434,vllm:8000,mlx:8080}[e];
  if (port && !cur.conditional) {
    const long = allocation(S.t,S.h,m,f,e,S.ram,65536);
    const caution = long.place==='no'?'That exceeds this memory budget.':depth<65536?'Select the 64K profile first to check the larger cache.':'Match your server’s context setting and enable tool calling.';
    list.push(['Optional · Hermes Agent',`${link('hermes')} calls for at least 64,000 tokens. ${caution}`,
      depth>=65536 ? `model:\n  default: "${e==='ollama'?pack.file:'MODEL_NAME_FROM_YOUR_SERVER'}"\n  provider: custom\n  base_url: "http://localhost:${port}/v1"\n  context_length: ${depth}` : '']);
  }
  return {lead,list};
}

function csv(filename,rows) {
  const quote = cell => {
    const s = String(cell??'');
    return '"'+(/^[=+\-@\t\r]/.test(s) && typeof cell==='string' ? "'" : '')+s.replaceAll('"','""')+'"';
  };
  const content = rows.map(row=>rows[0].map((_,i)=>quote(row[i])).join(',')).join('\r\n')+'\r\n';
  const url = URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href=url; a.download=filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function exportReports() {
  csv('decode-reports.csv',reportRows());
}
function exportOptions() {
  const rows = [['Device','RAM (GB)','Model','Context budget','Preference','Engine','Version','Quantization','Support','Status','Download GB','Budget GiB','Speed basis','Drafting','Decode tok/s','Low','High','Recommendation','File URL','Companion','Source URLs','KL','Quality source']];
  for (const [e,E] of Object.entries(ENG)) {
    const prefix=[name(S.h),capacity(S.h,S.ram),MODELS[S.m].n,S.depth,GOALS[S.goal].name,E.n,versionOf(e)];
    const list=comparison.choices[e]?.list||[];
    if (!list.length) rows.push([...prefix,'','Unconfirmed',unavailable(e,S.m,S.h)]);
    for (const p of list) {
      const pack=PACK[p.m][p.f];
      rows.push([...prefix,F[p.f].n,supportLevel(e,p.m,p.f),p.reason || placeText[p.place],p.size,+p.need.toFixed(3),
        speedLabel(p),p.draft,p.kind==='range'?'':p.tps,p.lo,p.hi,badge(p),fileURL(pack),
        e==='pulsar'?draftURL(p.m):p.companion?companionURL(p.companion):pack.extra?fileURL(pack,true):'',
        [...new Set(p.report?.rows.map(r=>SRC[r.src][1]))].join(' '),pack.kl,pack.kl?QUALITY_SOURCES[pack.study||p.m][2]:'']);
    }
  }
  csv([S.h,S.m,S.depth,'builds'].join('-')+'.csv',rows);
}
function pane(fresh) {
  const el=$('pane');
  el.innerHTML = V[S.tab]();
  if (fresh && S.motion) el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:260});
  for (const b of $('tabs').children) {
    b.setAttribute('aria-selected',String(b.dataset.k===S.tab));
    b.tabIndex=b.dataset.k===S.tab?0:-1;
  }
  el.setAttribute('aria-labelledby','tab-'+S.tab);
}
function goToTab(tab) {
  S.tab=tab;
  pane(true);
  $('tab-'+tab).focus({preventScroll:true});
  $('more').scrollIntoView({block:'start'});
}
document.addEventListener('click',event=>{
  const b=event.target.closest('[data-open]');
  if (b) goToTab(b.dataset.open);
});
$('pane').onclick = event => {
  const b=event.target.closest('button');
  if (!b) return;
  if (b.id==='reportCSV') exportReports();
  else if (b.id==='optionCSV') exportOptions();
  else if (b.closest('#bp')) {
    S.b=b.dataset.k; pane(); $('bp').querySelector('[aria-pressed=true]').focus();
  } else if (b.closest('#op')) {
    S.os=b.dataset.k; pane(); $('op').querySelector('[aria-pressed=true]').focus();
  } else if (b.classList.contains('inspect')) {
    S.tab='quant'; settle({pin:b.dataset.engine});
    $('more').scrollIntoView({block:'start'}); $('tab-quant').focus({preventScroll:true});
  } else if (b.classList.contains('select-file')) {
    S.pin=b.dataset.engine; S.force=b.dataset.format; render();
    $('pane').querySelector('.select-file[aria-pressed=true]')?.focus({preventScroll:true});
  } else if (b.classList.contains('copy')) {
    const pre=b.parentElement.querySelector('pre');
    const say=t=>{ b.lastChild.textContent=t; setTimeout(()=>{ b.lastChild.textContent='Copy'; },1600); };
    const pickText=()=>{ const r=document.createRange(); r.selectNodeContents(pre); const s=getSelection(); s.removeAllRanges(); s.addRange(r); say('Selected'); };
    try { navigator.clipboard.writeText(pre.textContent).then(()=>say('Copied'),pickText); } catch { pickText(); }
  }
};


// ---------- draw everything ----------
function renderFormats() {
  const {list,top} = comparison.choices[S.e];
  $('bitBox').hidden = !list.length;
  if (!list.length) {
    $('file').textContent='';
    return;
  }
  const classes = Object.keys(Q).filter(k=>list.some(p=>F[p.f].c===k));
  const active = F[cur.f].c;
  $('classes').hidden = classes.length<2;
  fill('classes',classes,active,k=>btn(k,false,Art.svg(k),Q[k]+' bit'));
  const visible = list.filter(p=>F[p.f].c===active);
  const subtitle = p=>[gbs(p.size),p.place==='no'?'Too big':p===top?'Top pick':p.manual?'Manual':F[p.f].family].join(' · ');
  fill('bit',visible.map(p=>p.f),cur.f,k=>{
    const p = visible.find(p=>p.f===k);
    return btn(k,false,'',two(esc(F[k].n),esc(subtitle(p))),p===top?'star':'');
  },[S.e,S.m,S.h,S.ram,S.depth,S.goal,S.allowDraft].join());
  $('file').innerHTML = `${fileLinks(cur,true)} · ${openTab('quant','Compare all '+list.length+' builds')}`;
}
function render() {
  recompute();
  const T=TYPES[S.t];
  fill('t1',Object.keys(TYPES),S.t,k=>btn(k,false,Art.svg(k),two(TYPES[k].n,TYPES[k].d)));
  fill('t2',T.dev,S.h,k=>btn(k,false,Art.svg(k),two(name(k).replace(/^Mac /,''),DEV[k]?DEV[k].mem:HW[k].mem+' GB')));
  const ram=T.rams && !DEV[S.h]?.ram;
  $('ramBox').hidden=!ram;
  if (ram) fill('ram',T.rams,S.ram,k=>btn(k,false,Art.svg('ram'+k),k+' GB'));
  fill('depth',Object.keys(DEPTHS),S.depth,k=>btn(k,false,'',DEPTHS[k]));
  fill('goal',Object.keys(GOALS),S.goal,k=>btn(k,false,'',GOALS[k].name));
  $('allowDraft').checked=S.allowDraft;
  fill('t3',enginesOf(S.t,S.h),S.e,k=>btn(k,false,Art.svg(k),two(ENG[k].n,'')+'<span class="v"></span>'));
  for (const b of $('t3').children) {
    const k=b.dataset.k, on=best?.e===k, p=k===S.e?cur:comparison.choices[k].selected;
    b.classList.toggle('pick',on); b.dataset.p=p.place;
    b.querySelector('.w small').textContent=p.f?F[p.f].n:ENG[k].t;
    b.querySelector('.v').innerHTML=short(p);
    b.title=(p.reason||ENG[k].t)+' · '+versionOf(k)+(p.f?' · '+F[p.f].n:'')+(S.pin===k?' · Select again to unpin':'');
    const marker = on ? (p===best?'Recommended':'Top engine') : S.pin===k?'Pinned':'';
    let tag=b.querySelector('.tagb');
    if (marker) {
      if (!tag) {tag=document.createElement('span'); tag.className='tagb'; b.appendChild(tag);}
      tag.innerHTML=(on?ic('rec'):'')+marker;
    } else tag?.remove();
  }
  renderFormats();
  models();
  result();
  pane();
  trace(true);
}
click('t1',k=>k!==S.t && setType(k));
click('t2',k=>settle({h:k,...(k==='spark'?{os:'linux'}:{})}));
click('ram',k=>settle({ram:+k}));
click('depth',k=>{ S.depth=+k; render(); });
click('goal',k=>settle({goal:k,pin:null}));
$('allowDraft').onchange=()=>{ S.allowDraft=$('allowDraft').checked; render(); };
click('grid',k=>settle({m:k}));
click('t3',setEngine);
click('classes',k=>{
  const options=comparison.choices[S.e].list.filter(p=>F[p.f].c===k);
  const top=options.filter(p=>p.place!=='no'&&!p.manual).sort((a,b)=>comparePlans(a,b,S.goal))[0];
  selectFile((top||options.find(p=>p.place!=='no')||options[0]).f);
});
click('bit',selectFile);
$('tabs').innerHTML=Object.entries(TABS).map(([k,n])=>btn(k,false,Art.svg(k),n)
  .replace('aria-pressed="false"',`role="tab" id="tab-${k}" aria-controls="pane"`)).join('');
click('tabs',k=>{S.tab=k;pane(true);});
$('tabs').onkeydown=event=>{
  const tabs=Object.keys(TABS), i=tabs.indexOf(S.tab);
  const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[event.key];
  if (next==null) return;
  event.preventDefault();
  S.tab=tabs[(next+tabs.length)%tabs.length]; pane(true); $('tab-'+S.tab).focus();
};
function motion() { document.body.classList.toggle('move', S.motion); $('motion').innerHTML = ic('motion') + (S.motion ? 'Motion on' : 'Motion off'); $('motion').setAttribute('aria-pressed', String(S.motion)); }
$('motion').onclick = () => { S.motion = !S.motion; motion(); trace(false); };
function boot(d) {
  if (d && TYPES[d.t]?.dev.includes(d.h) && PICK.includes(d.m)) Object.assign(S,d);
  if (!F[S.force]) S.force=null;
  if (S.b!=='all' && !BENCH[S.b]) S.b='all';
  if (!TABS[S.tab]) S.tab='quant';
  if (!GOALS[S.goal]) S.goal='balanced';
  if (!DEPTHS[S.depth]) S.depth=4096;
  motion(); render();
  let w = 0; new ResizeObserver(() => { const n = $('picker').offsetWidth + $('picker').offsetHeight * 1e4; if (n !== w) { w = n; trace(false); } }).observe($('picker'));
  document.fonts?.ready.then(() => trace(false));
  new IntersectionObserver(e => $('dock').classList.toggle('on', !e[0].isIntersecting), {rootMargin: '0px 0px -120px'}).observe($('out'));
  let last = performance.now(); const loop = t => { const dt = Math.min(.1, (t - last) / 1000); last = t; tick(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
hot?.snapshot(() => ({...S}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
}
