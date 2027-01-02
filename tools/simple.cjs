// Loaded by audit.cjs in the same context as the browser's simulator.
function simpleMatrix(devices) {
  const header=[...combinationHeader,'Balanced','Speed','Quality'];
  const measured=[header], picks=[['Device','Model','Combinations with reports','Auto-eligible combinations with reports',
    'Balanced engine','Balanced quant','Basis','Speed engine','Speed quant','Quality engine','Quality quant','Open balanced pick']];
  const seen=new Set(), reached=new Set(), covered=new Set(), eligible=new Set();
  const stats={devices:devices.length, models:PICK.length, all:0,unlisted:0,listed:0,blocked:0,
    runnable:0,estimate:0,report:0,summary:0,range:0,drafting:0,reported:0,onlyManual:0,
    pairsWithReports:0,pairsWithUsableReports:0,pairsWithPick:0,balancedReported:0,speedReported:0,qualityReported:0};
  const perDevice={}, perEngine={};
  const desk50=['rtx5060','rtx5070','rtx5080','rtx5090'];
  const original=new Map();
  for (const run of EVIDENCE.filter(usableTiming)) {
    assert(PACK[run.m]?.[run.f] && formatsOf(run.e,run.m,run.h).includes(run.f),run.src);
    assert(!run.peak && !run.laptop && (!run.limitGiB || run.limitGiB>=HW[run.h]?.use) && run.work!=='structured',run.src);
    eligible.add(tupleKey(run));
    if (!run.community) continue;
    assert(BLACKWELL.includes(run.h) && run.e==='basalt' && run.draft && run.prose>0 && run.hostGiB>0,run.src);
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
            if (p.manual) stats.onlyManual++;
            assert(p.report.rows.every(r=>reports.includes(r) && !!r.draft===p.draft),key);
            const point=p.report.rows.filter(r=>!r.onlyRange);
            const byStudy=grouped(point.length?point:p.report.rows,studyOf);
            const medianOfStudies=median([...byStudy.values()].map(rs=>median(rs.map(r=>r.onlyRange?median(r.range):r.tps))));
            assert.equal(p.tps,medianOfStudies,key);
            assert.equal(p.report.n,byStudy.size,key);
            if (p.report.rows.some(r=>r.community)) {
              assert(p.report.rows.every(r=>r.community) && p.draft,key);
              assert.equal(p.report.prose,median([...byStudy.values()].map(rs=>median(rs.map(r=>r.prose)))),key);
            }
          } else assert(p.kind==='estimate' && !p.draft && !reports.length,key);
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
    communityContributors:new Set([...original.values()].map(studyOf)).size,
    communityCombinations:new Set([...original.values()].map(tupleKey)).size,
    rtx50Basalt:desk50.reduce((s,h)=>s+perDevice[name(h)].basaltPicks,0)};
  console.log('Default view',stats,'Sources',counts);
  artifact('audit/simple.json',JSON.stringify({stats,counts,perDevice,perEngine},null,2)+'\n');
  artifact('audit/measured.csv',csv(measured));
  artifact('audit/picks.csv',csv(picks));
}
