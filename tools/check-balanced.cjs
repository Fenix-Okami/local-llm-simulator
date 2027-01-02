#!/usr/bin/env node
// Diagnostic only. These penalties do not affect any simulator page or export.
// Run from a clone with history. Use --local for the in-snapshot tests alone.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname,'..');
const revisions = [
  'd35718af562a357ac19b5c8aa1877e87ea1d7a27',
  '32dc4231a355eaf0de875203e3766ca73837b732',
  '52702331ebaee4d43a290026c9d9df929341a30f',
  'ed6da7fe6f92bb35e3151e7a8ecd130a643be915',
  '544c800a6d0366ed7d710dab746d02cc795dcaa2',
  'b67c446b052923dedc8c46c15391c78b1fe81485',
  '5685b5464e0b637ff88097b5e863bfa9f3e46abc'
];
function load(rev) {
  const source = ['data','catalog','support','basalt-runs','infer-runs','evidence',
    'omlx-runs','release-runs','simulator'].map(name=>rev ?
    execFileSync('git',['show',rev+':'+name+'.js'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}) :
    fs.readFileSync(path.join(root,name+'.js'),'utf8')).join('\n');
  // Stop if the rule being evaluated has already changed.
  assert(source.includes('balanced:.14,speed:.10,quality:.025'), 'Review the baseline risk in rankPlan');
  const script = [review,development,replay].map(f=>f.toString()).join('\n');
  return vm.compileFunction(source+'\n'+script+'\nreturn {development,replay};',['assert','test'])(assert,test);
}
const scores = new Map();
const empty = ()=>({trials:0,baseline:0,candidate:0,improved:0,regressed:0});
const changed = [];
function test(label,options) {
  if (!scores.has(label)) scores.set(label,empty());
  const counts = scores.get(label);
  const best = key=>options.reduce((a,b)=>b[key]>a[key]?b:a);
  const current = best('score'), alternative = best('alternative'), measured = best('truth');
  counts.trials++;
  counts.baseline += current===measured;
  counts.candidate += alternative===measured;
  counts.improved += alternative.truth>current.truth;
  counts.regressed += alternative.truth<current.truth;
  if (current!==alternative && revisions.some(r=>r.startsWith(label))) {
    changed.push({revision:label,baseline:current.key,candidate:alternative.key,winner:measured.key});
  }
}
// Compare with the same Balanced score after revealing the measured result.
// Keep model fidelity and other ranking terms fixed. Resolve ties by input order.
function review(p,truth) {
  const score = rankPlan(p);
  const difference = p.kind==='estimate' ? .14 - ({fit:.06,ram:.20,ssd:.25})[p.place] : 0;
  assert(Number.isFinite(score) && Number.isFinite(truth) && Number.isFinite(difference));
  return {key:tupleKey(p),score,alternative:score+difference,truth,estimated:p.kind==='estimate'};
}
function development() {
  const points = [...byTuple.values()].filter(rs=>rs.some(usableTiming)).map(rs=>{
    const {h,m,e,f}=rs[0], t=keyOf(h);
    return plan(t,h,m,f,e,referenceRam(t,h),4096,true,true);
  }).filter(p=>p.report && !p.manual && !p.report.rangeOnly);
  const group = p=>p.h+'/'+p.m;
  for (const options of grouped(points,group).values()) {
    if (options.length<2) continue;
    const targets = new Map();
    for (const p of options) {
      if (p.draft) continue;
      const {t,h,m,f,e}=p;
      const a=allocation(t,h,m,f,e,referenceRam(t,h),4096);
      if (a.place!=='no') targets.set(p,a);
    }
    const visible = p=>review(p,rankPlan(p));
    const predict = (p,fit)=>{
      const a = targets.get(p);
      const estimate = fit(a);
      assert(!estimate.anchor);
      return review({...a,simple:true,quality:p.quality,...estimate,kind:'estimate'},rankPlan(p));
    };
    for (const p of targets.keys()) {
      const fit = makeEstimator(comparisonSamples(p.t).filter(x=>x.key!==tupleKey(p)),p.t==='mac');
      test('One hidden',options.map(x=>x===p?predict(p,fit):visible(x)));
    }
    if (targets.size<2) continue;
    const first = options[0];
    const fit = makeEstimator(comparisonSamples(first.t).filter(x=>group(x)!==group(first)),first.t==='mac');
    const subset = [...targets.keys()], forecasts = subset.map(p=>predict(p,fit));
    for (const known of subset)
      test('One visible',subset.map((p,i)=>p===known?visible(p):forecasts[i]));
  }
  // Only pass the evidence needed to score the revealed result. Old predictions
  // are evaluated using each old version's own plan, weights and observations.
  return points.filter(p=>!p.report.longOnly).map(p=>{
    const {h,m,e,f,kind,draft,tps,lo,hi}=p;
    const {n,codeOnly,extraction,rows}=p.report;
    return {h,m,e,f,kind,draft:!!draft,tps,lo,hi,url:fileURL(PACK[m][f]),
      place:rows.every(r=>r.expertOffload)?'expert offload':p.place,
      report:{n,codeOnly,extraction,rows:rows.map(({partialLog})=>({partialLog}))}};
  });
}
function replay(label,points) {
  for (const options of grouped(points,p=>p.h+'/'+p.m).values()) {
    const choices = [];
    for (const obs of options) {
      const {h,m,e,f,kind,tps,lo,hi,report}=obs, t=keyOf(h);
      if (!t || !PACK[m]?.[f] || !enginesOf(t,h).includes(e) ||
          !formatsOf(e,m,h).includes(f) || fileURL(PACK[m][f])!==obs.url) continue;
      const p=plan(t,h,m,f,e,referenceRam(t,h),4096,true,true);
      if (p.place==='no' || p.manual || !!p.draft!==obs.draft) continue;
      if (p.kind==='estimate') {
        if (p.place!==obs.place || byTuple.get(tupleKey(p))?.some(usableTiming)) continue;
        choices.push(review(p,rankPlan({...p,kind,tps,lo,hi,report})));
      } else if (p.report && !p.report.rangeOnly && !p.report.longOnly) {
        // Keep the original measured alternative (including its sample count).
        choices.push(review(p,rankPlan(p)));
      }
    }
    if (choices.some(x=>x.estimated) && choices.some(x=>!x.estimated)) test(label,choices);
  }
}
const points = load().development();
if (!process.argv.includes('--local')) {
  for (const rev of revisions) {
    scores.set(rev.slice(0,7),empty());
    load(rev).replay(rev.slice(0,7),points);
  }
}
console.table([...scores].map(([check,counts])=>({check,...counts})));
if (changed.length) console.table(changed);
console.log('Baseline and candidate count exact winners. Improved and regressed compare revealed scores.');
console.log('Release rows overlap. These are retrospective checks on a selected subset.');
