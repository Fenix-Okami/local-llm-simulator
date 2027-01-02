{
const $ = id => document.getElementById(id);
const fmt = n => n>=100 ? Math.round(n).toString() : n>=1 ? (+n.toFixed(1)).toString()
  : n>=.01 ? (+n.toFixed(2)).toString() : n>0 ? '<0.01' : '0';
const exact = x => (+x.toFixed(4)).toString();
const reportedRate = x => x>=.01 ? (+x.toFixed(3)).toString() : fmt(x);
const gbs = n => n>=1000 ? (n/1000).toFixed(2)+' TB' : +(n.toFixed(1))+' GB';
const gib = n => (+n.toFixed(1))+' GiB';
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const external = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
const link = k => external(SRC[k][1], SRC[k][0]);
const repoBase = 'https://github.com/Fenix-Okami/local-llm-simulator/blob/main/';
const auditLink = external(repoBase+'AUDIT.md','Methods and validation');
const hot = self.claude?.hot;
const S = {t:'gpu', h:'rtx4090', family:'overview', m:'qwen27', e:'llama', ram:64, depth:4096,
  goal:'balanced', simple:true, onlyReports:false, allowDraft:false, bits:4, autoBits:true, view:'chart', tab:'quant', b:'all', pin:null, force:null,
  os:/Mac/.test(navigator.platform) ? 'mac' : /Win/.test(navigator.platform) ? 'win' : 'linux',
  motion:!matchMedia('(prefers-reduced-motion: reduce)').matches};
let cur, best, comparison, playing = true;
const placeText = {fit:'Fits fully',ram:'GPU + RAM',ssd:'Streams from SSD',no:'Over budget'};
const blocked = p => p.why==='reports'?'No reports':p.why==='engine' ? 'No build' : p.why==='context' ? 'Limit' : 'Too big';
const rateText = p => p.place==='no' ? blocked(p) : p.kind==='range' ?
  fmt(p.lo)+'–'+fmt(p.hi) : (p.kind==='estimate'?'~':'')+fmt(p.tps);
const short = p => p.place==='no' ? blocked(p) :
  `${esc(rateText(p))} <small>tok/s${p.draft?' D':''}</small>`;
const interval = p => esc(fmt(p.lo))+'–'+esc(fmt(p.hi));
const speedLabel = p => p.caution?'If prefill succeeds · estimated':
  ({report:p.report?.rows.some(x=>x.approx)?'Approx. reported':'Reported',summary:p.report?.rows.some(x=>x.approx)?'Approx. median':'Reported median',range:'Reported range',estimate:'Estimated'})[p.kind];
const badge = p => p && p.e===best?.e && p.f===best?.f;
const buildName = p => ENG[p.e].n+' · '+F[p.f].n;
const draftURL = m => 'https://huggingface.co/'+PULSAR_DRAFT[m][0]+'/tree/'+PULSAR_DRAFT[m][1];
function fileLinks(p, full=false) {
  const pack = PACK[p.m][p.f];
  const title = pack.repo==='ollama' ? pack.file :
    full ? pack.file?.split('/').pop() || pack.repo.split('@')[0] :
    pack.file && pack.count>1 ? 'Shard 1 of '+pack.count : pack.file ? 'File' : 'Weights';
  const links = [external(fileURL(pack),p.e==='abyss' && patchFor(p.e,pack) ? 'Changed file · '+title : title)];
  if (pack.aux) links.push(external(fileURL(pack.aux),pack.aux.label||'AMD Quark weights'));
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
let cacheKey = '', widthKey, unfiltered, rankings;
function recompute() {
  const key = [S.t,S.h,S.simple,S.onlyReports,S.ram,S.depth,S.goal,S.allowDraft].join('/');
  if (key!==cacheKey) {
    cacheKey = key;
    widthKey = undefined;
    unfiltered = Object.fromEntries(PICK.map(m=>[m,S.simple ? compareModel(S.t,S.h,m,S.goal) :
      evaluateModel(S.t,S.h,m,S.ram,S.depth,S.goal,S.allowDraft)]));
    if (S.onlyReports) unfiltered=Object.fromEntries(PICK.map(m=>[m,reportedComparison(unfiltered[m],S.goal)]));
  }
  const width = S.autoBits ? 0 : S.bits;
  if (width!==widthKey) {
    widthKey=width;
    rankings=width ? Object.fromEntries(PICK.map(m=>[m,atPrecision(unfiltered[m],width,S.goal)])) : unfiltered;
  }
  comparison = rankings[S.m];
  best = comparison.best;
  if (!comparison.choices[S.pin]) S.pin = null;
  const selected = chosen(S.m);
  S.e = S.force && comparison.choices[S.e]?.list.some(p=>p.f===S.force) ? S.e : selected.e;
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
function selectFile(f,inspect=false) {
  if (!comparison.choices[S.e].list.some(p=>p.f===f)) return;
  S.force = f;
  // Inspecting a speed report must not change the set of builds ranked
  // by the chart or turn the inspected file into the new recommendation.
  if (!inspect) {
    S.autoBits=false;
    S.bits=Q[F[f].c];
  }
  render();
}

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
  const phone = W < 560, H = 500, L = phone ? 32 : 44, R = 10, T = 34, B = T + H, strip = B + 72, GAP = phone ? 43 : 48;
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
    if (p.e) {
      const low=Y(p.e[1]), high=Y(p.e[2]);
      s+=`<g class="ci" data-k="${p.m}">
        <path class="guide" d="M${L} ${p.y}H${p.x}V${B}"/>
        <path d="M${p.x-4} ${high}h8m-4 0V${low}m-4 0h8"/>
      </g>`;
    }
    if (Math.hypot(p.l - p.x, p.t - p.y) > 5) s += `<path class="ld" d="M${p.x} ${p.y}L${p.l} ${p.t}"/><circle class="pin" cx="${p.x}" cy="${p.y}" r="3.5"/>`;
  }
  const end = strip + 27; $('plot').setAttribute('viewBox', `0 0 ${W} ${end}`); $('plot').style.height = $('labels').style.height = end + 'px'; $('plot').innerHTML = s;
  GEO = {width:W, X, L, T, B, right: W - R, strip}; bands(); marks(S.m);
}
// Color the chart by what fits at the chosen bit width
function bands() {
  if (!GEO) return;
  const budget=S.simple?referenceRam(S.t,S.h):S.ram;
  const {X, L, T, B, right, strip} = GEO, at = n => Math.max(L, Math.min(right, n === Infinity ? right : X(Math.max(1, n)))), [fit, ram] = limits(S.t, S.h, budget, S.bits, S.simple?4096:S.depth), a = at(fit), b = at(ram), size = n => n >= 1000 ? (n / 1000).toFixed(1) + 'T' : Math.round(n) + 'B';
  const names = S.t === 'gpu' ? [['Fits on the card', 'Fits'], ['RAM offloading', 'RAM'], ['Beyond RAM', 'Over']] : [['Fits in memory', 'Fits'], ['Streams from SSD', 'SSD'], ['Beyond RAM', 'Over']];
  [[L, a, fit], [a, b, ram], [b, right]].forEach(([x, y, max], i) => {
    const w = y - x, el = $('bands').children[i], n = names[i][w > 132 ? 0 : 1];
    el.style.cssText = `left:${x}px;width:${w}px;top:${T}px;height:${B - T}px;--s:${strip - 24 - T}px`;
    const limit=max && max!==Infinity && w>50 ? `<small>${w>85?'up to ':''}${size(max)}</small>` : '';
    el.firstChild.innerHTML=w<44?'':n+limit;
  });
}

// A chart point and a grid cell always describe the very same plan.
const pointPlan = {};
function updatePoint(m,p) {
  pointPlan[m]=p;
  const M=MODELS[m], e=ECI[m], el=MB.chart[m];
  const score=e ? 'Epoch '+e[0]+', interval '+e[1]+' to '+e[2] : 'No Epoch score';
  const speed=p.place==='no' ? p.reason :
    [placeText[p.place],speedLabel(p),rateText(p)+' tokens per second',p.draft?'drafting':''].filter(Boolean).join(', ');
  el.dataset.p=p.place;
  el.setAttribute('aria-pressed',String(S.m===m));
  el.setAttribute('aria-label',[M.n,count(M.size)+' parameters',score,ENG[p.e].n,p.f&&F[p.f].n,speed].filter(Boolean).join(', '));
}
$('guide').innerHTML=`Bands estimate capacity at the slider width. Rings use each file. Lines mark the coordinates of offset icons. Qwen4 and Flash-Next exclude 20B and 51B lookup tables. The ${external(SRC.eci[1],'Epoch Capabilities Index')} combines over 50 benchmarks, with GPT-5 at 150. <a href="audit/epoch.csv" download>Chart data (CSV)</a>`;
// Consider the free space beside every point, including tight clusters on
// phones. Keep the x and y tick labels readable as the focus moves.
function positionTip(p,w,h) {
  const {L,T,B,right}=GEO, points=Object.values(AT);
  const xs=[p.l-w/2,L+3,right-w-3], ys=[p.t-h/2,T+42,B-h-3];
  for (const q of points) {
    xs.push(q.l-w-28,q.l+28);
    ys.push(q.t-h-28,q.t+28);
  }
  let best={cost:Infinity};
  for (const left of xs) for (const top of ys) {
    if (left<L || left+w>right || top<T+40 || top+h>B-2) continue;
    const dx=left+w/2-p.l, dy=top+h/2-p.t;
    let cost=Math.hypot(dx,dy)+.2*Math.min(Math.abs(dx),Math.abs(dy));
    if (cost>=best.cost) continue;
    for (const q of points) {
      const d=Math.hypot(q.l-clamp(q.l,left,left+w),q.t-clamp(q.t,top,top+h));
      if (d<25) cost+=q===p?2000:400;
    }
    if (cost<best.cost) best={cost,left,top};
  }
  return best;
}
function marks(m) {
  const p=AT[m];
  if (!p || S.view!=='chart') return;
  for (const k in MB.chart) MB.chart[k].classList.toggle('on',k===m);
  for (const line of $('plot').querySelectorAll('.ci')) line.classList.toggle('on',line.dataset.k===m);
  const M=MODELS[m], e=ECI[m], plan=pointPlan[m];
  const tip=$('tip');
  tip.dataset.p=plan.place;
  tip.classList.toggle('me',m===S.m);
  const compact=GEO.width<350;
  tip.classList.toggle('compact',compact);
  tip.style.maxWidth=(compact?Math.max(118,GEO.width*.47):Math.min(255,GEO.right-GEO.L-8))+'px';
  tip.innerHTML=`<b>${M.n}</b><small>${e?'ECI '+e[0].toFixed(2):'No score'} · ${count(M.size)}${compact?'':' parameters'}</small><span>${ic(plan.place)}<span>${short(plan)}</span>${plan.f?`<small>${esc(F[plan.f].n)}</small>`:''}</span>`;
  let at=positionTip(p,tip.offsetWidth,tip.offsetHeight);
  if (at.cost>=400 && !compact) {
    tip.style.maxWidth='148px';
    tip.classList.add('compact');
    at=positionTip(p,tip.offsetWidth,tip.offsetHeight);
  }
  tip.style.left=at.left+'px';
  tip.style.top=at.top+'px';
  const active=m==='ink' ? ' · 3.4B active, 5.4B counting repeated layers' : M.moe ? ' · '+M.act+'B active' : '';
  const score=e ? `Epoch score <b>${e[0].toFixed(2)}</b> · interval ${e[1].toFixed(2)}–${e[2].toFixed(2)}` : 'No Epoch score published';
  const file=plan.f ? buildName(plan) : ENG[plan.e].n;
  const status=plan.place==='no' ? blocked(plan) : placeText[plan.place];
  $('read').innerHTML=`<b>${M.n}</b> · ${count(M.size)} parameters${active}<br>${score}<br><small>${esc(file)} · ${status}${plan.place==='no'?'':' · '+speedLabel(plan)+' '+esc(rateText(plan))+' tok/s'}${plan.draft?' · drafting':''}</small>`;
}
{
  const c=$('labels'), key=el=>el?.closest?.('.pt')?.dataset.k;
  c.onclick=event=>{ const m=key(event.target); if (m) settle({m}); };
  c.onpointerover=event=>{
    const m=key(event.target);
    if (event.pointerType==='mouse' && m && key(event.relatedTarget)!==m) marks(m);
  };
  c.onpointerout=event=>{
    if (event.pointerType==='mouse' && !key(event.relatedTarget)) marks(key(document.activeElement)||S.m);
  };
  c.addEventListener('focusin',event=>{ if (key(event.target)) marks(key(event.target)); });
  c.addEventListener('focusout',event=>{ if (!key(event.relatedTarget)) marks(S.m); });
}

// ---------- the quant slider ----------
$('ticks').innerHTML = [1, 2, 3, 4, 5, 6, 8, 16].map(n => `<span style="--n:${n}">${n}</span>`).join('');
function quant() {
  $('bits').value=S.bits;
  $('bits').style.setProperty('--n',S.bits);
  $('bits').setAttribute('aria-valuetext',S.bits+' bits'+(S.autoBits?', capacity guide only':''));
  $('bitsN').textContent=S.bits+'-bit';
  $('autoBits').setAttribute('aria-pressed',String(S.autoBits));
  const width=cur.f && nominalBits(cur);
  $('bitsT').textContent=cur.why==='reports'?'No published speed for this selection.':
    S.autoBits ? (S.onlyReports?'Auto compares only builds with published speeds.':'Auto compares all builds. Move the slider to choose a bit width.') :
    !width ? 'No matching build in this engine.' :
    S.force && width!==S.bits ? `Inspecting a ${width}-bit build. The chart still compares at ${S.bits} bits.` :
    width===S.bits ? 'Compares the closest available bit class for each model.' :
    `Closest class for ${MODELS[S.m].n} in ${ENG[S.e].n} is ${width}-bit.`;
}
let moved=0;
$('bits').oninput=()=>{
  cancelAnimationFrame(moved);
  const bits=+$('bits').value;
  moved=requestAnimationFrame(()=>settle({bits,autoBits:false}));
};
$('bits').onclick=()=>{
  if (S.autoBits) {
    cancelAnimationFrame(moved);
    settle({bits:+$('bits').value,autoBits:false});
  }
};
$('autoBits').onclick=()=>{
  cancelAnimationFrame(moved);
  settle({autoBits:!S.autoBits});
};


function models() {
  const T = TYPES[S.t];
  for (const m of PICK) {
    const p = m===S.m ? cur : chosen(m);
    const b = MB.grid[m], v = b.querySelector('.v'), sig = p.place+short(p);
    updatePoint(m,p);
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
  const prompt=S.onlyReports?'Reported speeds only':'~ Estimate';
  $('key').innerHTML = [['fit',T.g[0]],...spill,['no',S.onlyReports?'No reports':'Unavailable']].map(([k,n])=>
    `<span class="k-${k}">${ic(k)}<i class="ring" data-p="${k}"></i>${n}</span>`).join('')+
    `<p>${S.pin ? ENG[S.pin].n+' pinned.' : GOALS[S.goal].name+' picks per model.'} ${prompt} · D Drafting${S.simple?' · Reports across RAM and context settings':S.depth===4096?' · Short uses a 4K memory budget':''}</p>`;
}


// ---------- the circuit trace from tier to tier ----------
function trace(redraw) {
  const box = $('picker'), at = el => { let x = 0, y = 0, n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } const w = el.offsetWidth; return {x: el === MB.grid[S.m] ? x + w - 20 : x + Math.min(w / 2, 60), t: y, b: y + el.offsetHeight}; };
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
function tween(el,to,format) {
  cancelAnimationFrame(el._r);
  const from=el._v || 0, t0=performance.now();
  el._v=to;
  if (!S.motion || from===to) { el.textContent=format(to); return; }
  const frame=t=>{
    const p=clamp((t-t0)/500,0,1);
    el.textContent=p===1 ? format(to) : fmt(from+(to-from)*(1-(1-p)**3));
    if (p<1) el._r=requestAnimationFrame(frame);
  };
  frame(t0);
}

// ---------- the result ----------
const openTab = (k,title) => `<button type="button" class="inline" data-open="${k}">${title}</button>`;
const contextNote = r=>r.ppTokens ? (r.outputTokens?'TG'+r.outputTokens+' · ':'')+'PP'+r.ppTokens+(r.ctx?' · '+r.ctx.toLocaleString('en-US')+' context':'') :
  (r.localmaxxing || ((r.dataset || r.atomicTrial || r.qwenTrial || r.abyssTrial) && r.outputTokens && r.ctx!=null)) ? r.ctx.toLocaleString('en-US')+' in · '+r.outputTokens.toLocaleString('en-US')+' out' :
  promptTier(r) ? promptTier(r)+' prompt tier' :
  r.ctx!=null ? r.ctx.toLocaleString('en-US')+' context':'';
function taskLabel(rows) {
  if (rows.length && rows.every(r=>r.niTask && r.niTask===rows[0].niTask)) {
    const r=rows[0];
    return r.niTask==='Guide'?'Guide writing':r.niTask==='Summary'?'Summary':r.niTask;
  }
  if (rows.every(x=>x.work==='conversation')) return 'Chat';
  if (rows.every(x=>x.work==='prose')) return 'Prose';
  if (rows.every(x=>x.work==='reasoning')) return 'Reasoning';
  if (rows.every(x=>x.work==='extended')) return 'Custom prompt';
  if (rows.every(x=>x.partialLog)) return 'Self-report · incomplete log';
  if (rows.every(x=>x.work==='unspecified')) {
    if (rows.every(x=>x.ppTokens)) return 'llama-bench';
    return rows.every(x=>x.localmaxxing)?'Prompt unverified':'Workload unspecified';
  }
  return '';
}
function sourceSummary(p) {
  if (p.place==='no') return p.reason;
  if (p.f==='kmx40' && p.report) return 'Windows r40 fork · 8 coding responses · 192 GiB · '+openTab('src','View paired tests');
  if (p.e==='abyss' && patchFor(p.e,PACK[p.m][p.f]))
    return 'Original files required. The installer rejects the new header. '+openTab('src','Check the test');
  if (p.caution) return 'Prefill failed in a published test. Manual review only. '+openTab('src','View report');
  if (p.report) {
    const r = p.report, rows = r.rows.filter(x=>!x.onlyRange), n = rows.length;
    if (r.rows.every(communityPreset)) {
      return [`${r.n} Basalt ${r.n===1?'contributor':'contributors'}`,'Conversation',
        n>1 ? interval(p)+' tok/s' : '',r.prose ? 'Prose '+esc(reportedRate(r.prose))+' tok/s':'',
        openTab('src','View reports')].filter(Boolean).join(' · ');
    }
    const details = p.kind==='summary' ? `${n} results from ${r.n} ${r.n===1?'study':'studies'} · ${interval(p)} tok/s` :
      p.kind==='range' ? 'Playback uses the midpoint.' :
      [rows[0].ver,contextNote(rows[0]) || 'Depth unreported'].filter(Boolean).join(' · ');
    const conditions=r.extraction?'Long extraction workload':
      p.simple && r.longOnly && rows.length!==1 ? contextNote(r.rows[0]):'';
    const sampling=rows[0]?.temp!=null && rows.every(x=>x.temp===rows[0].temp) ?
      (rows[0].temp===0?'Greedy':'Temperature '+rows[0].temp) : '';
    const setup = r.rows.every(x=>x.abyssTrial) && r.rows[0].ram && r.rows.every(x=>x.ram===r.rows[0].ram)
      ? r.rows[0].ram+' GB in test' : '';
    return [details,conditions,setup,sampling,r.rows.every(x=>x.offload)?(r.rows[0].e==='ninfer'?'Host experts':'CPU split'):'',
      r.rows.every(x=>x.expertOffload)?'Expert offload':'',r.codeOnly?'Code only':'',
      r.rows.every(x=>x.hardwareNote && x.hardwareNote===r.rows[0].hardwareNote)?esc(r.rows[0].hardwareNote):'',
      taskLabel(r.rows),esc(r.method || ''),
      r.kvType?esc(r.kvType)+' KV':'',r.tuned?'Tuned expert cache':'',openTab('src','View reports')].filter(Boolean).join(' · ');
  }
  const pred = p.prediction;
  if (pred.macTransfer || pred.gpuTransfer) {
    const n=(pred.macTransfer || pred.gpuTransfer).matches.length;
    const label=pred.gpuTransfer?'GPU':'Mac chip';
    return `Estimated with the same build on ${n===1?'one':n} other ${label}${n===1?'':'s'}. Rough range ${interval(p)} tok/s. ${openTab('src','See the calculation')}`;
  }
  if (pred.peers) {
    return `No direct report. Projected from ${pred.peers.length} other RTX 50 cards using this pack with drafting. Rough range ${interval(p)} tok/s. ${openTab('src','See the calculation')}`;
  }
  const label = pred.anchor ? 'Scaled from this build at '+(pred.anchor.depth===4096?'short context':DEPTHS[pred.anchor.depth]) :
    p.place==='ssd' ? 'Disk streaming is highly variable' :
    p.place==='ram' ? 'Host CPU and split matter' :
    pred.level<3 || p.t==='cpu' ? 'Limited comparable data' : 'Calibrated from related runs';
  const row = (p.simple ? SIMPLE_VALIDATION : VALIDATION)
    .find(v=>v[0]===({fit:'Resident',ram:'GPU with RAM',ssd:'Disk streaming'})[p.place]);
  const caveat = p.place==='ssd' ? 'Median error '+row[2]+'% across '+row[1]+' disk tests.' :
    p.place==='ram' ? 'Median split error '+row[2]+'%.' :
    p.simple ? 'Median error '+row[2]+'% across resident tests.' : '';
  const measured=reportedChoices().length;
  const action=measured?'Compare '+measured+' reported '+(measured===1?'build':'builds'):
    S.simple && reportsForModel(p.m).some(x=>x.h!==p.h)?'Reports on other hardware':'Evidence';
  return `${label}. Rough range ${interval(p)} tok/s. ${caveat} ${openTab('src',action)}`;
}
function memory(p) {
  $('memBar').parentElement.hidden = !p.need;
  if (!p.need) return;
  const fast = Math.min(p.fast,p.need-(p.kvResident?p.kvHost:0)), host = Math.min(p.need-fast,p.second);
  const amounts = [fast,host,Math.max(0,p.need-fast-host),Math.max(0,p.fast-fast)];
  const labels = [S.t==='gpu'?'Card':S.t==='cpu'||S.t==='ssd'?'RAM':'Shared','RAM',p.place==='no'?'Short':'SSD','Free'];
  const colors = ['--c','--a','--r','--d'];
  $('memBar').innerHTML = amounts.map(x=>`<i style="flex-basis:${100*x/Math.max(p.fast,p.need)}%"${x<.001?' hidden':''}></i>`).join('');
  $('memT').innerHTML = amounts.map((x,i)=>x>=.05 ?
    `<span style="--x:var(${colors[i]})">${labels[i]} ${gib(x)}</span>`:'').filter(Boolean).join(' &nbsp; ');
}
function recommendation(p) {
  if (p.why==='reports' && !best) return '<button type="button" class="b" id="includeEstimates">Include estimates</button>';
  if (!best && !S.autoBits && unfiltered[S.m].best) {
    const other=unfiltered[S.m].best;
    return `<p>No automatic pick at ${comparison.target} bits.</p><button type="button" class="b" id="removeWidth">Use Auto · ${esc(buildName(other))}</button>`;
  }
  if (!best) return p.manual ? 'This setup requires manual review.' : 'No automatic pick for this device and model.';
  const kind = best.kind==='estimate'?'estimated':best.kind==='range'?'reported range':'reported';
  const why = best.report?.rows.every(r=>r.ssdExperts) ? 'used SSD storage for experts in the benchmark' :
    best.report?.rows.every(r=>r.expertOffload) ? 'used expert offloading in the benchmark' :
    best.report?.rows.every(r=>r.offload) ? 'was tested with CPU offload' :
    best.report?.rows.every(r=>r.fullGPU) ? 'ran entirely on the GPU' :
    best.place==='fit' ? 'fits in fast memory' : best.place==='ram' ? 'uses some system RAM' : 'needs disk streaming';
  const alternatives = Object.values(comparison.choices).flatMap(c=>c.list)
    .filter(x=>x.place!=='no' && !x.manual && !badge(x) && (S.autoBits || nominalBits(x)===comparison.target));
  const faster = alternatives.filter(x=>x.tps>best.tps*1.1 && x.quality.q+.035<best.quality.q)
    .sort((a,b)=>b.tps-a.tps)[0];
  const higher = alternatives.filter(x=>x.quality.q>best.quality.q+.04 && x.tps<best.tps*.8)
    .sort((a,b)=>b.tps-a.tps)[0];
  const measured=best.kind==='estimate' && alternatives.filter(x=>x.report).sort((a,b)=>comparePlans(a,b,S.goal))[0];
  const narrow=S.simple && S.goal==='balanced' && best.report?.n>1 &&
    alternatives.filter(x=>x.report && x.report.n<best.report.n && x.tps>best.tps &&
      rankPlan(x,'balanced',0)>rankPlan(best,'balanced',0)).sort((a,b)=>comparePlans(a,b))[0];
  const other = measured || (S.goal==='speed' ? higher : faster || higher);
  const tasks = qwenScore(best.m,best.e,best.f);
  const reason = best.tps<1 ? 'Allow over a second per token.' :
    tasks && best.e==='strata' ? `On a 6000 Ada it passed ${tasks.passed}/164 HumanEval tasks and answered ${tasks.correct}/90 AIME attempts correctly.` :
    best.quality.compared ? 'Uses a same-model quality test.' :
      best.quality.cap===4 ? 'The original weights already use 4-bit values.' : 'Quality is inferred from precision.';
  const comparisonText = narrow ?
    ` ${formatButton(narrow,buildName(narrow))} reached ${esc(rateText(narrow))} tok/s. This pick has more independent reports (${best.report.n} vs ${narrow.report.n}).` :
    measured ? ` ${formatButton(measured,buildName(measured))} has a reported ${esc(rateText(measured))} tok/s${measured.draft?' with drafting':''}.` :
    other ? ` ${formatButton(other,buildName(other))} ${other.report?'reported':'is estimated at'} ${esc(rateText(other))} tok/s with ${other===faster?'lower':'higher'} expected fidelity.` : '';
  const flag = best.draft?' with drafting':'';
  const scope=S.autoBits?'':' at '+comparison.target+' bits';
  return `<p>${ic('rec')}<span>${GOALS[S.goal].name} pick${scope} · ${esc(buildName(best))} ${why} at ${esc(rateText(best))} tok/s ${kind}${flag}. ${reason}${comparisonText}</span></p>`+
    (badge(p) && !S.pin && !S.force ? '' : `<button type="button" class="b" id="use">Use ${GOALS[S.goal].name.toLowerCase()} pick</button>`);
}
function result() {
  const p = cur, M = MODELS[S.m], ok = p.place!=='no', H = HW[S.h], E = ENG[S.e];
  const n=name(S.h), q=p.f && F[p.f].n;
  $('out').className = p.place;
  $('who').innerHTML = [n,M.n,E.n,q].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('');
  $('unit').hidden = !ok;
  $('unit').textContent = ok ? speedLabel(p)+' tok/s'+(p.draft?' · drafting':'') : '';
  $('num').classList.toggle('range',p.kind==='range'||p.why==='reports');
  const format=p.simple && p.report ? reportedRate : fmt;
  $('num').classList.toggle('precise',ok && p.kind!=='range' && format(p.tps).length>5);
  if (ok && p.kind!=='range') tween($('num'),p.tps,format);
  else {
    cancelAnimationFrame($('num')._r);
    $('num')._v = 0;
    $('num').textContent = ok ? rateText(p) : blocked(p);
  }
  $('kind').innerHTML = ic(!ok?'no':p.report?'run':'est')+`<span>${sourceSummary(p)}</span>`;
  const head = (art,kind,title,facts) => `${art}<div><small>${kind}</small><b>${esc(title)}</b><small>${facts.filter(Boolean).join(' · ')}</small></div>`;
  const capacityText = S.simple && (H && p.place==='fit' || H?.uni) ? '' :
    S.t==='gpu' || !H ? p.ram+' GB RAM'+(S.simple?' reference':'') : '';
  $('hH').innerHTML = head(Art.svg(S.h),'Hardware',n,[H ? H.mem+' GB' : '',capacityText,
    (H || DEV[S.h]).bw+' GB/s',H?.spec && external(H.spec,'Specs')]);
  $('tH').textContent = p.need ? `${gib(p.need)} budget for ${gib(p.weights)} of weights, ${gib(p.kv)} of ${p.kvMode?p.kvMode+' ':''}cache and ${gib(p.reserve)} of runtime space.${p.kvHost?' The cache includes '+gib(p.kvHost)+' in host memory.':''}${p.table?' Another '+gib(p.table)+' of lookup data loads on demand.':''}` : ABOUT[S.h];
  if (!p.need && !ABOUT[S.h] && H) $('tH').textContent=H.n+' with '+H.mem+' GB of dedicated graphics memory.';
  if (S.simple && p.need) {
    $('tH').textContent=`Estimated at 4K · ${gib(p.need)} including weights, cache and runtime.`+
      (p.table?' Another '+gib(p.table)+' loads on demand.':'')+
      (p.referenceLimit?' Above the '+gib(p.referenceLimit)+' reference budget. Check the actual memory limit and offload settings.':'')+
      (p.place==='fit' && p.report?.rows.every(r=>r.offload)?' The timed run used CPU offload even though the 4K budget fits on this card.':'')+
      (ok && p.place==='ram' && p.report?.rows.every(r=>r.fullGPU) ?
        ' The reported run fit all decoder layers on the GPU. This budget allows extra runtime space.' :
        ok && p.place==='ram'?' Allow at least '+gib(p.need-p.fast)+' of free system RAM.':'')+
      (ok && p.place==='ssd'?' Disk performance can change this rate substantially.':'');
  }
  if (p.observedPeak) $('tH').textContent='Reported peak '+gib(p.observedPeak)+
    ' with automatic INT8 cache placement. The default budget of '+gib(p.estimatedNeed)+' exceeds this card.';
  if (p.staged) $('tH').textContent+=' Text only. Vision uses '+gib(p.staged)+' of host memory.'+
    (p.draft?'':' The bundled drafter stays unloaded.');
  if (p.projector && !S.simple) $('tH').textContent+=' Text only. The '+gib(p.projector/GiB)+
    ' vision projector stays unloaded. The INT8 budget uses about 11.8 KB per token.';
  if (p.hostEmbedding && p.e==='ninfer') $('tH').textContent+=' Text only. The token table uses '+gib(p.hostEmbedding)+
    ' of system RAM. '+(p.draft?'DFlash2 adds 1.7 GiB on the GPU.':'The bundled drafter stays unloaded.');
  else if (p.f && PACK[p.m][p.f].niDecoderGB) $('tH').textContent+=' Text only. '+
    (p.draft?'DFlash2 adds 1.6 GiB on the GPU.':'The bundled drafter stays unloaded.');
  else if (p.hostEmbedding) $('tH').textContent+=' The token embedding needs another '+gib(p.hostEmbedding)+
    ' of pinned system RAM.'+(p.kvResident?' Each generated token reads '+gib(p.kvHost)+' of cache over PCIe.':'');
  memory(p);
  $('hE').innerHTML = head(Art.svg(S.e),'Engine',E.n,[external(releaseURL(S.e),versionOf(S.e)),q && supportLevel(S.e,S.m,p.f)]);
  $('tE').innerHTML = (p.f ? `${gbs(p.size)} · ${fileLinks(p)} · ${openTab('setup','Setup')}` : openTab('support','Check compatibility'))+
    ' · <button class="inline" type="button" id="share" aria-live="polite">Copy setup link</button>';
  const notes = [];
  const otherRate = r => (r.rangeOnly ? interval(r) : esc(fmt(r.tps)))+' tok/s'+
    (r.kvType?' with '+esc(r.kvType)+' KV':'')+(r.codeOnly?' on code':'');
  if (p.assisted && !p.draft) notes.push(`Drafting runs reported ${otherRate(p.assisted)}.`);
  if (p.draft && p.plain) notes.push(`Runs with drafting off or unspecified reported ${otherRate(p.plain)}.`);
  if (p.draft) notes.push('Drafting depends on prompt type and verification settings.');
  if (p.draft && !p.draftBytes && !['basalt','ada'].includes(p.e)) notes.push('Allow extra memory for any separate draft weights.');
  if (p.simple && p.e==='basalt' && p.f && !p.conditional) notes.push('Basalt targets Blackwell.'+(p.draft?' The pack includes the drafter.':''));
  if (p.report?.other) notes.push((p.report.tuned?'Runs without the tuned expert cache':'Runs with a tuned expert cache')+' reported '+otherRate(p.report.other)+'.');
  if (p.report?.otherKV?.length) notes.push('Other reports included '+esc(otherKVSpeeds(p.report))+'.');
  for (const option of p.report?.otherMethods||[])
    notes.push(esc(option.method || 'An unspecified drafting method')+' reached '+otherRate(option)+'.');
  if (p.report?.kvType && p.report.kvType!=='F16' && !p.kvMode) notes.push('The memory budget assumes FP16 KV.');
  if (p.report?.rows.every(r=>r.serverMiB)) {
    const peak=Math.max(...p.report.rows.map(r=>r.serverMiB));
    notes.push('The benchmark server peaked at '+peak.toLocaleString('en-US')+' MiB of VRAM.');
  }
  if (p.layout?.mixed) notes.push('The cache budget uses Q4_1 across 13 full-attention layers and FP16 for 39 sliding windows of 2,048 tokens.');
  else if (p.layout) notes.push(p.layout.derivedMiB
    ? 'Cache memory is calculated from the reported bytes per token and fixed state.'
    : 'Memory uses the reported KV allocation.');
  if (p.e==='pulsar' && ok && !p.draft) notes.push('Pulsar uses a drafter. Its speedup is unknown, so only the base rate is modeled.');
  if (p.caution) notes.push(esc(p.caution.note)+' '+link(p.caution.src));
  else if (p.f==='kmx40') notes.push('CyberRSR fork. Three SSDs for experts plus a fourth for the split checkpoint. '+
    (p.report?'':'Estimates assume a single drive. ')+openTab('setup','Storage requirements'));
  else if (p.conditional) notes.push('Read the setup notes before using this build.');
  if (p.report?.rows.some(r=>r.src==='mayaNeedle')) notes.push('Historical retrieval test. The later retest gives no new decode speed.');
  else if (p.report?.rows.some(r=>r.approx)) notes.push('The source gives approximate rates.');
  if (p.report?.rows.some(r=>(r.release || r.listing) && r.ram!==p.ram)) {
    const amounts=[...new Set(p.report.rows.map(r=>r.ram).filter(Number.isFinite))].sort((a,b)=>a-b);
    notes.push('Tested with '+amounts.join(' / ')+' GB '+(H?.uni?'shared memory':'system RAM')+'.');
  }
  if (p.e==='maya' && p.report?.rows.some(r=>r.earlier)) notes.push('This pack was timed on Maya 1.x. Core 2 performance may differ.');
  if (p.report?.rows.some(r=>r.partialLog)) notes.push('The contributor supplied a speed without a complete engine timing log.');
  if (p.report?.rows.some(r=>r.control)) notes.push('A Basalt prototype ran the stock model with fixed expert placement. Only the ordinary cache controls count. The setup below uses the released server.');
  if (p.report?.rows.some(r=>r.constrained)) notes.push('The benchmark limited memory to 8 GiB.');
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
$('rec').onclick = event => {
  const choice=event.target.closest('.select-file');
  if (choice) { S.pin=S.e=choice.dataset.engine; selectFile(choice.dataset.format,true); }
  if (event.target.closest('#use')) settle({pin:null});
  if (event.target.closest('#includeEstimates')) settle({onlyReports:false,pin:null});
  if (event.target.closest('#removeWidth')) settle({pin:null,autoBits:true}); };


// Only look up known catalog IDs from a link. Never copy arbitrary fragment
// properties into state or interpolate them into a command or HTML.
function sharedSetup() {
  if (!location.hash.startsWith('#device=')) return null;
  const query=new URLSearchParams(location.hash.slice(1));
  const h=query.get('device'), t=keyOf(h), m=query.get('model');
  if (!t || !PICK.includes(m)) return null;
  const e=query.get('engine'), f=query.get('build');
  const simple=!query.has('ram') && !query.has('context');
  const ram=simple?referenceRam(t,h):+query.get('ram'), depth=simple?4096:+query.get('context'), bits=+query.get('bits');
  const goal=query.get('goal'), tab=query.get('tab'), b=query.get('bench'), os=query.get('os');
  if (!enginesOf(t,h).includes(e) || !ramOptions(t,h).includes(ram) || !Object.hasOwn(DEPTHS,depth) ||
      (f && !formatsOf(e,m,h).includes(f))) return null;
  const constrained=Number.isInteger(bits) && bits>=1 && bits<=16;
  return {t,h,m,e,ram,depth,simple,onlyReports:simple && query.get('reported')==='1',force:f||null,pin:query.get('pin')==='0'?null:e,
    goal:Object.hasOwn(GOALS,goal)?goal:'balanced',allowDraft:query.get('draft')==='1',
    bits:constrained?bits:4,autoBits:!constrained,view:query.get('view')==='grid'?'grid':'chart',
    tab:Object.hasOwn(TABS,tab)?tab:'quant',b:b==='eci'||Object.hasOwn(BENCH,b)?b:'all',
    os:['linux','mac','win'].includes(os)?os:t==='mac'?'mac':h==='spark'?'linux':/Win/.test(navigator.platform)?'win':'linux',
    auto:query.get('auto')==='1'};
}
function restoreSetup() {
  const d=sharedSetup();
  if (!d) return false;
  const {auto,...selection}=d;
  Object.assign(S,selection);
  // Keep a saved automatic selection dynamic if it is still the best choice.
  if (auto) {
    recompute();
    const next=chosen(S.m);
    if (next.e===d.e && next.f===d.force) S.force=null;
  }
  return true;
}
window.addEventListener('hashchange',()=>{
  if (reportsURL()) return showReports();
  const fromReports=$('reports').open;
  if (fromReports) $('reports').close();
  if (restoreSetup()) {
    render();
    if (fromReports && S.tab==='src') goToTab('src');
  }
});
$('tE').addEventListener('click',async event=>{
  const button=event.target.closest('#share');
  if (!button) return;
  const base=location.protocol==='file:'?siteURL:location.origin+location.pathname;
  const url=setupLink(cur,S,base);
  try {
    await navigator.clipboard.writeText(url);
    button.textContent='Link copied';
    setTimeout(()=>{button.textContent='Copy setup link';},1800);
  } catch {
    if (!button.isConnected) return;
    const field=document.createElement('input');
    field.readOnly=true;
    field.value=url;
    field.setAttribute('aria-label','Setup link to copy');
    field.className='setup-url';
    button.replaceWith(field);
    field.addEventListener('blur',()=>field.replaceWith(button),{once:true});
    field.select();
  }
});

// ---------- quantization, compatibility and source details ----------
const TABS = {quant:'Quantization',support:'Engine support',src:'Speed reports',bench:'Benchmarks',setup:'Setup'};
const review = e => external(releaseURL(e),versionOf(e));
const formatButton = (p,label) => `<button type="button" class="inline select-file" data-engine="${p.e}" data-format="${p.f}" aria-pressed="${cur.f===p.f && S.e===p.e}">${esc(label)}</button>`;
function qwenScore(m,e,f) {
  return m==='qwen4' && STRATA_SCORES.find(x=>x.e===e && x.f===f);
}
function qualityCell(pack) {
  const items = [pack,...(pack.additional||[])].filter(qualityStudy).map(qualityReading);
  const physical=LAB_SCORES.find(x=>x.m===pack.m && x.e===S.e && x.f===pack.f);
  if (physical) items.push(external(physical.source,'HumanEval '+physical.passed+'/'+physical.total)+
    '<small>'+(physical.trials?'AIME 2024 '+physical.correct+'/'+physical.trials+' · ':'')+
    'NandoTheessen'+(pack.m==='muse30'?' · INT8 KV':'')+'</small>');
  const q=qwenScore(pack.m,S.e,pack.f);
  if (q) items.push(external(q.humanLink,'HumanEval '+q.passed+'/'+q.total)+'<small>'+
    external(q.source,'AIME 2024 '+q.correct+'/'+q.attempts)+' · 6000 Ada</small>');
  const data = pack.m==='qwen27' && RIG_TASKS[pack.f];
  if (data) {
    const scores=data.retrieval;
    const retrieval=scores ? external(data.retrievalSource,scores.reduce((a,b)=>a+b)+'/45 retrieval')+
      ' · '+scores.join(' / ')+' of 15 at 16K / 32K / 64K' : 'Retrieval untested';
    items.push(external(data.source,'Five tasks '+data.avg+'%')+' · '+external(data.gpqaSource,'GPQA '+data.gpqa+'%')+
      '<small>'+retrieval+'</small>');
  }
  return items.join('') || '—';
}
function qualityReading(pack) {
  const [lab,ref,url] = qualityStudy(pack);
  const agree = pack.agree==null ? '' : ` · ${pack.agree}% agree`;
  const metric=pack.kl!=null?'KL '+pack.kl:'Log perplexity '+pack.logPpl;
  const count=pack.targets?' · '+pack.targets.toLocaleString('en-US')+
    (lab.startsWith('Basalt') || pack.study==='spark27'?' positions':' tokens'):'';
  return `${external(url,metric)}${agree}<small>${lab} · ${ref}${count}</small>`;
}
const evidenceNote = 'A loader match means that the architecture and file type are present in the reviewed code. It does not establish a successful run on this hardware.';
function supportTable() {
  const rows = Object.keys(ENG).map(e=>{
    const E=ENG[e], list=comparison.choices[e]?.list||[], p=comparison.choices[e]?.selected;
    const fits=list.filter(x=>x.place!=='no' && !x.referenceLimit).length;
    const info=E.docs.map((d,i)=>external(docsURL(e,d),d.split('/').pop())).join(' · ');
    const same=cur.f && list.find(x=>x.f===cur.f);
    const cell=same ? `${formatButton(same,F[same.f].n)}<small>${same.place==='no'?same.reason:supportLevel(e,S.m,same.f)}</small>` :
      cur.f && list.length ? 'Different builds' : '—';
    const packs=list.length ? `<button type="button" class="inline inspect" data-engine="${e}">${fits} of ${list.length} fit</button><small>${p && F[p.f].n} · ${esc(rateText(p))}${p.place!=='no'?' tok/s':''}</small>` :
      S.onlyReports && formatsOf(e,S.m,S.h).length?'No published speed':unavailable(e,S.m,S.h);
    return `<tr class="${e===S.e?'me':''}"><td><b>${E.n}</b><small>${review(e)} · ${E.date}</small></td><td>${packs}</td><td>${cell}</td><td>${E.note}<small>${info}</small></td></tr>`;
  }).join('');
  return `<h3>${MODELS[S.m].n} on ${name(S.h)}</h3>
    <p class="lead">Reviewed ${AS_OF}. ${S.onlyReports?'Counts include only builds with reported speeds. ':''}Select a build count to compare files in that engine. A missing path means support is unconfirmed here. ${evidenceNote}</p>
    <div class="wrap"><table class="tb checks"><thead><tr><th>Engine and revision</th><th>Builds in budget</th><th>Selected build</th><th>Requirements and sources</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="lead foot">oMLX includes a release candidate. The stable release is ${external(releaseURL('omlx',ENG.omlx.stable),ENG.omlx.stable)}. The ik_llama.cpp and DwarfStar checks use source commits. ${auditLink} · ${external(repoBase+'audit/support.csv','All model and engine pairs')} · ${external(repoBase+'audit/builds.csv','All builds')}</p>`;
}
function quantTable() {
  const list = comparison.choices[S.e].list, M=MODELS[S.m], E=ENG[S.e];
  if (cur.why==='reports') return `<h3>No reported builds</h3><p class="lead">${cur.reason} ${openTab('src','Browse related reports')}</p>`;
  if (!list.length) return `<h3>No verified build for ${E.n} with ${M.n}</h3><p class="lead">${cur.reason} ${openTab('support','Compare engine support')}</p>`;
  const max = Math.max(1,...list.map(r=>r.tps||0));
  const taskTests = S.m==='qwen27' && list.some(p=>RIG_TASKS[p.f]);
  const qwenTests = list.some(p=>qwenScore(p.m,p.e,p.f));
  const distribution = list.some(p=>qualityStudy(PACK[p.m][p.f]));
  const any = distribution || taskTests || qwenTests ||
    LAB_SCORES.some(x=>x.m===S.m && x.e===S.e && list.some(p=>p.f===x.f));
  const qnote = distribution ? 'Lower KL means closer next-token probabilities. Lower log perplexity means the observed tokens were more likely. Agreement measures identical top choices. Compare only within one study and reference.' : any ? '' :
    'There are no matched quality measurements in this list. Precision guides the recommendation.';
  const rows = list.map(p=>{
    const pack=PACK[p.m][p.f], Fmt=F[p.f], good=p.place!=='no';
    const rate = good ? `${esc(rateText(p))}<small>${speedLabel(p)}${p.draft?' · drafting':''}${p.tuned?' · tuned cache':''}${p.report?.codeOnly?' · code':''}</small>` :
      `<small>${p.reason}</small>`;
    const label = badge(p)?'Pick':p.manual?'Manual':'';
    return `<tr class="${cur.f===p.f?'me':''}">
      <td>${formatButton(p,Fmt.n)}${label?' <em>'+label+'</em>':''}<small>${esc(pack.variant||Fmt.family)} · ${supportLevel(p.e,p.m,p.f)}</small></td>
      <td>${gbs(p.size)}<small>${fileLinks(p)}</small></td>
      <td>${gib(p.need)}<small>${p.why==='context'?'Context limit':placeText[p.place]}${p.kvMode?' · '+esc(p.kvMode)+' KV':''}</small></td>
      <td class="wm"><div class="meter ${p.place==='fit'?'':'am'}"><i style="--w:${good ? p.tps/max*100 : 0}%"></i></div></td>
      <td>${rate}</td>${any?'<td>'+qualityCell(pack)+'</td>':''}</tr>`;
  }).join('');
  return `<h3>${list.length} ${list.length===1?'build':'builds'} for ${M.n} · ${E.n}</h3>
    <p class="lead">Select a format to try it. Download size includes required lookup files. Memory includes cache and runtime space. A tilde marks an estimate. ${qnote}</p>
    ${qwenTests?'<p class="lead">HumanEval counts coding tasks passed. AIME repeats 30 math problems with different seeds. '+
      (S.e==='strata'?'Only the three Strata builds tested together receive a small quality adjustment.':
        'The llama.cpp test completed two seeds. The partial third seed is excluded from the score.')+
        ' '+external('audit/qwen4-strata-quality.csv','Download scores')+'</p>':''}
    ${taskTests?'<p class="lead">WITCHEER tested these files with thinking off. The five-task score averages MMLU, ARC-C, HellaSwag, GSM8K and HumanEval. GPQA Diamond has 198 questions. Small differences can be noise. '+external('audit/tasks.csv','Download scores')+'</p>':''}
    <div class="wrap"><table class="tb quants"><thead><tr><th>Format</th><th>Download</th><th>Memory</th><th class="wm">Decode speed</th><th>Tok/s</th>${any?'<th>Quality test</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="lead foot">${review(S.e)} · ${external(docsURL(S.e),'Engine docs')} · ${openTab('support','Other engines')} · ${auditLink}</p>`;
}
function runReason(r) {
  if (r.reason && !(S.simple && r.combo)) return r.reason;
  if (!r.f || !r.e) return 'Incomplete setup';
  if (r.peak) return 'Peak only';
  if (r.work==='structured') return 'Structured output';
  if (r.e!==S.e) return 'Another engine';
  if (r.f!==cur.f) return 'Another build';
  if (cur.place==='no') return 'Outside current budget';
  if (!S.simple && r.offload && cur.place==='fit') return 'Forced split';
  if (!S.simple && !atDepth(r,cur.depth)) return 'Another context';
  if (!matchesReport(cur,r)) return 'Different host memory';
  return [r.draft?'Drafting':'Base or unspecified',r.kvType?r.kvType+' KV':'',r.cache?'Tuned cache':'',r.reason].filter(Boolean).join(' · ');
}
function runTable(rows) {
  if (!rows.length) return '';
  return `<div class="wrap source-table"><table class="tb runs" aria-label="Benchmark runs"><thead><tr><th>Model and engine</th><th>Build</th><th>Decode<br>tok/s</th><th>Prefill<br>tok/s</th><th>Run conditions</th><th>Source</th></tr></thead><tbody>${rows.map(r=>{
    const used=cur.report?.rows.includes(r);
    const pack=PACK[r.m]?.[r.f];
    const helper=r.companion!=null && companionsOf(r.e,r.m)[r.companion];
    const build=(pack || r.preview ? external(reportFile(r),pack?F[r.f].n:r.quant) : esc(r.quant||'Unspecified'))+
      (helper?' + '+external(companionURL(helper),helper[0]):'');
    const value = r.onlyRange ? '' : (r.approx?'≈':'')+exact(r.tps)+(r.prose?`<small>Chat</small>${exact(r.prose)}<small>Prose</small>`:'');
    const prompt = [[r.pp,''],[r.pp16,'16K'],[r.pp32,'32K'],[r.pp64,'64K']].filter(([v])=>v)
      .map(([v,label])=>exact(v)+(label?`<small>${label}</small>`:'')).join('') || '—';
    const also = [[r.structured,'Structured'],[r.weighted,'Weighted mix']].filter(([v])=>v)
      .map(([v,label])=>label+' '+exact(v)+' tok/s').join(' · ');
    const task=r.abyssTrial ? '' : r.localmaxxing && r.canonical ? r.work==='coding'?'Code v1':'Reasoning v1' :
      r.work==='coding'?'Code':r.work==='prose'?'Prose':'';
    const notes = [task,(r.atomicTrial || r.labRun || r.strataTrial || r.niRun || r.niField) && r.method && r.method+(r.draftSteps?' × '+r.draftSteps:''),r.test,
      r.niField && r.commit && r.commit, r.niField && r.trial && 'Run '+r.trial, r.niConverted && 'Local conversion',
      r.niTTFT && r.niTTFT+' ms to first text',r.niMemory && r.niMemory+' GiB GPU memory',
      r.niRun && r.hostTable && 'IQ4_NL table in RAM',
      r.labRun && r.e==='ninfer' && (r.m==='nano'?r.ssdExperts?'NVMe experts':'Host experts':'Token table in RAM'),
      r.strataTrial && r.cpuMoe>0 && r.cpuMoe+' CPU expert layers',r.strataTrial && r.threads && r.threads+' threads',
      r.abyssTrial && !r.ppTokens && r.ctx==null && r.outputTokens && r.outputTokens+' out',
      contextNote(r),r.window?r.window.toLocaleString('en-US')+' window':'',
      r.ram?+r.ram.toFixed(1)+' GB RAM':'',r.peakGB?+r.peakGB.toFixed(2)+' GB peak VRAM':'',
      r.localmaxxing && r.accept!=null?+r.accept.toFixed(2)+'% accepted':'',
      r.peakMiB?gib(r.peakMiB/1024)+' peak VRAM':'',r.kvMiB?r.kvMiB+' MiB KV':'',
      r.kvKiB?r.kvKiB+' KiB/token + '+r.stateMiB+' MiB fixed':'',r.draft && !r.method?'Assisted':'',r.peak?'Peak':''].filter(Boolean);
    return `<tr class="${used?'me':''}"><td>${MODELS[r.m].n}<small>${esc(ENG[r.e]?.n||r.runtime||'Unknown')} ${esc(r.ver||(r.listing?'· Version unspecified':''))}${onRelease(r)?' · Release commit':''}</small></td>
      <td>${build}<small>${esc(runReason(r))}</small></td>
      <td>${value}${r.range?`<small>${r.range.map(exact).join('–')}</small>`:''}</td><td>${prompt}</td>
      <td>${esc(notes.join(' · ')||'Settings unreported')}${also?`<small>${esc(also)}</small>`:''}</td>
      <td>${link(r.src)}${r.localmaxxing?`<small>${esc(r.date)}${r.revision?' · '+esc(r.revision.slice(0,8)):''}</small>`:
        r.id?`<small>${esc(r.id)}</small>`:''}
        ${r.reportOrigin?`<small>${external(r.reportOrigin,'Original post')}</small>`:''}
        ${packDetailsURL(r)?`<small>${external(packDetailsURL(r),'Pack details')}</small>`:''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function fieldNoteText(n) {
  return (n.other?'Other hardware · ':'')+esc(n.note)+' '+link(n.src)+(n.setup?' · '+link(n.setup):'');
}
function reportedChoices() {
  return Object.values(comparison.choices).flatMap(c=>c.list).filter(p=>p.report)
    .sort((a,b)=>b.tps-a.tps || a.size-b.size);
}
// Materialize only measured builds. Cache by checkpoint so toggling a card
// doesn't recompute the complete device × engine × quantization matrix.
const modelReports = new Map();
// Count each tested device/model/engine/build once, including setups with
// multiple prompt lengths or many independent benchmark contributors.
const reportTotals=new Map();
for (const rows of byTuple.values()) if (rows.some(usableTiming)) {
  const {h}=rows[0];
  reportTotals.set(h,(reportTotals.get(h)||0)+1);
}
function reportHint(h) {
  const n=reportTotals.get(h);
  return n ? name(h)+' · '+n+' reported '+(n===1?'combination':'combinations') :
    name(h)+' · No reported speeds yet';
}
function reportsForModel(m) {
  if (!modelReports.has(m)) {
    const results=[];
    for (const rows of byTuple.values()) {
      if (rows[0].m!==m || !rows.some(usableTiming)) continue;
      const {h,e,f}=rows[0], t=keyOf(h);
      const p=plan(t,h,m,f,e,referenceRam(t,h),4096,true,true);
      if (p.report) results.push(p);
    }
    modelReports.set(m,results);
  }
  return modelReports.get(m);
}
// A read-only view of the same measured combinations and URLs as measured.csv.
// No estimates or matches from neighbouring devices are substituted here.
const reportFilters=[
  ['device','h','reportDevice','All hardware',name],
  ['model','m','reportModel','All models',m=>MODELS[m].n],
  ['engine','e','reportEngine','All engines',e=>ENG[e].n],
  ['build','f','reportBuild','All quants',f=>F[f].n+' · '+F[f].family]
];
let library, matches=[], previousHash='';
const reportsIntro=$('reportsIntro').textContent;
const reportsFoot=$('reportsFoot').textContent;
const reportHeaders=Array.from($('matched').querySelectorAll('th'),th=>th.textContent);
const reportsURL=()=>/^#reports(?:&|$)/.test(location.hash);
const runMetrics={chat:'Chat',prose:'Prose',structured:'Structured',mixed:'Combined',pp16:'Prefill 16K',pp64:'Prefill 64K'};
const runStatus={'multiple cards':'Multi-GPU','different hardware':'Other hardware','other model':'Other model',
  'aggregate only':'Combined only','different build or system':'Other variant or system',
  'unresolved or unlisted pack':'Pack unconfirmed',used:'Matched'};
let archive, submissions=false;
const archiveFilters=[
  ['device','h','reportDevice','All hardware',h=>archive.devices.get(h)],
  ['model','m','reportModel','All models',m=>archive.models.get(m)],
  ['quant','quant','reportBuild','All quants',f=>f]
];
const activeFilters=()=>submissions?archiveFilters:reportFilters;
function submissionArchive() {
  const devices=new Map(), models=new Map();
  const matched=new Map(BASALT_RUNS.map(([,id,,,f])=>[id,f]));
  const rows=BASALT_ARCHIVE.map(([slug,id,code,m,model,cards,quant,author,date,version,commit,os,ram,kv,
      mixed,pp16,pp64,chat,prose,structured,accept,reason,system])=>{
    const names=cards.map(([label,mem])=>label.replace(' Blackwell Generation','').replace(' (6144-core Blackwell RTX GPU)','')+' '+mem+' GB');
    const groups=new Map();
    for (const label of names) groups.set(label,(groups.get(label)||0)+1);
    const multi=cards.length>1;
    const hardware=(system?system+' · ':'')+[...groups].map(([label,n])=>n===1?label:n+' × '+label).join(' + ');
    const h=code && reason!=='different hardware'?code:hardware;
    devices.set(h,h==='spark'?'GB10 · DGX Spark / GX10':hardware);
    models.set(m,MODELS[m]?.n||model);
    const f=matched.get(id);
    const url='https://github.com/jesdga95/basalt/blob/'+BASALT_COMMIT+'/docs/community/runs/'+slug+'/'+id+'.json';
    const setup=f?setupLink({h:code,m,e:'basalt',f,simple:true},{tab:'src'}):'';
    return {id,h,m,quant,hardware,multi,model,cards,author,date,version,commit,os,ram,kv,mixed,pp16,pp64,
      chat,prose,structured,accept,url,setup,code,reason};
  });
  return {devices,models,rows};
}
function submissionRow(r) {
  const metric=$('reportEngine').value;
  const setup=r.setup?`<a href="${esc(r.setup.slice(r.setup.indexOf('#')))}">Open setup</a>`:runStatus[r.reason];
  const secondary=metric==='chat' && r.prose!=null?'Prose '+exact(r.prose):
    r.chat==null?'Combined only':metric==='chat'?'':'Chat '+exact(r.chat);
  return `<tr class="source-run">
    <td>${esc(r.hardware)}<small>${esc(r.os)}</small></td>
    <td>${esc(archive.models.get(r.m))}</td>
    <td>${esc(r.quant)}<small>${esc(r.kv.toUpperCase())} KV</small></td>
    <td>${external(r.url,r.author)}<small>${esc(r.version||r.commit.slice(0,10))} · ${esc(r.date)}</small></td>
    <td>${r[metric]!=null?`<b>${exact(r[metric])}</b>`:'—'}<small>${secondary}</small></td>
    <td>${setup}<small>${r.accept!=null?exact(r.accept)+'% chat drafts accepted':''}</small></td>
  </tr>`;
}
function exportSubmissions() {
  const header=['Hardware','GPU count','Model','Quant as reported','Engine','Version','Commit','Contributor','Date',
    'OS','Host GiB','GPU power W','KV','Chat tok/s','Prose tok/s','Structured tok/s','Combined tok/s',
    'Prefill 16K tok/s','Prefill 64K tok/s','Chat acceptance %','Original submission','Matched setup','Status'];
  csv('basalt-submissions.csv',[header,...matches.map(r=>[r.hardware,r.cards.length,r.model,r.quant,'Basalt',
    r.version,r.commit,r.author,r.date,r.os,r.ram,r.cards.map(c=>c[2]??'').join(' + '),r.kv,
    r.chat,r.prose,r.structured,r.mixed,r.pp16,r.pp64,r.accept,r.url,r.setup,runStatus[r.reason]])]);
}
function reportBrowserRow(p) {
  const r=p.report, rows=r.rows;
  const tags=[p.draft?'Drafting':'',r.codeOnly?'Code only':r.extraction?'Extraction':taskLabel(rows),
    rows.every(x=>x.hardwareNote && x.hardwareNote===rows[0].hardwareNote)?esc(rows[0].hardwareNote):'',
    r.longOnly?'Long prompt':'',r.tuned?'Tuned cache':'',p.manual?'Manual':''].filter(Boolean);
  const value=p.kind==='range' ? exact(p.lo)+'–'+exact(p.hi) : exact(p.tps);
  const unit=rows.every(communityPreset) ? 'contributor' : 'study';
  const group=r.n===1?unit:unit==='study'?'studies':'contributors';
  const sample=rows.length===1 ? rows[0].ver||'Single run' : r.n+' '+group;
  const label=[name(p.h),MODELS[p.m].n,buildName(p),'speed reports'].join(' · ');
  const url=setupLink(p,{tab:'src',goal:S.goal,view:S.view},'');
  return `<tr>
    <td>${esc(name(p.h))}</td>
    <td>${esc(MODELS[p.m].n)}</td>
    <td>${esc(ENG[p.e].n)}<small>${tags.join(' · ')}</small></td>
    <td><a href="${esc(url)}" aria-label="${esc(label)}">${esc(F[p.f].n)}</a><small>${gbs(p.size)}</small></td>
    <td><b>${rows.some(x=>x.approx)?'≈':''}${value}</b><small>${r.prose?'Prose '+exact(r.prose):''}</small></td>
    <td>${speedLabel(p)}<small>${esc(sample)}</small></td>
  </tr>`;
}
function filterReports() {
  const query=new URLSearchParams();
  const fields=activeFilters(), multi=submissions && $('reportMulti').checked;
  const data=submissions ? (multi?archive.rows.filter(r=>r.multi):archive.rows) : library;
  if (submissions) query.set('source','basalt');
  if (multi) query.set('multi','1');
  const metric=$('reportEngine').value;
  if (submissions && metric!=='chat') query.set('metric',metric);
  for (const [param,,id] of fields) if ($(id).value) query.set(param,$(id).value);
  const accepts=(p,skip)=>fields.every(([param,key])=>param===skip ||
    !query.has(param) || p[key]===query.get(param));
  matches=data.filter(p=>accepts(p));
  if (submissions) matches.sort((a,b)=>(b[metric]||0)-(a[metric]||0)||b.date.localeCompare(a.date));
  $('reportsIntro').textContent=submissions?
    'Individual submissions, including custom builds and multi-GPU systems. Select a contributor to see the original run.':reportsIntro;
  for (const [param,key,id] of fields) {
    const keys=new Set(data.filter(p=>accepts(p,param)).map(p=>p[key]));
    for (const o of $(id).options) o.disabled=!!o.value && !keys.has(o.value);
  }
  $('reportCount').textContent=matches.length+' of '+(submissions?archive.rows.length+' runs':library.length+' combinations');
  $('resetReports').disabled=query.size===(submissions?1:0);
  const headers=submissions?['Hardware','Model','Quant','Contributor',runMetrics[metric]+' tok/s','Match']:reportHeaders;
  $('matched').querySelectorAll('th').forEach((th,i)=>th.textContent=headers[i]);
  $('matchedRows').innerHTML=matches.map(submissions?submissionRow:reportBrowserRow).join('');
  $('reportScroll').scrollTop=0;
  const hash='#reports'+(query.size?'&'+query:'');
  if (location.hash!==hash) history.replaceState(null,'',hash);
}
function showReports(request) {
  const linked=reportsURL();
  if (!$('reports').open) previousHash=linked?'':location.hash;
  const query=request||new URLSearchParams(linked?location.hash.slice(1):'');
  if (!linked && !request) query.set('device',S.h);
  submissions=query.get('source')==='basalt';
  if (submissions && !archive) archive=submissionArchive();
  if (!submissions && !library)
    library=PICK.flatMap(reportsForModel).sort((a,b)=>b.tps-a.tps || name(a.h).localeCompare(name(b.h)));
  const fields=activeFilters(), data=submissions?archive.rows:library;
  $('matchedMode').setAttribute('aria-pressed',String(!submissions));
  $('basaltMode').setAttribute('aria-pressed',String(submissions));
  $('multiLabel').hidden=!submissions;
  $('reportMulti').checked=submissions && query.get('multi')==='1';
  $('reportsFoot').textContent=submissions?
    'Only runs with an Open setup link feed the single-device comparison. A dash means that rate was unpublished.':reportsFoot;
  $('engineField').textContent=submissions?'Metric':'Engine';
  if (submissions) {
    $('reportEngine').replaceChildren(...Object.entries(runMetrics).map(([k,v])=>new Option(v,k)));
    if (Object.hasOwn(runMetrics,query.get('metric'))) $('reportEngine').value=query.get('metric');
  }
  // Accept a deep link only when the chosen combination exists.
  let subset=$('reportMulti').checked?data.filter(r=>r.multi):data;
  for (const [param,key,id,all,title] of fields) {
    const options=[...new Set(data.map(p=>p[key]))].sort((a,b)=>title(a).localeCompare(title(b),'en',{numeric:true}));
    $(id).replaceChildren(new Option(all,''),...options.map(value=>new Option(title(value),value)));
    const value=query.get(param);
    const next=subset.filter(p=>p[key]===value);
    $(id).value=next.length?value:'';
    if (next.length) subset=next;
  }
  filterReports();
  if (!linked && !request && !$('reportDevice').value) {
    $('reportsIntro').textContent='No published speeds for '+name(S.h)+' yet. Showing reports from other hardware.';
  }
  if (!$('reports').open) $('reports').showModal();
}
function switchReports(runs) {
  if (runs===submissions) return;
  const query=new URLSearchParams();
  if (runs) query.set('source','basalt');
  else query.set('engine','basalt');
  for (const [param,,id] of reportFilters.slice(0,2)) if ($(id).value) query.set(param,$(id).value);
  showReports(query);
}
$('browse').insertAdjacentHTML('afterbegin',ic('run'));
$('browse').onclick=()=>showReports();
$('matchedMode').onclick=()=>switchReports(false);
$('basaltMode').onclick=()=>switchReports(true);
$('reportMulti').onchange=()=>{
  const query=new URLSearchParams(location.hash.slice(1));
  if ($('reportMulti').checked) query.set('multi','1');
  else query.delete('multi');
  showReports(query);
};
$('reportFilters').onchange=filterReports;
$('resetReports').onclick=()=>{
  for (const [,,id] of activeFilters()) $(id).value='';
  $('reportMulti').checked=false;
  filterReports();
  $('reportDevice').focus();
};
$('exportMatches').onclick=()=>submissions?exportSubmissions():csv('reported-speeds.csv',[combinationHeader,...matches.map(combinationRow)]);
$('closeReports').onclick=()=>$('reports').close();
$('reports').onclose=()=>{
  if (reportsURL() && !$('reports').open) history.replaceState(null,'',previousHash||location.pathname+location.search);
};
$('reports').onclick=event=>{
  if (event.target!==$('reports')) return;
  const b=event.target.getBoundingClientRect();
  if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom)
    $('reports').close();
};
function otherDevices() {
  if (!S.simple) return '';
  const outside=reportsForModel(S.m).filter(x=>x.h!==S.h);
  const matches=outside.filter(x=>x.e===S.e && x.f===cur.f);
  const local=reportedChoices().length;
  if (!outside.length || (!matches.length && local)) return '';
  // With zero local timings, offer a route to a measured option on a
  // different device. Never use that number for the current setup.
  const alternatives=matches.length?matches:[...grouped(outside,p=>p.h).values()].map(group=>
    group.filter(x=>!x.manual).sort((a,b)=>comparePlans(a,b,S.goal))[0]).filter(Boolean);
  if (!alternatives.length) return '';
  const header=matches.length ? esc(buildName(cur))+' on other devices' : 'Other devices running '+esc(MODELS[S.m].n);
  const intro=matches.length?'Same checkpoint, engine and quant. Settings and engine versions vary.':
    'No report for this model on the selected device. Each row shows the highest-ranked reported build for that device.';
  const rows=alternatives.sort((a,b)=>b.tps-a.tps).map(p=>{
    const url=setupLink(p,{tab:'src',goal:S.goal,view:S.view},'');
    const meta=[p.draft?'Drafting':'',p.report.codeOnly?'Code only':'',p.report.longOnly?'Long prompt':'',
      taskLabel(p.report.rows),
      p.report.rows.every(x=>x.offload)?'CPU split':'',p.manual?'Manual':''].filter(Boolean);
    const value=p.kind==='range'?exact(p.lo)+'–'+exact(p.hi):exact(p.tps);
    return `<tr><td><a href="${esc(url)}">${esc(name(p.h))}</a><small>${meta.join(' · ')}</small></td>
      <td>${esc(buildName(p))}<small>${speedLabel(p)}</small></td>
      <td>${value}<small>${p.report.n} ${p.report.n===1?'study':'studies'}</small></td>
      <td>${p.report.prose?exact(p.report.prose):'—'}</td></tr>`;
  }).join('');
  const table=`<p class="lead">${intro} Select a device to inspect its sources.</p>
    <div class="wrap"><table class="tb peers"><thead><tr><th>Device</th><th>Engine and quant</th><th>Tok/s</th><th>Prose tok/s</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  return local ? `<details class="peer-list"><summary>${header} (${alternatives.length})</summary>${table}</details>` :
    `<h3>${header}</h3>${table}`;
}
function reportedList() {
  const choices=reportedChoices();
  if (!choices.length) return '';
  const rows=choices.map(p=>{
    const current=cur.e===p.e && cur.f===p.f;
    const r=p.report;
    const tags=[p.draft?'Drafting':'',r.codeOnly?'Code only':'',r.tuned?'Tuned cache':'',
      taskLabel(r.rows),
      r.rows.every(x=>x.offload)?'CPU split':'',r.extraction?'Long extraction':r.longOnly?'Long prompt':'',
      p.manual?'Manual':''].filter(Boolean);
    return `<tr class="${current?'me':''}"><td>${ENG[p.e].n}${badge(p)?'<em>Pick</em>':''}<small>${tags.join(' · ')}</small></td>
      <td>${formatButton(p,F[p.f].n)}<small>${gbs(p.size)}</small></td>
      <td class="wm"><div class="meter"><i style="--w:${p.tps*100/choices[0].tps}%"></i></div></td>
      <td>${r.rows.some(x=>x.approx)?'≈':''}${esc(p.kind==='range'?rateText(p):exact(p.tps))}<small>${p.kind==='summary'?'Median · ':''}${r.rows.length} ${r.rows.length===1?'run':'runs'}</small></td>
      <td>${r.prose?exact(r.prose):'—'}</td></tr>`;
  }).join('');
  return `<h3>Reported speeds · ${name(S.h)} · ${MODELS[S.m].n}</h3>
    <p class="lead">Choose a quant to see its sources below. Each row uses one engine and quantization. Prompts, settings and versions vary.</p>
    <div class="wrap"><table class="tb reported"><thead><tr><th>Engine</th><th>Quant</th><th class="wm">Generation</th><th>Tok/s</th><th>Prose tok/s</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
// Expose like-for-like prompt results alongside the default speed. Keep
// different draft methods, KV formats and explicit thinking modes apart.
function standardPrompts(rows) {
  if (!S.simple) return '';
  const runs=rows.filter(r=>r.localmaxxing && r.canonical && usableTiming(r) && !r.pureTensor);
  if (!runs.length) return '';
  const settings=r=>[r.method && r.method+(r.methodSteps?' × '+r.methodSteps:''),
    r.kvType && r.kvType+' KV',r.test?.match(/Thinking (on|off)/)?.[0]].filter(Boolean).join(' · ');
  const groups=grouped(runs,r=>tupleKey(r)+'/'+settings(r));
  const result=(group,task)=>{
    const sample=summarizeReports(group.filter(r=>r.work===task));
    if (!sample) return '—';
    if (sample.rows.length===1) return external(SRC[sample.rows[0].src][1],exact(sample.tps));
    return `${exact(sample.tps)}<small>${sample.rows.length} runs · ${sample.n} ${sample.n===1?'contributor':'contributors'}</small>`;
  };
  const body=[...groups.values()].sort((a,b)=>Number(tupleKey(b[0])===tupleKey(cur))-Number(tupleKey(a[0])===tupleKey(cur)) ||
    a[0].e.localeCompare(b[0].e) || F[a[0].f].n.localeCompare(F[b[0].f].n)).map(group=>{
    const r=group[0];
    return `<tr class="${tupleKey(r)===tupleKey(cur)?'me':''}"><td>${formatButton(r,F[r.f].n)}<small>${esc(ENG[r.e].n)}</small></td>
      <td>${esc(settings(r)||'Base or unspecified')}</td><td>${result(group,'reasoning')}</td><td>${result(group,'coding')}</td></tr>`;
  }).join('');
  return `<h3>Standard prompts · tok/s</h3>
    <p class="lead">${external('https://www.localmaxxing.com/en/leaderboard','LocalMaxxing')} uses one prompt per task. Each contributor counts once per column. The median is shown for repeated runs. These rates stay separate from chat results.</p>
    <div class="wrap"><table class="tb prompts"><thead><tr><th>Quant and engine</th><th>Settings</th>
      <th>Reasoning</th><th>Code</th></tr></thead><tbody>${body}</tbody></table></div>`;
}
// Preserve each publisher's protocol. Only compare within a column.
function rateBars(items,columns) {
  const maxima=columns.map(key=>Math.max(...items.map(x=>x[key])));
  return item=>columns.map((key,i)=>{
    const rate=item[key], max=maxima[i];
    return `<td><span class="test-bar${rate===max?' best':''}" style="--width:${rate/max*100}%">${rate.toFixed(rate<10?2:1)}</span></td>`;
  }).join('');
}
const trialLedger='<a href="audit/atomic.csv" download>Download test results</a>';
function pairTable(title,headings,rows) {
  return `<table class="tb tests pairs" aria-label="${esc(title)}"><thead><tr>
    ${headings.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
const museWorkloads=[
  ['Code 115',494],['Knowledge 11927',245],['Math 268',208],['Dialogue 0',218],['JSON 0',197],
  ['Code 52',250],['Knowledge 374',274],['Math 704',193],['Dialogue 3',210],['JSON 6',199],
  ['BigCodeBench 764',3584],['BigCodeBench 760',3584],['BigCodeBench 885',3584]
];
let museTask=-1;
function museTable(rows) {
  const single=museTask>=0;
  const group=museTask<10?'short':'coding', index=museTask%10;
  const items=rows.filter(r=>r.museSuite===group && !r.otherProtocol && usableTiming(r)).map(r=>{
    const other=rows.find(v=>v.e===r.e && v.museSuite==='coding' && !v.otherProtocol);
    return {r,speed:single?r.promptRates[index]:r.tps,code:other.tps};
  }).sort((a,b)=>b.speed-a.speed);
  const bars=rateBars(items,single?['speed']:['speed','code']);
  const cells=items.map(item=>{
    const r=item.r;
    const config=`${F[r.f].n} · ${r.method||'No draft'}`;
    return `<tr><td>${formatButton(r,ENG[r.e].n)}<small>${esc(config)}</small></td>${bars(item)}
      ${single?`<td>${r.outputCounts[index]}</td>`:''}</tr>`;
  });
  const title=single?museWorkloads[museTask][0]:'Ten short prompts and three coding prompts';
  return pairTable(title,['Engine and quant',...(single?['Decode tok/s','Tokens out']:['Short tok/s','Code tok/s'])],cells);
}
function museComparison(rows) {
  const samples=rows.filter(r=>r.museSuite && !r.otherProtocol && usableTiming(r));
  if (!samples.length) return '';
  const options=museWorkloads.map(([task,depth],i)=>
    `<option value="${i}"${museTask===i?' selected':''}>${task} · ${depth.toLocaleString('en-US')} in</option>`);
  return `<h3>Muse Glimmer · same prompts</h3>
    <p class="lead">Atomic tested ${name(S.h)} with one request at a time.
      Compare the median of ${external(SRC[samples.find(r=>r.museSuite==='short').src][1],'10 short prompts')} with
      ${external(SRC[samples.find(r=>r.museSuite==='coding').src][1],'3 coding prompts')} of 3,584 tokens each.
      The 4,096-token window, temperature and output cap were fixed. Quants, drafts and answers varied.
      ${trialLedger}</p>
    <label class="test-depth">Workload <select id="museTask"><option value="-1">Medians</option>${options.join('')}</select></label>
    <div class="wrap" id="museTable" aria-live="polite">${museTable(samples)}</div>`;
}
function auto3Comparison(runs) {
  const current=runs.filter(r=>!r.earlier), original=runs.filter(r=>r.earlier);
  const timing=(group,task)=>{
    const sample=group.filter(r=>!task || r.task===task);
    // The first token belongs to prompt processing. Pool timed intervals so
    // that a slow request gets its full weight in the reported rate.
    const ms=sample.reduce((s,r)=>s+r.decodeMs,0);
    const tokens=sample.reduce((s,r)=>s+r.outputTokens-1,0);
    const time=(ms+sample.reduce((s,r)=>s+r.promptMs,0))/sample.length;
    return {rate:(tokens*1000/ms).toFixed(2),seconds:(time/1000).toFixed(3)};
  };
  const rows=[['','All prompts'],['code','Python'],['events','Event log'],['manual','Manual']]
    .map(([task,label])=>`<tr><td>${label}</td><td>${timing(original,task).rate}</td><td>${timing(current,task).rate}</td></tr>`);
  const note=runs[0].f ? 'Both builds used the original Windows test file.' :
    'The Linux test file has a different MTP head (SHA-256 starts with 22989493). These runs are excluded from picks.';
  return `<h3>Atomic Engine · Auto 3</h3>
    <p class="lead">${external(SRC[runs[0].src][1],'AD-IQ2_XS tests')} used three 8,192-token prompts, each repeated three times per build.
    Decode covers 128 token intervals per request. Auto 3 changed the worker, draft options and expert placement together. ${note}</p>
    <div class="wrap">${pairTable('Atomic Engine · Auto 3 · tok/s',['Prompt','r7 tok/s','Auto 3 tok/s'],rows)}</div>
    <p class="lead">Including prompt processing, the mean request took ${timing(original).seconds} s on r7 and
    ${timing(current).seconds} s on Auto 3. Both exclude startup. ${trialLedger}</p>`;
}
function qwenMetalComparison(rows) {
  const {hardware,metal}=QWEN4_TESTS;
  const target=rows.find(r=>r.src==='q4MetalServer');
  const values=metal.rows.map(r=>{
    const label=r.file ? external(r.file,r.name) : r.name==='none'?'Off':'BF16';
    return `<tr><td>${label}</td><td>${r.published.toFixed(1)}</td><td>${r.intervals.toFixed(1)}</td></tr>`;
  });
  return `<h3>M4 Max · AD-IQ2_XS</h3>
    <p class="lead">On a 48 GiB Mac, ${formatButton(target,'llama.cpp')} measured
      ${external(SRC.q4MetalServer[1],hardware.server.toFixed(2)+' tok/s')} across three server requests
      and ${external(SRC.q4MetalBench[1],hardware.bench.toFixed(2)+' tok/s')} in the separate TG128 benchmark.
      Both tests used the ${external(hardware.file,'original target file')}.</p>
    <h3>DFlash2 · Metal fork</h3>
    <p class="lead">The ${external(metal.fork,'experimental fork')} ran code, prose and math twice per setting.
      The ${external(metal.doc,'published rate')} counts all 96 output tokens. The server times 95 intervals after the first token.
      Both measures pool generation time across six requests, in tok/s. These fork results stay outside the ranking.</p>
    <div class="wrap">${pairTable('DFlash2 · M4 Max · tok/s',['Draft','Published','Server'],values)}</div>
    <p class="lead">Each draft accepted 390 of 526 proposed tokens. The three drafts produced identical outputs.
      Turning drafting off changed the prose answer at token 67. ${external(metal.tests,'Timings and token IDs')}</p>`;
}
function mistralTests() {
  if (S.m!=='mflash') return '';
  const groups=MISTRAL_TESTS.map(({label,hardware,engine,builds,source,notes,extra})=>{
    const rows=builds.map(p=>{
      const name=p.file.split('/')[0], plan=comparison.choices.llama?.list.find(x=>x.f===p.f);
      const select=plan?formatButton(plan,name):esc(name);
      return `<tr><td>${select}<small>${external(fileURL(p),(p.bytes/1e9).toFixed(1)+' GB')}</small></td>
        <td>${p.agree.toFixed(2)}%</td><td>${p.kl.toFixed(4)}</td><td>${p.publisherRate.toFixed(1)}</td></tr>`;
    });
    const rig=engine?engine+' · '+hardware:hardware;
    const note=extra?`On ${extra.hardware} over 200 GbE, ${PACK.mflash[extra.f].file.split('/')[0]} reached
      ${extra.tps} tok/s for generation and ${extra.pp} tok/s for prompt processing.`:
      'The model card identifies H200 for the accuracy test. The CSV leaves the decode setup unspecified.';
    return `<section class="abyss-results"><h3>${label}</h3><p class="lead">${rig}</p>
      <div class="wrap">${pairTable(label+' · Xylolabs',['Quant','Top 1','KL','Tok/s'],rows)}</div>
      <p class="lead">${note} ${external(source,'Source CSV')} · ${external(notes,'Method')}</p></section>`;
  });
  return `<details class="peer-list mistral-tests"><summary>Mistral 5 Flash · 11 quantizations tested by Xylolabs</summary>
    <p class="lead">Speeds show generation. These rigs stay outside single-device rankings. Top 1 is next-token agreement with the reference.
      Lower KL means closer output probabilities. Both tests used 81,920 tokens. Compare within each table because the reference
      calculations used different software.</p>${groups.join('')}
    <p class="lead"><a href="audit/mistral.csv" download>Download all 12 timings</a></p></details>`;
}
function qwenOtherTests() {
  if (S.m!=='qwen4' || !S.simple) return '';
  const {hardware,a10,upstream}=QWEN4_TESTS;
  const items=a10.rows.map(r=>{
    const event=r.panel==='original'?'Original prompts':r.panel?'Held-out prompts':'';
    const files=r.files.map((url,i)=>external(url,r.files.length===1?'GGUF':'Part '+(i+1))).join(' · ');
    const config=[event, r.layers+' layers',r.depth?'MTP × '+r.depth:'MTP off'].filter(Boolean).join(' · ');
    return `<tr><td>${external(r.url,r.name)}<small>${config}</small><small>${files}</small></td>
      <td>${r.baseline.toFixed(1)}</td><td>${r.v2.toFixed(1)}</td></tr>`;
  });
  return `<details class="peer-list qwen-extra"><summary>Qwen4 tests on A10 and A100</summary>
    <p class="lead">These tests use other hardware and stay outside the ranking.
      One ${external(hardware.a100Url,'A100 SXM4 80 GB')} reached ${hardware.a100.toFixed(2)} tok/s with
      ${external(hardware.file,'AD-IQ2_XS')} in llama.cpp, the median of three 48-token responses.</p>
    <h3>A10 · MTP-v2</h3>
    <p class="lead">The ${external(a10.doc,'A10 study')} compares two versions of each layout on a single 24 GB GPU.
      Each rate uses total generated tokens divided by decode time, in tok/s. The layer count is the requested GPU setting.
      Select a layout for its logs or the file links for the tested MTP-v2 weights.</p>
    <p class="lead">IQ1 PLE4-Mixed used ${external('https://github.com/ggml-org/llama.cpp/commit/'+upstream,'llama.cpp')}
      with a 160-token cap, 24 original requests and 16 held-out requests. The other 27 layouts used eight requests each,
      capped at 96 tokens. Those logs omit the engine. <a href="audit/qwen4.csv" download>Download test results</a></p>
    <div class="wrap">${pairTable('Qwen4 · A10 · tok/s',['Target','Dec 7','MTP-v2'],items)}</div></details>`;
}
function qwenComparison(rows) {
  const mixed=rows.filter(r=>r.linuxHost && usableTiming(r));
  const warm=rows.filter(r=>r.coldRate && usableTiming(r));
  const sections=[];
  if (rows.some(r=>r.qwenTrial)) sections.push(qwenMetalComparison(rows));
  const auto=rows.filter(r=>r.auto3Trial);
  if (mixed.length) {
    const a=mixed.find(r=>r.e==='atomic'), b=mixed.find(r=>r.e==='llama');
    const pairs=mixed.filter(r=>r.e==='atomic').map(r=>({cpu:r.hostCPU,atomic:r.tps,
      llama:mixed.find(x=>x.e==='llama' && x.linuxHost===r.linuxHost).tps}));
    const bars=rateBars(pairs,['atomic','llama']);
    sections.push(`<h3>Qwen4 · same weights</h3>
      <p class="lead">${external(SRC[a.src][1],'Atomic’s Linux study')} used AD-IQ2_XS with the same lookup table.
        ${formatButton(a,'Atomic Engine')} used up to four MTP steps and ${formatButton(b,'llama.cpp')} used three.
        Each rate covers 143 token intervals across code, log analysis and design. ${trialLedger}</p>
      <div class="wrap">${pairTable('Linux · AD-IQ2_XS · tok/s',['Host CPU','Atomic tok/s','llama.cpp tok/s'],
        pairs.map(x=>`<tr><td>${esc(x.cpu)}</td>${bars(x)}</tr>`))}</div>`);
  }
  if (warm.length) {
    const bars=rateBars(warm,['coldRate','tps']);
    const items=warm.sort((a,b)=>b.tps-a.tps).map(r=>
      `<tr><td>${formatButton(r,ENG[r.e].n)}<small>${!r.draft?'No draft':r.draftSteps?'MTP × '+r.draftSteps:'Auto MTP'}</small></td>${bars(r)}</tr>`);
    sections.push(`<h3>Qwen4 · cold and warm starts</h3>
      <p class="lead">${external(SRC[warm[0].src][1],'One coding request')} with 80 input and 512 output tokens per run.
        Both engines used the original AD-IQ3_S file. The warm rate feeds the comparison. ${trialLedger}</p>
      <div class="wrap">${pairTable('Coding · AD-IQ3_S · tok/s',['Engine','Cold tok/s','Warm tok/s'],items)}</div>`);
  }
  if (auto.length) sections.push(auto3Comparison(auto));
  return sections.join('');
}
function routingComparison(rows) {
  const full=rows.find(r=>r.routeTest==='full'), micro=rows.find(r=>r.routeTest==='b40');
  if (!full || !micro) return '';
  const row=(label,a,b)=>`<tr><td>${label}</td><td>${a}</td><td>${b}</td></tr>`;
  const timing=[
    row('Decode (tok/s)',full.tps.toFixed(2),micro.tps.toFixed(2)),
    row('Request (s)',full.totalTime.toFixed(2),micro.totalTime.toFixed(2)),
    row('Strict score',full.strictAnswers+'/32',micro.strictAnswers+'/32'),
    row('Final answer',full.finalAnswers+'/32',micro.finalAnswers+'/32')
  ];
  const quality=ATOMIC_QUALITY.map(r=>row(esc(r.task),r.full+'/'+r.n,r.micro+'/'+r.n));
  return `<h3>DeepSeek V4.1 · expert routing</h3>
    <p class="lead">${external(SRC[full.src][1],'Atomic’s R2 study')} ran 32 tasks twice on the ${esc(name(full.h))}
      using ${formatButton(full,F[full.f].n)} and DSpark. MICRO B40 skips some expert computations.
      Only the full six-expert run counts toward the recommendation. ${trialLedger}</p>
    <div class="wrap">${pairTable('DeepSeek · mean speed, mean time and correct answers',['32 tasks','Full','B40'],timing)}</div>
    <p class="lead">${link('atomicRouting')} · A separate RTX PRO 6000 Blackwell test with thinking off
      used the same quant and draft. B40 missed ${ATOMIC_QUALITY[0].lost} MMLU-Pro questions that full routing
      got right and solved ${ATOMIC_QUALITY[0].gained} it missed.</p>
    <div class="wrap">${pairTable('DeepSeek · correct answers by suite',['Paired tasks','Full','B40'],quality)}</div>`;
}
// Keep the depth used to read a benchmark separate from the simulated
// memory budget. Changing this control never changes the selection or rank.
let codingDepth=2048, codingMetric='tps', codingStudy='';
const SPARK_METRICS={tps:'Decode (tok/s)',firstText:'First text (s)',totalTime:'Total time (s)'};
const sparkStudy=()=>S.e==='atomic'||cur.f==='dec4xl'?'atomicSweep':codingStudy||'codingSweep';
function vllmComparison(runs) {
  const first=runs.find(r=>r.draft);
  const method=first.method+' × '+first.methodSteps;
  const tasks=[['reasoning','Reasoning v1'],['coding','Code v1'],['extended','Custom']];
  const source=r=>external(SRC[r.src][1],r.tps.toFixed(2));
  const body=tasks.map(([work,label])=>{
    const pair=runs.filter(r=>r.work===work);
    const base=pair.find(r=>!r.draft), draft=pair.find(r=>r.draft);
    const lengths=[...new Set(pair.map(r=>r.ctx))].sort((a,b)=>a-b);
    return `<tr><td>${label}<small>${lengths.join('–')} in</small></td><td>${source(base)}</td><td>${source(draft)}</td></tr>`;
  });
  const also=first.triton?' The tuned run also switched to Triton attention.':'';
  return `<h3>vLLM · ${formatButton(first,F[first.f].n)}</h3>
    <p class="lead">PureTensor compared the defaults with ${esc(method)}. Each rate is the median of five
      runs after two warmups, with up to 1,024 output tokens.${also} The custom prompt differs from the two standard LocalMaxxing prompts.
      Select a rate to inspect the run.</p>
    <div class="wrap">${pairTable('vLLM · PureTensor · tok/s',['Prompt','Base tok/s','Tuned tok/s'],body)}</div>`;
}
function metalMtpComparison(rows) {
  const drafts=rows.filter(r=>r.draft);
  const speed=r=>external(SRC[r.src][1],exact(r.tps));
  const body=drafts.map(r=>`<tr><td>${formatButton(r,F[r.f].n)}</td>
    <td>${speed(rows.find(x=>x.f===r.f && !x.draft))}</td><td>${speed(r)}</td></tr>`);
  return `<h3>M5 Max · built-in MTP</h3>
    <p class="lead">One contributor tested 256-token replies in llama.cpp b12340 with Q4_0 KV and the embedded prediction head.
      The notes give a 131,072-token window. The form lists 2,048. Raw timing logs and acceptance counts are missing.</p>
    <div class="wrap">${pairTable('Qwen3.8 · M5 Max · tok/s',['Target','Off tok/s','MTP × 2 tok/s'],body)}</div>`;
}
// Separate decode from prompt processing, changes in routing and tests
// with artificial memory limits. Link each comparison to the actual rows.
function abyssComparison(rows) {
  if (S.e!=='abyss') return '';
  const find=src=>rows.filter(r=>r.abyssTrial && r.src==='abyss'+src);
  const rate=r=>r.onlyRange ? r.range.map(exact).join('–') : exact(r.tps);
  const table=(title,intro,headers,items,sources)=>{
    const sourceLinks=sources.map(id=>link('abyss'+id)).join(' · ');
    return `<section class="abyss-results"><h3>${title}</h3><p class="lead">${intro}</p>
      <div class="wrap">${pairTable(title+' · tok/s',headers,items.map(cells=>'<tr>'+
        cells.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>'))}</div>
      <p class="lead">${sourceLinks} · <a href="audit/abyss.csv" download>Download trials</a></p></section>`;
  };
  if (S.h==='rtx3090' && S.m==='glm54' && cur.f==='abglm5') {
    // Keep the 14,169-token pair even though it falls between the advanced
    // context presets. The repeat with 8,277 cached tokens stays separate.
    const trials=find('Rerun').filter(r=>usableTiming(r) && r.denseTier===1);
    const before=r=>find('Rerun').find(x=>x.ctx===r.ctx && x.denseTier===0);
    const pair=(r,key)=>exact(before(r)[key])+' → '+exact(r[key]);
    return table('GLM-5.4 · RTX 3090 with Q5_K overlay',
      'One RTX 3090, 256 GB RAM and 46 CPU threads. Stock weights fell short of four expert slots per layer. The tester converted 546 dense tensors. These pairs show the dense prefill tier off and on in v1.3.302. Prompt processing benefits most.',
      ['Prompt tokens','First token (s)','Decode tok/s'],trials.map(r=>
        [r.ctx.toLocaleString('en-US'),pair(r,'firstText'),pair(r,'tps')]),['Overlay','Rerun']);
  }
  if (S.h!=='rtx5090') return '';
  if (S.m==='ink' && ['atadq4k','q4xl'].includes(cur.f)) {
    const readings=find('InkLimits');
    const base=readings.filter(r=>r.limitGB);
    const code=readings.filter(r=>r.work==='coding');
    const speed=(f,limit)=>rate(base.find(r=>r.f===f && r.limitGB===limit));
    const headers=['GPU budget','AD-Q4_K','UD-Q4_K_XL'];
    const items=[32,16,12].map(gb=>[gb===32?'Full 5090':gb+' GB limit',
      speed('atadq4k',gb),speed('q4xl',gb)]);
    const picks=['atadq4k','q4xl'].map(f=>formatButton(base.find(r=>r.f===f),F[f].n)).join(' · ');
    return table('Inkling 2 Mini · VRAM limits',
      'Abyss generated 512 tokens after a 4,030-token prompt. Each cell is the median of three runs in tok/s. '+
      'The 16 and 12 GB limits were applied to the same 5090. Only the full run counts toward a card’s speed.',
      headers,items,['InkLimits'])+
      `<p class="lead">The smaller AtomicChat file kept more experts in VRAM. At the 12 GB limit
        it hit 89.2% of the time, compared with 85% for Unsloth. Unsloth tracked the Q8_0
        reference more closely, with KL 0.0058 vs 0.0108.</p>
      <p class="lead">On a separate code test, AD-Q4_K went from ${rate(code[0])} to ${rate(code[1])}
        tok/s with the ${external(companionURL(companionsOf('abyss','ink')[0]),'old-layout DSpark file')}.
        The authors reported identical output. ${picks}</p>`;
  }
  if (S.m==='mflash') {
    const results=find('Flash');
    return table('Mistral 5 Flash · original IQ2_XXS',
      'The RTX 5090 used a 60 GB RAM tier and NVMe. Skipping two or three disk experts per token raised divergence from 0.055 to 0.096. Only full routing counts toward the reported rate. The installer requires the original first shard. Abyss gives no IQ2_XS timing.',
      ['Task','Full tok/s','Skip tok/s'],['Japanese','Code'].map(task=>
        [task,...results.filter(r=>r.test.startsWith(task)).map(rate)]),['Flash']);
  }
  if (S.m==='glm54') {
    const hot=find('Elastic'), disk=find('GLM');
    return table('GLM-5.4 · where the experts fit',
      'With 192 GB RAM, every expert was in memory. With 121 GB and a 60 GB RAM tier, chat ran at '+
      rate(disk[0])+' tok/s while skipping disk experts. Repeating one prompt gave '+rate(disk[2])+
      ' tok/s with skipping and '+rate(disk[1])+' without it. These disk tests are excluded from ranking.',
      ['192 GB RAM','Fixed KV','Elastic KV'],['Japanese','Code','Chat after 19K'].map(task=>
        [task,...hot.filter(r=>r.test.startsWith(task)).map(rate)]),['Elastic','GLM']);
  }
  if (S.m==='ds41') {
    const results=find('ISTA');
    return table('DeepSeek 1214 · ISTA and DSpark',
      'Geometric mean decode across six answers on an RTX 5090 with 192 GB RAM. Lower perplexity means better prediction on the same 11,999 tokens. Both files use the IQ4_NL lookup table.',
      ['Quant · perplexity','Base tok/s','DSpark tok/s'],['gsiq1s','gsiq1m'].map(f=>{
        const pair=results.filter(r=>r.f===f);
        return [formatButton(pair[0],F[f].n)+'<small>'+pair[0].perplexity+'</small>',...pair.map(rate)];
      }),['ISTA']);
  }
  if (S.m==='muse30') {
    const paired=find('Muse');
    return table('Muse Glimmer · same file on two engines',
      'Generation in tok/s after a short prompt. Abyss used n-gram drafting. The reference used llama-bench. Select a quant to inspect the results.',
      ['Quant','Abyss','llama.cpp'],paired.filter(x=>x.e==='abyss').map(x=>
        [formatButton(x,F[x.f].n),rate(x),rate(paired.find(r=>r.e==='llama' && x.f===r.f))]),['Muse']);
  }
  if (S.m==='qwen4' && find('Q4').some(r=>r.f===cur.f && usableTiming(r))) {
    const results=find('Q4').filter(r=>r.f===cur.f && usableTiming(r) && !r.otherProtocol);
    return table('Qwen4 · '+esc(F[cur.f].n),
      'Each rate averages two greedy generations on an RTX 5090 with a 32K window. The benchmark generated 512 tokens per request. Code and Japanese are shown separately in tok/s.',
      ['Method','Japanese','Code'],[...new Set(results.map(r=>r.method))].map(method=>{
        const match=work=>rate(results.find(r=>r.method===method && r.work===work));
        return [esc(method),match('conversation'),match('coding')];
      }),['Q4']);
  }
  if (S.m==='gem26' && cur.f==='q4xl') {
    const results=find('GemMTP');
    return table('Gemma 4 26B · MTP by task',
      'Abyss served 400 tokens on one RTX 5090. Chat supplies the speed for this quant. Copying supplied text and producing JSON can be much faster.',
      ['Task','Base tok/s','MTP tok/s'],['Japanese','Chat','Code','JSON','Editing'].map(label=>
        [label,...results.filter(r=>r.test.startsWith(label)).map(rate)]),['GemMTP']);
  }
  if (S.m==='qwen27' && cur.f==='q4xl') {
    const results=find('Dense').filter(r=>r.e==='abyss' && r.f===cur.f);
    return table('Qwen3.8 27B · limited VRAM',
      'All tests used the same RTX 5090. The author reduced available VRAM to test CPU offload. Only the full 32 GB result counts toward the speed for this card.',
      ['VRAM','Base tok/s','MTP tok/s'],[32,16,12,8].map(gb=>{
        const pair=results.filter(r=>r.limitGB===gb);
        return [gb+' GB',rate(pair.find(r=>!r.draft)),rate(pair.find(r=>r.draft))];
      }),['Dense']);
  }
  return '';
}
function kimiComparison() {
  const [old,current]=KIMI_SUMMARY;
  const cell=(now,before,digits=2)=>`<td><b>${now.toFixed(digits)}</b><small>${before.toFixed(digits)}</small></td>`;
  const rows=KIMI_TIMES.map(([file,language,prompt,count,first,rate,wall,nFirst,nRate,nWall])=>
    `<tr><td>${external(KIMI_STUDY+file+'.csv',language)}<small>${prompt.toLocaleString('en-US')} in · ${count.toLocaleString('en-US')} out</small></td>
     ${cell(nFirst,first)}${cell(nRate,rate,3)}${cell(nWall,wall)}</tr>`);
  return `<section class="colibri-results kimi">
    <h3>Kimi K3.1 Pro · RTX 4090</h3>
    <p class="lead">${external(KIMI_STUDY+'README.md','CyberRSR')} tested a Windows fork with DSpark, a Ryzen 9 7950X3D, 192 GiB of RAM and three SSDs serving experts. A fourth drive held the checkpoint.
      The last two rows cover eight complete answers per build. With r40, 9,704 tokens took ${current[3].toLocaleString('en-US')} s to generate, or <b>${current[1]} tok/s</b>.
      The previous build reached ${old[1]} tok/s. The mean wait for the first token fell from ${old[2]} to ${current[2]} s.</p>
    <p class="lead"><b>r40</b> appears above r39 in each cell. Each task ran four times per build. First token and total time include program startup. Generation speed excludes startup and prompt processing.</p>
    <div class="wrap">${pairTable('CyberRSR r40 above r39',['Coding task','First token (s)','Gen tok/s','Total (s)'],rows)}</div>
    <p class="lead">${external(KIMI_STUDY+'quality.csv','Four output checks')} matched r39 across 6,886 rows of logits.
      <a href="audit/kimi.csv" download>Download 40 timed runs</a> · ${openTab('setup','Windows setup')}</p>
  </section>`;
}
function colibriComparison(rows) {
  if (cur.f==='kmx40') return kimiComparison();
  const set=rows.filter(r=>r.coliTrial && r.f===cur.f);
  if (!set.length) return '';
  const links=[...new Set(set.map(r=>r.src))].map(link).join(' · ');
  const table=(title,intro,headings,items,extra='')=>{
    const tests=items.map(cells=>'<tr>'+cells.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>');
    return `<section class="colibri-results"><h3>${title}</h3><p class="lead">${intro}</p>
      <div class="wrap">${pairTable(title,headings,tests)}</div><p class="lead">${extra}${links} ·
      <a href="audit/colibri.csv" download>Download trials</a></p></section>`;
  };
  const rate=r=>r.onlyRange ? r.range.map(exact).join('–') : (r.approx?'≈':'')+exact(r.tps);
  if (set.some(r=>r.coliDepth)) {
    const labels=['Short','3K'];
    const groups=grouped(set,r=>r.backend+(r.draft?' + MTP':''));
    const primary=cur.report?.rows||[];
    const speed=rs=>rs.length?`<b>${exact(median(rs.map(r=>r.tps)))}</b><small>${rs.length} ${rs.length===1?'run':'runs'}</small>`:'—';
    const items=[...groups].map(([label,rs])=>[esc(label)+(rs.some(r=>primary.includes(r))?'<small>Selected</small>':''),
      ...labels.map(size=>speed(rs.filter(r=>r.coliDepth===size)))]);
    const detail=S.m==='flash'?'Two GPUs were installed. Only tests with one active card are included.':
      'The faster short-prompt median for each drafting mode supplies the comparison. The same backend can be slower on another GPU.';
    const other=S.m==='qwen4'&&S.h!=='rtx3060'?
      `<a href="${esc(setupLink({...cur,h:S.h==='rtx3080'?'rtx3090':'rtx3080'},{tab:'src'},''))}">Compare on the RTX ${S.h==='rtx3080'?'3090':'3080 10 GB'}</a> · `:'';
    return table('Colibri · backend and prompt length',
      `Median generation tok/s for 128 output tokens. Short inputs are around 400 tokens. Warmups are excluded. ${detail}`,
      ['Backend','Short','3K'],items,other);
  }
  if (S.m==='kimi' && S.h==='m5max') {
    const tests=set.filter(r=>r.loaders);
    return table('Kimi K3.1 Pro · M5 Max',
      'The owner measured 0.18–0.26 tok/s on 128 GB with a 4 TB external SSD, a 44 GB expert cache and a Metal restore patch. The first token took 60 s for 29 input tokens. The thread tests below used just four output tokens, twice per setting. They stay separate from the reported range.',
      ['Load threads','SSD GB/s','Gen tok/s'], tests.map(r=>[r.loaders,r.readGBs.toFixed(2),r.tps.toFixed(3)]),
      external(SRC.coliTest8119635405[1],'Maintainer’s explanation')+' · '+
        external('https://github.com/JustVugg/colibri/pull/3637','Patch')+' · ');
  }
  if (S.h==='laptop4070' && S.m==='flash' && cur.f==='fp8') {
    const modes=grouped(set,r=>r.coliArm+' · '+r.expertCap);
    return table('Flash-Next FP8 · Vulkan placement',
      'The RTX 4070 Laptop had 8 GB of VRAM and 32 GB of system memory. Each pass is a median over four different prompts with 128 outputs. The main result uses the expert tier alone at the standard cap of 16 experts per layer.',
      ['Mode · cap','Pass 1','Pass 2'],[...modes].map(([k,rs])=>[esc(k),...rs.map(rate)]),
      external('https://github.com/JustVugg/colibri/pull/1949','Vulkan default change')+' · ');
  }
  if (S.h==='rtx3080' && S.m==='qwen27') {
    const tests=set.filter(r=>r.window===32768);
    return table('32K window · RTX 3080 10 GB',
      'These are engine rates for 200 output tokens. At 32K, v2.3.0 reserved extra memory and disabled MTP. The maintainer confirmed a fix in v2.4.0. The main result comes from the 16K window, where the issue did not occur.',
      ['Version · setup','MTP','Gen tok/s'],tests.map(r=>[esc(r.ver)+'<small>'+esc(r.test.split(' · ')[1])+'</small>',r.draft?'On':'Off',rate(r)]),
      external('https://github.com/JustVugg/colibri/pull/3283','Placement fix')+' · ');
  }
  if (set.some(r=>r.ttft)) {
    const inputs=set.filter(r=>r.ttft).sort((a,b)=>a.ctx-b.ctx);
    const intro=S.m==='nano'?'The RTX 4070 test streamed experts from NVMe under WSL2 with 27 GB available.':
      'Only the RTX 3090 ran the model. The second card was idle. The MTP gate chose how many tokens to draft.';
    return table('Colibri · time to first token',intro+' Each row shows the first token delay and the generation rate separately.',
      ['Input · output','First token','Gen tok/s'],inputs.map(r=>[r.ctx.toLocaleString('en-US')+' · '+r.outputTokens,
        exact(r.ttft)+' s',rate(r)]));
  }
  return '';
}
function basaltOwnerTests(rows) {
  const byID=new Map(rows.filter(r=>r.community).map(r=>[r.id,r]));
  const groups=BASALT_PAIRS.filter(([,,ids])=>ids.some(id=>byID.get(id)?.f===cur.f))
    .sort((a,b)=>b[2].length-a[2].length || b[1].localeCompare(a[1]));
  if (!groups.length) return '';
  const render=([owner,date,ids,sha],index)=>{
    const runs=ids.map(id=>byID.get(id));
    const r=runs[0];
    const title=esc(owner)+' · '+esc(date)+' · '+r.watts+' W'+(r.h==='spark'?' label':'')+
      (groups.some(([user,day,other])=>user===owner && day===date && ids!==other)?' · '+r.hostGiB+' GiB visible':'');
    const items=runs.map(x=>{
      const format=[5896,4719].includes(x.pr) ? `<small>${esc(x.reportedQuant)}</small>` : '';
      return `<tr class="${x.f===cur.f?'me':''}"><td>${formatButton(x,F[x.f].n)}${format}</td>
        <td>${external(SRC[x.src][1],exact(x.tps))}</td><td>${exact(x.prose)}</td></tr>`;
    });
    const body=`<p class="lead">Basalt ${external(releaseURL('basalt',sha),r.commit)} · ${esc(r.kv.toUpperCase())} KV</p>
      <div class="wrap">${pairTable(owner+' · '+date+' · '+r.commit+' · '+r.hostGiB+' GiB · chat and prose in tok/s',
        ['Quant','Chat','Prose'],items)}</div>`;
    return index?`<details><summary>${title}</summary>${body}</details>`:`<h4>${title}</h4>${body}`;
  };
  const label=groups.some(([,,ids])=>ids.some(id=>[5896,4719].includes(byID.get(id).pr))) ?
    `<p class="lead">The <a href="audit/stq-formats.csv" download>expert layouts</a> match N50 to STQ 3.00
      and N64 to STQ 4.00 in the standard Qwen4 collection. The reports identify the format and omit file hashes.</p>`:'';
  return `<section class="abyss-results basalt-owners"><h3>${esc(name(S.h))} · paired runs</h3>
    <p class="lead">Each table compares one contributor’s runs on the same day, with matching hardware,
      engine revision and benchmark flags. Rates are in tok/s. Open a chat rate for the raw run.
      The main result includes other contributors when available.</p>
    ${groups.map(render).join('')}${label}
    <p class="lead"><a href="audit/basalt-pairs.csv" download>Download all paired runs</a></p></section>`;
}
function basaltWorkloads() {
  const b=BASALT_TESTS;
  const csv='<a href="audit/basalt-tests.csv" download>Download all four tests</a>';
  const source=i=>link('basaltIssue'+i);
  const table=(name,head,data)=>`<div class="wrap">${pairTable(name,head,
    data.map(row=>'<tr>'+row.map(cell=>`<td>${esc(String(cell))}</td>`).join('')+'</tr>'))}</div>`;
  if (S.h==='laptop5090' && S.m==='qwen4' && cur.f==='bgnv') {
    const depth=b.depth.map(([kv,,length,,first,speed])=>
      [length,kv.startsWith('int8,')?'INT8*':kv.toUpperCase(),first==='-'?'—':first+' s',speed]);
    return `<section class="abyss-results basalt-tests"><h3>RTX 5090 Laptop · two Basalt releases</h3>
      <p class="lead">On a 175 W laptop, short chat reached 290 tok/s on v0.12.0. At 216K tokens,
        generation with a warm cache slowed 14.1%. The same Windows laptop ran both versions
        with INT8 KV and all experts in VRAM. ${source(6046)}</p>
      ${table('Qwen4 NVFP4 · Basalt versions',['Test','v0.11.0','v0.12.0'],b.versions)}
      <p class="lead">Rates in tok/s. The first three rows show short tests, with two runs on v0.11.0.
        Cold time measures the wait for the first token. The release comparison stays separate from the
        community chat median.</p>
      <details><summary>Cache precision and context depth</summary>
        <p class="lead">On another 175 W laptop the official file reached 293 tok/s in the standard chat test.
          For the recall test below the owner enabled a control vector on layers 12–29. The model found
          all three hidden numbers on each of eight prompts, one trial per setting. ${source(1449)}</p>
        ${table('Qwen4 NVFP4 · recall',['Depth','KV','First token','tok/s'],depth)}
        <p class="lead">* The final run used a 1M window with 65,536 tokens resident. FP16 used 128K.
          All other rows used 256K. At 249K the NVFP4 cache gave faster output and a longer wait.</p>
        ${table('Short chat · control vector enabled',['KV allocation','Chat','Prose'],
          b.resident.map(([cache,chat,,prose])=>[cache.replace('kv-resident 65536','64K resident'),chat,prose]))}
        <p class="lead">Short tests in tok/s with the same control vector. The window sets capacity.
          It does not indicate how long the prompt was.</p>
      </details><p class="lead">${csv}</p></section>`;
  }
  if (S.h!=='rtx5080') return '';
  const qwen=S.m==='qwen4' && cur.f==='bgnv';
  if (!qwen && !(S.m==='gem26' && cur.f==='bnvfp4f8')) return '';
  const next={...cur,m:qwen?'gem26':'qwen4',f:qwen?'bnvfp4f8':'bgnv'};
  const alternate=`<a href="${esc(setupLink(next,{tab:'src'},''))}">See the ${qwen?'Gemma translation':'Qwen4 judging'} test</a>`;
  const test=qwen ? `<h3>RTX 5080 · judging translations</h3>
    <p class="lead">One owner compared 9,464 lines with four clients. With other apps open,
      about 8 GiB of experts were read from SSD. Closing those apps let the rest stay in RAM.
      ${source(5197)}</p>
    ${table('Qwen4 · four clients',['Tier','Median','Total','Req/min'],
      b.judge.map(([place,median,,,total,rpm])=>[place,median,total,rpm]))}
    <p class="lead">Median and total output are in tok/s. The median is per request. The middle 80% ran at ${b.judge[0][2]}–${b.judge[0][3]} on SSD
      and ${b.judge[1][2]}–${b.judge[1][3]} in RAM. Some clients were idle early in the SSD test,
      which widens the gap in total output.</p>` :
    `<h3>RTX 5080 · translating subtitles</h3>
    <p class="lead">Each run lasted two minutes. Three slots finished the most requests.
      Four generated more tokens per second, and paused running requests 28 times. ${source(5261)}</p>
    ${table('Gemma 4 · subtitle translation',['Slots','Total tok/s','Requests','Pauses'],
      b.slots.map(([slots,total,n,,,interruptions],i)=>[i===0?'2*':slots,total,n,interruptions]))}
    <p class="lead">* Another app occupied VRAM during the first test. For the other three runs
      about a quarter of the experts stayed outside the GPU.</p>`;
  return `<section class="abyss-results basalt-tests">${test}
    <p class="lead">Basalt v0.10.0 · Windows · 250 W. Concurrent workloads are excluded from the
      single-chat rate. ${alternate} · ${csv}</p></section>`;
}
function geforceStudy(rows) {
  const trials=rows.filter(r=>r.geforceTest);
  if (!trials.some(r=>r.e===S.e && r.f===cur.f)) return '';
  const rate=(r,field='tps')=>r?external(SRC[r.src][1],exact(r[field])):'—';
  const study=(title,body)=>`<section class="abyss-results basalt-tests geforce-tests">
    <h3>${esc(title)}</h3>${body}
    <p class="lead"><a href="audit/geforce.csv" download>Download the RTX 50 test logs as CSV</a></p></section>`;
  if (S.h==='rtx5070' && S.m==='qwen4') {
    const comparison=(window,settings)=>pairTable('Basalt STQ v4 · '+window/1024+'K window',
      ['Test','Story','Code'],settings.map(([key,name])=>{
        const result=task=>trials.find(r=>r.work===task && r.window===window && r.setting===key);
        return `<tr><td>${name}</td><td>${rate(result('prose'))}</td><td>${rate(result('coding'))}</td></tr>`;
      }));
    const core=[['think-off','Thinking off'],['think-on','Thinking on']];
    return study('RTX 5070 Ti · story vs. code',`<p class="lead">Basalt 0.12.0 · STQ 4.00 v4 · 128K window.
      The headline uses the short story prompt with thinking off. Generating code ran about twice as fast.</p>
      ${comparison(131072,[...core,['32K','32K prompt'],['64K','64K prompt'],['110K','110K prompt'],['long','Long reply']])}
      <p class="lead">Median decode tok/s across three runs per task. The long reply ran once with 6,905 story
        tokens and 10,000 code tokens. Long prompts and replies used thinking off.</p>
      <details><summary>Same short prompts with a 64K window</summary>${comparison(65536,core)}</details>`);
  }
  if (S.h==='laptop5070ti' && S.m==='qwen4') {
    const methods=[['off','Off'],['dflash2','DFlash2'],['mtp','MTP']];
    const fixtures=methods.map(([mode,name])=>{
      const r=trials.find(x=>x.src==='geFixture'+mode);
      return `<tr><td>${name}</td><td>${rate(r)}</td><td>${rate(r,'prose')}</td></tr>`;
    });
    const warm=[8,16,32,64,128,256,512].map(k=>{
      const cells=methods.map(([mode])=>rate(trials.find(r=>r.window===k*1024 && r.ladder===mode)));
      return `<tr><td>${k}K</td>${cells.map(cell=>`<td>${cell}</td>`).join('')}</tr>`;
    });
    return study('RTX 5070 Ti Laptop · drafting',`<p class="lead">One 12 GB laptop · Basalt 0.7.2 · NVFP4.
      Average decode tok/s from three runs per English task. The main comparison uses the separate
      ${link('geLaptopCommunity')} run alongside other contributors.</p>
      ${pairTable('English test prompts',['Draft','Chat','Prose'],fixtures)}
      <details><summary>Which method was faster at long context?</summary>
        <p class="lead">One Russian summary per setting with cached input, INT8 KV and a 512-token limit.
          The first column is allocated context. A dash means the author skipped that test.</p>
        ${pairTable('Warm summary · tok/s',['Window','Off','DFlash2','MTP'],warm)}
        <p class="lead">The author tested MTP later. All 21 completed configurations found a hidden code in
        the document. Four larger configurations failed, including the standard 1M window with INT8 KV.
        The CSV includes each failure. The simulator compares contexts through 256K.</p>
      </details>
      <p class="lead">Measurements by ${external('https://agmind.ai','AGmind Systems Lab')} ·
        ${external('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')} · regrouped and rounded.</p>`);
  }
  if (S.h==='rtx5050' && S.m==='flash') {
    const clean=trials.filter(usableTiming);
    const probe=clean.map(r=>`<tr class="${r.f===cur.f && r.e===S.e?'me':''}">
      <td>${formatButton(r,ENG[r.e].n+' · '+F[r.f].n)}</td>
      <td>${rate(r)}</td><td>${exact(r.client)}</td></tr>`);
    const skipped=trials.find(r=>!usableTiming(r));
    return study('RTX 5050 · engine vs. client',`<p class="lead">8 GB GPU · 31 GiB visible RAM · NVMe.
        One 72-token prompt and 300 generated tokens. Client tok/s includes prompt processing and waiting.</p>
      ${pairTable('Flash-Next · tok/s',['Build','Decode','Client'],probe)}
      <p class="lead">Strata used a tuned cache with full expert routing. Its ${rate(skipped)} tok/s run
        skipped experts and hit the token limit while thinking, so it is excluded. These timings only
        measure speed. The logs do not establish answer quality.</p>`);
  }
  if (S.h==='rtx5070-12gb' && S.m==='flash') {
    const r=trials.find(x=>x.src==='geReserve');
    return `<h3>RTX 5070 · low memory reserve</h3><p class="lead">The default test failed to start for
      ${link(r.src)}. Setting <code>--vram-reserve-mib 256</code> on this 12 GB card produced
      ${exact(r.tps)} tok/s in chat, ${exact(r.prose)} in prose and ${exact(r.structured)} in structured output.
      The custom reserve keeps these results separate from standard runs.</p>`;
  }
  if (S.h==='rtx5070-12gb' && S.m==='qwen4') {
    const matches=trials.filter(r=>r.stream5070);
    const configs=[...new Set(matches.map(r=>r.stream5070))];
    const groups=configs.map(key=>matches.filter(r=>r.stream5070===key))
      .sort((a,b)=>b[0].tps-a[0].tps);
    const build=r=>ENG[r.e].n+' · '+F[r.f].n;
    const lines=groups.map(group=>{
      const runs=group.filter(r=>r.ctx===921);
      const r=runs[0];
      return `<tr class="${r.e===S.e && r.f===cur.f?'me':''}">
        <td>${formatButton(r,build(r))}</td><td>${esc(r.method||'Off')}</td>
        <td>${runs.map(x=>rate(x)).join('<br>')}</td></tr>`;
    });
    const lengths=groups.map(group=>{
      const r=group[0];
      return group.filter(x=>x.ctx>921).map(x=>`<tr><td>${esc(ENG[x.e].n)}<small>${esc(r.method||'Off')}</small></td>
        <td>${x.ctx.toLocaleString('en-US')}</td><td>${rate(x)}</td></tr>`).join('');
    });
    const tune=trials.filter(r=>r.tune5070===6);
    return study('RTX 5070 · the same coding prompt',`<p class="lead">12 GB · Ryzen 7 5800X3D · 32 GB RAM.
        One user asked each setup for a Python function. The client timed generation after the first token,
        with thinking off, 921 input tokens and 300 output tokens.</p>
      ${pairTable('Client decode · 921 tokens',['Build','Draft','tok/s'],lines)}
      <p class="lead">The two llama.cpp runs in ${external(SRC.geMartSettings[1],'mart-dore’s study')} used the same settings.
        The main speed can include other contributors and workloads. These tests did not compare answer quality.</p>
      <details><summary>Longer prompts and lookup table</summary>
        <p class="lead">The logs show different input lengths at larger sizes, even though all three engines
          reserved 256K. These are the actual prompt counts from the single-request CSV.</p>
        ${pairTable('Larger prompts · client decode',['Engine','Input','tok/s'],lengths)}
        <p class="lead">The author separately reported 122 tok/s at about 203K input with Basalt.
          The llama.cpp run paired ${external(fileURL(PACK.qwen4.gs3iq4),'ISTA IQ3_XXS')} with
          ${external(fileURL(PACK.qwen4.gs3iq4,true),'Unsloth’s IQ4_NL lookup table')}. A separate
          MTP test reached ${tune.map(r=>rate(r)).join(', ')} tok/s at about 1K, 14K and 54K respectively.
          The author omitted the MTP filename, so Setup links a compatible example.</p>
      </details>`);
  }
  return '';
}
function sparkQuantTest(rows) {
  if (S.h!=='spark' || S.m!=='qwen27' || S.e!=='vllm') return '';
  const group=rows.filter(r=>r.spark27);
  const hit=(tag,work='conversation')=>group.find(r=>r.spark27===tag && r.work===work);
  const value=r=>external(SRC[r.src][1],exact(r.tps));
  const label=q=>formatButton({e:'vllm',f:q.build},F[q.build].n);
  const title=q=>q.build===cur.f?'me':'';
  const scores=SPARK_QUALITY.map(q=>{
    const tag=group.find(r=>r.f===q.build && r.spark27.startsWith('Q-')).spark27;
    return `<tr class="${title(q)}"><td>${label(q)}</td><td>${value(hit(tag))}</td>
      <td>${external(q.fidelity,q.top1_matches+'/'+q.positions)}</td></tr>`;
  });
  const tasks=SPARK_QUALITY.map(q=>`<tr class="${title(q)}"><td>${label(q)}</td>
    <td>${external(q.checks,q.reasoning+'/24')}</td><td>${q.code}/8</td></tr>`);
  const draft=[['st3-spec0-ladder','Off'],['Q-unsloth-nvfp4','MTP × 3 · NGC'],['P6-mtp3-probes','MTP × 3'],
    ['P6-dflash2k4-probes','DFlash2 × 4'],['P6-dflash2-probes','DFlash2 × 7']].map(([tag,method])=>
      `<tr><td>${method}</td>${['conversation','prose','coding'].map(w=>`<td>${value(hit(tag,w))}</td>`).join('')}</tr>`);
  const depth=[1,4,16,64,128].map(k=>{
    const read=m=>value(group.find(r=>r.pairedDepth===k*1024 && r.method===m));
    return `<tr><td>${k}K</td><td>${read('MTP')}</td><td>${read('DFlash2')}</td></tr>`;
  });
  return `<section class="abyss-results basalt-tests spark-quants"><h3>DGX Spark · speed and token agreement</h3>
    <p class="lead">Same machine, three MTP steps and vLLM on NVIDIA’s 26.07 image. Each chat speed is
      the median of three runs in tok/s. Agreement counts how often a quant and BF16 chose the same top token.</p>
    ${pairTable('Qwen3.8 27B · NGC MTP',['Quant','Chat','Agreement'],scores)}
    <p class="lead">This small test covered prose, code, math and Chinese. Matching all 69 positions
      doesn’t guarantee equal quality on other prompts.</p>
    <details><summary>Reasoning and coding scores</summary>
      ${pairTable('Qwen3.8 · correct answers',['Quant','Reasoning','Code'],tasks)}
      <p class="lead">All six passed the eight code tests. The authors tested 24 reasoning questions.
        The ranking gives the small token sample limited weight.</p>
    </details>
    <details ${cur.f==='unsnv'?'open':''}><summary>Unsloth NVFP4 · draft methods</summary>
      <p class="lead">The first two rows used NVIDIA’s vLLM image. The last three used upstream vLLM.
        The main comparison can pick the faster DFlash2 run.</p>
      ${pairTable('Unsloth · median tok/s',['Draft','Chat','Essay','Code'],draft)}
      <p class="lead">At longer inputs the author measured one 300-token summary per method.
        Both runs used the same target length and a fresh prefix. Input counts differed by at most two tokens.</p>
      ${pairTable('Upstream · 300 tokens',['Target','MTP × 3','DFlash2 × 7'],depth)}
    </details>
    <p class="lead">${external(QUALITY_SOURCES.spark27[2],'E. Meazzo’s study')} ·
      <a href="audit/spark-vllm.csv" download>Speed CSV</a> · <a href="audit/spark-quality.csv" download>Quality CSV</a></p></section>`;
}
function labTests(rows) {
  const eligible=rows.filter(r=>r.labRun && usableTiming(r));
  if (!eligible.some(r=>r.e===S.e && r.f===cur.f)) return '';
  const nano=S.m==='nano', source='https://github.com/NandoTheessen/local-ai-benchmarks/blob/'+
    SRC[eligible[0].src][1].split('/blob/')[1].split('/results/')[0]+'/MASTER_REPORT.md';
  const entries=[...grouped(eligible,r=>r.labRun).values()].filter(rs=>rs.some(r=>
    r.labTask==='story_500w' || r.labTask==='short_qa'));
  const run=rs=>rs.find(r=>r.labTask==='story_500w') || rs[0];
  const use=rs=>tupleKey(run(rs))===tupleKey(cur);
  entries.sort((a,b)=>Number(use(b))-Number(use(a)) || run(b).tps-run(a).tps);
  const repeated=grouped(entries,rs=>[tupleKey(run(rs)),run(rs).method].join('/'));
  const tasks=[...(nano?['short_qa']:[]),'story_500w','breakout_3k'];
  const rates=(rs,client=false)=>tasks.map(task=>{
    const r=rs.find(x=>x.labTask===task), rate=client?r?.labClient:r?.tps;
    return '<td>'+(rate ? external(SRC[r.src][1],exact(rate)):'—')+'</td>';
  }).join('');
  const table=(rows,client)=>pairTable(name(S.h)+(client?' · client':' · server')+' tok/s',
    ['Engine & quant',...(nano?['Q&A']:[]),'Story','Code'],rows.map(rs=>{
      const r=run(rs), id=[tupleKey(r),r.method].join('/');
      const title=esc(ENG[r.e].n+' · '+F[r.f].n);
      const draft=r.noProposals?'DMTP5*':r.method||'Drafting off';
      const trial=r.e==='ninfer'?(r.ssdExperts?' · NVMe experts':nano?' · Host experts':' · '+r.kvType+' KV'):
        repeated.get(id).length>1?(r.labSummary?' · PC 2':' · PC 1'):'';
      const href=setupLink({...r,simple:true},{tab:'src'},'');
      const flag=r.labSummary?' · summary':'';
      return `<tr><td>${use(rs)?'<b>'+title+'</b>':'<a href="'+esc(href)+'">'+title+'</a>'}
        <small>${esc(draft+trial+flag)}</small></td>${rates(rs,client)}</tr>`;
    }));
  const raw=entries.filter(rs=>!run(rs).labSummary);
  const quality=LAB_SCORES.filter(x=>x.m===S.m);
  const scoreTable=pairTable('Independent task scores',['Engine & quant','HumanEval','AIME 2024'],quality.map(x=>
    `<tr><td>${esc(ENG[x.e].n+' · '+F[x.f].n)}</td><td>${x.passed}/${x.total}</td>
      <td>${x.trials?x.correct+'/'+x.trials:'—'}</td></tr>`));
  const auto=eligible.find(r=>r.labAutoKV);
  return `<section class="abyss-results basalt-tests lab-tests"><h3>${esc(name(S.h))} · generation by task</h3>
    <p class="lead">${external(source,'NandoTheessen')} tested ${nano?'a short question, ':''}a 500-word story and a game coding prompt.
      Each number opens one result in generated tok/s. Runs use the same GPU model. Hosts and output lengths can differ.</p>
    ${table(entries,false)}
    ${eligible.some(r=>r.e==='ninfer')?`<p class="lead">The NInfer-all results use ${nano?
      'MXFP4 with experts in system RAM or on NVMe. The default comparison favors RAM.':
      'a token embedding in system RAM. Each row names the KV cache format.'}
      The benchmark does not specify the engine release.</p>`:''}
    ${auto?`<p class="lead">Basalt peaked at ${(auto.labPeak/1024).toFixed(2)} GiB with automatic INT8 cache placement
      and drafting ${auto.draft?'on':'off'}. The 512K setting is the maximum context for this run.</p>`:''}
    ${eligible.some(r=>r.noProposals)?'<p class="lead">* The IQ3_S test requested DMTP5. The server logged zero proposed tokens.</p>':''}
    ${eligible.some(r=>r.method==='Suffix')?`<p class="lead">${external(docsURL('strata','docs/MUSE_GLIMMER.md'),'Suffix lookahead')}
      reuses matching text. These runs had DFlash2 switched off.</p>`:''}
    ${!nano && eligible.some(r=>r.e==='llama' && r.method==='DFlash2')?`<p class="lead">The benchmark names the Q4_K draft without a file hash.
      The llama.cpp download at test time was 1.88 GB. Strata pins an earlier 1.65 GB revision with the same filename.</p>`:''}
    ${raw.length?`<details><summary>What the client received</summary>
      <p class="lead">Client tok/s for the same requests. Summary-only tests lack a separate client reading.</p>
      ${table(raw,true)}</details>`:''}
    <details><summary>How the quants scored</summary>
      <p class="lead">Separate tests of the same model. HumanEval counts coding tasks passed.
        AIME counts correct answers on 30 math problems${nano?' across three seeds':''}.
        One or two answers can change the order.</p>
      ${scoreTable}
      <p class="lead">A dash means the result was unavailable. The simulator treats these small samples as context
        and does not rank builds by the task counts alone.</p></details>
    <p class="lead"><a href="audit/home-lab.csv" download>Test logs CSV</a> ·
      <a href="audit/home-lab-quality.csv" download>Task scores CSV</a></p></section>`;
}
function strataTests(rows) {
  const eligible=rows.filter(r=>r.strataTrial && usableTiming(r));
  if (!eligible.some(r=>r.e===S.e && r.f===cur.f)) return '';
  const ada=S.h==='ada6000';
  const source=SRC[eligible[0].src][1].split('/results/')[0]+'/STRATA_BENCHMARKS.md';
  const choice=(x,h=S.h)=>{
    const title=esc(ENG[x.e].n+' · '+F[x.f].n);
    const href=setupLink({h,m:S.m,e:x.e,f:x.f,simple:true},{tab:'src'},'');
    return S.h===h && S.e===x.e && cur.f===x.f ? '<b>'+title+'</b>' : '<a href="'+esc(href)+'">'+title+'</a>';
  };
  const bySuite=[...grouped(eligible,r=>r.strataTrial).values()];
  const arm=rs=>rs.find(r=>r.strataTask==='question');
  const tests=bySuite.filter(arm).sort((a,b)=>
    Number(tupleKey(arm(b))===tupleKey(cur))-Number(tupleKey(arm(a))===tupleKey(cur)) || arm(b).tps-arm(a).tps);
  const table=pairTable(name(S.h)+' · same host · tok/s',['Engine & quant','Q&A','Story','Code'],tests.map(rs=>{
    const r=arm(rs);
    const label=r.method==='Lookup'?'Lookup only':r.method==='MTP'?r.draftSteps?'MTP × 3':'MTP on':'MTP off';
    const cells=['question','story','breakout_3k'].map(task=>rs.filter(x=>x.strataTask===task)
      .map(x=>external(SRC[x.src][1],exact(x.tps))).join(' / '));
    return `<tr><td>${choice(r)}<small>${esc(label)} · ${esc(r.kvType)} KV</small></td>${cells.map(c=>'<td>'+c+'</td>').join('')}</tr>`;
  }));
  const quality=pairTable('RTX 6000 Ada · Qwen4',['Engine & quant','Code tok/s','Passes','AIME'],STRATA_SCORES.map(x=>
    `<tr><td>${choice(x,x.h)}</td><td>${external(x.humanLink,exact(x.code))}</td>
      <td>${x.passed}/${x.total}</td><td>${external(x.source,x.correct+'/'+x.attempts)}</td></tr>`));
  return `<section class="abyss-results basalt-tests lab-tests strata-tests"><h3>${esc(name(S.h))} · Qwen4</h3>
    <p class="lead">${external(source,'NandoTheessen')} tested Strata 0.2.41 and llama.cpp dd3417bdc.
      ${ada?'HumanEval reports a token-weighted generation rate.':'Each number opens a raw generation result in tok/s on this host. Two code runs are separated by a slash.'}</p>
    ${ada?'':table+`<p class="lead">Strata keeps prompt lookup active with MTP off. The test varies a short prefix to prevent cache reuse.
      ${S.h==='ada2000'?'llama.cpp used 12 CPU expert layers and six threads. The Strata UD-IQ4_XS install ran out of disk space.':''}</p>`}
    ${ada?'':'<details><summary>How these quants scored on a 6000 Ada</summary>'}
    ${quality}
    <p class="lead">HumanEval counts coding tasks passed. AIME 2024 repeats 30 math problems.
      Only two llama.cpp seeds finished before a restart. The table excludes the interrupted third seed.
      On the 4090 and 2000 Ada, the tester ran llama.cpp with a different file, UD-IQ4_XS.</p>
    <p class="lead">Compact v3 gained 11 coding passes and 40 correct math answers over v2.
      It also missed one of six multi-hop checks. V2 and Balanced v3 passed all six.
      The simulator gives the coding and math scores equal weight in a small adjustment to these three Strata builds.</p>
    ${ada?'':'</details>'}
    <p class="lead"><a href="audit/qwen4-strata.csv" download>Timings CSV</a> ·
      <a href="audit/qwen4-strata-quality.csv" download>Scores by seed CSV</a></p></section>`;
}
function ninferMuse(tests,choose,value) {
  const documents=tests.filter(r=>r.niRun.startsWith('muse'));
  if (!documents.length) return '';
  const sets=grouped(documents,r=>r.niRun);
  const panels=['museSTQ','museGSQ','museServer'].filter(k=>sets.has(k)).map(k=>{
    const runs=sets.get(k), story=k==='museSTQ', d1=runs.find(r=>r.ctx>0 && r.ctx<8192).ctx;
    const d2=runs.find(r=>r.ctx>8192)?.ctx;
    const byVersion=[...grouped(runs,r=>r.f+'/'+r.draft).values()];
    byVersion.sort((a,b)=>Number(b[0].f===cur.f)-Number(a[0].f===cur.f) ||
      a[0].f.localeCompare(b[0].f) || Number(a[0].draft)-Number(b[0].draft));
    const title=story?'Dec 27–28 · STQ':k==='museGSQ'?'Dec 23 · GSQ':'Dec 22–23 · GSQ';
    const columns=[...(story?['Story','Code']:[]),d1,...(d2?[d2]:[])];
    const headings=['Quant',...columns.map(x=>x.toLocaleString('en-US'))];
    const rows=byVersion.map(rs=>{
      const r=rs[0], label=[r.draft?'DFlash2':'Draft off',(r.window/1024)+'K window',
        r.niMemory && r.niMemory+' GiB'].filter(Boolean).join(' · ');
      return `<tr><td>${choose(r)}<small>${esc(label)}</small></td>${columns.map(c=>
        '<td>'+value(rs.find(x=>x.niTask===c || x.ctx===c))+'</td>').join('')}</tr>`;
    });
    return `<p class="lead"><b>${title}</b> · ${runs.every(r=>r.outputTokens===256)?
      'Slower of two runs, 256 new tokens each.':'One request at a time.'}</p>${pairTable(title,headings,rows)}`;
  });
  const note=S.h==='rtx3060'?'The 12 GB RTX 3060 could run IQ2_S with drafting at 32K. At 64K only the base model fit.':
    S.h==='rtx3090'?'The RTX 3090 reached its temperature limit during the STQ tests.':'';
  return `<h4>Muse · drafting on and off</h4>
    <p class="lead">Each cell links to a generation result in tok/s. Numbers across the top give document lengths in tokens.
      A dash marks a missing test. ${note}</p>${panels.join('')}
    <p class="lead">The earlier ${external(docsURL('ninfer','docs/muse-glimmer.md')+'#gsq-rco-iq3_xxs','128-token test')}
      counted 25 control tokens in one pass. Those rates are in the timing log only.</p>`;
}
function ninferQwen(tests,choose,value) {
  const data=tests.filter(r=>r.niRun==='stq4');
  if (!data.length) return '';
  const head=data[0], info=external(SRC[head.src][1],'Single-request tests');
  if (head.niShare) {
    const arms=[...grouped(data,r=>[r.niPlace,r.niCache].join('/')).values()];
    arms.sort((a,b)=>Number(b[0].niCache==='auto')-Number(a[0].niCache==='auto'));
    return `<h4>STQ 3.0 · IQ4_NL table</h4>
      <p class="lead">${info} on ${esc(head.hardwareNote)}. Each run averaged seven 300-token answers in a 32K window.
        Rates are in tok/s. The two columns show which processor handles experts missing from the GPU cache.
        Auto can leave all work on the GPU.</p>
      ${pairTable('Qwen4 · expert placement',['Expert cache','GPU alone','Auto'],arms.map(rs=>{
        const r=rs[0], name=r.niPlace==='Host'?'System RAM':'Files';
        return `<tr><td>${name}<small>${r.niCache==='auto'?'Auto size':'3,500 MiB'}</small></td>
          ${['1','auto'].map(a=>'<td>'+rs.filter(x=>x.niShare===a).map(value).join(' / ')+'</td>').join('')}</tr>`;
      }))}
      <p class="lead">Slashes separate repeats. The default comparison uses automatic placement and cache size.
        ${head.h==='rtx5070-12gb'?'The first file run started before the files were fully cached.':'The files were already in memory.'}</p>`;
  }
  const noTable=PACK[head.m][head.f].niNoTable, sizes=noTable?[4000]:[4100,64000];
  const groups=[...grouped(data,r=>r.f+'/'+r.draft).values()];
  groups.sort((a,b)=>Number(b[0].f===cur.f)-Number(a[0].f===cur.f) ||
    a[0].f.localeCompare(b[0].f) || Number(a[0].draft)-Number(b[0].draft));
  return `<h4>Qwen4 · ${noTable?'lookup disabled':'BF16 lookup'}</h4>
    <p class="lead">${info} in tok/s. The last ${noTable?'column gives':'two columns give'} the rate after the indicated number of input tokens.</p>
    ${pairTable('Qwen4 · story and code',['Quant','Story','Code',...sizes.map(n=>n.toLocaleString('en-US'))],groups.map(rs=>{
      const r=rs[0], label=[r.draft?'Auto draft':'Draft off',r.niMemory && r.niMemory+' GiB'].filter(Boolean).join(' · ');
      return `<tr><td>${choose(r)}<small>${esc(label)}</small></td>${['Story','Code',...sizes].map(c=>
        '<td>'+value(rs.find(x=>x.niTask===c || x.ctx===c))+'</td>').join('')}</tr>`;
    }))}
    <p class="lead">${noTable?'† Some text was copied from the prompt. The simulator excludes that column from rankings.':
      'The slower of two trials is shown. Writing 23 closing tokens in one pass can raise a 256-token result by about 8%.'}
      ${head.h==='rtx3090'?'The 3090 reached its temperature limit.':''}</p>`;
}
function ninferStudy(rows) {
  if (S.e!=='ninfer') return '';
  const tests=rows.filter(r=>r.niRun);
  const current=tests.filter(r=>r.f===cur.f);
  if (!current.length) return '';
  const value=r=>r ? external(SRC[r.src][1],exact(r.tps)+(usableTiming(r)?'':'†')):'—';
  const shot=tests.filter(r=>r.niRun==='dec28');
  const groups=[...grouped(shot,r=>[r.f,r.niPlace].join('/')).values()];
  groups.sort((a,b)=>Number(b[0].f===cur.f)-Number(a[0].f===cur.f));
  const choose=r=>{
    const title=esc(F[r.f].n), href=setupLink({...r,simple:true},{tab:'src'},'');
    return r.f===cur.f?'<b>'+title+'</b>':'<a href="'+esc(href)+'">'+title+'</a>';
  };
  const hasExperts=MODELS[S.m].moe;
  const modern=shot.length?`<p class="lead">The ${external(SRC[shot[0].src][1].split('#')[0],'December 28 sweep')}
    used automatic drafting and a 65,536-token window. Code and guide prompts used 1,024 tokens.
    The summaries used 8,192 and 64,000. Each value links to the reported generation rate in tok/s.</p>
    ${pairTable('NInfer-all · default settings',['Quant','Code','Guide','8K','64K'],groups.map(rs=>{
      const r=rs[0], tag=[hasExperts?r.niPlace+' experts':'',r.method||'Draft off',r.kvType+' KV'].filter(Boolean);
      return `<tr><td>${choose(r)}<small>${esc(tag.join(' · '))}</small></td>
        ${['Tests','Guide',8192,64000].map(x=>'<td>'+value(rs.find(a=>a.niTask===x || a.ctx===x))+'</td>').join('')}</tr>`;
    }))}
    ${shot.some(x=>!usableTiming(x))?`<p class="lead">† At least a quarter of this answer repeated earlier text.
      These speeds are excluded from recommendations and estimator checks.</p>`:''}
    ${hasExperts?'<p class="lead">Host means the experts used system RAM. Disk runs used a warm file cache. The server can also change the draft method when placement changes.</p>':''}`:'';
  const older=current.filter(r=>r.niRun==='dec16');
  const legacy=[512,32768].map(depth=>{
    const group=older.filter(r=>r.ctx===depth);
    if (!group.length) return '';
    const summary=group[0].niTask==='Three-task median';
    const arms=[...grouped(group,r=>[r.method,r.draftSteps,r.niFloor].join('/')).values()];
    const title=depth.toLocaleString('en-US')+' input tokens';
    return `<p class="lead">${title}</p>${pairTable(title,summary?['Draft','Median','Min','Max']:['Draft','Guide','C++','Python'],
      arms.map(rs=>{
        const r=rs[0], str=r.draft?r.method+' × '+r.draftSteps:'Off';
        const config=r.niFloor!=null?`<small>Floor ${r.niFloor}</small>`:'';
        const cells=summary?[value(r),...r.range.map(exact)]:
          ['Guide','C++','Python'].map(t=>value(rs.find(x=>x.niTask===t)));
        return `<tr><td>${esc(str)}${config}</td>${cells.map(c=>'<td>'+c+'</td>').join('')}</tr>`;
      }))}`;
  }).join('');
  const legacyBlock=older.length?`<p class="lead">On ${external(SRC[older[0].src][1].split('#')[0],'December 16')},
    each request generated 129 tokens with INT8 KV. The rate excludes the first token. The three tasks were guide writing,
    C++ review and Python tests. The confidence floor controls when the drafter stops proposing tokens.</p>${legacy}`:'';
  const quality=S.m==='qwen4'?`<p class="lead">${external(docsURL('ninfer','docs/qwen4-35b-a3b.md')+'#the-n-gram-tables','BF16')}
    is the recommended lookup table. It can stay on disk. The authors advise against using IQ4_NL for GSQ-RCO.
    ${external(docsURL('ninfer','docs/qwen4-validation.md')+'#n-gram-table-quality','Table quality study')}</p>`:'';
  return `<section class="abyss-results basalt-tests lab-tests ni-tests"><h3>${esc(name(S.h))} · NInfer-all</h3>
    ${modern}${quality}${ninferMuse(tests,choose,value)}${ninferQwen(tests,choose,value)}
    ${modern && legacyBlock?`<details><summary>Compare draft settings · ${esc(F[cur.f].n)}</summary>${legacyBlock}</details>`:legacyBlock}
    <p class="lead"><a href="audit/ninfer.csv" download>Timing log</a> ·
      <a href="audit/ninfer-files.csv" download>Weight files and hashes</a></p></section>`;
}
function ninferField(rows) {
  const matched=rows.filter(r=>r.niField && tupleKey(r)===tupleKey(cur));
  if (!matched.length) return '';
  const first=matched[0], issue=first.niField;
  const tests=rows.filter(r=>r.niField===issue && usableTiming(r));
  const speed=r=>external(SRC[r.src][1],r.onlyRange?r.range.join('–'):exact(r.tps));
  const origin=external(first.reportOrigin,SRC[first.src][0].split(' · ')[0]);
  const local=matched.some(r=>r.niConverted)?`<p class="lead">The author converted the source GGUF locally.
    The linked NInfer-all file uses the same text quant. Bundled components can differ.</p>`:'';
  let body;
  if ([111,270].includes(issue)) {
    const windows=issue===111?'Windows 11. The MTP test used a 96K window. Both base tests used 120K.':
      'WSL2. The MTP test used a 104K window and the base runs used 160K. Other programs were using the CPU.';
    const arms=[['MTP × 3',r=>r.draft],['Draft off',r=>!r.draft && r.e==='ninfer']];
    if (issue===111) arms.push(['llama.cpp',r=>r.e==='llama']);
    const menu=arms.map(([label,keep])=>{
      const r=tests.find(keep), title=label==='llama.cpp'?label:'NInfer-all · '+label;
      return tupleKey(r)===tupleKey(cur)?esc(title):'<a href="'+esc(setupLink({...r,simple:true},{tab:'src'},''))+'">'+title+'</a>';
    });
    body=`<p class="lead">${origin} asked the model to summarize code in 512 tokens on ${windows}
      The table shows generation in tok/s. Slashes separate repeat runs at the same input length.</p>
      ${pairTable('Qwen3.8 · GSQ IQ3_S',['Input',...arms.map(a=>a[0])],[...grouped(tests,r=>r.niLength)].map(([length,group])=>
        '<tr><td>'+esc(length)+'</td>'+arms.map(([,keep])=>'<td>'+(group.filter(keep).map(speed).join(' / ')||'—')+'</td>').join('')+'</tr>'))}
      <p class="lead">${menu.join(' · ')}</p>`;
  } else {
    const note={
      444:'CUDA Graphs were off. The two releases include different drafter sections.',
      451:'The older Windows build kept less space free for CUDA Graphs. Start with a shorter window today.',
      500:'These timings use a host expert cache. Two patched server runs are excluded.',
      562:'Each rate is the median of three synthetic code reviews. A different prompt can change draft acceptance.',
      693:'Each rate averages two runs of one prompt. Both builds used an IQ4_NL lookup table and host experts.',
      955:'One request used a server configured for four slots. Each rate is the median of three trials at 500 W.',
      1574:'Short and repeated prompts have different settings. The first run at 64K used low reasoning effort.'
    }[issue];
    body=`<p class="lead">${origin} reported these generation speeds. ${note}</p>
      ${pairTable('Reported generation speeds',['Run','Input','Draft','tok/s'],tests.map(r=>
        '<tr><td>'+esc(r.ver||r.commit||r.niTask)+'<small>'+esc(r.kvType||r.niTask)+'</small></td>'+
        '<td>'+esc(r.niLength || r.ctx?.toLocaleString('en-US') || '—')+'</td><td>'+
        esc((r.method||'')+(r.draftSteps?' × '+r.draftSteps:'') || 'Off')+'</td><td>'+speed(r)+'</td></tr>'))}`;
  }
  return `<section class="abyss-results basalt-tests lab-tests ni-field">
    <h3>${esc(name(S.h))} · ${esc(F[cur.f].n)}</h3>${body}${local}
    <p class="lead">${external(SRC[first.src][1],'Field report')} · <a href="audit/ninfer.csv" download>Timing log</a></p></section>`;
}
function comparisonTest(rows) {
  if (!S.simple) return '';
  // These panels can coexist. On DGX Spark a change of quant may reveal
  // a same-owner comparison while the prompt-length control stays active.
  return [ninferStudy(rows),ninferField(rows),labTests(rows),strataTests(rows),geforceStudy(rows),sparkQuantTest(rows),
    workloadTest(rows),S.e==='basalt'?basaltOwnerTests(rows):''].join('');
}
function workloadTest(rows) {
  if (S.e==='abyss') return abyssComparison(rows);
  if (S.e==='colibri') return colibriComparison(rows);
  if (S.e==='basalt') {
    const workload=basaltWorkloads();
    if (workload) return workload;
  }
  if (S.e==='basalt' && cur.f && PACK[S.m][cur.f].convert==='basalt') {
    const p=PACK[S.m][cur.f], details=external('https://github.com/jesdga95/basalt/pull/'+p.conversionPr,'Original report');
    const test=rows.filter(r=>r.community && r.f===cur.f).sort((a,b)=>a.watts-b.watts);
    const intro=`<p class="lead">${esc(p.mix)} ${details} · ${openTab('setup','Conversion steps')}</p>`;
    if (!test.length) return intro;
    if (p.f==='cbflash') return `<h3>Flash-Next · custom BF16 table</h3>${intro}
      <p class="lead">The ${link(test[0].src)} run kept experts in VRAM and RAM while reading the table from disk.
      ${qualityReading(p)} · Perplexity 3.2737. The test length and the exact table hash were unspecified.</p>`;
    if (p.f!=='cbdq2') return intro;
    const items=test.map(r=>`<tr><td>${external(SRC[r.src][1],r.watts+' W')}<small>v${r.ver.split(' · ')[0]}</small></td>
      <td>${r.tps.toFixed(1)}</td><td>${r.prose.toFixed(1)}</td><td>${r.structured.toFixed(1)}</td></tr>`);
    return `<section class="abyss-results power-runs"><h3>RTX 5090 · DeepSeek 1214 with DSpark</h3>${intro}
      <p class="lead">These four runs count as one contributor. Rates are in tok/s. Power limits and versions vary,
        so the differences cannot be attributed to power alone.</p>
      <div class="wrap">${pairTable('DeepSeek 1214 · converted UD-Q2_K_XL',['Limit','Chat','Prose','Structured'],items)}</div>
      <p class="lead">The 600 W run used a ${external('https://github.com/jesdga95/basalt/pull/4537','later release')}.
        Only chat contributes to the main rate.</p></section>`;
  }
  const pure=rows.filter(r=>r.pureTensor && usableTiming(r));
  if (pure.length) return vllmComparison(pure);
  const metal=rows.filter(r=>r.metalPair && usableTiming(r));
  if (metal.length) return metalMtpComparison(metal);
  if (S.m==='ds41') return routingComparison(rows);
  const sweep=rows.filter(r=>(r.codingSweep || r.atomicSweep) && usableTiming(r));
  if (sweep.length) {
    const depths=[...new Set(sweep.map(r=>r.ctx))].sort((a,b)=>a-b);
    const options=depths.map(d=>`<option value="${d}"${d===codingDepth?' selected':''}>${d.toLocaleString('en-US')} tokens</option>`).join('');
    return `<h3>DGX Spark · Qwen4 code</h3>
      <p class="lead">pors tested each setting three times on one Spark with 256 output tokens. The table shows medians.
        MTP used two steps. DFlash 2 used seven. <a href="audit/spark.csv" download>Download trials</a></p>
      <div class="test-controls">
        <label class="test-depth">Study <select id="codingStudy">
          <option value="codingSweep">Basalt vs llama.cpp</option>
          <option value="atomicSweep"${sparkStudy()==='atomicSweep'?' selected':''}>Atomic vs llama.cpp</option>
        </select></label>
        <label class="test-depth">Prompt length <select id="codingDepth">${options}</select></label>
        <label class="test-depth">Metric <select id="codingMetric">${Object.entries(SPARK_METRICS).map(([key,metric])=>
          `<option value="${key}"${codingMetric===key?' selected':''}>${metric}</option>`).join('')}</select></label>
      </div>
      <div class="wrap" id="codingTable" aria-live="polite">${codingTable(sweep,codingDepth,sparkStudy())}</div>`;
  }
  const long=rows.filter(r=>r.study==='trap5' && r.window===174080 && usableTiming(r)).sort((a,b)=>a.ctx-b.ctx);
  if (!long.length) return S.m==='muse30'?museComparison(rows):S.m==='qwen4'?qwenComparison(rows):'';
  const r=long[0];
  return `${qwenComparison(rows)}<h3>RTX 5070 · prompt length</h3>
    <p class="lead">${external(SRC[r.src][1],'trap5')} ran ${formatButton(r,F[r.f].n)} on llama.cpp ${esc(r.ver)} with
      ${r.cpuMoe} expert layers on the CPU, Q4_0 KV and a 170K context window.</p>
    <div class="wrap"><table class="tb tests depth-test"><thead><tr><th>Input tokens</th><th>Prefill tok/s</th><th>Decode tok/s</th></tr></thead>
      <tbody>${long.map(x=>`<tr><td>${x.ctx.toLocaleString('en-US')}</td><td>${x.pp?exact(x.pp):'—'}</td>
        <td><span class="test-bar" style="--width:${x.tps/Math.max(...long.map(v=>v.tps))*100}%">${exact(x.tps)}</span></td></tr>`).join('')}</tbody></table></div>`;
}
function codingTable(rows,depth,study) {
  const sets=grouped(rows.filter(r=>r[study] && r.ctx===depth && usableTiming(r)),tupleKey);
  const timing=codingMetric!=='tps', atomic=study==='atomicSweep';
  const score=r=>timing?1/r[codingMetric]:r.tps;
  const list=[...sets.values()].sort((a,b)=>Math.max(...b.map(score))-Math.max(...a.map(score)));
  const fastest=Math.max(...list.flat().map(score));
  const methods=atomic?['','MTP']:['','MTP','DFlash2'];
  const tr=list.map(group=>{
    const r=group[0];
    const cells=methods.map(method=>{
      const x=group.find(t=>(t.method||'')===method);
      if (!x) return '<td>—</td>';
      const title=!timing && x.range?`Range ${x.range.map(exact).join('–')} tok/s`:SPARK_METRICS[codingMetric];
      return `<td><span title="${title}" class="test-bar${score(x)===fastest?' best':''}" style="--width:${score(x)/fastest*100}%">${x[codingMetric].toFixed(timing?2:1)}</span></td>`;
    }).join('');
    return `<tr><td>${formatButton(r,F[r.f].n)}<small>${esc(ENG[r.e].n)}</small></td>${cells}</tr>`;
  });
  const note=atomic?'Atomic ran through a local pipe. Its first text time comes from token timestamps. llama.cpp used HTTP.':
    'Each engine used its own draft weights and timing implementation.';
  return `<p class="lead">${external(SRC[list[0][0].src][1],'Study notes')} · ${note}
    ${timing?'Lower seconds are better. Bars show relative speed.':'Higher tok/s is better.'}</p>
    <table class="tb tests" aria-label="${SPARK_METRICS[codingMetric]} after ${depth} tokens"><thead><tr>
    <th>Quant and engine</th><th>No draft</th><th>MTP</th>${atomic?'':'<th>DFlash 2</th>'}
    </tr></thead><tbody>${tr.join('')}</tbody></table>`;
}
function releaseDetails(p) {
  const r=releaseSample(p);
  if (!r) return '';
  const commit=ENG[p.e].commit, label=versionOf(p.e)+' · '+commit.slice(0,10);
  if (r.prose==null) {
    const workload=r.codeOnly?' on code':'';
    return `<p class="lead">Reported on ${external(releaseURL(p.e,commit),label)} · ${exact(r.tps)} tok/s${workload}.</p>`;
  }
  return `<p class="lead">Community runs on ${external(releaseURL(p.e,commit),label)} · ${r.n} ${r.n===1?'contributor':'contributors'} · ${exact(r.tps)} chat and ${exact(r.prose)} prose tok/s. The main comparison includes other builds when available.</p>`;
}
function projectionDetails(p) {
  const y=p.prediction;
  if (y?.macTransfer || y?.gpuTransfer) {
    const {matches,share,projected,priorRate}=y.macTransfer || y.gpuTransfer;
    const gpu=!!y.gpuTransfer, devices=gpu?'GPUs':'Mac chips';
    const items=matches.map(x=>{
      const href=setupLink({h:x.h,m:p.m,e:p.e,f:p.f,simple:true},{tab:'src'},'');
      const workload=x.rows.every(r=>r.work==='coding')?'Code · ':'';
      const sources=[...new Set(x.rows.map(r=>SRC[r.src][1]))];
      const links=sources.map((u,i)=>external(u,sources.length===1?'Source':String(i+1))).join(' · ');
      return `<tr><td><a href="${esc(href)}">${esc(name(x.h))}</a><small>${workload}${links}</small></td>
        <td>${reportedRate(x.tps)}</td><td>${x.adjusted.toFixed(1)}</td></tr>`;
    });
    return `<section class="abyss-results"><h3>Estimate for ${esc(name(p.h))}</h3>
      <p class="lead">The same engine, model and quantization ran on these ${devices} without drafting.
        The last column adjusts each rate for this ${gpu?'GPU':'Mac'}’s bandwidth. Values are in tok/s.</p>
      <div class="wrap">${pairTable('Other '+devices+' · tok/s',[gpu?'GPU':'Chip','Reported','Adjusted'],items)}</div>
      <p class="lead">The estimate gives ${Math.round(100*share)}% weight to the other ${devices}
        (${projected.toFixed(1)} tok/s) and the rest to the calibrated model (${priorRate.toFixed(1)} tok/s).
        We combine them on a log scale and cap the result at the memory bandwidth limit.
        ${external(repoBase+'AUDIT.md#transferring-speeds-between-'+(gpu?'gpus':'mac-chips'),'Method')} ·
        <a href="audit/${gpu?'gpu':'apple'}-builds.csv" download>Validation data</a></p></section>`;
  }
  if (!y?.peers) return '';
  const rows=y.peers.map(x=>`<tr><td><a href="${esc(setupLink(x,{tab:'src'},''))}">${esc(name(x.h))}</a></td><td>${x.n}</td>
      <td>${exact(x.tps)}</td><td>${HW[x.h].mem}</td><td>${HW[x.h].bw}</td><td>${reportedRate(x.tps*draftScale(p,x))}</td></tr>`).join('');
  return `<h3>Estimated chat speed with drafting</h3>
    <p class="lead">We scaled each card’s measured chat median for the ${name(p.h)} (${HW[p.h].mem} GB, ${HW[p.h].bw} GB/s). ${p.place==='fit'?'The weights fit, so we used relative memory bandwidth.':'The weights spill into system memory, so the projection accounts for both GPU bandwidth and VRAM capacity.'} The median projection is ${reportedRate(y.tps)} tok/s. Without drafting we estimate ${esc(fmt(y.base))} tok/s. Choose a card to open its original runs.</p>
    <div class="wrap"><table class="tb"><thead><tr><th>Reference GPU</th><th>Contributors</th><th>Chat tok/s</th><th>VRAM GB</th><th>GB/s</th><th>Projection tok/s</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function reports() {
  const same = byDeviceModel.get(S.h+'/'+S.m)||[];
  const matches = [...allReportRows(cur.plain),...allReportRows(cur.assisted)];
  const previous = same.filter(r=>r.previous && tupleKey(r)===tupleKey(cur));
  const remaining = same.filter(r=>!matches.includes(r) && !previous.includes(r));
  const excluded = remaining.filter(r=>tupleKey(r)===tupleKey(cur));
  const adjacent = remaining.filter(r=>tupleKey(r)!==tupleKey(cur));
  const rest = EVIDENCE.filter(r=>r.h===S.h && r.m!==S.m);
  const desc = matches.length ? 'Highlighted runs supply the displayed speed. Repeats count once per study. Multiple studies use their median. A range alone uses its midpoint for playback.' :
    'No matching published speed in this review. Runs on other builds or with incomplete settings are listed separately when available.';
  const context = S.simple ? 'RAM and context can vary. Short or unspecified prompts come first.' :
    S.depth===4096 ? 'Short includes depths through 8K and unspecified depths.' : 'Long runs are matched within 13% of the selected depth.';
  // Some devices have hundreds of trial rows. Build the ancillary tables
  // only after the reader opens them. Keep primary timings in the document.
  const details = (label,rows) => {
    if (!rows.length) return '';
    const key=extraRuns.push(rows)-1;
    return `<details data-runs="${key}"><summary>${label} (${rows.length})</summary></details>`;
  };
  const ct = cur.prediction?.anchor;
  const trial=cacheTrial();
  return `${comparisonTest(same)}${reportedList()}${standardPrompts(same)}${otherDevices()}${qwenOtherTests()}${mistralTests()}<h3 id="reportSources">${ENG[S.e].n}${cur.f?' · '+esc(F[cur.f].n):''} · Source runs</h3>
    <p class="lead">${desc} ${context} File links point to the reviewed downloads. Individual versions can differ.</p>
    ${releaseDetails(cur)}${projectionDetails(cur)}
    ${matches.some(r=>r.localmaxxing)?`<p class="lead">LocalMaxxing checks the prompt for Code v1 and Reasoning v1. Other submissions are labeled self-report. The window is the configured limit. Input and output counts describe the test. ${external(repoBase+'audit/localmaxxing.csv','Run data')}</p>`:''}
    ${matches.some(communityPreset)?`<p class="lead">${link('basaltCommunity')} · Chat and prose each request up to 1,200 tokens. Only chat counts toward the comparison. The weighted mix includes a longer structured task. Each contributor counts once. The preset identifies the quantization, without a file hash.</p>`:''}
    ${S.simple ? runTable(matches.filter(r=>cur.report?.rows.includes(r)).sort((a,b)=>Number(onRelease(b))-Number(onRelease(a))))+
      details('Other timings for this combination',matches.filter(r=>!cur.report?.rows.includes(r))) : runTable(matches)}
    ${fieldNotes(cur).map(n=>`<p class="lead">${fieldNoteText(n)}</p>`).join('')}
    ${ct ? `<p class="lead">The projection starts from ${exact(ct.tps)} tok/s for this build at ${ct.depth===4096?'short context':DEPTHS[ct.depth]}. ${[...new Set(ct.rows.map(r=>r.src))].map(link).join(' · ')}</p>` : ''}
    ${trial ? `<p class="lead">${trial} ${openTab('setup','Try this setup')}</p>` : ''}
    ${excluded.some(r=>r.privateFork)?`<p class="lead">Two results on this pack used a private Basalt fork with custom CUDA kernels.
      Expand the excluded runs to see the reported speeds and settings. Neither affects public Basalt’s ranking.</p>`:''}
    ${details('Excluded runs for this combination',excluded)}
    ${details('Earlier releases for this combination',previous)}
    ${details('Other runs for this model',adjacent)}
    ${details('Other models on this device',rest)}
    <h3 class="foot">How reliable are the estimates?</h3>
    <p class="lead">The model estimates one conversation from active weights, cache traffic, bandwidth and placement. Related short runs adjust the result. Ranges are sensitivity guides. CPU offload assumes dual-channel DDR5. Disk streaming uses 48% of a ${driveRate(S.t,S.h)} GB/s drive rating${S.h==='m5max'?' ('+link('m5disk')+')':''}. Cache misses and drive size can change this substantially.</p>
    ${validationSummary()}
    <p class="lead">Across ${MEMORY_CHECK[0]} RTX 5090 readings the memory budget differed from measured peak VRAM by ${MEMORY_CHECK[1]}% at the median and ${MEMORY_CHECK[2]}% at the 90th percentile. ${external(repoBase+'audit/memory.csv','Memory checks')}</p>
    <p class="lead">${auditLink} · ${external(repoBase+'audit/'+(S.simple?'simple-':'')+'validation.csv','Prediction errors')} · ${external(repoBase+'audit/context.csv','Reported context lengths')} · ${external(repoBase+'audit/'+(S.simple?'simple-':'')+'recommendations.csv','Ranking checks')} · ${external(repoBase+'audit/legacy.csv','Original run review')}</p>
    <div class="exports"><a class="mini" href="audit/measured.csv" download>Reported combinations (CSV)</a><button class="mini" type="button" id="optionCSV">This comparison (CSV)</button><button class="mini" type="button" id="reportCSV">All source runs (CSV)</button></div>
    <p class="lead foot">Includes data from ${link('speedset')}, ${link('basaltCommunity')}, ${external('https://www.localmaxxing.com/en/leaderboard','LocalMaxxing')}, ${external('https://localllmadvisor.com','Local LLM Advisor')} and other contributors. ${external(repoBase+'AUDIT.md#credits','Sources, changes and licenses')}</p>
    <details><summary>${ic('src')}Source directory</summary><ul class="srcs">${Object.keys(SRC).filter(k=>!/^(basalt|lmx)_/.test(k)).map(k=>`<li>${link(k)}</li>`).join('')}</ul></details>`;
}
function validationSummary() {
  if (typeof VALIDATION==='undefined') return '';
  const table=rows=>`<div class="wrap"><table class="tb"><thead><tr><th>Held-out case</th><th>Tests</th><th>Median error</th><th>90th percentile</th></tr></thead><tbody>${rows.map(([label,n,mid,high])=>`<tr><td>${label}</td><td>${n}</td><td>${mid}%</td><td>${high}%</td></tr>`).join('')}</tbody></table></div>`;
  const advanced=table(VALIDATION)+`<p class="lead foot">Errors are absolute percentages of reported decode speed. These retrospective checks overlap. The main tests hide tuning settings. The separate cache trial assumes expert caching is on. Disk data covers very few runs and does not validate the individual SSD options.</p>`;
  if (!S.simple) return advanced;
  const c=CONTRIBUTOR_CHECK;
  return `<p class="lead">For each test we hid all timings for one combination, then predicted its base speed at 4K. Errors are absolute percentages of reported speed. These overlapping tests include runs with unspecified drafting, RAM and prompt lengths. Offload can produce large errors.</p>
    ${table(SIMPLE_VALIDATION)}
    ${typeof TRANSFER_CHECK==='undefined' ? '' : `<details><summary>How well does the estimator handle unfamiliar hardware?</summary>
      <p class="lead">We reran the same tests while excluding whole groups from calibration. The hardware and study test removes both the selected device and every study that supplied its test speed. A study can cover several devices or builds. ${external(repoBase+'audit/transfer.csv','See individual tests')}</p>
      ${table(TRANSFER_CHECK)}</details>`}
    <p class="lead">For missing Basalt chat timings we can project drafting speed from at least two desktop RTX 50 cards with the same pack and memory placement. Hiding the target card gave ${PROJECTION_CHECK[1]} comparisons with ${PROJECTION_CHECK[2]}% median error and ${PROJECTION_CHECK[3]}% at the 90th percentile. ${external(repoBase+'audit/draft-projections.csv','Projection checks')}</p>
    <p class="lead">We checked Basalt’s drafting results separately. In ${c.tests} comparisons across ${c.combinations} combinations, we compared each person’s speed with the median from the others. The median difference was ${c.chat[0]}% for chat and ${c.prose[0]}% for prose. ${external(repoBase+'audit/contributors.csv','Contributor checks')}</p>
    <details><summary>Advanced settings and context tests</summary>${advanced}</details>`;
}
function cacheTrial() {
  const scenario=cacheScenario(cur);
  if (!scenario) return '';
  const row=VALIDATION.find(v=>v[0]==='Expert cache trial');
  return `With the ${external(docsURL('llama','docs/moe-cache.md'),'llama.cpp expert cache')} enabled, the estimate is
    ${esc(fmt(scenario.tps))} tok/s (rough range ${interval(scenario)}). The cache trial had ${row[2]}% median error in ${row[1]} checks.
    Automatic picks use the ordinary split estimate.`;
}
const V = {
  quant:quantTable, support:supportTable, src:reports,
  bench() {
    const pick = `<div class="picks" id="bp">${btn('all', S.b === 'all', Art.svg('all'), 'Combined')}${btn('eci', S.b==='eci', Art.svg('chart'), 'Epoch AI')}${Object.entries(BENCH).map(([k, b]) => btn(k, k === S.b, Art.svg(k), b.n)).join('')}</div>`;
    if (S.b==='eci') {
      const rows=BY_SIZE.map(m=>{
        const e=ECI[m];
        const score=e ? `${e[0].toFixed(2)}<small>${e[1].toFixed(2)}–${e[2].toFixed(2)}</small>` : 'Unscored';
        return `<tr class="${m===S.m?'me':''}"><td><button type="button" class="inline select-model" data-model="${m}" aria-pressed="${m===S.m}">${MODELS[m].n}</button></td><td>${count(MODELS[m].size)}</td><td>${score}</td><td>${EPOCH_NAMES[m]||'—'}</td></tr>`;
      }).join('');
      return `${pick}<h3>Epoch score by parameter count</h3>
        <p class="lead">Select a model to compare it on your device. The scores and credible intervals apply to Epoch’s model entries. A quantized file can perform differently. The graph uses rounded parameter counts on a log scale.</p>
        <div class="wrap"><table class="tb"><thead><tr><th>Model</th><th>Parameters</th><th>Score and interval</th><th>Epoch entry</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="lead foot">${link('eci')} · ${external(SRC.eciData[1],'Source data')} · ${external('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')} · <a href="audit/epoch.csv" download>Chart data (CSV)</a></p>`;
    }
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
    const items=s.list.map(([title,body,command,files])=>{
      const code=command ? `<div class="code"><pre>${esc(command)}</pre><button type="button" class="mini copy">${ic('copy')}<span>Copy</span></button></div>` : '';
      return `<li><div><b>${title}</b><p>${body}</p>${files||''}</div>${code}</li>`;
    }).join('');
    const systems=[['win','win','Windows'],['mac','apple','macOS'],['linux','linux','Linux']];
    return `<div class="picks" id="op">${systems.map(([k,i,n])=>btn(k,k===S.os,Art.svg(i),n)).join('')}</div>
      <h3>${ENG[S.e].n} with ${MODELS[S.m].n}</h3>
      <p class="lead">${s.lead} Check the linked version and platform instructions before running any commands.</p>
      <ol class="steps">${items}</ol>`;
  },
};

// Prefer the model installer where it can select the pinned pack. The
// Qwen4 and Muse studies instead use the native worker with exact files.
function atomicSetup(p,os,root,path) {
  const {m,f,depth,draft,companion}=p, pack=PACK[m][f];
  const mac=os==='mac', win=os==='win';
  const family=m==='ds41'?'ds41-r2':pack.atomicFamily;
  const doc=family?'models/'+family:m==='qwen4'?'QWEN4_NATIVE':'MUSE_GLIMMER';
  const manual=external(docsURL('atomic','docs/'+doc+'.md'),'Atomic’s model guide');
  if (family) {
    const setup=win?'.\\START-HERE.bat':'./setup.sh';
    const selection=m==='ds41'?' --ds41-quant '+pack.atomicVariant+' --ds41-mode full':
      ' --model '+pack.atomicVariant+' --mtp '+(draft?'on':'off');
    const pending=mac && ['glm','gem26'].includes(m);
    const note=pending?'Metal support for this exact build is unconfirmed. Check the backend before downloading.':
      m==='ds41'?'Use the shared CUDA 13 worker with DSpark. Full routing keeps all six experts. The automatic profile can switch to MICRO B40.':
      'Confirm the selected quant and context in the installer before downloading. The installer may fetch extra tokenizer, vision or draft files.';
    return {installer:true,note:note+' '+manual,
      start:pending?'':setup+' --family '+family+selection+' --context '+depth+' --yes'};
  }
  const dir='build/'+(mac?'poly-metal':'poly-cuda');
  const worker='./'+dir+'/strata-poly'+(win?'.exe':'');
  const args=mac?' -DSTRATA_METAL_POLY=ON -DMETAL_CPP_DIR="$HOME/metal-cpp"':
    ' -DCMAKE_CUDA_ARCHITECTURES=native -DSTRATA_ENABLE_CUDA=ON -DSTRATA_BUILD_POLY=ON';
  const build=`cmake -S engine${mac?'/metal':''} -B ${dir}${mac?'':' -G Ninja'} -DCMAKE_BUILD_TYPE=Release${args}\ncmake --build ${dir} --target strata-poly -j 4`;
  const prereq=mac?'Use macOS 15 or newer and install Xcode command line tools. Extract '+external('https://developer.apple.com/metal/cpp/','metal-cpp')+' to <code>~/metal-cpp</code>. Keep the checkout for the shaders.':
    (win?'Use Developer PowerShell with the Visual Studio C++ tools. ':'')+'Install Ninja, the NVIDIA driver and CUDA Toolkit.';
  const step=['Build the native worker',prereq+' Use CMake 3.24 or newer. '+manual,build];
  if (m==='muse30') {
    const python=win?'python':'python3';
    const assets='hf download AtomicChat/Muse-Glimmer-1.5-30B-GGUF "muse-assets/selector.bin" "muse-assets/muse-rep.bin" "muse-assets/vocab.bin" --revision 2c196a1998a5cc4555840d64655386d1014014ea --local-dir "'+dir+'"';
    step[1]+=' Use a Python virtual environment for the local API. Keep muse-assets beside the executable.';
    step[2]+='\n'+python+' -m pip install -r terminal/requirements.txt\n'+assets;
    const start=`${python} tools/muse_auto.py --models "${root}" --worker "${worker}" --context ${depth} --check-models${draft?'':' --no-draft'} --api 8080`;
    const note='The launcher checks the weight hashes and serves text on localhost port 8080.'+
      (companion?' Keep the Q4_0 draft beside the target.':draft?' Leave out the optional DFlash2 file for the repetition predictor.':'');
    return {step,start,note};
  }
  const table=pack.extra?' --ple-gguf "'+root+'/'+pack.extra+'"':'';
  const flags=mac?' --qwen4-metal-fast'+(draft?' --qwen4-mtp --window 2 --lookup 0':''):
    !draft?' --no-draft':companion?' --spec-auto --qwen4-dflash2 "'+root+'/draft"':'';
  const start=`${worker} --serve --model ${path}${table} --max-context ${depth}${flags}`;
  const note='The worker exchanges token IDs over standard input and output. After READY, test <code>GEN 8 temperature=0 42,43</code> and look for DONE. Enter QUIT to exit.'+
    (companion?' Auto can select DFlash2, MTP or native decoding. Check the selected mode in the log.':draft?' This build includes the MTP head.':'');
  return {step,start,note};
}
function vllmSpeculation(p,root) {
  const samples=p.report?.rows || [], first=samples[0];
  if (!first) return '';
  const count=first.methodSteps || first.draftSteps || (p.f==='unsnv'?2:0);
  if (!count || !samples.every(r=>r.method===first.method && r.methodSteps===first.methodSteps &&
    r.draftSteps===first.draftSteps)) return '';
  const method=['DFlash','DFlash2'].includes(p.companion?.[0])?'dflash':
    (p.companion || p.f==='unsnv' || /^(?:MTP|qwen3_(?:next|5)_mtp)$/.test(first.method))?'mtp':'';
  if (!method) return '';
  const config={method,num_speculative_tokens:count};
  if (p.companion) config.model=root+'-draft';
  return ` --speculative-config '${JSON.stringify(config)}'`;
}
// The Abyss installer chooses files from a preset, sometimes overriding the
// revision of individual shards. Do not replace this with a generic download.
function abyssSteps(p,pack,win,lead,list,files) {
  const engine=ENG.abyss, [model,quant]=pack.abyss || [];
  const method=p.draft ? p.report?.method : null;
  const manual=external(docsURL('abyss','docs/MANUAL.md'),'manual');
  const ledger='<a href="audit/abyss-files.csv" download>File names and hashes</a>';
  const links=fileLinks(p,true)+' · '+ledger;
  if (p.f==='abglm5') {
    const intro='Manual Linux recipe for the reported RTX 3090 setup. The standard GLM-5.4 installer offers IQ1_M. This test used a different six-part file with 546 tensors converted locally.';
    if (win) return {lead:intro+' Choose Linux to view the preparation steps.',list:[]};
    const repo=pack.repo.split('@')[0], rev=REVISIONS[pack.repo];
    list.push(['Check the test conditions',link('abyssOverlay')+' · '+link('abyssRerun')+
      '. The owner used 256 GB RAM with 46 EPYC threads on Linux. Follow the '+manual+' for the CUDA build. Install NumPy and set LIBGGML to the path of libggml-base.so from llama.cpp.',
      `git clone --depth 1 --branch ${engine.ref} https://github.com/${engine.repo}.git\ncd Abyss\ngit checkout --detach ${engine.commit}`]);
    list.push(['Get the base shards',fileLinks(p,true)+'. '+esc(pack.mix)+' Allow another 10 GB for the overlay and space for the engine pack.',
      `hf download ${repo} --revision ${rev} --include "IQ2_XXS/*.gguf" --local-dir ./glm54`,files]);
    list.push(['Make the Q5_K overlay',external(docsURL('abyss','tools/dense_overlay.py'),'Conversion tool')+
      ' · '+external(docsURL('abyss','tools/iq_pack.py'),'Pack tool')+'. Verify the conversion count and keep all six original files.',
      `python3 tools/dense_overlay.py "./glm54/${pack.file}" ./glm54-overlay --type=q5_k --from=q8_0,q6_k '^blk\\.[0-9]+\\.attn_(q_a|q_b|kv_a_mqa|output)\\.weight$' '^blk\\.[0-9]+\\.ffn_(down|gate|up)(_shexp)?\\.weight$'\npython3 tools/iq_pack.py --gguf ./glm54-overlay/overlay-00001-of-00007.gguf --out ./glm54-pack --first-wins`]);
    list.push(['Match the reported settings','Use the custom pack with a 32,768-token window and automatic prefill. Set STRATA_GLM_RAM_KEEP_GB=16, STRATA_GLM_RESERVE_MB=700, STRATA_GLM_TAIL_SKIP=0 and STRATA_GLM_PREFILL_DENSE_TIER=1 in the config. Verify the log shows all experts in memory. The linked issue describes the benchmark.']);
    return {lead:intro,list};
  }
  if (patchFor('abyss',pack)) {
    list.push(['Original files required',esc(pack.patch)+' '+links,null,files]);
    list.push(['Review the installer check',external(docsURL('abyss','tools/abyss_setup.py')+'#L2887-L2912','Hash verification')+
      ' · '+openTab('src','Historical tests')+'. Check the current release before attempting setup.']);
    return {lead:'The reviewed installer cannot fetch this preset from a fresh checkout.',list};
  }
  const system=p.h==='halo' ? 'docs/amd/README.md' : p.h==='spark' ? 'docs/DGX-SPARK.md' : win ? 'docs/WINDOWS.md' : 'README.md';
  const platform=p.h==='halo' ? 'Experimental HIP. Use ROCm 10 on Linux or AMD’s ROCm SDK 7.14 on Windows.' :
    p.h==='spark' ? 'Use the ARM64 build on DGX OS.' :
    'For a source build, use CUDA 13 and Python 3.10 or newer.';
  list.push(['Install Abyss',platform+' '+external(docsURL('abyss',system),'Platform guide')+' · '+review('abyss'),
    `git clone --depth 1 --branch ${engine.ref} https://github.com/${engine.repo}.git\ncd Abyss\ngit checkout --detach ${engine.commit}`]);
  if (p.f==='atadq4k') {
    const [label,repo,digest,file]=companionsOf('abyss','ink')[0];
    const setDraft=win?'$env:STRATA_INK_DSPARK = "0"':'export STRATA_INK_DSPARK=0';
    const exe=win?'.\\build\\abyss.exe':'./build-cuda/abyss';
    const verify=win?`Get-FileHash "${pack.file}" -Algorithm SHA256`:`sha256sum "${pack.file}"`;
    list.push(['Check the original file',fileLinks(p,true)+'. '+link('abyssInkLimits')+
      ' uses the original checkpoint. The inkling2mini-unc preset downloads modified weights of exactly the same size. '+
      'Compare your SHA-256 with <code>'+esc(pack.stockHash)+'</code> before packing.',
      `hf download ${pack.repo} "${pack.file}" --revision ${REVISIONS[pack.repo]} --local-dir .\n${verify}`]);
    list.push(['Build a separate pack','Use the '+external(docsURL('abyss','tools/iq_pack.py'),'packing tool')+
      ' in the Abyss Python environment with NumPy installed. The converter expands 144 Q8_0 controller tensors to F32. Use a new output directory.',
      `${win?'python':'python3'} tools/iq_pack.py --gguf "${pack.file}" --out ink-ad-pack`]);
    list.push(['Run without drafting','Use the executable path from the '+manual+
      '. The command assumes the default CUDA source build. The reference test left the iGPU off.',
      `${setDraft}\n${exe} --glm-pack ink-ad-pack --max-context ${p.depth} --prefill auto`]);
    list.push(['Optional code test',external(companionURL(companionsOf('abyss','ink')[0]),label+' draft')+
      '. For the separate code run, set STRATA_INK_DSPARK to the absolute path of this file in place of 0 and relaunch. '+
      'The author used the old layout.',
      `hf download ${repo} "${file}" --revision ${digest} --local-dir .`]);
    return {lead:'Manual conversion of AtomicChat’s original AD-Q4_K. Keep space for both the 16.53 GB input and the generated pack.',list};
  }
  const options=['--model '+model,'--quant '+quant,'--backend '+(p.h==='halo'?'hip':'cuda'),
    '--context '+p.depth,'--no-vision'];
  if (['flash','qwen4','qwen27','muse30'].includes(p.m))
    options.push(method==='DFlash2'?'--dflash':'--no-dflash');
  if (p.m==='qwen4') options.push(method==='MTP'?'--mtp':'--no-mtp');
  if (p.m==='ds41') options.push(method==='DSpark'?'--dspark':'--no-dspark');
  if (p.m==='ink' && !method) options.push('--no-dspark');
  options.push('--download-model');
  const setup=win?'.\\setup-deepseek.bat':'./setup-deepseek.sh';
  list.push(['Prepare '+esc(F[p.f].n),[esc(pack.mix||''),links,
    'Setup creates the expert pack and prints a config name. Keep all shards together. Check available NVMe space first.'].filter(Boolean).join(' '),
    setup+' '+options.join(' '),files]);
  if (p.m==='ink' && method==='DSpark') {
    const [,repo,rev,file]=p.companion;
    list.push(['Place the draft file','Place this file beside the model in the data directory. Confirm that STRATA_INK_DSPARK points to it in the generated config.',
      `hf download ${repo} "${file}" --revision ${rev} --local-dir .`]);
  } else if (p.m==='ink' && method==='DFlash2') {
    const [,repo,rev]=p.companion;
    list.push(['Convert the draft model','Set STRATA_INK_DSPARK in the config to the absolute path of the converted file. The converted draft uses about 526 MB.',
      `hf download ${repo} model.safetensors config.json --revision ${rev} --local-dir ./ink-draft\npython tools/ink_dflash2_convert.py ./ink-draft ./ink-draft.gguf --outtype=q8_0`]);
  }
  const check=[
    ['glm54','ds41','glm','flash'].includes(p.m) &&
      'For full routing, set STRATA_GLM_TAIL_SKIP to 0 in the config’s env section. Skipping experts can raise speed and change answers.',
    p.m==='gem26' && !method && 'Set STRATA_GEM4_MTP to 0 to disable drafting.',
    method ? 'Match the reported '+esc(method)+' setting in the startup log.' :
      'Some models enable drafting by default. Check the '+manual+' before comparing base speeds.',
    win?'Use the config name printed by setup in place of the example below.':'Confirm the active config before starting the server.',
    'Open http://127.0.0.1:8082 after startup.'
  ].filter(Boolean);
  list.push(['Check settings and start',check.join(' '),
    win?'.\\START-ABYSS.bat --config "abyss-<name>.json"':'../Abyss-tools/abyss.sh start']);
  return {lead,list};
}
function basaltConversion(p,pack,win,lead,list,files) {
  const {m,f,e,depth}=p, engine=ENG[e], aux=pack.aux;
  const python=win?'python':'python3', bin=win?'.\\bin\\basalt.exe':'./bin/basalt';
  const root='./models/'+m+'-'+f, base=root+'/base', target=`"${root}/${f}.basalt"`;
  const source=external('https://github.com/'+engine.repo+'/pull/'+pack.conversionPr,'Contributor’s setup');
  const guide=external(docsURL(e,m==='ds41'?'docs/models/deepseek41.md':
    m==='flash'?'docs/models/qwen38-flash-next.md':'docs/model-file/qwen4-35b-a3b.md'),'Conversion guide');
  const quote=arg=>'"'+arg+'"';
  const get=(file,paths,dir)=>`hf download ${file.repo} ${paths.map(quote).join(' ')} --revision ${REVISIONS[file.repo]} --local-dir "${dir}"`;
  const shards=weightParts(pack), sourceFiles=[...shards,...(pack.extra?[pack.extra]:[])];
  list.push(['Prepare a source checkout',
    `${source} · ${guide}. Use ${review(e)} and its Python dependencies. Run the remaining commands from the checkout.
      Place the compiled binary in bin. Keep about ${gbs(pack.runtimeBytes/1e9)} free for the output in addition to the downloads.`,
    `git clone --depth 1 --branch ${engine.ref} https://github.com/${engine.repo}.git\ncd basalt\ngit checkout --detach ${engine.commit}`]);
  const extras=aux.members.length===1?'':`<details class="parts"><summary>${aux.members.length} files for DSpark</summary>
    ${aux.members.map(file=>external(fileURL({...aux,file}),file)).join('')}</details>`;
  list.push(['Download both inputs',fileLinks(p,true)+'. '+esc(pack.mix)+
    (m==='ds41'?' Shards 44–46 contain the draft tensors. The text-only conversion omits the vision projector.':''),
    get(pack,sourceFiles,root)+'\n'+get(aux,aux.members,base),files+extras]);
  const revised=root+'/BF16-00003-of-00003.gguf';
  if (m==='flash') {
    list.push(['Prepare a separate BF16 table',
      'The contributor used a local table. To try the linked equivalent, save <a href="tools/prepare-flash-table.py" download>prepare-flash-table.py</a> in the checkout. '+
      'This simulator helper checks the input hash and writes a new 102.4 GB copy with '+external(docsURL(e,'tools/convert/model_sections.py')+'#L117-L162','split 3 of 3')+
      '. It preserves the BF16 tensor. The resulting pack has not been benchmarked here.',
      `${python} prepare-flash-table.py "${root}/${pack.extra}" "${revised}"`]);
  }
  const gguf=(m==='flash'?[...shards.map(file=>root+'/'+file),revised]:[root+'/'+pack.file])
    .map(arg=>'--gguf '+quote(arg)).join(' ');
  const more=m==='ds41'?`--dspark "${base}" --no-vision`:
    `--compat-bf16 --sections-from "${base}/${aux.file}"`;
  const tool=python+' tools/convert/convert.py';
  const convert=`${tool} ${gguf} ${more} --out ${target}`;
  list.push(['Check the inputs',external(docsURL(e,'tools/convert/convert.py'),'Basalt converter')+
    ' · Start with a dry run. Check the detected architecture, table and drafter before creating the pack.',convert+' --dry-run']);
  list.push(['Create and verify the pack','The verification reads the pack and compares it to the source GGUF. Stop if either command fails.',
    convert+'\n'+tool+' --verify '+target+' '+gguf]);
  const options=(m==='ds41'?' --kv fp8':' --kv int8 --ple-io direct')+
    (!p.draft?' --spec 0':m==='qwen4'?' --drafter dflash2 --spec 8':m==='flash'?' --drafter mtp --spec 8':' --spec 8');
  list.push(['Start the model',
    'This command uses the selected context. The '+link('basaltCommunity')+' benchmark chooses its own window and prompt.',
    `${bin} serve ${target} --max-context ${depth}${options}`]);
  return {lead,list};
}
function kimiSteps(cur,pack,win) {
  const guide=KIMI_TREE+'docs/kimi_k31_4090.md', draft=companionsOf('colibri','kimi')[0];
  const warning='This compact pack uses the '+external(kimiRelease('r40'),'CyberRSR r40 Windows fork')+
    ' on an RTX 4090. The test used a Zen 4 processor and 192 GiB of RAM.';
  if (!win) return {lead:warning+' Choose Windows to view the preparation steps.',list:[]};
  const list=[
    ['Check storage before downloading',
      'The active files require about 5.72 TB spread over four SSDs. Three hold a 1.386 TB expert bank each. '+
      'The fourth keeps the original 1.56 TB checkpoint. Allow extra space for conversion and backups. '+
      'Check the '+external(guide+'#prepare-a-compact-bank','storage guide')+' before proceeding.'],
    ['Prepare the split checkpoint',
      external(fileURL(pack),'Kimi K3.1 Pro MXFP4')+' · '+external(companionURL(draft),'DSpark weights')+'. '+
      'Use the '+external(KIMI_TREE+'c/tools/k3_download.py','split downloader')+' to divide 92 of 96 shards across two destinations. '+
      'Verify the split, preserve the original headers and collect all 188 parts in the checkpoint directory. '+
      'Keep the draft model and its configuration in a separate folder.'],
    ['Build and verify the expert banks',
      'Follow the '+external(KIMI_TREE+'docs/experiments/kimi-k31-coding-r34/README.md#full-82432-expert-layout','full bank guide')+
      ' and verify all 82,432 experts. Use the '+external(guide+'#prepare-a-compact-bank','compact converter')+
      ' with the verified r35 bank. Copy the compact files into empty folders on each active expert drive. Keep the source files.'],
    ['Check the Windows profile',
      'Extract r40 into a separate folder. Check the paths, three active expert drives, 186 GB process limit and DSpark settings. '+
      'Verify that the launcher selected r38-scale24 before using the '+external(guide+'#r40-prompt-processing','r40 launcher')+'.',
      '.\\START-KIMI-K31-PRO.cmd -ShowSettings']
  ];
  return {lead:warning,list};
}
function ninferSteps(p,pack,win,lead,list) {
  const {m,e,f}=p, run=p.report?.rows[0];
  const dir='./models/'+m+'-'+f;
  const release=review(e), archive=docsURL(e,'docs/release-archive-'+(win?'windows':'linux')+'.md');
  const cuda=BLACKWELL.includes(p.h)?'Use the CUDA 13.4 archive with SM 120a.':
    'Use the CUDA 12.9 or 13.4 archive for '+(ADA_GPUS.includes(p.h)?'SM 89.':'SM 86.');
  list.push(['Install NInfer-all',`Extract the ${release} ${win?'Windows':'Linux'} x64 archive. ${cuda}
    Open ${win?'PowerShell':'a shell'} in the extracted directory. ${external(archive,'Archive guide')} ·
    ${external(docsURL(e,'docs/gpus.md'),'Supported GPUs')}`]);
  const fetch=(repo,file)=>`hf download ${repo.split('@')[0]} "${file}" --revision ${REVISIONS[repo]} --local-dir "${dir}"`;
  const get=[fetch(pack.repo,pack.file)];
  if (pack.extra) get.push(fetch(pack.extraRepo,pack.extra));
  list.push(['Download '+F[f].n,fileLinks(p,true)+'. '+(pack.mix?esc(pack.mix)+'. ':'')+
    'Use the Hugging Face CLI. '+external('audit/ninfer-files.csv','File sizes and SHA-256'),get.join('\n')]);
  const target=p.simple && run?.niField!==451 && run?.window || p.depth;
  const exe=win?'.\\ninfer-serve.exe':'./ninfer-serve';
  const args=[exe,`"${dir}/${pack.file}"`,'--max-context '+target,'--max-concurrency 1'];
  if (pack.extra) args.push(`--ngram-table "${dir}/${pack.extra}"`);
  if (pack.niNoTable) args.push('--no-ngram-table');
  if (run?.hostTable) args.push('--ngram-residency ram');
  const where=run?.ssdExperts?'disk':run?.offload || run?.niPlace==='Host'?'host':run?.niPlace==='Disk'?'disk':
    p.place==='ram'?'host':p.place==='ssd'?'disk':'device';
  if (where!=='device') args.push('--expert-residency '+where);
  if (run?.niShare) args.push('--expert-cache-mib '+run.niCache,'--expert-dma-share '+run.niShare);
  if (pack.niTextGiB) args.push('--embedding-residency host');
  if (['INT8','SK4V4'].includes(run?.kvType) || run?.niField && run.kvType)
    args.push('--kv-dtype '+run.kvType.toLowerCase());
  if ([111,270].includes(run?.niField)) args.push('--gdn-state-fp16');
  if (run?.niField===111) args.push('--host-cache-mib 0 --kv-headroom-mib 192');
  if (run?.niField===500) args.push('--loop-kv last-full --expert-cache-mib 4480 --lookup-ngram 3');
  if (run?.niField===444) args.push('--no-cuda-graph');
  if (run?.niField===693) {
    args.push('--embedding-residency host --kv-resident '+Math.min(target,8192));
    if (p.draft) args.push('--lookup-ngram 8 --lookup-draft-tokens 7');
  }
  if ((run?.labRun || run?.niField) && p.draft && run.method!=='Drafting') {
    args.push('--spec '+run.method.toLowerCase());
    if (run.draftSteps) args.push('--draft-tokens '+run.draftSteps);
    if (run.niFloor!=null) args.push('--draft-min-p '+run.niFloor);
  }
  if (run?.niRun==='dec16') {
    args.push('--prefill-chunk 1024 --no-prefix-reuse');
    if (where==='host') args.push('--expert-cache-mib 8192');
    if (run.draft) args.push('--spec '+run.method.toLowerCase(),'--draft-tokens '+run.draftSteps);
    if (run.niFloor!=null) args.push('--draft-min-p '+run.niFloor);
  }
  if (!p.draft) args.push('--spec none');
  const command=args.join(' ');
  const condition=run?.hostTable?'The IQ4_NL table alone takes 10.73 GiB of system RAM. ':
    m==='qwen4' && !pack.niNoTable?'The server can read the lookup table from disk. A cold file can slow down the first requests. ':'';
  list.push(['Check available memory',condition+'This checks the selected window and file layout before starting the server. '+
    external(docsURL(e,'docs/memory.md')+'#memory-plan','Memory plan'),command+' --memory-plan']);
  const scope=run?.niField?'The original '+external(run.reportOrigin,'field report')+
    (run.commit?' used commit '+esc(run.commit):' used '+esc(run.ver))+'. '+
    (run.niConverted?'That user converted the same text quant locally. The current download can include other components. ':'')+
    (run.niField===451?'The newer build reserves more memory for CUDA Graphs. Start with this smaller window. ':''):
    run?.ver?'The report used '+external(releaseURL(e,run.ver),run.ver)+
    '. These instructions use the current reviewed build. ':run?
    'The benchmark did not give an exact engine release. This command targets the reviewed build. ':'';
  const mode=run?.method==='Drafting'?'The author did not name the draft method. Check the server log for the default.':
    run?.niRun==='dec28' || (p.draft && (run?.niRun?.startsWith('muse') || run?.niRun==='stq4'))?
    'The benchmark used automatic drafting. Verify the draft method at startup.':
    p.draft?'The command includes the reported draft settings.':'This command disables speculative decoding.';
  list.push(['Start the model',scope+'The command allocates a '+target.toLocaleString('en-US')+
    '-token window. '+mode+' '+external(docsURL(e,'docs/server-options.md'),'Server settings'),command]);
  list.push(['Check the server','A local request should return the loaded model ID.',
    (win?'Invoke-RestMethod':'curl')+' http://127.0.0.1:8080/v1/models']);
  return {lead,list};
}
function steps() {
  const {e,m,f,depth,place} = cur;
  const engine = ENG[e], os = S.os, mac = S.t==='mac', win = os==='win';
  const docs = external(docsURL(e),'compatibility guide');
  const pack = PACK[m][f], list = [];
  const parts=pack ? weightParts(pack) : [];
  const files=parts.length>1 ? `<details class="parts"><summary>${pack.convert==='basalt' && pack.extra?'First':'All'} ${parts.length} ${pack.members && !pack.file?'installer files':pack.file.endsWith('.basalt')?'Basalt parts':'GGUF shards'}</summary>
    ${parts.map(file=>external(fileURL({...pack,file}),pack.members?file:file.split('/').pop())).join('')}</details>` : '';
  if (place==='no') return {lead:cur.reason+' '+openTab('support','Check alternatives'),
    list:files ? [['Weight files for reference',fileLinks(cur,true),null,files]] : []};
  const label = F[f].n;
  if (f==='kmx40') return kimiSteps(cur,pack,win);
  const lead = `Allow ${gbs(cur.size)} for the listed weights and additional space for metadata, caches and any conversions. ${engine.note}`;
  if (mac!==(os==='mac') || (S.h==='spark' && os!=='linux')) return {
    lead:mac?'This is an Apple silicon configuration. Choose macOS.':S.h==='spark'?'DGX Spark uses Linux.':'Choose a matching desktop OS or change the device to a Mac.',list:[]
  };
  const guide = external('https://github.com/'+engine.repo+'/tree/'+engine.ref,'installation instructions');
  if (cur.caution) list.push(['Check the reported failure',fieldNoteText(cur.caution)]);
  if (S.t==='gpu') list.push(['Check your card','Confirm that the selected GPU is visible and check its free VRAM.','nvidia-smi']);
  if (e==='abyss') return abyssSteps(cur,pack,win,lead,list,files);
  if (e==='ninfer') return ninferSteps(cur,pack,win,lead,list);
  if (pack.convert==='basalt') return basaltConversion(cur,pack,win,lead,list,files);
  const setup = {
    atomic:`git clone --depth 1 --branch ${engine.ref} https://github.com/${engine.repo}.git\ncd atomic-engine\ngit checkout --detach ${engine.commit}`,
    llama:win?'winget install llama.cpp':'',
    ollama:win?'winget install Ollama.Ollama':mac?'brew install ollama':'',
    mlx:'python3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install mlx-lm=='+versionOf(e).slice(1),
    vllm:S.h==='spark'?'':'uv venv --seed\nsource .venv/bin/activate\nuv pip install vllm=='+versionOf(e).slice(1)+' --torch-backend=auto'
  }[e];
  const system = e==='vllm' && win ? 'Use a Linux shell under WSL 2. ' :
    e==='ds4' && win ? 'Use a supported Linux build. ' :
    S.h==='spark' && e==='infer' ? 'Build the ARM64 version on Linux with the CUDA toolkit. ' :
    S.h==='spark' ? 'Use the ARM64 CUDA build. ' : '';
  list.push(['Install '+engine.n,`${system}Use the ${guide} for ${review(e)} and verify the installed version. Check the ${docs} for backend requirements.`,setup]);
  const blob = e==='llama' && !!pack.blob;
  const root = './models/'+m+'-'+f, path = blob ? '"$model"' : '"'+root+(pack.file?'/'+pack.file:'')+'"';
  const coliImport=e==='colibri' && ['qwen4','qwen27','flash'].includes(m) && ['GGUF','GSQ-RCO'].includes(F[f].family);
  const coliFiles = e==='colibri' && (coliImport || (F[f].family!=='GGUF' && F[f].family!=='GSQ-RCO' && m!=='kimi'));
  const atomic=e==='atomic'?atomicSetup(cur,os,root,path):null;
  if (atomic?.step) list.push(atomic.step);
  const chooser = blob || atomic?.installer || ['maya','strata','pulsar','ollama','ds4'].includes(e) || (e==='colibri' && !coliFiles);
  const [repo,branch] = pack.repo.split('@');
  const id = REVISIONS[pack.repo];
  const draft = e==='pulsar' ? ' Its installer also fetches '+external(draftURL(m),PULSAR_DRAFT[m][0])+' ('+gbs(cur.draftBytes/1e9)+').' : '';
  const info = [fileLinks(cur,true)+'.',branch && !/^[0-9a-f]{40}$/.test(branch) ? 'Branch '+esc(branch)+'.' : '',
    pack.members ? 'Let Strata fetch the files in their original folders.' :
      pack.count>1 ? (pack.file.endsWith('.basalt') ? 'Keep both Basalt files in one directory. Open part 1 and Basalt will load part 2 automatically.' : 'Keep all '+pack.count+' weight shards together.') : '',
    pack.target==='ds41f-mxfp4' ? 'Allow about 935 GiB while the DwarfStar script merges the nine shards into one GGUF.' : '',
    pack.mix ? esc(pack.mix)+'.' : '',
    pack.extraRepo && cur.companion ? 'The source gives the draft method only. The linked draft weights are a compatible example.' : '',
    pack.communityPack ? 'See the '+external(packCard(pack),'pack author’s notes')+' and the '+
      external('audit/basalt-packs.csv','file audit')+'.' : '',
    pack.fromGGUF ? 'This is a ready-to-use Basalt file. Its '+external(fileURL(PACK[m][pack.fromGGUF]),'original GGUF')+
      ' is only needed to repeat the conversion.' : '',
    pack.manual===e ? 'The engine lists this family, but the built-in installer omits this branch. Use only with a matching local loader.' : '',
    patchFor(e,pack) ? esc(pack.patch) : '',
    e==='ollama' ? (pack.mlxRuntime ? 'MLX runner. Use Apple silicon or a compatible CUDA 13 build.' : 'GGUF runner.')+
      (pack.min?' Requires Ollama '+pack.min+' or later.':'')+' Check the registry digest starting with '+pack.digest.slice(0,12)+'.' : '',
    pack.aliases ? 'Same weights in '+pack.aliases.map(file=>external(fileURL({...pack,file}),file)).join(', ')+'. Templates or defaults may differ.' : '',
    pack.legacy ? 'This loader uses the earlier file layout.' : '',
    pack.convert==='colibri' ? 'This is a local conversion. The download size covers the source weights. The memory estimate uses the repacked layout.' :
      pack.convert ? 'Convert the source weights using the GLM guide before serving.' : '',
    pack.bundled ? 'Bundled draft or projector files add '+gbs(pack.bundled/1e9)+', included in the download total.' : '',
    draft].filter(Boolean).join(' ');
  const qwenStrata=e==='strata' && m==='qwen4';
  const strataFlash=e==='strata' && m==='flash';
  let strataLaunch='strata launch';
  const qwenProfile=qwenStrata && S.t==='gpu' && HW[S.h].v==='NVIDIA' &&
    ({sc:'Compact',sc3:'Compact',sb3:'Balanced',iq4xs:'UD-IQ4_XS'})[f];
  if (qwenProfile && cur.report?.rows.every(r=>r.strataTrial)) {
    const lookup=cur.report.method==='Lookup';
    strataLaunch+=` --family qwen4-35b-a3b --model ${qwenProfile} --context ${depth} --parallel 1`+
      (f==='iq4xs'?'':' --ple q4')+' --kv int8 --mtp '+(lookup?'off':'on')+
      (f==='sc'?` --model-path ${path} --custom-label Compact-v2`:'');
    const legacy=f==='sc'?'Place your original v2 weights and PLE file in '+root+
      '. Check the loaded file before benchmarking. Selecting Compact in the installer fetches v3. ':'';
    list.push(['Strata settings',legacy+(lookup?'Lookup stays active with MTP off.':
      'The benchmark used MTP with INT8 cache.')+' '+external(docsURL(e,'docs/QWEN4_35B.md'),'Qwen4 guide')]);
  }
  const familyBuild=e==='strata' && STRATA_MODELS[m]?.[f];
  if (familyBuild && S.t==='gpu' && !mac) {
    const nano=m==='nano', family=nano?'nemochonk':'glimmer';
    const row=cur.report?.rows[0];
    const kv=row?.kvType?.toLowerCase();
    const toggle=cur.draft && (nano?row?.method==='DMTP5':row?.method==='DFlash2');
    // The CLI's Glimmer fit check reads s.mtp. Suffix lookahead does
    // not load the neural draft and needs no separate DFlash weights.
    strataLaunch+=` --family ${family} --model ${familyBuild} --context ${depth} --parallel 1`+
      ((nano?['fp8','q8_0','bf16']:['q4_1','q8_0']).includes(kv)?' --kv '+kv:'')+
      ' --mtp '+(toggle?'on':'off');
    const note=nano?(row?.noProposals?'The DMTP5 run recorded zero proposals. Verify the startup log.':
      toggle?'Verify that the DMTP5 file loads.':'The command starts with DMTP5 disabled.'):
      toggle?'The draft setting enables DFlash2.':'DFlash2 is disabled. Suffix lookahead can still reuse earlier tokens.';
    list.push(['Strata settings',note+' '+external(docsURL(e,'docs/'+(nano?'NEMOCHONK':'MUSE_GLIMMER')+'.md'),
      'Model guide')+' · '+external(docsURL(e,'terminal/strata_cli/launch/settings.py'),'Launcher options')]);
  }
  if (strataFlash) {
    const [family,model]=pack.strata;
    const guide=family==='gyro'?'GYRO':family==='nvfp4'?'NVFP4':mac?'MAC':'MODELS';
    const args=' --family '+family+' --model '+model;
    const local=f==='q4xl';
    const setup=win?'SETUP.bat':'./setup.sh';
    strataLaunch=(local||mac?setup:'strata launch')+args+(local?' --gguf-dir '+(win?'D:\\models':'/path/to/shards'):'');
    const note=local?'Point setup to the four v3.1 shards. Without a local folder it downloads the earlier split.':
      f==='oldq4xl'?'Use the installer download. The v3.1 split has different shard boundaries.':
      f==='oldiq4xs'?'Choose UD-IQ4_XS for the three-part release. UD-IQ4_XS-v31 has four parts and different tensor types.':
      f==='iq4xs'?'Select UD-IQ4_XS-v31. The unversioned name loads the earlier three-part build.':
      pack.prepare?'Allow about 110 GB of temporary disk space beyond the download. Strata prepares the pack on this machine.':
      family==='nvfp4'?'These are prebuilt packs. Blackwell has native FP4 hardware. Earlier NVIDIA GPUs use the 8-bit path.':
      family==='gyro'?'Keep the GGUF file on a fast SSD. Strata reads the lookup table on demand.':'Check the memory plan in setup before downloading.';
    list.push(['Flash-Next',note+' '+external(docsURL(e,'docs/'+guide+'.md'),'Strata guide')+' · '+
      external(docsURL(e,mac?'terminal/strata_control/mac_fit.py':'terminal/setup.py'), 'Installer catalog')]);
  }
  const qwenDFlash=qwenStrata && HW[S.h].v==='NVIDIA';
  const companions = companionsOf(e,m).filter(c=>c!==cur.companion &&
    (e!=='vllm' || m!=='qwen27' || f==='unsnv') &&
    (e!=='colibri' || (m==='qwen4' ? coliImport && S.t==='gpu' : c[2]===id && (m!=='qwen27' || f==='iq2xxs'))) &&
    (m!=='ds41' || (c[0]==='DSpark · R2')===!!pack.atomicVariant) &&
    (e!=='atomic' || m!=='qwen4' || !mac) &&
    (e!=='atomic' || m!=='gem26' || c[0].includes('QAT')===(f==='qatxl')) &&
    (e!=='llama' || m!=='flash' || c[2]===id) &&
    (e!=='llama' || m!=='nano' || c[2]===id) &&
    (e!=='llama' || m!=='qwen4' || (c[1].startsWith('ggml-org/')===pack.repo.startsWith('ggml-org/'))) &&
    (!qwenStrata || c[0]!=='DFlash2' || qwenDFlash) &&
    (c[0]!=='Native MTP' || F[f].family==='Strata'));
  if (companions.length) {
    const links=companions.map(c=>external(companionURL(c),c[0]+' · '+gbs(c[4]/1e9))).join(' · ');
    list.push([e==='strata'?'Companion weights':'Optional companion weights',links+
      (e==='strata' && m==='ink'?'. Strata setup also downloads the vision file and DFlash 2.':
        '. Check the selected release and allocate extra memory when enabling these components.')]);
  }
  if (qwenDFlash) list.push(['Qwen4 drafting','Auto selects MTP. To use DFlash2 on NVIDIA, fetch its weights once. Strata verifies the download and creates a 222.7 MB pack. '+external(docsURL(e,'docs/QWEN4_35B.md')+'#13-dflash2-through-the-server-opt-in-nvidia-drafting-config-chosen-packs-and-the-qwen4-tap','Drafting guide'),
    'strata drafting fetch']);
  if (qwenStrata && pack.paired) list.push(['Match the lookup table',
    (pack.table>40e9 ? 'Choose the optional BF16 PLE table (40.96 GB). The standard Q8 table has different results.' :
      'Use the standard Q8_0 PLE table (21.76 GB).')+' '+external(docsURL(e,'terminal/strata_control/qwen4_family.py')+'#L2069-L2070','Strata table definitions')]);
  const sameSnapshot=cur.companion?.[1]===repo && cur.companion?.[2]===id;
  const sources=[...parts,!pack.extraRepo && pack.extra,sameSnapshot && cur.companion[3]].filter(Boolean);
  const fetch = pack.file ? sources.map(s=>'"'+s+'"').join(' ') : '';
  let download = !chooser ? `hf download ${repo} ${fetch} --revision ${id} --local-dir "${root}"` : '';
  if (pack.extraRepo) {
    const [tables]=pack.extraRepo.split('@');
    download+=`\nhf download ${tables} "${pack.extra}" --revision ${REVISIONS[pack.extraRepo]} --local-dir "${root}"`;
  }
  if (cur.companion && !sameSnapshot && (e==='llama'||atomic && !chooser)) {
    const [,other,revision,file]=cur.companion;
    download+=`\nhf download ${other} "${file}" --revision ${revision} --local-dir "${root}${atomic && m==='qwen4'?'/draft':''}"`;
  }
  if (pack.aux) download+=`\nhf download ${pack.aux.repo} --revision ${REVISIONS[pack.aux.repo]} --local-dir "${root}-quark"`;
  if (e==='vllm' && cur.companion) {
    const [,other,revision]=cur.companion;
    download+=`\nhf download ${other} --revision ${revision} --local-dir "${root}-draft"`;
  }
  if (e==='ollama') download = 'ollama pull '+pack.file;
  if (blob) {
    const show='ollama show '+pack.file+' --modelfile';
    download='ollama pull '+pack.file+'\n'+(win ?
      `$model = ((${show} | Select-String '^FROM ' | Select-Object -First 1).Line -replace '^FROM ', '').Trim('"')\n$model` :
      `model=$(${show} | sed -n 's/^FROM //p' | head -n 1 | tr -d '"')\nprintf '%s\\n' "$model"`);
  }
  if (e==='ds4' && pack.target) download = './download_model.sh '+pack.target;
  const tool = !chooser ? 'Use the '+external('https://huggingface.co/docs/huggingface_hub/guides/cli','Hugging Face CLI')+
    (pack.file ? ' with this pinned file list.' : ' to fetch the full repository for the loader. It can contain optional files beyond the weight estimate.') :
    blob?'Use Ollama to fetch the GGUF and locate it in the local store. Confirm that the printed path ends with sha256-'+pack.blob+' and is readable. Keep the same shell open to run llama.cpp directly.' :
    e==='ollama'?'Tags may change. Check the registry before downloading.':'Match the file and precision in the project installer.';
  list.push(['Get '+label,info+' '+tool,download,files]);
  if (coliImport) {
    const draft=cur.companion?.[0].startsWith('MTP')?` --mtp "${root}/${cur.companion[3]}"`:'';
    const note=pack.paired?'Download only the selected lookup table. The importer will link it as the last part. ':'';
    const backend=cur.report?.rows[0]?.backend;
    const tested=backend && ['CUDA','Vulkan'].includes(backend)?
      `The selected result used ${backend} with ${cur.draft?'MTP enabled':'drafting off'}. Verify those settings at startup. `:'';
    list.push(['Import the local GGUF',note+tested+'Keep the source files in place after import. See the '+
      external(docsURL(e,m==='qwen27'?'docs/qwen36.md':'docs/qwen38.md'),'engine guide')+'.',
      `coli import ${path} --out "${root}.colibri"${draft}`]);
  }
  if (e==='colibri' && m==='kimi') {
    list.push(['Check the Kimi storage budget',
      'Use all 96 shards of the original MXFP4 checkpoint. Allow about 1.56 TB on a fast local drive. '+
      (mac?'The M5 Max test used a patched Metal build with 44 GB for the expert cache and an external SSD. ':'')+
      external(docsURL(e,'docs/kimi_k3.md')+'#kimi-k31-pro','Kimi guide'),'coli pull kimi-k3.1-pro']);
  }
  const glmPack=pack.convert===true && m==='glm' && ['basalt','ada'].includes(e);
  const convertedPath=`"${root}/glm-5.3-flash.basalt"`;
  if (glmPack) {
    const doc=external(docsURL(e,'docs/models/glm-5-3-flash.md'),'GLM conversion guide');
    list.push(['Convert the GGUF shards',
      `Run the download, conversion and server commands from the ${versionOf(e)} source checkout. The converter finds all parts beside the first one. Keep space for both the GGUFs and the converted file. Verify the pack with the ${doc}.`,
      `${win?'python':'python3'} tools/convert/convert.py --gguf ${path} --out ${convertedPath}`]);
  }
  if (pack.convert==='colibri') {
    const source=m==='qwen27'?'qwen36':m==='ink'?'inkling':m==='nano'?'nemochonk':'qwen38';
    const doc=external(docsURL(e,'docs/'+source+'.md'),'conversion guide');
    const out=`"${root}-converted"`;
    const command=m==='qwen27' ? `python3 c/tools/convert_qwen36.py --model ${path} --out ${out}` :
      m==='nano' ? `${win?'python':'python3'} c/tools/convert_nemochonk_int4.py --indir ${path} --outdir ${out}` :
      m==='ink' ? `python3 c/tools/convert_inkling2_int4.py --indir ${path} --outdir ${out}` :
      pack.aux ? `python3 c/tools/convert_qwen38_experts_mxfp4.py --model ${path} --quark "${root}-quark"` :
      `python3 c/tools/convert_qwen38_experts_int4.py --model ${path}`;
    const hint=m==='qwen27'?'Keep about 51 GB free for the intermediate F16 container. Set the dense precision variables above in the engine environment.':
      m==='nano'?'Allow about 51 GB for text weights and 3.4 GB for the separate vision file. The converter also needs params.json and tekken.json from the original snapshot.':
      m==='ink'?'Open the converted directory in the engine.':'Keep the original snapshot and point the loader at it. The converter writes a separate expert directory.';
    list.push(['Prepare the local weights',`Follow the ${doc} in the ${versionOf(e)} source checkout. Run the download and conversion commands from that checkout. ${hint}`,command]);
  }
  if (pack.preview && e==='basalt') {
    list.push(['Alternative for source builds',
      'Use the standard file above with '+versionOf(e)+'. The separate '+external(previewURL(pack),'STQ DFlash 2 pack')+
      ' ('+gbs(pack.preview.bytes/1e9)+') requires a build containing '+
      external('https://github.com/jesdga95/basalt/pull/5181','Basalt PR #5181')+'. Its results are excluded from the comparison.']);
  }
  if (pack.paired && !chooser && !atomic && !coliImport) {
    const sibling = pack.file.replace('00001-of-00002','00002-of-00002');
    list.push(['Pair the lookup table','For a numbered-shard loader, place the selected table beside shard one with the second shard name. A hard link avoids duplicating the file on the same volume.',
      win ? `New-Item -ItemType HardLink -Path "${root}/${sibling}" -Target "${root}/${pack.extra}"` :
        `ln "${root}/${pack.extra}" "${root}/${sibling}"`]);
  }
  const table = pack.extra && !pack.paired ? ` --ple "${root}/${pack.extra}"` : '';
  const arm=cur.report?.rows[0];
  const mixed=arm && glimmerCache(arm);
  const spec = cur.companion && (arm?.draftSpec ? [arm.draftSpec,arm.draftSteps] : {
    'EAGLE-3':['draft-eagle3',3], MTP:['draft-mtp',m==='flash'?2:4], DSpark:['draft-dspark',3], DFlash:['draft-dflash',7]
  }[cur.companion[0]]);
  const atomicTrial=e==='llama' && arm?.atomicTrial && cur.draft;
  const testedSteps=arm?.draftSteps?' --spec-draft-n-max '+arm.draftSteps:'';
  const podLlama=e==='llama' && cur.report?.rows.every(r=>r.strataTrial);
  const draftArgs = cur.draft && arm?.metalPair ? ' --spec-type draft-mtp --spec-draft-n-max 2' :
    cur.draft && podLlama && arm.method==='MTP' ? ' --spec-type draft-mtp'+testedSteps :
    atomicTrial && arm.method==='MTP' ? ' --spec-type draft-mtp'+testedSteps :
    atomicTrial && arm.method==='ngram-mod' ? ' --spec-type ngram-mod' :
    atomicTrial && cur.companion && ['DFlash2','DSpark'].includes(arm.method) ?
      ` -md "${root}/${cur.companion[3]}" --spec-type draft-${arm.method.toLowerCase()}${testedSteps} -fa on --jinja` :
    spec ? ` -md "${root}/${cur.companion[3]}" --spec-type ${spec[0]} --spec-draft-n-max ${spec[1]}` : '';
  const cacheReport = cur.report || cur.prediction?.anchor;
  const cacheRows = cacheReport?.rows || [];
  const cpuMoe=cur.report?.rows[0]?.cpuMoe;
  const expertArgs=podLlama ? ' -ngl 99 --cache-ram 0'+(arm.threads?' -t '+arm.threads:'')+
    (cpuMoe?' --n-cpu-moe '+cpuMoe+' --load-mode none':'') :
    cpuMoe && cur.report.rows.every(r=>r.cpuMoe===cpuMoe) ?
    ' -ngl 99 --n-cpu-moe '+cpuMoe : '';
  const vllmDraft=e==='vllm' && cur.draft ? vllmSpeculation(cur,root) : '';
  const kvArgs=podLlama && arm.kvType==='F16' ? ' -fa on -ctk f16 -ctv f16' :
    cur.layout && !cur.layout.mixed ? ' -fa on -ctk '+cur.kvMode.toLowerCase()+' -ctv '+cur.kvMode.toLowerCase() :
    arm?.metalPair || arm?.niField && arm.kvType==='Q4_0' ? ' -fa on -ctk q4_0 -ctv q4_0' :
    ['oracomputing','github/mart-dore','github/NandoTheessen'].includes(arm?.study) && arm.kvType==='Q8_0' ?
      ' -fa on -ctk q8_0 -ctv q8_0' : '';
  const kvHint = mixed || cur.layout?.mixed ?
    'The standard release uses one cache format per tensor across all layers. Its default cache may need more memory than the benchmark.' :
    kvArgs ? 'The command uses the tested K and V types with flash attention.' :
    cur.hostEmbedding ? 'The INT8 cache uses 33 KiB per position. '+(cur.kvResident?'The first '+cur.kvResident.toLocaleString('en-US')+' positions stay on the GPU. The rest use host RAM.':'The cache stays on the GPU.') :
    cur.observedPeak ? 'The reported run used --kv int8 --kv-resident auto and no drafting. Check free VRAM before loading.' :
    cur.kvMode==='INT8' ? 'Choose --kv int8.'+(cur.kvHost?' Use --kv-streaming on --kv-resident 32768 on a native installation. WSL keeps the cache in VRAM.':'') :
    cacheReport?.kvType ? 'The benchmark used '+esc(cacheReport.kvType)+' KV. Check the K and V settings in the report before comparing speeds.' : '';
  const cacheSizes = cacheRows.map(r=>r.expertMiB).filter(Boolean);
  const cacheHint = cur.tuned && cacheSizes.length ?
    'The published runs used --moe-cache-mib '+[...new Set(cacheSizes)].sort((a,b)=>a-b).join(' or ')+'. Check the source for the matching CPU split and load mode.' : '';
  const pulseID = repo+(pack.file?':'+label.replace(/^(GSQ |Meta )/,''):'');
  const ds4File=pack.target==='ds41f-mxfp4' ? pack.file.replace('-00001-of-00009','') : pack.file;
  const ds4Backend=mac?'--metal':S.h==='halo'?'--rocm':'--cuda';
  const ds4Slots=cacheRows[0]?.slots;
  const ds4Stream=place==='ssd' ? ' --ssd-streaming'+(ds4Slots?' --ssd-streaming-cache-experts '+ds4Slots:'') : '';
  const nativeKV=cur.report?.rows[0].kv;
  const basaltKV=m==='glm' ? '' : cur.report?.rows.every(r=>r.labAutoKV) ? ' --kv int8 --kv-resident auto' :
    cur.hostEmbedding ? ' --kv int8'+(cur.kvResident?' --kv-resident '+cur.kvResident:'') :
    cur.projector ? ' --kv int8 --ple-io direct' :
    ['int8','fp8','fp16'].includes(nativeKV) && cur.report.rows.every(r=>r.kv===nativeKV) ? ' --kv '+nativeKV : '';
  const [drafter,draftLength]=pack.basaltDraft || [];
  const testedDraft=arm?.ladder && ['mtp','dflash2'].includes(arm.ladder) ? arm.ladder : '';
  const embeddedArgs=(cur.staged?' --vision dynamic':'')+
    (!cur.draft ? ' --spec '+(m==='ink'?'1':'0') :
      testedDraft ? ' --drafter '+testedDraft :
      arm?.labRun && arm.draftSteps ? ' --spec '+arm.draftSteps :
      drafter ? ' --drafter '+drafter+' --spec '+draftLength : cur.embeddedDraft?' --spec 16':'');
  const basaltStart=glmPack ? `${win?'.\\bin\\basalt.exe':'./bin/basalt'} serve ${convertedPath} --max-context ${depth} --spec 0` :
    `${win?'.\\bin\\basalt.exe':'./bin/basalt'} serve ${path} --max-context ${depth}${basaltKV}${embeddedArgs}`;
  const start = {
    atomic:atomic?.start,
    llama:`llama serve -m ${path}${table} -c ${depth} -np 1${S.t==='cpu'||S.t==='ssd'?' --device none':''}${expertArgs}${kvArgs}${draftArgs}${cur.tuned || (place==='ssd' && S.t!=='ssd')?' --moe-cache-fit':''}`,
    ik:`llama-server -m ${path} -c ${depth}`,
    ollama:'ollama run '+pack.file,
    vllm:`vllm serve ${path} --max-model-len ${depth}${arm?.pureTensor && m!=='oss120'?' --language-model-only':''}${arm?.triton?' --attention-backend TRITON_ATTN':''}${vllmDraft}`,
    mlx:`mlx_lm.server --model ${path} --port 8080`,
    pulsar:'./pulsar serve --model '+pulseID+(f==='m4text'?' --language-only':''),
    strata:qwenDFlash && cur.companion?.[0]==='DFlash2'?'strata launch --drafting dflash2':strataLaunch,
    basalt:basaltStart, ada:basaltStart,
    maya:win?'START-MAYA.bat launch':'./maya.sh launch',
    colibri:coliImport ? `coli serve --model "${root}.colibri"` :
      m==='nano' && pack.convert==='colibri' ? `coli serve --model "${root}-converted"` : 'colibri launch',
    infer:`inferssd serve -m ${path}${table}`,
    ds4:pack.target?`./ds4 ${ds4Backend} -m "gguf/${ds4File}" --ctx ${depth}${ds4Stream}${cur.draft?' --mtp':''}`:''
  }[e];
  const tips = {
    atomic:atomic?.note,
    omlx:'Use the oMLX model directory and choose the downloaded checkpoint in the server. Check its architecture patches.',
    exl:'Load this local EXL3 directory with the server and verify the reported bitrate and CPU offload settings.',
    mag:'Run the local model assessment and select the downloaded GGUF.',
    maya:'Use setup to select the matching tier and install the model before launch.',
    ds4:'Verify the path printed by the download script.'+(ds4Slots?' The cache slot count comes from the speed test. Remove the slot override to let this version fit the cache automatically.':''),
    ollama:'Start the service, then run the exact tag below. Set num_ctx in the client and verify the loaded model with ollama ps.',
    strata:'Select this exact build, including its table if offered. Check the selected offload and draft settings.',
    colibri:coliImport || m==='nano' && pack.convert==='colibri'?'Verify the backend, weight format and memory placement in the startup log.':
      coliFiles?'Load the local directory with the matching engine in the '+external(docsURL(e,'docs/'+(['qwen27','q36'].includes(m)?'qwen36':m==='ink'?'inkling':'qwen38')+'.md'),'model guide')+'. Confirm the loaded format in the startup log.':'Select the same model and format in the launcher. Place streamed weights on the fastest drive available.',
    basalt:m==='q36'?'This is a deprecated opt-in path. Check the model guide for the release flag.':
      cur.report?.rows.every(communityPreset)?'This starts the server. The community benchmark runs its own workload and chooses a separate window.':'',
    ada:m==='q36'?'This is a deprecated opt-in path. Check the model guide for the release flag.':
      m==='qwen4'?'The '+external(docsURL(e,'docs/models/qwen4-35b-a3b.md'),'Qwen4 guide')+' describes when solo verification can use a 32-row window.':
      m==='muse30'?'The '+external(docsURL(e,'docs/models/museglimmer.md'),'Muse Glimmer guide')+' also covers optional n-gram drafting.':''
  };
  const note = cur.prediction?.peers ? 'The estimate assumes drafting as in the Basalt community chat benchmark. See Speed reports for the reference cards.' :
    e==='atomic' && m==='ds41' ? 'DSpark adds 8.51 GB to the target files.' :
    e==='vllm' && cur.draft && !vllmDraft ? 'This starter command runs the base model. The reports do not establish a single draft configuration. Check the linked runs before enabling speculation.' :
    cur.draft || e==='pulsar' ? 'Match the draft settings and prompt in the speed report.' :
    cur.staged?'This text budget uses '+external(docsURL(e,'docs/models/museglimmer.md'),'dynamic vision staging')+' and leaves the bundled 1.74 GiB drafter off.':
    'For base timings, disable drafting if the runtime enables it by default.';
  list.push(['Start the model',[tips[e],`Set a ${depth.toLocaleString('en-US')}-token window. ${note}`,cacheHint,kvHint,
    cur.hostEmbedding?'Allow 2.4 GiB of pinned RAM for the '+external(docsURL(e,'docs/models/qwen38-27b.md'),'token embedding')+'.':
    place==='ram'?'Check how many layers or experts land in host RAM.':place==='ssd'?'Cold reads can be much slower than warm runs.':''].filter(Boolean).join(' '),
    pack.patch || pack.manual===e || (pack.convert && !glmPack && f!=='cnano') || (m==='q36' && ['ada','basalt'].includes(e))?'':start]);
  if (mixed) {
    const build=external('https://github.com/ggml-org/llama.cpp/commit/e09483ccbf39153b8b8825586cb5d0bf7006d7dc','the tested llama.cpp build');
    const method=external(SRC[arm.src][1].split('/evidence/')[0]+'/evidence/quant-sweep/METHODS.md','benchmark instructions');
    list.push(['Reproduce the mixed cache run',
      `Stop the first server. Use ${build} for separate sliding-window cache flags. The ${method} use a warmed ${arm.ctx/1024}K window, ${arm.hostBlocks} decoder blocks on CPU and one request at a time.`,
      `llama-server -m ${path} --override-kv tokenizer.ggml.pre=str:inkling2 --fit off -ngl ${53-arm.hostBlocks} -np 1 -c ${arm.ctx} -b 64 -ub 64 -fa on -ctk q4_1 -ctv q4_1 --cache-type-k-swa f16 --cache-type-v-swa f16 --reasoning-effort medium --jinja --no-ui --no-context-shift --host 127.0.0.1 --port 8080 -lv 4`+
      (arm.draft ? ' -ngld 99 -ctkd f16 -ctvd f16'+draftArgs+' --spec-draft-p-min 0' : '')]);
  }
  const trial=cacheTrial();
  if (trial) list.push(['Optional expert cache trial',trial+' Stop the previous server first. Check the cache size in the startup log and compare the same prompts after warmup.',start+' --moe-cache-fit']);
  const port = {llama:8080,ik:8080,ollama:11434,vllm:8000,mlx:8080}[e];
  if (port && !cur.conditional) {
    const long = allocation(S.t,S.h,m,f,e,cur.ram,65536);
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
  if (S.simple) {
    const options=Object.values(comparison.choices).flatMap(c=>c.list);
    const data=options.map(p=>[...combinationRow(p),badge(p)]);
    csv([S.h,S.m,'builds'].join('-')+'.csv',[[...combinationHeader,GOALS[S.goal].name+' pick'],...data]);
    return;
  }
  const rows = [['Device','RAM (GB)','Model','Context budget','Preference','Target bits','Engine','Version','Quantization','Support','Status','Download GB','Budget GiB','Speed basis','Drafting','Decode tok/s','Low','High','Recommendation','File URL','Companion','Source URLs','KL','Quality source','llama.cpp KV type','Other measured KV speeds','Other KV source URLs','Optional expert cache estimate','Cache estimate low','Cache estimate high','Agreement %','Log perplexity','Quality targets',
    'KV budget type','Host KV GiB','Measured KV MiB','Reported failure','Failure source','Build ID',
    'Projection from preset','Projection from tok/s','Projection sources']];
  for (const [e,E] of Object.entries(ENG)) {
    const prefix=[name(S.h),capacity(S.h,S.ram),MODELS[S.m].n,S.depth,GOALS[S.goal].name,S.autoBits?"Auto":S.bits,E.n,versionOf(e)];
    const list=comparison.choices[e]?.list||[];
    if (!list.length) rows.push([...prefix,'','Unconfirmed',unavailable(e,S.m,S.h)]);
    for (const p of list) {
      const pack=PACK[p.m][p.f], trial=cacheScenario(p), anchor=p.prediction?.anchor;
      rows.push([...prefix,F[p.f].n,supportLevel(e,p.m,p.f),p.reason || placeText[p.place],p.size,+p.need.toFixed(3),
        speedLabel(p),p.draft,p.kind==='range'?'':p.tps,p.lo,p.hi,badge(p),fileURL(pack),
        e==='pulsar'?draftURL(p.m):p.companion?companionURL(p.companion):pack.extra?fileURL(pack,true):pack.aux?fileURL(pack.aux):'',
        [...new Set(p.report?.rows.map(r=>SRC[r.src][1]))].join(' '),pack.kl,qualityStudy(pack)?.[2],
        p.report?.kvType,otherKVSpeeds(p.report),[...new Set(p.report?.otherKV?.flatMap(x=>x.rows.map(r=>SRC[r.src][1])))].join(' '),
        trial?.tps,trial?.lo,trial?.hi,pack.agree,pack.logPpl,pack.targets,
        p.kvMode || 'FP16 budget',p.kvHost,p.layout?.kvMiB,p.caution?.note,p.caution && SRC[p.caution.src][1],p.m+'/'+p.f,
        anchor && DEPTHS[anchor.depth],anchor?.tps,anchorSources(anchor)]);
    }
  }
  csv([S.h,S.m,S.depth,'builds'].join('-')+'.csv',rows);
}
let extraRuns=[];
function pane(fresh) {
  const el=$('pane');
  extraRuns=[];
  el.innerHTML = V[S.tab]();
  const picker=$('codingDepth');
  const task=$('museTask');
  if (task) task.onchange=()=>{
    museTask=+task.value;
    $('museTable').innerHTML=museTable(byDeviceModel.get(S.h+'/'+S.m));
  };
  if (picker) for (const field of [picker,$('codingMetric'),$('codingStudy')]) field.onchange=()=>{
    codingDepth=+picker.value;
    codingMetric=$('codingMetric').value;
    codingStudy=$('codingStudy').value;
    $('codingTable').innerHTML=codingTable(byDeviceModel.get(S.h+'/'+S.m),codingDepth,codingStudy);
  };
  for (const detail of el.querySelectorAll('[data-runs]')) {
    const rows=extraRuns[detail.dataset.runs];
    detail.ontoggle=()=>{
      if (!detail.open) return;
      detail.insertAdjacentHTML('beforeend',runTable(rows));
      detail.ontoggle=null;
    };
  }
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
  const setup=event.target.closest('a[href^="#device="]');
  // Reopening the last shared URL after changing a manual selection
  // does not emit a hashchange event.
  if (setup && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    if (setup.hash===location.hash && restoreSetup()) render();
    return;
  }
  const b=event.target.closest('button');
  if (!b) return;
  if (b.id==='reportCSV') exportReports();
  else if (b.id==='optionCSV') exportOptions();
  else if (b.closest('#bp')) {
    S.b=b.dataset.k; pane(); $('bp').querySelector('[aria-pressed=true]').focus();
  } else if (b.closest('#op')) {
    S.os=b.dataset.k; pane(); $('op').querySelector('[aria-pressed=true]').focus();
  } else if (b.classList.contains('select-model')) {
    settle({m:b.dataset.model});
    $('pane').querySelector('.select-model[aria-pressed=true]')?.focus({preventScroll:true});
  } else if (b.classList.contains('inspect')) {
    S.tab='quant'; settle({pin:b.dataset.engine});
    $('more').scrollIntoView({block:'start'}); $('tab-quant').focus({preventScroll:true});
  } else if (b.classList.contains('select-file')) {
    S.pin=b.dataset.engine; S.e=S.pin; selectFile(b.dataset.format,S.tab==='src');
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
  const subtitle = p=>[gbs(p.size),p.place==='no'?blocked(p):p.manual?'Manual':p.report?'Reported':p===top?'Top pick':F[p.f].family].join(' · ');
  fill('bit',visible.map(p=>p.f),cur.f,k=>{
    const p = visible.find(p=>p.f===k);
    return btn(k,false,'',two(esc(F[k].n),esc(subtitle(p))),p===top?'star':'');
  },[S.e,S.m,S.h,S.simple,S.ram,S.depth,S.goal,S.allowDraft,widthKey].join());
  const n=reportedChoices().length;
  $('file').innerHTML = `${fileLinks(cur,true)} · ${openTab('quant','Compare '+list.length+' '+ENG[S.e].n+' '+(list.length===1?'build':'builds'))}`+
    (n?' · '+openTab('src','See '+n+' reported '+(n===1?'speed':'speeds')+' across engines'):'');
}
function render() {
  recompute();
  const T=TYPES[S.t];
  fill('t1',Object.keys(TYPES),S.t,k=>btn(k,false,Art.svg(k),two(TYPES[k].n,TYPES[k].d)));
  const gpu=S.t==='gpu';
  // A shared link or report may select a device outside the visible family.
  if (gpu && !GPU_FAMILIES[S.family]?.includes(S.h))
    S.family=Object.keys(GPU_FAMILIES).find(key=>GPU_FAMILIES[key].includes(S.h));
  $('gpuFamily').hidden=!gpu;
  $('gpuFamily').value=S.family;
  fill('t2',gpu?GPU_FAMILIES[S.family]:T.dev,S.h,k=>btn(k,false,Art.svg(k),
    two(name(k).replace(/^Mac /,'').replace(/ \d+ GB$/,''),DEV[k]?DEV[k].mem:HW[k].mem+' GB')));
  for (const b of $('t2').children) b.title=reportHint(b.dataset.k);
  $('deviceReports').textContent=reportTotals.get(S.h)||'All';
  $('browse').title=reportHint(S.h);
  $('browse').setAttribute('aria-label','Reported speeds · '+reportHint(S.h)+
    (reportTotals.has(S.h)?'':'. View other hardware'));
  const ram=T.rams && !DEV[S.h]?.ram;
  $('mode').setAttribute('aria-expanded',String(!S.simple));
  $('onlyLabel').hidden=!S.simple;
  $('onlyReports').checked=S.onlyReports;
  $('advanced').hidden=S.simple;
  $('ramBox').hidden=!ram;
  if (ram) fill('ram',T.rams,S.ram,k=>btn(k,false,Art.svg('ram'+k),k+' GB'));
  fill('depth',Object.keys(MAIN_DEPTHS),S.depth,k=>btn(k,false,'',DEPTHS[k]));
  $('extraDepth').value=EXTRA_DEPTHS[S.depth] ? String(S.depth) : '';
  $('extraDepth').classList.toggle('chosen',!!EXTRA_DEPTHS[S.depth]);
  fill('goal',Object.keys(GOALS),S.goal,k=>btn(k,false,'',GOALS[k].name));
  $('allowDraft').checked=S.allowDraft;
  fill('t3',enginesOf(S.t,S.h),S.e,k=>btn(k,false,Art.svg(k),two(ENG[k].n,'')+'<span class="v"></span>'));
  for (const b of $('t3').children) {
    const k=b.dataset.k, on=best?.e===k, p=k===S.e?cur:comparison.choices[k].selected;
    b.classList.toggle('pick',on); b.dataset.p=p.place;
    b.querySelector('.w small').textContent=p.f?F[p.f].n:ENG[k].t;
    b.querySelector('.v').innerHTML=short(p);
    b.title=(p.reason||ENG[k].t)+' · '+versionOf(k)+(p.f?' · '+F[p.f].n:'')+(p.kind?' · '+speedLabel(p):'')+(S.pin===k?' · Select again to unpin':'');
    const marker = on ? (p===best?'Recommended':'Top engine') : S.pin===k?'Pinned':'';
    let tag=b.querySelector('.tagb');
    if (marker) {
      if (!tag) {tag=document.createElement('span'); tag.className='tagb'; b.appendChild(tag);}
      tag.innerHTML=(on?ic('rec'):'')+marker;
    } else tag?.remove();
  }
  renderFormats();
  fill('view',['chart','grid'],S.view,k=>btn(k,false,Art.svg(k),k==='chart'?'Chart':'Grid'));
  $('chart').hidden = S.view!=='chart';
  $('grid').hidden = S.view!=='grid';
  quant();
  models();
  if (S.view==='chart') {
    if (!GEO || GEO.width!==$('chart').clientWidth) layout();
    else { bands(); marks(S.m); }
  }
  $('key').classList.toggle('rings',S.view==='chart');
  result();
  pane();
  trace(true);
}
click('t1',k=>k!==S.t && setType(k));
function setDevice(k) {
  const options=ramOptions(S.t,k);
  const ram=options.includes(S.ram)?S.ram:options.includes(TYPES[S.t].ram)?TYPES[S.t].ram:options[0];
  settle({h:k,ram,...(k==='spark'?{os:'linux'}:{})});
}
click('t2',setDevice);
$('gpuFamily').onchange=()=>{
  S.family=$('gpuFamily').value;
  const cards=GPU_FAMILIES[S.family];
  if (cards.includes(S.h)) return render();
  const modelNumber=h=>name(h).match(/\d{4}(?: Ti)?/)?.[0];
  const similar=cards.filter(h=>modelNumber(h)===modelNumber(S.h));
  const defaults={overview:'rtx4090',ampere:'rtx3090',ada:'rtx4080s',desktop:'rtx5070-12gb',laptop:'laptop5090',pro:'pro6000',mobilePro:'laptoppro5000'};
  setDevice(similar.find(h=>HW[h].mem===HW[S.h].mem) || similar[0] || defaults[S.family]);
};
click('ram',k=>settle({ram:+k}));
$('onlyReports').onchange=()=>settle({onlyReports:$('onlyReports').checked,pin:null});
$('mode').onclick=()=>{ S.simple=!S.simple; S.onlyReports=false; render(); };
click('depth',k=>{ S.depth=+k; render(); });
$('extraDepth').innerHTML='<option value="" disabled>More</option>'+Object.entries(EXTRA_DEPTHS)
  .map(([depth,label])=>`<option value="${depth}">${label}</option>`).join('');
$('extraDepth').onchange=()=>{ S.depth=+$('extraDepth').value; render(); };
click('goal',k=>settle({goal:k,pin:null}));
$('allowDraft').onchange=()=>{ S.allowDraft=$('allowDraft').checked; render(); };
click('grid',k=>settle({m:k}));
click('view',k=>{ S.view=k; render(); });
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
  if (!restoreSetup() && d && TYPES[d.t]?.dev.includes(d.h) && PICK.includes(d.m)) Object.assign(S,d);
  if (!F[S.force]) S.force=null;
  if (!Number.isInteger(S.bits) || S.bits<1 || S.bits>16) S.bits=4;
  if (S.view!=='grid') S.view='chart';
  if (!['all','eci'].includes(S.b) && !BENCH[S.b]) S.b='all';
  if (!TABS[S.tab]) S.tab='quant';
  if (!GOALS[S.goal]) S.goal='balanced';
  if (!DEPTHS[S.depth]) S.depth=4096;
  motion(); render();
  if (reportsURL()) showReports();
  let w = 0; new ResizeObserver(() => { const n = $('picker').offsetWidth + $('picker').offsetHeight * 1e4; if (n !== w) { w = n; trace(false); } }).observe($('picker'));
  new ResizeObserver(()=>{
    const width=$('chart').clientWidth;
    if (width && GEO?.width!==width) { layout(); trace(false); }
  }).observe($('chart'));
  document.fonts?.ready.then(()=>{ layout(); trace(false); });
  new IntersectionObserver(e => $('dock').classList.toggle('on', !e[0].isIntersecting), {rootMargin: '0px 0px -120px'}).observe($('out'));
  let last = performance.now(); const loop = t => { const dt = Math.min(.1, (t - last) / 1000); last = t; tick(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
hot?.snapshot(() => ({...S}));
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
}
