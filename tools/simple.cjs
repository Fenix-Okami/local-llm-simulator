// Loaded by audit.cjs in the same context as the browser's simulator.
function simpleMatrix(devices) {
  const header=[...combinationHeader,'Balanced','Speed','Quality'];
  const measured=[header], picks=[['Device','Model','Combinations with reports','Auto-eligible combinations with reports',
    'Balanced engine','Balanced quant','Basis','Speed engine','Speed quant','Quality engine','Quality quant','Open balanced pick']];
  const seen=new Set(), reached=new Set(), covered=new Set(), eligible=new Set();
  const stats={devices:devices.length, models:PICK.length, all:0,unlisted:0,listed:0,blocked:0,
    runnable:0,estimate:0,report:0,summary:0,range:0,drafting:0,projectedDrafts:0,reported:0,onlyManual:0,
    pairsWithReports:0,pairsWithUsableReports:0,pairsWithPick:0,balancedReported:0,speedReported:0,qualityReported:0};
  const perDevice={}, perEngine={};
  const measuredPlans=[];
  const desk50=GEFORCE50;
  const original=new Map();
  for (const run of EVIDENCE.filter(usableTiming)) {
    assert(PACK[run.m]?.[run.f] && formatsOf(run.e,run.m,run.h).includes(run.f),run.src);
    assert(!run.peak && !run.laptop && (!run.limitGiB || run.limitGiB>=HW[run.h]?.use) && run.work!=='structured',run.src);
    eligible.add(tupleKey(run));
    if (!communityPreset(run)) continue;
    assert(BLACKWELL.includes(run.h) && run.e==='basalt' && run.prose>0,run.src);
    assert.equal(run.draft,run.m!=='glm',run.src);
    assert([run.structured,run.pp16,run.pp64,run.weighted].every(v=>Number.isFinite(v) && v>0),run.src);
    if (run.basaltTest) {
      // Issue 1449 specifies installed RAM. The later archive submission
      // from this laptop used modified weights, so it must stay separate.
      assert.equal(SRC[run.src][1],'https://github.com/jesdga95/basalt/issues/1449');
      assert(run.ram===64 && !run.community && !run.hostGiB && !run.id);
      assert(!BASALT_RUNS.some(row=>row[1]==='69c2b061375e'));
      continue;
    }
    assert(run.hostGiB>0,run.src);
    if (!run.community) {
      const path=run.geforceTest ? '/fixtures/community/runs/qwen4-35b-a3b/' : '/benchmarks/';
      assert(SRC[run.src][1].endsWith(path+run.id+'.json') && run.packRef,run.src);
      if (run.geforceTest) assert(run.id==='5a1cfc8777a6' && run.h==='laptop5070ti' && run.tps===204.9);
      assert(!BASALT_RUNS.some(row=>row[1]===run.id),'Duplicate public benchmark '+run.id);
      continue;
    }
    assert(SRC[run.src][1].includes('/'+BASALT_COMMIT+'/docs/community/runs/') && !original.has(run.id));
    original.set(run.id,run);
  }
  assert.equal(original.size,BASALT_RUNS.length);
  const fd=exportDir && fs.openSync(path.join(exportDir,'simple.csv'),'w');
  if (fd!=null) fs.writeSync(fd,csvLine(header));
  for (const {t,h} of devices) {
    let output='';
    const device=perDevice[name(h)]={runnable:0,reported:0,balanced:0,measuredPicks:0,basaltPicks:0};
    for (const m of PICK) {
      stats.all+=Object.keys(PACK[m]).length*Object.keys(ENG).length;
      const pool=compareModel(t,h,m);
      const list=Object.values(pool.choices).flatMap(c=>c.list);
      const valid=list.filter(p=>p.place!=='no'&&!p.manual);
      const actual=list.filter(p=>p.report);
      const automatic=valid.filter(p=>p.report);
      if (actual.length) stats.pairsWithReports++;
      if (automatic.length) stats.pairsWithUsableReports++;
      if (pool.best) {
        stats.pairsWithPick++;
        device.balanced++;
        if (pool.best.report) device.measuredPicks++;
        if (pool.best.e==='basalt') device.basaltPicks++;
      }
      const winners=Object.keys(GOALS).map(goal=>{
        const options=goal==='balanced' ? pool : compareModel(t,h,m,goal);
        const top=options.best;
        const expected=[...valid].sort((a,b)=>comparePlans(a,b,goal))[0];
        assert.equal(top?tupleKey(top):'',expected?tupleKey(expected):'');
        if (top) {
          assert(top.simple && !top.manual && top.place!=='no');
          if (top.report) stats[goal+'Reported']++;
        }
        slider(options,goal);
        return top;
      });
      const [balanced,fast,quality]=winners;
      picks.push([name(h),MODELS[m].n,actual.length,automatic.length,
        ENG[balanced?.e]?.n,F[balanced?.f]?.n,balanced?.kind,ENG[fast?.e]?.n,F[fast?.f]?.n,
        ENG[quality?.e]?.n,F[quality?.f]?.n,balanced && setupLink(balanced,{tab:'src'})]);
      for (const p of list) {
        const key=tupleKey(p);
        assert(p.simple && p.depth===4096 && p.h===h && p.m===m && !seen.has(key),key);
        seen.add(key);
        stats.listed++;
        const engine=perEngine[ENG[p.e].n] ||= {runnable:0,reported:0,balanced:0};
        if (balanced===p) engine.balanced++;
        const reports=[...allReportRows(p.plain),...allReportRows(p.assisted)];
        assert.equal(reports.length,new Set(reports).size,key);
        for (const run of reports) {
          assert(usableTiming(run) && tupleKey(run)===key && matchesReport(p,run),key);
          reached.add(run);
        }
        if (p.place==='no') {
          stats.blocked++;
          assert(p.tps===null && !p.report && p.reason,key);
        } else {
          stats.runnable++;
          engine.runnable++;
          device.runnable++;
          assert(Number.isFinite(p.tps) && p.tps>0 && p.lo<=p.tps && p.tps<=p.hi,key);
          stats[p.kind]++;
          if (p.draft) stats.drafting++;
          if (p.report) {
            stats.reported++;
            engine.reported++;
            device.reported++;
            covered.add(key);
            measuredPlans.push(p);
            if (p.manual) stats.onlyManual++;
            assert(p.report.rows.every(r=>reports.includes(r) && !!r.draft===p.draft),key);
            const point=p.report.rows.filter(r=>!r.onlyRange);
            const byStudy=grouped(point.length?point:p.report.rows,studyOf);
            const medianOfStudies=median([...byStudy.values()].map(rs=>median(rs.map(r=>r.onlyRange?median(r.range):r.tps))));
            assert.equal(p.tps,medianOfStudies,key);
            assert.equal(p.report.n,byStudy.size,key);
            if (p.report.rows.some(communityPreset)) {
              assert(p.report.rows.every(r=>communityPreset(r) && r.draft===p.draft),key);
              assert.equal(p.report.prose,median([...byStudy.values()].map(rs=>median(rs.map(r=>r.prose)))),key);
            }
          } else {
            assert(p.kind==='estimate' && !reports.length,key);
            if (p.draft) {
              assert(p.prediction.peers?.length>=2 && p.prediction.base>0,key);
              assert(p.prediction.peers.every(x=>x.h!==p.h && caseKey(x)===caseKey(p) && x.place===p.place),key);
              stats.projectedDrafts++;
            }
          }
        }
        const row=[...combinationRow(p),...winners.map(x=>!!x && tupleKey(x)===key)];
        assert.equal(row.length,header.length);
        const url=row[combinationHeader.length-1];
        assert(!/(?:[&#])(ram|context|draft)=/.test(url) && url.includes('#device='+h+'&model='+m+'&engine='+p.e+'&build='+p.f+'&'),url);
        if (p.report) measured.push(row);
        if (fd!=null) output+=csvLine(row);
      }
    }
    if (fd!=null) fs.writeSync(fd,output);
  }
  if (fd!=null) fs.closeSync(fd);
  stats.unlisted=stats.all-stats.listed;
  assert.equal(stats.listed,stats.runnable+stats.blocked);
  assert.equal(stats.runnable,stats.reported+stats.estimate);
  assert.equal(stats.reported,stats.report+stats.summary+stats.range);
  assert.equal(reached.size,EVIDENCE.filter(usableTiming).length);
  assert.equal(covered.size,eligible.size);
  assert([...eligible].every(key=>covered.has(key)));
  assert.equal(picks.length-1,stats.devices*stats.models);
  const counts={all:EVIDENCE.length,eligible:reached.size,
    simpleOnly:EVIDENCE.filter(r=>r.combo).length,community:original.size,
    standalonePreset:EVIDENCE.filter(r=>!r.community && communityPreset(r)).length,
    communityContributors:new Set([...original.values()].map(studyOf)).size,
    communityCombinations:new Set([...original.values()].map(tupleKey)).size,
    releaseRuns:[...original.values()].filter(onRelease).length,
    releaseCombinations:new Set([...original.values()].filter(onRelease).map(tupleKey)).size,
    rtx50Basalt:desk50.reduce((s,h)=>s+perDevice[name(h)].basaltPicks,0)};
  console.log('Default view',stats,'Sources',counts);
  const checks=simpleChecks(measuredPlans);
  artifact('audit/simple.json',JSON.stringify({stats,counts,perDevice,perEngine,checks},null,2)+'\n');
  artifact('audit/measured.csv',csv(measured));
  artifact('audit/picks.csv',csv(picks));
  return checks;
}

// Withhold the complete hardware + engine + quant for the chosen checkpoint.
// Rebuild a 4K allocation from scratch. The measured split, host memory,
// cache tuning, exact depth and any assisted rate must stay hidden.
const percent=x=>+x.toFixed(1);
const absoluteError=(prediction,observed)=>100*Math.abs(prediction/observed-1);
const reportNumbers=rows=>rows.map(r=>sourceRow.get(r)).join(' ');
const simplePair=p=>p.h+'/'+p.m;
function simpleChecks(plans) {
  const header=['Device','Model','Engine','Quant','Build ID','Primary result','Code only','Long only',
    'Forced split','Tuned cache','Reference placement','Reported tok/s','Uncalibrated tok/s','Estimate tok/s',
    'Low','High','Absolute % error','Inside range','Reports CSV rows','Reason if skipped','Open setup'];
  const table=[header], trials=[];
  let skipped=0;
  for (const p of plans) {
    const observed=p.plain;
    if (!observed || observed.rangeOnly) continue;
    const {t,h,m,e,f}=p;
    const allocationOnly=allocation(t,h,m,f,e,referenceRam(t,h),4096);
    const rows=observed.rows.filter(r=>!r.onlyRange);
    assert(rows.length && rows.every(r=>usableTiming(r) && !r.draft && tupleKey(r)===tupleKey(p)));
    const forced=rows.every(r=>r.offload || r.expertOffload);
    const long=rows.every(r=>!atDepth(r,4096));
    const data=[name(h),MODELS[m].n,ENG[e].n,F[f].n,m+'/'+f,!p.draft,observed.codeOnly,long,forced,
      observed.tuned,allocationOnly.place,rounded(observed.tps)];
    if (allocationOnly.place==='no') {
      skipped++;
      data.push('','','','','','');
    } else {
      const samples=comparisonSamples(t).filter(r=>r.key!==tupleKey(p));
      const y=makeEstimator(samples,t==='mac')(blindTarget(allocationOnly));
      assert(!y.anchor && y.tps>0 && samples.every(s=>tupleKey(s)!==tupleKey(p)));
      const error=absoluteError(y.tps,observed.tps);
      const hit=y.lo<=observed.tps && observed.tps<=y.hi;
      data.push(...[y.baseline,y.tps,y.lo,y.hi,error].map(rounded),hit);
      const predicted={...allocationOnly,simple:true,quality:p.quality,kind:'estimate',...y};
      trials.push({p,predicted,error,hit,long,forced,raw:absoluteError(y.baseline,observed.tps)});
    }
    data.push(reportNumbers(rows),allocationOnly.reason,setupLink(p,{tab:'src'}));
    assert.equal(data.length,header.length);
    table.push(data);
  }
  artifact('audit/simple-validation.csv',csv(table));
  const metrics=[];
  for (const [label,keep] of [
    ['All base timings',()=>true],['Resident',r=>r.predicted.place==='fit'],
    ['GPU with RAM',r=>r.predicted.place==='ram'],['Disk streaming',r=>r.predicted.place==='ssd'],
    ['Desktop RTX 50',r=>r.p.h.startsWith('rtx5')],['Primary base timings',r=>!r.p.draft],
    ['Short or unspecified, ordinary placement',r=>!r.long && !r.forced]
  ]) {
    const tests=trials.filter(keep);
    if (!tests.length) continue;
    const errors=tests.map(r=>r.error);
    metrics.push([label,tests.length,percent(median(errors)),percent(quantile(errors,.9))]);
  }
  const raw=percent(median(trials.map(r=>r.raw))), inside=trials.filter(r=>r.hit).length;
  console.log('Simple estimates',metrics,{raw,inside,skipped});
  const cards=trials.filter(r=>r.predicted.gpuTransfer).map(r=>({...r,hidden:'Combination'}));
  const transfer=transferChecks(trials,cards), gpuFiles=checkGpuFiles(cards);
  return {metrics,raw,inside,skipped,transfer,gpuFiles,community:checkContributors(),projection:checkDraftProjection(plans),
    apple:checkMacFamilies(trials),macFiles:checkMacFiles(trials),repeat:checkStudyRanks(plans),
    ranking:checkSimpleRanks(plans,trials)};
}

// Reproduce the earlier resident Mac calibration on exactly the same held-out
// files. Track every row that contributes to a transfer to make leakage visible.
function checkMacFiles(trials) {
  const table=[['Device','Model','Engine','Build ID','Reported tok/s','Prior calibration tok/s',
    'Updated calibration before transfer tok/s','Other chips adjusted tok/s','Other chips weight',
    'Estimate tok/s','Prior error %','Updated error %','Chips','Training reports CSV rows',
    'Held-out reports CSV rows','Inside range','Open setup']];
  const results=[];
  for (const {p,predicted:y,error,hit} of trials) {
    if (p.t!=='mac' || y.place!=='fit') continue;
    const key=tupleKey(p);
    const training=macReferences.filter(r=>r.key!==key && !r.codeFallback);
    const old=makeEstimator(training,true,false)(blindTarget(y));
    const oldError=absoluteError(old.tps,p.plain.tps);
    const match=y.macTransfer, others=match?.matches||[], rows=others.flatMap(r=>r.rows);
    assert(new Set(others.map(r=>r.h)).size===others.length);
    assert(rows.every(r=>r.h!==p.h && caseKey(r)===caseKey(p) && !r.draft && !r.otherProtocol &&
      !r.onlyRange && atDepth(r,4096) && !p.plain.rows.includes(r)),key);
    if (match) {
      assert(match.share>0 && match.share<1 && match.projected>0 && others.length>0);
      assert(y.lo<=Math.min(match.priorRate,match.projected) && y.hi<=y.roof);
      assert(Math.abs(Math.exp(median(others.map(r=>Math.log(r.adjusted)))) - match.projected)<1e-6,key);
      assert(Math.abs(Math.min(y.roof,match.priorRate**(1-match.share)*match.projected**match.share)-y.tps)<1e-6,key);
    }
    table.push([name(p.h),MODELS[p.m].n,ENG[p.e].n,p.m+'/'+p.f,rounded(p.plain.tps),rounded(old.tps),
      rounded(match?.priorRate??y.tps),match && rounded(match.projected),match && rounded(match.share),
      rounded(y.tps),rounded(oldError),rounded(error),others.map(r=>name(r.h)).join(' / '),
      reportNumbers(rows),reportNumbers(p.plain.rows),hit,setupLink(p,{tab:'src'})]);
    results.push({oldError,error,hit,used:others.length>0});
  }
  artifact('audit/apple-builds.csv',csv(table));
  const errors=field=>[median,values=>quantile(values,.9)].map(fn=>percent(fn(results.map(x=>x[field]))));
  return {tests:results.length,used:results.filter(r=>r.used).length,inside:results.filter(r=>r.hit).length,
    before:errors('oldError'),after:errors('error'),codeFallbacks:macReferences.filter(x=>x.codeFallback).length};
}

// Hide every chip in one generation, including Pro, Max and Ultra. Compare
// the same held-out measurements with and without cross-chip shrinkage.
function checkMacFamilies(trials) {
  const table=[['Hidden generation','Device','Model','Engine','Build ID','Reported tok/s',
    'Traffic model tok/s','Original pooled tok/s','Chip adjustment tok/s','Without source studies tok/s',
    'Original error %','Adjusted error %','Without source studies error %','Specified protocol',
    'Reports CSV rows','Open setup']];
  const results=[], mac=trials.filter(x=>x.p.t==='mac');
  const generation=h=>/^m\d+/.exec(h)?.[0];
  const extra=macReferences.slice(references.length);
  assert.equal(new Set(macReferences.map(x=>x.key)).size,new Set(references.map(x=>x.key)).size+extra.length);
  for (const x of extra) {
    assert(x.t==='mac' && x.place==='fit' && x.rows.every(r=>r.ram>=x.need && !r.otherProtocol &&
      !r.draft && !r.offload && !r.onlyRange && atDepth(r,4096)));
  }
  for (const [family,group] of grouped(mac,x=>generation(x.p.h))) {
    assert(family);
    const keep=x=>x.t!=='mac' || generation(x.h)!==family;
    const others=macReferences.filter(keep);
    const pooled=makeEstimator(references.filter(keep)), adjusted=makeEstimator(others,true);
    const errors=[];
    for (const {p,predicted} of group) {
      const {h,m,e,f,plain}=p, studies=new Set(plain.rows.map(studyOf));
      const independent=others.filter(x=>x.rows.every(r=>!studies.has(studyOf(r))));
      const target=blindTarget(predicted);
      const old=pooled(target), fresh=adjusted(target), unseen=makeEstimator(independent,true)(target);
      assert(!old.anchor && !fresh.anchor && !unseen.anchor && fresh.tps>0 && unseen.tps>0);
      const rates=[old.tps,fresh.tps,unseen.tps];
      const pct=rates.map(x=>absoluteError(x,plain.tps));
      errors.push(pct);
      table.push([family.toUpperCase(),name(h),MODELS[m].n,ENG[e].n,m+'/'+f,
        ...[plain.tps,fresh.baseline,...rates,...pct].map(rounded),plain.rows.every(r=>!r.otherProtocol),
        reportNumbers(plain.rows.filter(r=>!r.onlyRange)),setupLink(p,{tab:'src'})]);
    }
    results.push([family.toUpperCase(),group.length,...[0,1,2].map(i=>percent(median(errors.map(v=>v[i]))))]);
  }
  assert.equal(table.length,1+mac.length);
  artifact('audit/apple-transfer.csv',csv(table));
  return {additional:extra.length,results};
}

// Asking about a new card can be harder than filling one missing benchmark.
// Keep exactly the same base tests and 4K assumptions in each experiment.
// If a calibration row pooled contributors, remove it in full when even one
// of them supplied the hidden observation.
function transferChecks(trials,cards) {
  const table=[['Hidden','Device','Model','Engine','Quant','Build ID','Test study groups','Calibration cases',
    'Reported tok/s','Estimate tok/s','Low','High','Absolute % error','Inside range','Reports CSV rows','Open setup']];
  const metrics=[];
  for (const [label,dimension,excludeStudies] of [
    ['Hardware','h',false],['Study and combination','key',true],
    ['Hardware and study','h',true],['Model','m',false],['Engine','e',false]
  ]) {
    const fits=new Map(), errors=[];
    for (const {p,predicted} of trials) {
      const {h,m,e,f,plain}=p;
      const studies=new Set(plain.rows.map(studyOf));
      const value=dimension==='key'?tupleKey(p):p[dimension];
      const id=JSON.stringify([p.t==='mac',value,excludeStudies?[...studies].sort():[]]);
      if (!fits.has(id)) {
        const samples=comparisonSamples(p.t).filter(r=>r[dimension]!==value &&
          (!excludeStudies || !r.rows.some(row=>studies.has(studyOf(row)))));
        assert(samples.length);
        for (const r of samples) {
          assert(r.key!==tupleKey(p));
          assert(r.rows.every(row=>dimension==='key'?tupleKey(row)!==value:row[dimension]!==value));
          if (excludeStudies) assert(r.rows.every(row=>!studies.has(studyOf(row))));
        }
        fits.set(id,{estimate:makeEstimator(samples,p.t==='mac'),n:samples.length});
      }
      const {estimate,n}=fits.get(id);
      const y=estimate(blindTarget(predicted));
      assert(!y.anchor && y.tps>0 && Number.isFinite(y.tps));
      if (y.gpuTransfer) cards.push({p,predicted:y,hidden:label});
      const error=absoluteError(y.tps,plain.tps);
      errors.push(error);
      table.push([label,name(h),MODELS[m].n,ENG[e].n,F[f].n,m+'/'+f,[...studies].sort().join(' '),n,
        ...[plain.tps,y.tps,y.lo,y.hi,error].map(rounded),y.lo<=plain.tps && plain.tps<=y.hi,
        reportNumbers(plain.rows.filter(r=>!r.onlyRange)),setupLink(p,{tab:'src'})]);
      // Every per-combination training set is used only once.
      if (dimension==='key') fits.delete(id);
    }
    metrics.push([label,errors.length,percent(median(errors)),percent(quantile(errors,.9))]);
  }
  assert.equal(table.length,1+metrics.length*trials.length);
  artifact('audit/transfer.csv',csv(table));
  console.log('Transfer to hidden hardware and sources',metrics);
  return metrics;
}

// Compare both rates from the same blind fit. Only include cases where
// another card is still available after removing the requested evidence.
function checkGpuFiles(cards) {
  const table=[['Hidden','Device','Model','Engine','Build ID','Reported tok/s','Without same-file adjustment',
    'Other cards adjusted tok/s','Other cards weight','Bandwidth correction exponent','Estimate tok/s',
    'Prior error %','Adjusted error %','Other cards','Reference reports CSV rows','Held-out reports CSV rows',
    'Inside range','Open setup']];
  const summary=[];
  for (const [label,tests] of grouped(cards,r=>r.hidden)) {
    const before=[],after=[],desktop=[];
    let hits=0;
    for (const {p,predicted:y} of tests) {
      const {matches,share,slope,projected,priorRate}=y.gpuTransfer;
      const sources=matches.flatMap(x=>x.rows), studies=new Set(p.plain.rows.map(studyOf));
      const separate=label==='Study and combination' || label==='Hardware and study';
      assert(p.t==='gpu' && !MOBILE_GPUS.includes(p.h) && matches.length && new Set(matches.map(r=>r.h)).size===matches.length);
      assert(sources.every(r=>r.h!==p.h && !MOBILE_GPUS.includes(r.h) && caseKey(r)===caseKey(p) &&
        !r.draft && !r.onlyRange && !r.reason && !r.offload && !r.expertOffload &&
        atDepth(r,4096) && !p.plain.rows.includes(r) && !(separate && studies.has(studyOf(r)))),tupleKey(p));
      assert(share>0 && share<1 && slope>=-.5 && slope<=0);
      assert(Math.abs(Math.exp(median(matches.map(x=>Math.log(x.adjusted))))-projected)<1e-6);
      assert(Math.abs(Math.min(y.roof,priorRate**(1-share)*projected**share)-y.tps)<1e-6);
      const actual=p.plain.tps, a=absoluteError(priorRate,actual), b=absoluteError(y.tps,actual);
      const inside=y.lo<=actual && actual<=y.hi;
      if (inside) hits++;
      before.push(a); after.push(b);
      if (GEFORCE50.includes(p.h)) desktop.push({a,b});
      table.push([label,name(p.h),MODELS[p.m].n,ENG[p.e].n,p.m+'/'+p.f,
        ...[actual,priorRate,projected,share,slope,y.tps,a,b].map(rounded),
        matches.map(r=>name(r.h)).join(' / '),reportNumbers(sources),reportNumbers(p.plain.rows),inside,setupLink(p,{tab:'src'})]);
    }
    const metrics=xs=>[percent(median(xs)),percent(quantile(xs,.9))];
    summary.push({label,tests:tests.length,hits,before:metrics(before),after:metrics(after),
      desktop50:{tests:desktop.length,before:metrics(desktop.map(x=>x.a)),after:metrics(desktop.map(x=>x.b))}});
  }
  artifact('audit/gpu-builds.csv',csv(table));
  return summary;
}

// Compare two measured options on independent reports. Remove *both*
// held-out study groups from both training sets. Test only when unequal
// remaining sample sizes could affect the comparison. Score the outcomes
// with one study per side, so credit cannot define its own ground truth.
function checkStudyRanks(plans) {
  const options=plans.filter(p=>!p.manual && p.report.n>=2 && p.report.rows.every(r=>!r.onlyRange));
  const log=[['Device','Model','A','B','Held study A','Held study B','Remaining A','Remaining B',
    'Decision without extra credit','Decision with credit','Held winner','Loss without credit %','Loss with credit %',
    'A reports CSV rows withheld','B reports CSV rows withheld']];
  const differences=[],pairs=[];
  const byStudy=new Map();
  for (const p of options) {
    const groups=grouped(p.report.rows,studyOf);
    const rates=[...groups.values()].map(rows=>summarizeReports(rows).tps);
    byStudy.set(p,groups);
    for (let i=0;i<rates.length;i++) for (let j=0;j<i;j++)
      differences.push(Math.abs(Math.log(rates[i]/rates[j])));
  }
  const subset=(p,rows)=>{
    const report=summarizeReports(rows);
    return report && {...p,report,tps:report.tps,lo:report.lo,hi:report.hi};
  };
  const gap=(a,b,scale)=>rankPlan(a,'balanced',scale)-rankPlan(b,'balanced',scale);
  const preferred=delta=>delta>=0?'A':'B';
  const average=xs=>sum(xs)/xs.length;
  for (const set of grouped(options,simplePair).values()) {
    for (const [i,b] of set.entries()) for (const a of set.slice(0,i)) {
      const losses=[[],[]];
      for (const [left,ra] of byStudy.get(a)) for (const [right,rb] of byStudy.get(b)) {
        const retain=r=>studyOf(r)!==left && studyOf(r)!==right;
        const x=subset(a,a.report.rows.filter(retain)), y=subset(b,b.report.rows.filter(retain));
        if (!x || !y || x.report.n===y.report.n) continue;
        assert(x.report.rows.every(retain) && y.report.rows.every(retain));
        const revealed=gap(subset(a,ra),subset(b,rb),0);
        const decisions=[0,repeatCredit].map(c=>preferred(gap(x,y,c)));
        const loss=decisions.map((d,k)=>{
          const cost=d===preferred(revealed)?0:100*(1-Math.exp(-Math.abs(revealed)));
          losses[k].push(cost);
          return rounded(cost);
        });
        log.push([name(a.h),MODELS[a.m].n,tupleKey(a),tupleKey(b),left,right,x.report.n,y.report.n,
          ...decisions,preferred(revealed),...loss,reportNumbers(ra),reportNumbers(rb)]);
      }
      if (losses[0].length) pairs.push(losses);
    }
  }
  artifact('audit/study-ranks.csv',csv(log));
  // Average within each matchup first. A large product of contributor
  // counts must not give that particular hardware comparison more weight.
  const stats=[0,1].map(k=>({
    same:percent(100*average(pairs.map(v=>average(v[k].map(n=>Number(!n)))))),
    loss:rounded(average(pairs.map(v=>average(v[k])))),
    withinFive:percent(100*average(pairs.map(v=>average(v[k].map(n=>Number(n<=5))))))
  }));
  const result={options:options.length,differences:differences.length,medianLog:rounded(median(differences)),
    matchups:pairs.length,tests:log.length-1,scale:repeatCredit,before:stats[0],after:stats[1]};
  console.log('Study rankings',result);
  return result;
}

// Skip a target if it would need a different reference budget to run.
// No target card appears among the peer cards. Test against each device
// median, not one vote per submission or contributor.
function checkDraftProjection(plans) {
  const table=[['Device','Model','Engine','Build ID','Placement','Observed chat tok/s','Estimate tok/s',
    'Low','High','Absolute % error','Reference devices','Reference medians','Reports CSV rows','Reference reports CSV rows']];
  const errors=[];
  for (const p of plans) {
    if (!p.report.rows.every(r=>r.community && r.draft)) continue;
    const t={...allocation(p.t,p.h,p.m,p.f,p.e,referenceRam(p.t,p.h),4096,p.embeddedDraft),simple:true};
    const y=draftProjection(t,{});
    if (!y) continue;
    assert(y.peers.every(x=>x.h!==t.h && x.place===t.place && caseKey(x)===caseKey(t)));
    assert(y.peers.length===new Set(y.peers.map(x=>x.h)).size && y.peers.length>=2);
    const error=absoluteError(y.tps,p.tps);
    errors.push(error);
    table.push([name(p.h),MODELS[p.m].n,ENG[p.e].n,p.m+'/'+p.f,t.place,
      ...[p.tps,y.tps,y.lo,y.hi,error].map(rounded),y.peers.map(x=>name(x.h)).join(' / '),
      y.peers.map(x=>rounded(x.tps)).join(' / '),reportNumbers(p.report.rows),reportNumbers(y.peers.flatMap(x=>x.rows))]);
  }
  const metrics=['Desktop RTX 50 drafting',errors.length,percent(median(errors)),percent(quantile(errors,.9))];
  console.log('Cross-card projection',metrics);
  artifact('audit/draft-projections.csv',csv(table));
  return metrics;
}

// The Basalt community fixtures use drafting and are excluded from the base
// estimator. Compare each contributor's median with the other contributors
// for that combination. Treat a person's repeated submissions as one unit.
function checkContributors() {
  const table=[['Device','Model','Quant','Build ID','Contributor group','Other contributors',
    'Chat tok/s','Other chat median','Chat absolute % error','Prose tok/s','Other prose median',
    'Prose absolute % error','Withheld reports CSV rows','Other reports CSV rows']];
  const results=[];
  for (const [key,rows] of grouped(EVIDENCE.filter(r=>r.community && usableTiming(r)),tupleKey)) {
    const authors=[...grouped(rows,studyOf).values()];
    if (authors.length<3) continue;
    const {h,m,f}=rows[0];
    for (const runs of authors) {
      const held=studyOf(runs[0]), other=rows.filter(r=>studyOf(r)!==held);
      assert(other.length+runs.length===rows.length);
      const x=summarizeReports(runs), y=summarizeReports(other);
      assert(x.n===1 && y.n===authors.length-1 && x.prose>0 && y.prose>0);
      const chat=absoluteError(y.tps,x.tps), prose=absoluteError(y.prose,x.prose);
      results.push({key,chat,prose});
      table.push([name(h),MODELS[m].n,F[f].n,m+'/'+f,held,y.n,
        ...[x.tps,y.tps,chat,x.prose,y.prose,prose].map(rounded),reportNumbers(runs),reportNumbers(other)]);
    }
  }
  artifact('audit/contributors.csv',csv(table));
  const summary={combinations:new Set(results.map(r=>r.key)).size,tests:results.length};
  for (const field of ['chat','prose']) {
    const errors=results.map(r=>r[field]);
    summary[field]=[percent(median(errors)),percent(quantile(errors,.9))];
  }
  console.log('Contributor holdouts',summary);
  return summary;
}

function checkSimpleRanks(plans,trials) {
  const table=[['Device','Model','Test','Hidden combination','Eligible options','Goal','Chosen engine',
    'Chosen quant','Used prediction','Displayed tok/s','Observed tok/s','Winner with reports','Winner quant',
    'Winner observed tok/s','Same choice','Utility loss %','Chosen reports CSV rows','Winning reports CSV rows']];
  const groups={};
  function test(label,actual,candidates,hidden='') {
    if (actual.length<2) return;
    assert.equal(candidates.length,actual.length);
    for (const goal of Object.keys(GOALS)) {
      const order=(a,b)=>comparePlans(a,b,goal);
      const pick=[...candidates].sort(order)[0], winner=[...actual].sort(order)[0];
      const result=actual.find(p=>tupleKey(p)===tupleKey(pick));
      const loss=100*(1-Math.exp(rankPlan(result,goal)-rankPlan(winner,goal)));
      assert(Number.isFinite(loss) && loss>=0 && loss<=100);
      const same=result===winner, predicted=pick.kind==='estimate';
      const count=(groups[label] ||= {})[goal] ||= {tests:0,estimatedPicks:0,same:0,withinFive:0};
      count.tests++;
      if (predicted) count.estimatedPicks++;
      if (same) count.same++;
      if (loss<=5) count.withinFive++;
      table.push([name(pick.h),MODELS[pick.m].n,label,hidden,actual.length,goal,ENG[pick.e].n,F[pick.f].n,
        predicted,rounded(pick.tps),rounded(result.tps),ENG[winner.e].n,F[winner.f].n,rounded(winner.tps),
        same,rounded(loss),reportNumbers(result.report.rows),reportNumbers(winner.report.rows)]);
    }
  }
  const observed=grouped(plans.filter(p=>!p.manual && !p.report.rangeOnly),simplePair);
  for (const [pair,runs] of grouped(trials.filter(r=>!r.p.manual && !r.p.draft),r=>simplePair(r.p))) {
    // Hide only one primary base observation at a time. The other choices
    // retain their real speeds, including measurements with drafting.
    const actual=observed.get(pair);
    for (const {p,predicted} of runs) {
      assert(actual.includes(p));
      test('One hidden',actual,actual.map(x=>x===p?predicted:x),tupleKey(p));
    }
    if (runs.length<2) continue;
    // Hide all timings for the device/model pair, restrict both rankings
    // to base point results, then reveal the published speeds and rerank.
    const type=runs[0].p.t;
    const fit=makeEstimator(comparisonSamples(type).filter(x=>simplePair(x)!==pair),type==='mac');
    test('Pair hidden',runs.map(r=>r.p),runs.map(({predicted:p})=>({...p,...fit(blindTarget(p))})));
  }
  console.log('Default ranking tests',groups);
  artifact('audit/simple-recommendations.csv',csv(table));
  return groups;
}
