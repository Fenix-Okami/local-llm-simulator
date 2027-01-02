#!/usr/bin/env node
// Compare forecasts that were already on Pages with subsequently imported
// measurements. The previous simulator runs with its own frozen evidence.
// No checkout, network request, npm dependency or model download is needed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname,'..');
const revision='ed6da7fe6f92bb35e3151e7a8ecd130a643be915';
const files=['data','catalog','support','basalt-runs','infer-runs','evidence',
  'omlx-runs','release-runs','simulator'];
function read(fromGit) {
  return files.map(name=>fromGit ? execFileSync('git',['show',revision+':'+name+'.js'],
    {cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}) : fs.readFileSync(path.join(root,name+'.js'),'utf8')).join('\n');
}
// Use only new public point measurements. A different quant, revision, or
// earlier observed range must never count as a successful prediction.
function observations() {
  const items=[];
  for (const [key,rows] of byTuple) {
    const {m,h,e,f}=rows[0];
    if (!rows.some(usableTiming)) continue;
    const t=keyOf(h), p=plan(t,h,m,f,e,referenceRam(t,h),4096,true,true);
    if (!p.report || p.report.rangeOnly) continue;
    const r=p.report;
    items.push({key,h,m,e,f,device:name(h),model:MODELS[m].n,engine:ENG[e].n,quant:F[f].n,
      url:fileURL(PACK[m][f]),tps:p.tps,draft:!!p.draft,long:r.longOnly,
      settings:[...new Set(r.rows.map(x=>x.work||'unspecified'))].join(' '),
      place:r.rows.every(x=>x.expertOffload)?'expert offload':p.place,
      sources:[...new Set(r.rows.map(x=>SRC[x.src][1]))].join(' '),link:setupLink(p,{tab:'src'})});
  }
  return items;
}
function archived(items) {
  const records=[];
  for (const obs of items) {
    const {m,h,e,f}=obs, t=keyOf(h);
    if (!t || !PACK[m]?.[f] || !enginesOf(t,h).includes(e) ||
        !formatsOf(e,m,h).includes(f) || fileURL(PACK[m][f])!==obs.url) continue;
    const p=plan(t,h,m,f,e,referenceRam(t,h),4096,true,true);
    if (p.kind!=='estimate') continue;
    assert(!p.report && !byTuple.get(obs.key)?.some(usableTiming),obs.key);
    const reason=!!p.draft!==obs.draft?'Draft status changed':
      obs.long?'Long context only':p.place!==obs.place?'Placement changed':'';
    records.push({obs,reason,forecast:p.tps,low:p.lo,high:p.hi,priorPlace:p.place,
      priorDraft:!!p.draft,inside:p.lo<=obs.tps && obs.tps<=p.hi,
      error:100*Math.abs(p.tps/obs.tps-1)});
  }
  return records;
}
const items=vm.compileFunction(read(false)+'\nreturn ('+observations.toString()+')();')();
const records=vm.compileFunction(read(true)+'\nreturn ('+archived.toString()+')(items);',['items','assert'])(items,assert);
const columns=[['Device','Model','Engine','Quantization','Build ID','Forecast tok/s','Low','High',
  'Reported tok/s','Absolute % error','In forecast interval','Excluded from error summary',
  'Prior placement','Reported plan placement','Prior drafting','Reported drafting','Workload',
  'Forecast commit','Pinned weights','Speed sources','Open setup']];
const round=x=>+x.toFixed(5);
for (const {obs,reason,forecast,low,high,priorPlace,priorDraft,error,inside} of records) {
  columns.push([obs.device,obs.model,obs.engine,obs.quant,obs.m+'/'+obs.f,
    round(forecast),round(low),round(high),round(obs.tps),reason?'':round(error),reason?'':inside,reason,
    priorPlace,obs.place,priorDraft,obs.draft,obs.settings,revision,obs.url,obs.sources,obs.link]);
}
const comparable=records.filter(r=>!r.reason);
assert(comparable.length>0);
const errors=comparable.map(r=>r.error).sort((a,b)=>a-b);
const median=(errors[Math.floor(errors.length/2)]+errors[Math.floor((errors.length-1)/2)])/2;
console.log('Previous commit',revision,'new measurements',records.length,'comparable',errors.length,
  'median %',median.toFixed(1),'p90 %',errors[Math.ceil(.9*errors.length)-1].toFixed(1),
  'in range',comparable.filter(r=>r.inside).length);
const content=columns.map(row=>row.map(v=>{
  const t=String(v);
  assert(!/^[=+@\t\r]/.test(t));
  return /[",\n\r]/.test(t) ? '"'+t.replaceAll('"','""')+'"' : t;
}).join(',')+'\n').join('');
const target=path.join(root,'audit/forecast.csv');
if (process.argv.includes('--write')) fs.writeFileSync(target,content);
else assert(fs.readFileSync(target,'utf8')===content,'stale forecast.csv');
