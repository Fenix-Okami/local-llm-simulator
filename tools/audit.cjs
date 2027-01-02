#!/usr/bin/env node
// The tests use exactly the scripts loaded by index.html. No package install.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const source = ['data','catalog','support','basalt-runs','infer-runs','evidence','omlx-runs','release-runs','simulator'].map(file=>
  fs.readFileSync(path.join(root,file+'.js'),'utf8')).join('\n');
const flags = new Set(process.argv.slice(2));
const write = flags.has('--write');
const full = !flags.has('--quick');
const exportDir = process.env.SIMULATOR_EXPORT;
if (exportDir) fs.mkdirSync(exportDir,{recursive:true});
function artifact(file,body) {
  const target = path.join(root,file);
  if (write) fs.writeFileSync(target,body);
  else assert.ok(fs.existsSync(target) && fs.readFileSync(target,'utf8')===body,
    file+' is stale. Review the inputs, then run node tools/audit.cjs --write.');
}
function csvLine(row) {
  return row.map(v=>{
    const text=String(v??'');
    if (typeof v==='string' && /^[=+\-@\t\r]/.test(text)) return '"\''+text.replaceAll('"','""')+'"';
    return /[",\n\r]/.test(text) ? '"'+text.replaceAll('"','""')+'"' : text;
  }).join(',')+'\n';
}
const csv = rows => rows.map(csvLine).join('');
const rounded = n => Number.isFinite(n) ? +n.toFixed(5) : '';
function registry() {
  const devices = Object.entries(TYPES).flatMap(([t,T])=>T.dev.map(h=>({t,h})));
  const packs = PICK.flatMap(m=>Object.values(PACK[m]));
  const reachable = new Set();
  assert.equal(new Set(devices.map(d=>d.h)).size,devices.length);
  assert.equal(new Set(PICK).size,PICK.length);
  assert.deepEqual(Object.keys(EPOCH_NAMES).sort(),Object.keys(ECI).sort());
  assert(Object.keys(ECI).every(m=>PICK.includes(m)));
  for (const m of PICK) {
    assert(MODELS[m].size>0 && contextLimit(m)>=131072);
    if (!ECI[m]) continue;
    const [score,low,high]=ECI[m];
    assert(ECI[m].every(Number.isFinite) && low<=score && score<=high,m);
  }
  artifact('audit/epoch.csv',csv([['Model','Parameter count (billions, rounded)','Epoch AI model','ECI','Low','High','Source','Data','License'],
    ...[...PICK].sort((a,b)=>MODELS[a].size-MODELS[b].size).map(m=>
      [MODELS[m].n,MODELS[m].size,EPOCH_NAMES[m],...(ECI[m]||['','','']),SRC.eci[1],SRC.eciData[1],'https://creativecommons.org/licenses/by/4.0/'])
  ]));
  for (const [e,v] of Object.entries(ENG)) {
    assert(v.date<=AS_OF && v.docs.length && v.repo && v.ref,e);
    assert(releaseURL(e).startsWith('https://github.com/'));
  }
  for (const p of packs) {
    const key=p.m+'/'+p.f;
    assert(F[p.f].bits>0 && Q[F[p.f].c] && CONFIG[p.m],key);
    assert(p.bytes>0 && Number.isSafeInteger(p.bytes) && p.engines.length,key);
    assert(!p.table || p.table>0 && p.table<p.bytes,key);
    if (p.convert==='basalt') {
      assert.deepEqual(p.engines,['basalt']);
      assert(p.conversionPr && p.runtimeBytes>p.table && p.runtimeBytes<p.bytes+p.aux.bytes+2e9,key);
      assert(p.aux.members.length===(p.aux.count||1) && p.aux.members.includes(p.aux.file),key);
      assert(p.expertBytes<p.runtimeBytes-p.table && patchFor('basalt',p)==null,key);
    } else if (p.runtimeBytes) assert(p.convert==='colibri' && p.runtimeBytes>(p.table||0) && p.runtimeBytes<p.bytes,key);
    if (p.aux) assert(p.aux.bytes>0 && fileURL(p.aux).includes(REVISIONS[p.aux.repo]),key);
    if (MODELS[p.m].moe) {
      assert(ROUTING[p.m]>0 && ROUTING[p.m]<1 && EXPERT_LAYERS[p.m]>0 && routedSize(p.m,p)>0 && routedSize(p.m,p)<p.bytes,key);
      if (p.routedBytes) assert((p.routedSource ? SRC[p.routedSource]?.[1] : fileURL(p)).startsWith('https://'));
      if (p.expertGB) assert(p.expertGB>0 && p.expertGB*1e9<p.bytes && SRC[p.expertSource],key);
    }
    assert(p.lazy.every(e=>p.table && p.engines.includes(e)),key);
    assert.equal(p.engines.length,new Set(p.engines).size,key);
    assert(p.repo==='ollama' ? /^[0-9a-f]{64}$/.test(p.digest) : /^[0-9a-f]{40}$/.test(REVISIONS[p.repo]),key);
    assert(fileURL(p).startsWith('https://') && !fileURL(p).includes('undefined'),key);
    if (p.extra) assert(p.table && fileURL(p,true)!==fileURL(p),key);
    if (p.extraRepo) {
      assert(p.extra && p.repo!==p.extraRepo && REVISIONS[p.extraRepo] && !p.paired,key);
      assert(fileURL(p,true).includes('/'+p.extraRepo.split('@')[0]+'/blob/'+REVISIONS[p.extraRepo]+'/'),key);
    }
    if (p.members) {
      const files=weightParts(p);
      assert((!p.file || (p.convert==='basalt' && p.extra && p.file===files[0])) &&
        files.length===p.count && new Set(files).size===p.count && files.every(file=>
        file.split('/').every(part=>part!=='.' && part!=='..' && /^[\w.-]+$/.test(part))),key);
    } else if (p.file && p.count>1) {
      const parts=weightParts(p);
      assert(parts[0]===p.file && parts.length===p.count && new Set(parts).size===p.count);
      if (p.file.endsWith('.basalt')) {
        assert.equal(p.count,2);
        assert.equal(parts[1],p.file.replace(/-01\.basalt$/,'-02.basalt'));
      } else assert(parts.every(file=>file.endsWith('-of-'+String(p.count).padStart(5,'0')+'.gguf')));
    }
    if (p.paired) assert(p.extra && weightParts(p).length===1);
    if (p.kl!=null) assert(p.kl>=0 && QUALITY_SOURCES[p.study||p.m] &&
      (p.agree==null || p.agree>0 && p.agree<=100),key);
    if (p.study==='ds4fit') assert(qualityStudy(p)?.[2] && p.targets>0 && p.agree>0 && p.agree<=100 &&
      (p.kl>0 || p.logPpl>0),key);
    for (const e of p.engines) {
      assert(ENG[e],e);
      if (e==='pulsar') assert(PULSAR_DRAFT[p.m]?.[2]>0,key);
      assert(devices.some(({h})=>formatsOf(e,p.m,h).includes(p.f)),'unreachable '+key+'/'+e);
      reachable.add(key+'/'+e);
    }
  }
  for (const r of EVIDENCE) {
    assert(SRC[r.src]?.[1].startsWith('https://') && PICK.includes(r.m) && keyOf(r.h),JSON.stringify(r));
    assert(Number.isFinite(r.tps) && r.tps>0 && (!r.pp || r.pp>0),r.src);
    if (r.abyssTrial) {
      if (r.f==='abglm5') {
        assert(SRC[r.src][1].startsWith('https://github.com/'+ENG.abyss.repo+'/issues/89'),r.src);
        assert(r.e==='abyss' && r.h==='rtx3090' && r.ram===256 && r.m==='glm54');
      } else {
        assert(SRC[r.src][1].startsWith('https://github.com/'+ENG.abyss.repo+'/blob/'+ENG.abyss.commit+'/'),r.src);
        assert(['abyss','llama'].includes(r.e),r.src);
        if (r.f==='atadq4k') {
          assert(r.m==='ink' && r.e==='abyss' && r.h==='rtx5090' && PACK.ink[r.f].manual==='abyss',r.src);
        } else assert(PACK[r.m][r.f].abyss,r.src);
      }
      assert(!r.draft || r.method,r.src);
      assert(!r.combo || r.reason,r.src);
      if (/capped at/.test(r.test)) assert(r.h==='rtx5090' && !usableTiming(r),r.src);
      if (r.m==='glm54' && r.ssdExperts) assert(!usableTiming(r),r.src);
    }
    if (r.atomicTrial) {
      assert(SRC[r.src][1].startsWith('https://github.com/'+ENG.atomic.repo+'/blob/'+ENG.atomic.commit+'/docs/'),r.src);
      assert(!r.combo || r.reason,r.src);
      assert(!r.draft || r.method,r.src);
      if (r.museSuite) {
        assert.equal(r.promptRates.length,r.museSuite==='coding'?3:10);
        assert.equal(r.outputCounts.length,r.promptRates.length);
        assert.equal(r.trials,r.promptRates.length);
        assert(Math.abs(median(r.promptRates)-r.tps)<.00501);
      }
    }
    if (r.dataset) {
      assert(SRC[r.src][1].startsWith('https://huggingface.co/datasets/'),r.src);
      assert(!r.pp32 || r.pp16 && r.pp32>0,r.src);
      assert(!r.combo || r.reason,r.src);
      if (r.codingSweep || r.atomicSweep) {
        assert(r.totalTime>r.firstText && r.firstText>0 && !(r.codingSweep && r.atomicSweep),r.src);
        assert(r.trials===3 && r.outputTokens===256 && r.work==='coding' && r.ctx>0,r.src);
        assert(!r.draft || (r.draftSteps===2 && r.method==='MTP' || r.draftSteps===7 && r.method==='DFlash2'));
      }
      if (r.study==='trap5' && r.commit==='440107517') assert(!usableTiming(r));
    }
    assert(!r.range || r.range[0]<=r.tps && r.tps<=r.range[1],r.src);
    assert(!r.onlyRange || r.range?.length===2,r.src);
    assert(!r.f || PACK[r.m][r.f],r.src);
    if (r.preview) assert(!r.f && !usableTiming(r) && PACK[r.m][r.preview].preview,r.src);
    assert(!r.kvType || glimmerCache(r) || r.localmaxxing && /^[A-Z0-9_]+$/.test(r.kvType) ||
      r.niRun && r.e==='ninfer' && ['INT8','F16','BF16','MXFP8','FP8'].includes(r.kvType) ||
      r.niField && r.e==='ninfer' && ['RK8V4','RK4V4','RK4V4-E8','BF16','MXFP8','FP8'].includes(r.kvType) ||
      r.strataTrial && r.e==='strata' && r.kvType==='INT8' ||
      r.labRun && (r.e==='strata' && ['Q8_0','Q4_1','FP8'].includes(r.kvType) ||
        r.e==='ninfer' && ['INT8','SK4V4','FP8'].includes(r.kvType) ||
        r.e==='basalt' && ['FP8','INT8'].includes(r.kvType)) ||
      (r.e==='llama' && ['Q4','Q4_0','Q8','Q8_0','Q8_0/Q4_0','F16'].includes(r.kvType)),r.src);
    if (r.localmaxxing) {
      assert.equal(SRC[r.src][1],'https://www.localmaxxing.com/en/runs/'+r.id);
      assert(r.ctx>=0 && r.outputTokens>=32 && (!r.window || r.ctx<=r.window),r.src);
      assert(formatsOf(r.e,r.m,r.h).includes(r.f),r.src);
      assert.equal(r.canonical,['coding','reasoning'].includes(r.work));
      // Flag for review, not a hard speed limit. Cache reuse and omitted
      // draft settings can explain an unexpectedly fast dense decoder.
      if (!r.draft && !r.canonical && !MODELS[r.m].moe && !['oss20','oss120'].includes(r.m) &&
          r.tps*PACK[r.m][r.f].bytes/1e9>1.25*HW[r.h].bw)
        assert(!usableTiming(r),'Review claimed dense decode and draft settings '+r.src);
      assert(!r.ppTokens || (r.ctx===0 && r.e==='llama'),r.src);
      assert(!r.draft || r.method,r.src);
    }
    if (glimmerCache(r)) {
      assert(r.h==='rtx4080s' && r.ver==='e09483ccbf' && r.fa && r.ctx>=32768 && r.serverMiB<=16376,r.src);
      assert(r.hostBlocks>=0 && !!r.hostBlocks===!!r.offload,r.src);
    }
    assert(!r.denseMask || (r.e==='llama' && r.m==='flash'),r.src);
    if (r.companion!=null) {
      const c=companionsOf(r.e,r.m)[r.companion], p=PACK[r.m][r.f];
      assert(r.draft && c[4]>0 && /^[0-9a-f]{40}$/.test(c[2]),r.src);
      if (r.e==='llama' && r.m==='gem31' && r.f==='qat') {
        assert(c[1]==='unsloth/gemma-4-31B-it-GGUF' && c[0]==='MTP' && c[4]===514687104);
      } else if (r.m==='muse30' && (glimmerCache(r) || r.study==='oracomputing')) {
        assert(c[0].startsWith('DFlash2 · ') && c[3].endsWith('.gguf'),r.src);
        if (r.study==='oracomputing') assert(c[4]===1883980192 && r.draftSteps===4,r.src);
      } else if (r.src==='linsonQwen4') {
        assert(c[0]==='DFlash2 · BF16' && c[4]===801484128 && r.draftSteps<=7);
      } else if (r.e==='llama' && p.extraRepo) {
        assert(r.f==='gs3iq4' && r.src==='geMartSettings' && r.method==='MTP' &&
          c[1]===p.extraRepo && c[2]===REVISIONS[p.extraRepo] && c[0]==='MTP');
      } else if (r.spark27) {
        assert(r.e==='vllm' && r.m==='qwen27' && r.h==='spark' && r.f==='unsnv' && r.method==='DFlash2');
        assert(c[0]==='DFlash2' && c[1]==='incoai/Qwen3.8-27B-DFlash2' && c[4]===3848817896);
        assert([4,7].includes(r.methodSteps));
      } else if (r.e==='vllm') {
        assert.equal(c[1],{gem31:'google/gemma-4-31B-it-assistant',gem26:'google/gemma-4-26B-A4B-it-assistant',
          oss120:'z-lab/gpt-oss-120b-DFlash',q36:'z-lab/Qwen3.6-35B-A3B-DFlash'}[r.m],r.src);
        assert.equal(c[3],'model.safetensors');
        assert(r.methodSteps>0 && (c[1].startsWith('z-lab/')?r.method==='DFlash':['Gemma assistant','MTP'].includes(r.method)));
      } else if (r.kimiTrial) {
        assert(r.h==='rtx4090' && r.m==='kimi' && r.e==='colibri' && r.f==='kmx40' && r.trials===8 && r.work==='coding');
        assert(c[1]==='Inferact/Kimi-K3.1-Pro-DSpark' && c[4]===4959959810 && r.method==='DSpark');
        assert.equal(usableTiming(r), r.ver==='r40');
      } else if (r.coliTrial && r.m==='qwen4') {
        assert(r.method==='DFlash2' && c[1]==='RadixArk/Qwen4-35B-A3B-Dflash2' && c[4]===790326352);
      } else if (r.abyssTrial) {
        assert(r.e==='abyss' && c[0].startsWith(r.method),r.src);
      } else if (r.atomicTrial) {
        assert((r.m==='ds41' && p.atomicVariant && c[0]==='DSpark · R2' && c[4]===8506279680) ||
          (r.m==='qwen4' && c[1].startsWith('RadixArk/') && c[4]===790326352) ||
          (r.m==='muse30' && (c[4]===1573620736 || r.e==='mag' && c[4]===1883980192)),r.src);
      } else if (r.e!=='strata') {
        assert(c[1]===p.repo.split('@')[0] && c[2]===REVISIONS[p.repo],r.src);
      }
    }
    assert(r.reason || r.e && r.f && formatsOf(r.e,r.m,r.h).includes(r.f),r.src);
  }
  assert.equal(EVIDENCE.length,new Set(EVIDENCE.map(r=>JSON.stringify(r))).size,'Duplicate observation');
  const om=EVIDENCE.filter(r=>r.listing);
  assert.equal(om.length,OMLX_RUNS.length);
  assert.equal(om.length,new Set(om.map(r=>r.id)).size);
  for (const r of om) {
    const pack=PACK[r.m][r.f];
    assert(pack.engines.includes('omlx') && keyOf(r.h)==='mac' && (r.ctx<=4096 || DEPTHS[r.ctx]));
    assert.equal(r.reportedModel.toLowerCase().replace(/^mlx-community--/,''),pack.repo.split('/')[1].toLowerCase());
    assert.equal(SRC[r.src][1],'https://omlx.ai/benchmarks/performance/'+r.id);
    assert.equal(r.study,'omlxbench');
    assert(r.cores>0 && r.ram>0 && r.pp>0 && (!r.draft || /DFlash|MTP/.test(r.test)));
    assert(!/SpecPrefill/i.test(r.test));
  }
  const table = [['Model','Engine','Revision','Matched builds','Families','Devices with matching loader','Direct standard rows','Direct assisted rows','Release','Engine source','Config']];
  for (const m of PICK) for (const [e,E] of Object.entries(ENG)) {
    const builds=Object.values(PACK[m]).filter(p=>p.engines.includes(e));
    const rows=EVIDENCE.filter(r=>r.m===m && r.e===e && !r.reason && !r.peak && r.work!=='structured');
    table.push([MODELS[m].n,E.n,E.ref,builds.length,[...new Set(builds.map(p=>F[p.f].family))].join(' / '),
      devices.filter(d=>formatsOf(e,m,d.h).length).map(d=>name(d.h)).join(' / '),
      rows.filter(r=>!r.draft).length,rows.filter(r=>r.draft).length,releaseURL(e),docsURL(e),CONFIG[m]]);
  }
  artifact('audit/support.csv',csv(table));
  const notes=[['Engine','Model','Related build ID','Device or reference hardware','RAM (GB)','Minimum preset',
    'Ineligible for automatic picks','Evidence','Source','Setup source']];
  for (const r of FIELD_NOTES) {
    assert(PACK[r.m][r.f].engines.includes(r.e) && SRC[r.src]);
    if (!r.other) assert(r.h && formatsOf(r.e,r.m,r.h).includes(r.f) && DEPTHS[r.min] &&
      (r.ram==null || ramOptions(keyOf(r.h),r.h).includes(r.ram)));
    else assert(!r.caution);
    notes.push([ENG[r.e].n,MODELS[r.m].n,r.m+'/'+r.f,r.other||name(r.h),r.ram,r.min,
      !!r.caution,r.note,SRC[r.src][1],r.setup && SRC[r.setup][1]]);
  }
  artifact('audit/field.csv',csv(notes));
  const raw=reportRows();
  assert(raw.length===EVIDENCE.length+1 && raw.every(r=>r.length===raw[0].length));
  artifact('audit/reports.csv',csv(raw));
  for (const m of PICK) for (const e of Object.keys(ENG)) {
    const labels=Object.values(PACK[m]).filter(p=>p.engines.includes(e)).map(p=>F[p.f].n);
    assert.equal(labels.length,new Set(labels).size,'ambiguous build label '+m+'/'+e);
  }
  artifact('audit/builds.csv',csv([['Model','Build ID','Label','Nominal bits or bpw','Family','Engines before platform checks',
    'Weight bytes','Optional bundle bytes','Table bytes','Table may be mapped by','Part count','Revision or tag digest',
    'Weight URL','Separate table','Tag aliases','KL','Agreement %','Quality source','Notes','Log perplexity','Quality targets',
    'Routed expert fraction per token','Routed weight bytes from header','Tensor source','Config','Routed layers',
    'Estimated repacked bytes including table','Repacked expert bytes','Additional checkpoint','Additional weight bytes',
    'Rounded expert size (GB)','Expert size source','Published bpw'],
    ...packs.map(p=>[MODELS[p.m].n,p.m+'/'+p.f,F[p.f].n,F[p.f].bits,F[p.f].family,
      p.engines.map(e=>ENG[e].n).join(' / '),p.bytes,p.bundled,p.table,p.lazy.map(e=>ENG[e].n).join(' / '),
      p.repo==='ollama'?'':p.count||1,p.digest||REVISIONS[p.repo],fileURL(p),p.extra?fileURL(p,true):'',
      p.aliases?.join(' / '),p.kl,p.agree,qualityStudy(p)?.[2],
      [p.mix,p.patch,p.legacy&&!p.listed?'Legacy':'',p.convert?'Conversion':'',p.mlxRuntime?'MLX runner':''].filter(Boolean).join('. '),p.logPpl,p.targets,
      ROUTING[p.m],p.routedBytes,p.routedSource ? SRC[p.routedSource][1] : p.routedBytes ? fileURL(p) : '',CONFIG[p.m],EXPERT_LAYERS[p.m],
      p.runtimeBytes,p.expertBytes,p.aux && fileURL(p.aux),p.aux?.bytes,p.expertGB,SRC[p.expertSource]?.[1],p.bpw])
  ]));
  artifact('audit/tasks.csv',csv([['Model','Build ID','Quant','MMLU','ARC-C','HellaSwag','GSM8K','HumanEval',
    'Mean across five tasks','GPQA Diamond','Retrieval at 16K of 15','Retrieval at 32K of 15','Retrieval at 64K of 15',
    'Task source','GPQA source','Retrieval source'],
    ...Object.entries(RIG_TASKS).map(([f,row])=>{
      assert(PACK.qwen27[f] && row.scores.length===5 && row.scores.every(x=>x>0 && x<=100));
      assert(row.gpqa>0 && row.gpqa<=100 && Math.abs(row.scores.reduce((a,b)=>a+b)/5-row.avg)<.12);
      assert(!row.retrieval || row.retrieval.length===3 && row.retrieval.every(n=>n>=0 && n<=15));
      return [MODELS.qwen27.n,'qwen27/'+f,F[f].n,...row.scores,row.avg,row.gpqa,
        ...(row.retrieval||[null,null,null]),row.source,row.gpqaSource,row.retrievalSource];
    })
  ]));
  artifact('audit/quality.csv',csv([['Model','Build ID','Quant','Study','Reference','KL','Agreement %','Log perplexity','Targets','Primary','Used by ranking','Source'],
    ...packs.flatMap(p=>[p,...(p.additional||[])].filter(qualityStudy).map(r=>{
      const [lab,ref,url]=qualityStudy(r);
      return [MODELS[p.m].n,p.m+'/'+p.f,F[p.f].n,lab,ref,r.kl,r.agree,r.logPpl,r.targets,p===r,p===r&&fidelity(p.m,p.f).compared,url];
    }))
  ]));
  const mistral=MISTRAL_TESTS.flatMap(({study,label,hardware,engine,builds,source,notes,extra})=>{
    assert(builds.length===(study==='xlStd'?7:4) && (study==='xlStd' ? engine==='llama.cpp' : !engine));
    const rows=builds.map(p=>{
      assert(p.publisherRate>0 && p.kl>0 && p.agree>0 && p.agree<100 && p.targets===81920);
      assert(qualityStudy(p)[2]===notes && !EVIDENCE.some(r=>r.f===p.f && r.e==='llama' && r.tps===p.publisherRate));
      return [label,'mflash/'+p.f,p.file.split('/')[0],hardware,engine,p.bytes,p.bpw,p.publisherRate,null,
        p.agree,p.kl,p.targets,qualityStudy(p)[1],fileURL(p),source,notes];
    });
    if (extra) {
      const p=builds.find(p=>p.f===extra.f);
      assert(p.file.startsWith('IQ3_XXS/') && extra.pp===301 && extra.tps===8.59);
      rows.push([label,'mflash/'+p.f,'IQ3_XXS',extra.hardware,extra.engine,p.bytes,p.bpw,extra.tps,extra.pp,
        null,null,null,null,fileURL(p),notes+'#L9',notes]);
    }
    return rows;
  });
  assert(mistral.length===12 && mistral.every(row=>row.length===16));
  artifact('audit/mistral.csv',csv([['Format','Build ID','Quant','Hardware','Engine','Bytes','Bits per weight',
    'Decode tok/s','Prompt tok/s','Top-1 agreement %','KL','Test tokens','Reference','Weights','Speed source','Method'],...mistral]));
  artifact('audit/shards.csv',csv([['Model','Build ID','Label','Part','Parts','File','Revision','URL'],
    ...packs.filter(p=>(p.file || p.members) && p.count>1).flatMap(p=>weightParts(p).map((file,i)=>[
      MODELS[p.m].n,p.m+'/'+p.f,F[p.f].n,i+1,p.count,file,REVISIONS[p.repo],fileURL({...p,file})]))
  ]));
  artifact('audit/companions.csv',csv([['Model','Engine','Role','Bytes','URL','Required by default'],
    ...Object.entries(COMPANIONS).flatMap(([key,entries])=>{
      const [e,m]=key.split('/');
      return entries.map(c=>[MODELS[m].n,ENG[e].n,c[0],c[4],companionURL(c),'No']);
    }),
    ...Object.entries(PULSAR_DRAFT).map(([m,[repo,rev,bytes]])=>[
      MODELS[m].n,ENG.pulsar.n,'Draft',bytes,'https://huggingface.co/'+repo+'/tree/'+rev,'Yes'])
  ]));
  console.log(packs.length,'builds,',reachable.size,'engine/build matches,',table.length-1,'model/engine pairs,',EVIDENCE.length,'source rows');
  return devices;
}

function regression() {
  // Never substitute a plausible load for an unsupported combination.
  const deny = (h,m,e,f)=>assert.equal(plan(keyOf(h),h,m,f,e,256).place,'no',h+'/'+m+'/'+e+'/'+f);
  deny('rtx3090','qwen27','vllm','nvm');
  deny('rtx4090','qwen4','basalt','bgnv');
  deny('rtx5090','qwen4','ada','bgnv');
  for (const h of ADA_GPUS) {
    assert(enginesOf('gpu',h).includes('ada') && !enginesOf('gpu',h).includes('basalt'),h);
    assert(EVIDENCE.some(r=>r.h===h && usableTiming(r)),h);
  }
  for (const h of GPU_FAMILIES.ampere) {
    assert(!['basalt','ada'].some(e=>enginesOf('gpu',h).includes(e)),h);
    assert(EVIDENCE.some(r=>r.h===h && usableTiming(r)),h);
  }
  assert.equal(BLACKWELL.includes('laptop4070'),false);
  assert(!formatsOf('atomic','ds41','m4max').length && !formatsOf('atomic','ds41','spark').length);
  assert(!enginesOf('box','halo').includes('atomic'));
  assert(!formatsOf('atomic','muse30','m4max').includes('ag7460'));
  assert(!formatsOf('atomic','muse30','rtx4090').includes('atstd4xs'));
  assert.equal(PACK.qwen4.ac2.bytes,24229947680);
  assert.equal(PACK.qwen4.acviq2xsple.bytes,24098834912);
  assert.equal(PACK.qwen4.acviq2xsple.count,2);
  assert.equal(PACK.qwen4.acviq2xsple.table,11520258240);
  assert.equal(PACK.ds41.air2xxs.count,7);
  assert.equal(PACK.ds41.air2xxs.table,110595290592);
  assert.equal(ATOMIC_QUALITY.reduce((n,r)=>n+r.n,0),1264);
  for (const r of ATOMIC_QUALITY) assert.equal(r.micro-r.full,r.gained-r.lost);
  for (const r of EVIDENCE.filter(r=>r.routeTest))
    assert.equal(usableTiming(r),r.routeTest==='full',r.src);
  for (const [h,tps] of [['rtx5060',183.22],['rtx5070-12gb',162.35],['rtx3060ti',59.445]]) {
    const a=plan('gpu',h,'qwen4','acviq2xsple','atomic',64,4096,true,true);
    assert(Math.abs(a.tps-tps)<.0001 && a.draft && a.report.method==='MTP');
  }
  const muse5090=plan('gpu','rtx5090','muse30','ag7460','atomic',64,4096,true,true);
  assert.equal(muse5090.companion[4],1573620736);
  assert.equal(muse5090.tps,232.950124);
  const muse4080=plan('gpu','rtx4080s','muse30','uiq2xs','llama',64,4096,true,true);
  assert(muse4080.draft && muse4080.tps===91.29197 && muse4080.plain.tps===45.80634);
  assert.equal(muse4080.companion[4],337532576);
  assert.equal(muse4080.report.rows[0].ctx,32768);
  const longMuse=plan('gpu','rtx4080s','muse30','q3k','llama',64,131072,true);
  assert(longMuse.place==='fit' && longMuse.layout.mixed && longMuse.layout.derivedMiB===598);
  assert.equal(longMuse.kvMode,'Q4_1 + F16');
  assert.equal(longMuse.companion[4],337532576);
  assert(!plan('gpu','rtx4080','muse30','q3k','llama',64,131072,true).layout);
  assert(!plan('gpu','rtx4080s','muse30','q3k','llama',64,4096,true).layout);
  assert.equal(EVIDENCE.filter(glimmerCache).length,159);
  const ora=plan('gpu','rtx5060','muse30','ora25v1','llama',64,4096,true,true);
  assert(ora.tps===49.7 && ora.plain.tps===36.5 && ora.draftBytes===1883980192);
  assert(!plan('gpu','rtx5060','muse30','ora25v2','llama',64,4096,true,true).report);
  assert.equal(plan('gpu','rtx4070s','muse30','st250','ada',32).tps,43.8);
  assert.equal(plan('gpu','rtx4070ti','flash','gsiq3s','strata',64,4096,true).tps,50.2);
  assert.equal(plan('gpu','rtx4080','flash','iq3xxs','strata',64,4096,true).tps,69.9);
  assert.equal(BLACKWELL.length,new Set(BLACKWELL).size);
  const entries=new Map(BASALT_ARCHIVE.map(row=>[row[1],row]));
  assert.equal(entries.size,BASALT_ARCHIVE.length);
  assert.equal(entries.size,956);
  assert.equal(BASALT_ARCHIVE.filter(r=>r[21]==='used').length,BASALT_RUNS.length);
  assert.equal(BASALT_ARCHIVE.filter(r=>r[5].length>1).length,192);
  assert.equal(BASALT_ARCHIVE.filter(r=>r[17]!=null).length,900);
  const sourcesByID=new Map(EVIDENCE.filter(r=>r.community).map(r=>[r.id,r]));
  const pairedIDs=new Set();
  for (const [author,date,ids,sha] of BASALT_PAIRS) {
    const trials=ids.map(id=>sourcesByID.get(id));
    assert(trials.length>=2 && new Set(trials.map(r=>r.f)).size===ids.length);
    assert(trials.every(r=>r.study==='basalt-bench/'+author.toLowerCase() && entries.get(r.id)[8]===date));
    assert(/^[0-9a-f]{40}$/.test(sha) && sha.startsWith(trials[0].commit));
    for (const field of ['m','h','commit','kv','hostGiB','watts','ssdExperts'])
      assert.equal(new Set(trials.map(r=>r[field])).size,1,field);
    for (const r of trials) {
      assert(!pairedIDs.has(r.id) && usableTiming(r));
      pairedIDs.add(r.id);
    }
  }
  assert.equal(BASALT_PAIRS.length,27);
  assert.equal(pairedIDs.size,70);
  for (const [m,f,tps,prose,pr] of [['qwen4','bgnv',105,81.4,6032],['gem26','bnvfp4f8',71.2,52.6,6034]]) {
    const lowPower=plan('gpu','laptoppro1000',m,f,'basalt',32,4096,true,true);
    assert(lowPower.tps===tps && lowPower.report.prose===prose);
    assert(lowPower.report.rows.some(r=>r.pr===pr && r.watts===35 && r.hostGiB===31));
    assert.equal(compareModel('gpu','laptoppro1000',m).best.f,f);
  }
  const gb10=EVIDENCE.filter(r=>r.h==='spark' && r.community);
  assert.deepEqual(gb10.filter(r=>r.pr===1650).map(r=>r.tps).sort((a,b)=>a-b),[34.6,63.4,77.4]);
  const asus=gb10.filter(r=>r.test.includes('ASUS Ascent GX10'));
  assert(asus.length===4 && asus.every(r=>[3756,4103].includes(r.pr) && entries.get(r.id)[22]==='ASUS Ascent GX10'));
  assert.equal(entries.get('e1dca0761868')[21],'unresolved or unlisted pack');
  for (const [id,pr,chat] of [['964e4f0c690b',312,242.5],['0133995298fd',316,67],['4ad443bd5798',528,88.7]]) {
    const run=EVIDENCE.find(r=>r.community && r.id===id);
    assert(run.f==='bnvfp4dq6k' && run.pr===pr && run.tps===chat && run.weighted!==chat);
    assert.equal(entries.get(id)[21],'used');
  }
  // A matching device and a generic NVFP4 label cannot disambiguate the file.
  assert.equal(entries.get('db35cc4c7b45')[21],'unresolved or unlisted pack');
  assert.equal(entries.get('a4a01f293677')[21],'different hardware');
  // A raw submission can provide context without identifying a catalog
  // file or a single GPU. Only reviewed chat runs feed the planner.
  for (const [slug,id,h,m,f,quant,author,date,version,commit,os,ram,,kv,chat,prose,accept,,,
      structured,pp16,pp64,mixed] of BASALT_RUNS) {
    const a=entries.get(id);
    assert(a && a[5].length===1 && chat>0 && formatsOf('basalt',m,h).includes(f),id);
    assert.equal(a[21],'used');
    assert.deepEqual([a[0],a[2],a[3],...a.slice(6,21)],
      [slug,h,m,quant,author,date,version,commit,os,ram,kv,mixed,pp16,pp64,chat,prose,structured,accept],id);
  }
  assert.deepEqual(GEFORCE50.map(h=>HW[h].mem),[8,8,8,16,12,16,16,32,32]);
  for (const h of BLACKWELL.filter(h=>h!=='spark')) {
    const source=h==='rtx5090d'?'www.msi.cn':'www.nvidia.com';
    assert(HW[h].spec.startsWith('https://'+source+'/') && HW[h].bw>0,h);
    assert(enginesOf('gpu',h).includes('basalt') && !enginesOf('gpu',h).includes('ada'),h);
    assert(EVIDENCE.some(r=>r.community && r.h===h),h+' has no matching community submission');
  }
  const quasar=(h,depth,draft)=>plan('gpu',h,'qwen27','bquasarnvfp4','basalt',64,depth,draft);
  const laptop=quasar('laptop5090',4096,false), laptopDraft=quasar('laptop5090',4096,true);
  assert.equal(laptop.tps,37.8);
  assert.equal(laptopDraft.tps,110.55);
  assert(laptop.hostEmbedding===2.4 && laptop.weights===14 && laptopDraft.weights===16);
  assert.equal(laptop.size,laptopDraft.size);
  assert(laptopDraft.kv===33*1024*4096/GiB && laptopDraft.place==='fit');
  assert.equal(quasar('rtx5080',4096,false).place,'no');
  assert.equal(quasar('laptop5090',131072,true).tps,86.6);
  const streamed=quasar('laptop5090',262144,false), streamedDraft=quasar('laptop5090',262144,true);
  assert(streamed.tps===4.7 && streamed.kvResident===196608 && streamed.kvHost===2.0625);
  assert(streamedDraft.tps===5.1 && streamedDraft.kvResident===131072 && streamedDraft.kvHost===4.125);
  assert(traffic(streamed).host>0 && streamed.place==='ram' && streamedDraft.place==='ram');
  const glmSingle=plan('gpu','rtx5080','glm','convuiq1s','basalt',64,4096,true,true);
  assert(glmSingle.tps===15.22 && !glmSingle.draft && !glmSingle.manual);
  assert(PACK.glm.convuiq1s.fromGGUF==='uiq1s' && PACK.glm.convuiq1s.bytes===93332244714);
  const stock=plan('gpu','rtx5060ti-8gb','qwen4','bgnv','basalt',64,4096,true,true);
  const reportedSpeed=(h,m,f,e='basalt')=>plan('gpu',h,m,f,e,64,4096,true,true);
  for (const [h,m,f,rate] of [
    ['pro2000','qwen4','bgnv',141.6],['laptoppro2000','qwen4','bgnv',118.9],
    ['laptoppro1000','flash','bgs3s',32.3],['laptoppro5000','qwen4','bgnv',267.2],
    ['pro6000server','qwen4','bgnv',613.2],['rtx5090d','qwen4','bgnv',552.75]
  ]) {
    const p=reportedSpeed(h,m,f);
    assert(p.tps===rate && p.report.rows.every(r=>r.h===h),h);
  }
  const rigV=reportedSpeed('rtx5090','qwen27','unsnv','vllm');
  assert(rigV.tps===119.79 && rigV.plain.tps===68.95 && rigV.draftBytes===849400392);
  assert.equal(Math.round(rigV.size*1e9),22568192096+849400392);
  assert.equal(plan('gpu','rtx5090','qwen27','unsnv','vllm',64,32768,true).tps,113.6);
  const rigQAT=reportedSpeed('rtx5090','gem31','qat','llama');
  assert(rigQAT.tps===125 && rigQAT.plain.tps===76.39 && rigQAT.companion[4]===514687104);
  const rigFlash=reportedSpeed('rtx5090','flash','sep2xl','llama');
  assert(rigFlash.manual && rigFlash.tps===59.69 && !rigFlash.draft && rigFlash.report.rows[0].cpuMoe===22);
  assert.equal(plan('gpu','rtx5090','flash','sep2xl','llama',64,32768).tps,51.04);
  assert(!reportedSpeed('rtx4090','flash','sep2xl','llama').report);
  assert.deepEqual(RIG_TASKS.aug3xxs.retrieval,[11,10,12]);
  assert(!RIG_TASKS.q8.retrieval && RIG_TASKS.aug2m.gpqa===39.4);
  assert(stock.tps===59.4 && stock.report.longOnly && !stock.draft && stock.report.n===1);
  assert(stock.report.rows.every(r=>r.control && r.ctx===129024 && !onRelease(r)));
  assert(!plan('gpu','rtx5060ti-8gb','qwen4','bgnv','basalt',64,4096,true).report);
  const short=plan('gpu','rtx5070','qwen4','buiq2xs','basalt',64,4096,true,true);
  assert(!short.draft && short.tps===171.8 && short.assisted.tps===169.7);
  assert(short.projector===902821632 && short.place==='fit' && short.kvStride===11800);
  assert.equal(plan('gpu','rtx5060','qwen4','bgs3xxs','basalt',64,4096,true,true).tps,164);
  const dual=plan('gpu','laptop5090','qwen4','bq4xldm','basalt',32,4096,true,true);
  assert(dual.tps===234 && dual.report.prose===186.8 && releaseSample(dual).tps===234);
  assert.equal(plan('gpu','laptop5090','qwen4','bq4xl','basalt',32,4096,true,true).tps,267.6);
  const issueChat=plan('gpu','laptop5090','qwen4','bgnv','basalt',32,4096,true,true);
  assert.equal(issueChat.tps,288.35);
  assert(issueChat.report.rows.some(r=>r.src==='basaltIssue1449' && r.tps===293 && r.prose===231));
  assert.deepEqual(issueChat.report.alternates.filter(r=>r.basaltTest).map(r=>r.tps),[275,251,290]);
  assert(EVIDENCE.filter(r=>r.basaltTest).every(r=>r.h==='laptop5090' && r.work==='conversation'));
  assert.deepEqual(BASALT_TESTS.judge.map(r=>r[1]),[49.3,80.5]);
  assert.deepEqual(BASALT_TESTS.slots.map(r=>Number(r[1])),[224,271,274,281]);
  assert.equal(plan('gpu','pro6000mq','gem31','bfp8','basalt',128,229376).tps,27.2);
  assert.equal(plan('gpu','rtx5090','qwen27','bunsnv','basalt',64,4096,true).weights,19.8);
  const glmConverted=plan('gpu','rtx5090','glm','convq4xl','basalt',64,4096,true,true);
  assert(glmConverted.tps===23.3 && glmConverted.report.prose===25.7 && !glmConverted.draft);
  assert.equal(plan('gpu','rtx4090','ds41','st225','ada',64).place,'ssd');
  assert.equal(plan('gpu','rtx4090','flash','bq8','ada',64).place,'ssd');
  const glimmer=plan('gpu','rtx5060','muse30','st350','basalt',64);
  assert(glimmer.place==='fit' && glimmer.staged===1.61 && !glimmer.draft && !glimmer.draftBytes);
  assert.equal(glimmer.size,PACK.muse30.st350.bytes/1e9);
  const loaded=allocation('gpu','rtx5060','muse30','st350','basalt',64,4096,glimmer.embeddedDraft);
  assert(Math.abs(loaded.weights-glimmer.weights-1.74)<1e-6 && loaded.size===glimmer.size);
  const measuredGlimmer=plan('gpu','rtx5060','muse30','st350','basalt',64,4096,true,true);
  assert(measuredGlimmer.tps===151.5 && measuredGlimmer.draft && measuredGlimmer.weights===loaded.weights);
  const museRun=measuredGlimmer.report.rows[0];
  assert(museRun.localmaxxing && museRun.ctx===418 && museRun.window===262144 && museRun.methodSteps===16);
  const q4Chat=plan('gpu','rtx5060','qwen4','bgnv','basalt',64,4096,true,true);
  for (const [h,f,tps,label] of [['rtx5070','st300',386,'STQ_P1_N50'],['rtx5070','st400',372.05,'STQ_P1_N64'],
    ['rtx5060','st400',158.1,'STQ_P1_N64']]) {
    const stq=plan('gpu',h,'qwen4',f,'basalt',64,4096,true,true);
    assert(stq.tps===tps && stq.draft && !stq.report.extraction);
    assert(stq.report.rows.some(r=>r.reportedQuant===label && [5896,4719].includes(r.pr)));
  }
  assert(q4Chat.tps===192.6 && q4Chat.report.rows.every(communityPreset));
  for (const [work,tps] of [['reasoning',256.6],['coding',257.1]])
    assert(q4Chat.report.alternates.some(r=>r.localmaxxing && r.work===work && r.tps===tps));
  const glimmerD=plan('gpu','rtx5070','muse30','st300','basalt',64,4096,true,true);
  assert(glimmerD.draft && glimmerD.draftBytes===glimmerD.embeddedDraft);
  assert.equal(glimmerD.size,PACK.muse30.st300.bytes/1e9);
  deny('spark','glm','maya','mayasv2iq2xxs');
  deny('m5max','qwen4','mlx','m4text');
  deny('m4max','q36','strata','mtq4xl');
  for (const f of ['uiq1s','uiq1m','iq2xxs']) deny('rtx5090','qwen4','strata',f);
  for (const f of ['gsq2kxl','gsq2kxltb']) {
    deny('m4max','qwen4','strata',f);
    assert(formatsOf('strata','qwen4','rtx5070').includes(f));
  }
  assert(formatsOf('strata','qwen4','m4max').includes('gsq4kstb'));
  // The current Flash-Next installer still pins two older GGUF revisions.
  // A newer file with the same printed quant must not inherit its timings.
  for (const f of ['oldiq4xs','iq4xs','oldq4xl','q4xl','gyroS','gyroM']) {
    for (const h of ['rtx5090','halo']) assert(formatsOf('strata','flash',h).includes(f));
  }
  assert.equal(weightParts(PACK.flash.oldiq4xs).length,3);
  assert.equal(weightParts(PACK.flash.sep3xl).length,3);
  assert.equal(weightParts(PACK.flash.q3k).length,4);
  assert.equal(weightParts(PACK.flash.iq4xs).length,4);
  assert.notEqual(fileURL(PACK.flash.oldq4xl),fileURL(PACK.flash.q4xl));
  assert(!formatsOf('strata','flash','m5max').includes('oldiq4xs'));
  assert(formatsOf('strata','flash','m5max').includes('iq4xs'));
  for (const f of ['stnv','stnvidia','stqad']) {
    deny('halo','flash','strata',f);
    deny('m5max','flash','strata',f);
    assert(formatsOf('strata','flash','rtx5080').includes(f));
    assert(weightParts(PACK.flash[f]).length>1);
  }
  const simpleRate=(h,m,f,e)=>plan(keyOf(h),h,m,f,e,64,4096,true,true);
  const niPacks=PICK.flatMap(m=>Object.values(PACK[m])).filter(p=>p.niArtifact);
  assert.equal(niPacks.length,72);
  assert.equal(new Set(niPacks.map(p=>p.niArtifact)).size,41);
  assert.equal(new Set(niPacks.map(p=>p.niTable).filter(Boolean)).size,6);
  for (const p of niPacks) {
    assert(p.file.endsWith('.ninfer') && formatsOf('ninfer',p.m,'rtx5090').includes(p.f));
    assert(!formatsOf('ninfer',p.m,'spark').length);
    assert.equal(!!p.extra,!!p.niTable);
    if (p.niTable) assert(p.table>0 && p.extra.endsWith('.ninfer') && p.lazy.includes('ninfer'));
    if (p.niTextGiB || p.niDecoderGB) assert(qualityStudy(p) && fidelity(p.m,p.f).compared);
  }
  assert(!formatsOf('ninfer','q36','rtx4090').includes('ninv'));
  assert(formatsOf('ninfer','q36','rtx4090').includes('nigroup'));
  const niRows=EVIDENCE.filter(r=>r.niRun);
  assert.equal(niRows.length,726);
  assert.equal(niRows.filter(usableTiming).length,716);
  const niChoices=grouped(niRows.filter(usableTiming),tupleKey);
  assert.equal(niChoices.size,72);
  for (const records of niChoices.values()) {
    const {h,m,e,f}=records[0], p=simpleRate(h,m,f,e);
    const all=[...allReportRows(p.plain),...allReportRows(p.assisted)];
    assert(e==='ninfer' && p.report && records.every(r=>all.includes(r)),tupleKey(p));
    assert(records.every(r=>r.niRun!=='museCli' && (!r.draft || r.method)));
    if (h==='pro6000server') assert(records.every(r=>r.niRun==='dec16'));
    if (h==='pro6000') assert(records.every(r=>r.niRun==='dec28'));
  }
  const ni=(h,m,f)=>simpleRate(h,m,f,'ninfer');
  for (const [h,m,f,tps] of [
    ['rtx5090','qwen4','niud4xsq',588],['rtx5090','qwen4','nigs2q',646],
    ['rtx4090','ink','niud4xs',252],['rtx5080','qwen27','nigs3',135],
    ['rtx3090ti','qwen4','niud4xsq',255.9],['pro6000server','qwen4','niud4xsq',512.8],
    ['rtx5090','muse30','nist4',239.4],['rtx4090','muse30','nist33',107],
    ['rtx5080','nano','nimx',98.4],['rtx5070-12gb','muse30','nigs2xs',53.9],
    ['rtx3090','nano','nimx',117],['pro6000','nano','nimx',301],
  ]) assert.equal(ni(h,m,f).tps,tps,h+'/'+m+'/'+f);
  assert(ni('rtx3090ti','qwen4','niud4xsqt4').manual);
  assert(!ni('rtx5090','qwen4','niud4xsq').manual);
  assert(ni('rtx5080','nano','nimx').report.rows.every(r=>r.offload && !r.ssdExperts));
  const solo=ni('rtx3080','muse30','nigs2xs');
  assert(!solo.draft && solo.place==='fit' && solo.weights===7.72 && solo.hostEmbedding===2.5 && solo.tps===58.8);
  const twelve=ni('rtx3060','muse30','nigs2s');
  assert(twelve.draft && twelve.report.rows[0].window===32768 && twelve.tps===42.1);
  assert.equal(twelve.plain.tps,28.7);
  assert.equal(twelve.size,PACK.muse30.nigs2s.bytes/1e9);
  assert.equal(twelve.draftBytes,Math.round(1.7*GiB));
  assert.equal(plan('gpu','rtx3060','muse30','nigs2s','ninfer',64,65536,true,false).draft,false);
  assert(fidelity('muse30','nist4').q>fidelity('muse30','ninv').q);
  const noTable=ni('rtx5090','qwen4','nist3qnone');
  assert(noTable.manual && !noTable.table && noTable.tps===422.3 && !noTable.quality.compared);
  assert.equal(ni('rtx4090','qwen4','nist3q').tps,418.4);
  assert.equal(niPacks.filter(p=>p.study==='niQ4' && p.niTable.endsWith('bf16')).length,8);
  for (const [h,tps] of [['rtx5060',200.7],['rtx5070-12gb',258.2]]) {
    const seven=ni(h,'qwen4','nist3qt4');
    assert(seven.manual && seven.tps===tps && seven.report.rows.length===2);
    assert(seven.report.rows.every(r=>r.niShare==='auto' && r.niCache==='auto' && r.offload));
  }
  const windows=EVIDENCE.filter(r=>r.niField);
  assert.equal(windows.length,66);
  assert.equal(windows.filter(usableTiming).length,64);
  assert(windows.filter(r=>r.niLength).every(r=>r.ctx==null));
  for (const records of grouped(windows.filter(usableTiming),tupleKey).values()) {
    const {h,m,e,f}=records[0], p=simpleRate(h,m,f,e);
    const both=[...allReportRows(p.plain),...allReportRows(p.assisted)];
    assert(p.report && records.every(r=>both.includes(r) && r.reportOrigin.endsWith('/issues/'+r.niField)),tupleKey(p));
  }
  const ti27=ni('rtx5070','qwen27','nigs3');
  assert(ti27.report.rows[0].niConverted && ti27.tps===133.1 && ti27.plain.tps===57.7);
  assert.equal(simpleRate('rtx5070','qwen27','gs3mtp','llama').tps,51.3);
  assert(PACK.qwen27.gs3mtp.file.endsWith('-mtp.gguf') && PACK.qwen27.gs3mtp.bytes===12120016960);
  assert.equal(ni('rtx4080s','ink','niud3xl').tps,304.82);
  assert.equal(ni('rtx3060','ink','nigs2').tps,117.7);
  const tableRun=ni('rtx5070-12gb','qwen4','nigs3qt4');
  assert(tableRun.manual && tableRun.tps===291.8 && tableRun.report.rows[0].hostTable);
  for (const [key,total,retained,choices] of [['labRun',609,550,42],['strataTrial',357,354,20]]) {
    const rows=EVIDENCE.filter(r=>r[key]);
    const kept=rows.filter(usableTiming);
    assert.equal(rows.length,total);
    assert.equal(kept.length,retained);
    assert.equal(grouped(kept,tupleKey).size,choices);
    for (const r of rows) {
      assert.equal(r.study,'github/NandoTheessen');
      assert(SRC[r.src][1].startsWith('https://github.com/NandoTheessen/local-ai-benchmarks/blob/'));
      assert(!r.draft || r.method,r.src);
      assert(!r.combo || r.reason,r.src);
    }
    // A primary speed can come from a second study. Every eligible source
    // must still be reachable under the exact card, engine and format.
    for (const siblings of grouped(kept,tupleKey).values()) {
      const {h,m,e,f}=siblings[0], p=simpleRate(h,m,f,e);
      const all=[...allReportRows(p.plain),...allReportRows(p.assisted)];
      assert(p.report && siblings.every(r=>all.includes(r)),tupleKey(p));
    }
  }
  assert.equal(EVIDENCE.filter(r=>r.labSummary).length,99);
  const smallMuse=simpleRate('rtx5070-12gb','muse30','st300','basalt');
  assert(smallMuse.manual && smallMuse.observedPeak===11570/1024 && !smallMuse.draft);
  assert.equal(smallMuse.tps,49.9);
  assert.equal(plan('gpu','rtx5070-12gb','muse30','st300','basalt',64,4096,false,false).place,'no');
  const labMuse=e=>simpleRate('rtx3090','muse30','gsstd3xxs',e).companion;
  assert.equal(labMuse('llama')[3],labMuse('strata')[3]);
  assert.notEqual(labMuse('llama')[2],labMuse('strata')[2]);
  assert.equal(labMuse('strata')[4],1645665280);
  assert.equal(labMuse('llama')[4],1883988992);
  const suffixRun=simpleRate('rtx3070ti','muse30','gsiq2xs','strata');
  assert(suffixRun.report.method==='Suffix' && !suffixRun.draftBytes && !suffixRun.companion);
  assert.equal(simpleRate('rtx5080','nano','scnano','strata').companion[4],1075544064);
  for (const [h,f,rate,method] of [
    ['a4000','sc',72.2,'Lookup'],['ada2000','sc',16,'MTP'],
    ['rtx3070','sc3',56.2,'MTP'],['rtx3080ti','sc3',70.9,'MTP'],
    ['rtx4090','sc3',273.9,'MTP'],['ada6000','sb3',454.3,'MTP']
  ]) {
    const p=simpleRate(h,'qwen4',f,'strata');
    assert.equal(p.tps,rate);
    assert.equal(p.manual,f==='sc');
    assert.equal(p.report.method,method);
    assert.equal(p.draftBytes,method==='Lookup'?0:375226368);
    assert.equal(p.report.codeOnly,h==='ada6000');
    assert(p.quality.compared && Math.abs(p.quality.q-qualityPrior(F[f].bits))<=.04);
  }
  assert(fidelity('qwen4','sc3').q>qualityPrior(3) && fidelity('qwen4','sc').q<qualityPrior(2));
  const rematch=simpleRate('ada2000','qwen4','iq4xs','llama');
  assert(rematch.tps===49.4 && rematch.report.rows.every(r=>r.cpuMoe===12 && r.draftSteps===3));
  const partialScore=STRATA_SCORES.find(x=>x.e==='llama');
  assert(partialScore.correct===56 && partialScore.attempts===60 && partialScore.correct44==null);
  const colibriRun=(h,m,f)=>plan(keyOf(h),h,m,f,'colibri',referenceRam(keyOf(h),h),4096,true,true);
  for(const [h,f,backend,draft,tps] of [
    ['rtx3080','gsstd3xxs','Vulkan',false,62],
    ['rtx3090','gsstd3xxs','CUDA',true,110.8],
    ['rtx3080','dec4xl','CUDA',true,47.7],
    ['rtx3090','q4xl','CUDA',true,168.4],
  ]) {
    const p=colibriRun(h,'qwen4',f);
    assert.equal(p.tps,tps);
    assert.equal(p.draft,draft);
    assert(p.report.rows.every(r=>r.backend===backend && !!r.draft===draft && r.coliTrial));
  }
  for (const [h,m,f,lo,hi] of [['m5max','kimi','kmx',.18,.26],
                              ['spark','nano','cnano',54,56],['pro4000','nano','cnano',61,70]]) {
    const {report}=colibriRun(h,m,f);
    assert(report.rangeOnly && report.lo===lo && report.hi===hi,h);
  }
  assert.equal(colibriRun('rtx3090','flash','sep2xl').tps,40.7);
  const compact=colibriRun('rtx4090','kimi','kmx40');
  assert(compact.manual && compact.ram===192 && compact.place==='ssd' && compact.report.codeOnly);
  assert(compact.tps===1.84258 && compact.companion[0]==='DSpark' && compact.report.rows.length===1);
  assert(!colibriRun('rtx4090','kimi','kmx').report);
  assert(!formatsOf('colibri','kimi','rtx5090').includes('kmx40'));
  assert.equal(plan('gpu','rtx4090','kimi','kmx40','colibri',128,4096,true,false).place,'no');
  assert(!plan('gpu','rtx4090','kimi','kmx40','colibri',192,4096,false,false).report);
  assert.equal(plan('gpu','rtx4090','kimi','kmx40','colibri',192,4096,true,false).tps,compact.tps);
  const story4=simpleRate('rtx5070','qwen4','st400v4','basalt');
  assert.equal(story4.tps,252.06);
  assert.deepEqual(story4.report.rows.map(r=>r.work),['prose']);
  for (const [budget,speed] of [[32768,242.43],[65536,247.1]]) {
    const long=plan('gpu','rtx5070','qwen4','st400v4','basalt',32,budget,true,false);
    assert.equal(long.tps,speed);
    assert.equal(long.report.rows[0].src,'geSTQ128fill');
  }
  const mobile4=simpleRate('laptop5070ti','qwen4','bgnv','basalt');
  assert.equal(mobile4.tps,201.6);
  assert.equal(mobile4.plain.tps,135.208);
  assert.equal(mobile4.report.rows.length,7);
  assert(mobile4.report.rows.some(r=>r.src==='geLaptopCommunity' && r.tps===204.9));
  for (const [budget,speed,method] of [[32768,135.4,'dflash2'],[65536,147.7,'mtp'],[262144,145.8,'mtp']]) {
    const summary=plan('gpu','laptop5070ti','qwen4','bgnv','basalt',32,budget,true,false);
    assert.equal(summary.tps,speed);
    assert.equal(summary.report.rows[0].ladder,method);
  }
  const fullRoute=simpleRate('rtx5050','flash','gsiq2xs','strata');
  assert.equal(fullRoute.tps,33.9);
  assert.equal(fullRoute.report.rows[0].client,26.6);
  assert(byDeviceModel.get('rtx5050/flash').some(r=>r.tps===41.9 && !usableTiming(r)));
  assert(!allReportRows(fullRoute.report).some(r=>r.tps===41.9));
  const stream=simpleRate('rtx5070-12gb','qwen4','gs3iq4','llama');
  assert.equal(stream.plain.tps,54.05);
  assert.equal(stream.plain.rows.length,2);
  assert.equal(stream.assisted.tps,65);
  assert(stream.companion[0]==='MTP' && stream.assisted.rows[0].draftSteps===2);
  const mixedTable=PACK.qwen4.gs3iq4;
  assert.equal(mixedTable.bytes-mixedTable.table,PACK.qwen4.gsstd3xxs.bytes-PACK.qwen4.gsstd3xxs.table);
  assert.equal(mixedTable.table,PACK.qwen4.iq4xs.table);
  assert(fileURL(mixedTable,true).includes('/unsloth/') && fileURL(mixedTable).includes('/ISTA-DASLab/'));
  assert(!formatsOf('strata','qwen4','rtx5070-12gb').includes(mixedTable.f));
  assert.equal(byDeviceModel.get('rtx5070-12gb/qwen4').filter(x=>x.stream5070 && x.ctx===921).length,5);
  const paired3080=simpleRate('rtx3080','qwen27','iq2xxs','llama');
  assert.equal(paired3080.plain.tps,44.41);
  assert.equal(paired3080.assisted.tps,70.28);
  assert.equal(paired3080.assisted.rows[0].methodSteps,2);
  assert(paired3080.assisted.rows[0].test.includes('spills at 32K'));
  assert.equal(simpleRate('rtx3080','oss20','mx','llama').tps,57.09);
  const conversions=[
    ['rtx5090','ds41','cbdq2',4,106.55,96.6],
    ['rtx5070','qwen4','cbq8',1,184.8,186.9],
    ['laptop5070ti','flash','cbflash',1,82.1,76.8]
  ];
  for (const [h,m,f,count,chat,prose] of conversions) {
    const p=simpleRate(h,m,f,'basalt'), pack=PACK[m][f];
    assert(p.manual && p.draft && rankPlan(p)===-Infinity && p.report.n===1,f);
    assert(p.report.rows.length===count && p.report.rows.every(r=>r.community && r.pr && r.watts>0),f);
    assert.equal(p.tps,chat);
    assert.equal(p.report.prose,prose);
    assert.equal(p.size,(pack.bytes+pack.aux.bytes)/1e9);
    assert(!formatsOf('ada',m,'rtx4090').includes(f));
    assert(!draftPeers.has(caseKey(p)));
  }
  const converted=EVIDENCE.filter(r=>r.f==='cbdq2');
  assert.deepEqual(converted.map(r=>r.watts).sort((a,b)=>a-b),[400,450,500,600]);
  assert(!fidelity('flash','cbflash').compared);
  const overlay=simpleRate('rtx3090','glm54','abglm5','abyss');
  const inkLimit=simpleRate('rtx5090','ink','atadq4k','abyss');
  assert(inkLimit.manual && inkLimit.tps===198.3 && !inkLimit.draft && rankPlan(inkLimit)===-Infinity);
  assert(inkLimit.assisted.tps===237.8 && inkLimit.assisted.method==='DSpark' && inkLimit.assisted.codeOnly);
  assert(!PACK.ink.atadq4k.abyss && !simpleRate('rtx5090','ink','atadq4k','llama').manual);
  assert.equal(EVIDENCE.filter(r=>r.src==='abyssInkLimits' && !usableTiming(r)).length,4);
  assert(!simpleRate('rtx5080','ink','atadq4k','abyss').report);
  assert(overlay.manual && rankPlan(overlay)===-Infinity && overlay.tps===8 && overlay.report.rows.length===1);
  assert.equal(overlay.report.rows[0].firstText,3.77);
  deny('rtx5090','glm54','abyss','abglm5');
  const rerun=EVIDENCE.filter(r=>r.src==='abyssRerun' && usableTiming(r));
  assert.deepEqual(rerun.filter(r=>r.denseTier).map(r=>r.ctx),[28,8279,14169,20588]);
  assert.equal(rerun.length,8);
  assert.equal(simpleRate('rtx5090','glm54','aglm1m','abyss').tps,12);
  assert.notEqual(allocation('gpu','rtx5090','glm54','aglm1m','abyss',192,32768).place,'no');
  assert.equal(allocationAtTokens('gpu','rtx5090','glm54','aglm1m','abyss',192,32769).why,'context');
  assert.notEqual(allocationAtTokens('gpu','rtx5090','glm54','iq1m','llama',192,32769).why,'context');
  for (const f of ['xyflash2','xyflashxs']) {
    const p=simpleRate('rtx5090','mflash',f,'abyss');
    assert(p.manual && rankPlan(p)===-Infinity);
    assert.equal(p.report?.tps,f==='xyflash2'?44:undefined);
    assert(!simpleRate('rtx5090','mflash',f,'llama').manual);
  }
  // A prompt can be validated even when the runtime is a private fork.
  const privateRuns=EVIDENCE.filter(r=>r.privateFork);
  assert.equal(privateRuns.length,2);
  assert(privateRuns.every(r=>r.canonical && !usableTiming(r) && r.f==='brad'));
  assert.equal(simpleRate('rtx5090','qwen4','brad','basalt').tps,488);
  assert.equal(simpleRate('rtx5080','oss20','mx','llama').tps,204.85);
  const lab=EVIDENCE.filter(r=>r.pureTensor);
  assert.equal(lab.length,36);
  for (const samples of grouped(lab,tupleKey).values()) {
    for (const work of ['coding','reasoning','extended']) {
      const pair=samples.filter(r=>r.work===work && usableTiming(r));
      assert.equal(pair.length,2);
      assert(pair.some(r=>r.draft) && pair.some(r=>!r.draft));
      assert(pair.every(r=>r.canonical===(work!=='extended')));
    }
  }
  const assistant=simpleRate('pro6000','gem31','vbf','vllm');
  assert.equal(assistant.companion[4],939042560);
  assert.equal(assistant.tps,79.49);
  assert.equal(simpleRate('pro6000mq','oss120','vmx','vllm').companion[4],1569547192);
  assert.equal(simpleRate('spark','gem26','nv','vllm').companion[4],839427840);
  assert.equal(simpleRate('spark','q36','rednv','vllm').companion[4],771819674);
  for (const [f,rate] of Object.entries({unsnv:32.12,radnv:24.76,rh4:20.36,phawq:21.75,lue8:14.8,vbf:10.07})) {
    const p=simpleRate('spark','qwen27',f,'vllm');
    const q=SPARK_QUALITY.find(x=>x.build===f);
    assert(q.positions===69 && q.kl===PACK.qwen27[f].kl && q.checkpoint===PACK.qwen27[f].repo);
    assert(p.draft && p.tps===rate && p.report.rows[0].work==='conversation' && p.report.rows.length===1);
    assert.equal(p.report.rows[0].methodSteps,f==='unsnv'?7:3);
  }
  assert(!simpleRate('spark','qwen27','nvm','vllm').report.rows.some(r=>r.spark27));
  for (const [budget,speed,dflash] of [[4096,32.12,true],[16384,22.06,true],[65536,20.16,false],[131072,19.43,false]]) {
    const p=plan('box','spark','qwen27','unsnv','vllm',128,budget,true,false);
    assert.equal(p.tps,speed);
    assert.equal(p.report.rows[0].method,dflash?'DFlash2':'MTP');
    assert.equal(p.size,dflash?27.266410384:23.417592488);
    assert.equal(!!p.companion,dflash);
    if(budget===4096)assert.equal(p.plain.tps,11.33);
  }
  assert.equal(simpleRate('m5max','qwen27','q8','llama').tps,29.9);
  const experimental=EVIDENCE.filter(r=>r.auto3Trial);
  assert.equal(experimental.length,72);
  for (const [h,old,newer] of [['laptop4070',59.72,91],['rtx3090',137.64,190.66],
    ['rtx4060ti',106.21,122.04],['rtx4070',113.23,134.6]]) {
    for (const [early,expected] of [[true,old],[false,newer]]) {
      const arm=experimental.filter(r=>r.h===h && r.earlier===early);
      assert.equal(arm.length,9);
      for(const task of ['code','events','manual']) assert.equal(arm.filter(r=>r.task===task).length,3);
      assert(arm.every(r=>usableTiming(r)===(h==='laptop4070') && r.ctx===8192 && r.outputTokens===129));
      assert.equal(+(1152000/arm.reduce((s,r)=>s+r.decodeMs,0)).toFixed(2),expected);
    }
  }
  assert.equal(EVIDENCE.filter(r=>r.qwenTrial && usableTiming(r)).length,2);
  assert.equal(QWEN4_TESTS.a10.rows.length,29);
  assert.equal(QWEN4_TESTS.a10.rows.filter(x=>x.panel).length,2);
  assert(QWEN4_TESTS.a10.rows.every(r=>r.files.length && r.files.every(p=>p.startsWith('https://huggingface.co/'))));
  assert.deepEqual(QWEN4_TESTS.metal.rows.map(r=>r.published),[55.6,98.4,125.2,129]);
  const paired=simpleRate('rtx5080','flash','stnvidia','strata');
  assert.equal(paired.tps,60.1);
  assert(allReportRows(paired.report).some(r=>r.tps===72.9 && r.otherProtocol));
  assert.equal(simpleRate('pro5000-72gb','flash','stqad','strata').tps,159);
  assert.equal(simpleRate('rtx3060','flash','gyroS','strata').tps,62.5);
  const inkLaptop=simpleRate('laptop5080','ink','iq4nl','llama');
  assert.equal(inkLaptop.tps,81.7);
  assert(!EVIDENCE.some(r=>r.h===inkLaptop.h && r.m===inkLaptop.m && r.tps===4.9 && usableTiming(r)));
  assert.equal(simpleRate('m5pro','gem26','lmm6','omlx').tps,47.7);
  assert.notEqual(fileURL(PACK.gem26.m6),fileURL(PACK.gem26.lmm6));
  assert(PACK.gem26.lmm6.bytes>PACK.gem26.m6.bytes);
  for (const m of ['gem12','gem26','gem31']) assert(formatsOf('mlx',m,'m5max').includes('vbf'));
  const filled=plan('gpu','rtx5080','qwen27','q3k','llama',32,131072);
  assert.equal(filled.tps,33.7);
  assert.equal(filled.place,'fit');
  assert.equal(filled.kvMode,'Q4_0');
  assert.equal(filled.layout.derivedMiB,2453);
  assert.equal(filled.layout.kvMiB,undefined);
  assert(!plan('gpu','rtx5080','qwen27','q3k','llama',32,196608).layout);
  assert(!plan('gpu','rtx5070','qwen27','q3k','llama',32,131072).layout?.derivedMiB);
  deny('rtx4090','glm54','ik','q4m');
  deny('rtx4090','qwen27','llama','nvm');
  deny('rtx4090','qwen27','ik','q4xl');
  deny('rtx5090','ds41','ds4','dmx');
  assert.equal(plan('box','spark','ds41','dtq2tq25','ds4',128).place,'ssd');
  assert(canStream('mac','qwen4','ds4') && !canStream('box','qwen4','ds4'));
  for (const m of ['mflash','nano','ds41']) {
    assert(fidelity(m,'dtq2tq25').q>fidelity(m,'diq2xxsq2k').q);
  }
  const updated=plan('box','spark','mflash','diq2xxsq2k','ds4',128);
  assert(updated.report.codeOnly && updated.tps===8.13 && updated.report.rows[0].slots===10240);
  const maya=plan('gpu','rtx4090','nano','mayalmxfp4','maya',128,131072);
  assert(maya.tps===1.8 && maya.report.rows[0].approx && maya.report.rows[0].ctx===127603);
  assert.equal(plan('gpu','rtx4090','nano','mayalmxfp4','maya',128,262144).kind,'estimate');
  for (const d of [131072,196608,262144]) {
    const stalled=plan('gpu','rtx4090','ds41','mayaxsiq1s','maya',128,d);
    assert(stalled.caution && stalled.manual && !stalled.report && rankPlan(stalled)===-Infinity);
    assert(!plan('gpu','rtx4090','ds41','mayaxsiq1s','maya',192,d).caution);
  }
  assert(!plan('gpu','rtx4090','ds41','mayaxsiq1s','maya',128,65536).caution);
  const intel=plan('gpu','rtx4090','nano','gsstd3xxs','infer',32);
  assert(fieldNotes(intel).some(n=>n.other) && !intel.caution && intel.kind==='estimate');
  // Check the release header, device and metric selections independently.
  assert.equal(plan('box','spark','ds41','gsiq1m','infer',128).tps,22.094);
  const release=plan('gpu','rtx5090','qwen4','gsstd3xxs','infer',64,4096,true,true);
  assert(release.tps===171.869 && release.report.rows[0].pp===1913.851);
  const small=plan('gpu','rtx5060','qwen4','q4xl','infer',64,4096,true,true);
  assert(small.tps===40.939 && small.report.rows[0].ver==='261225.846');
  assert(plan('mac','m5max','qwen4','q4xl','infer',128).kind==='estimate');
  assert.equal(plan('mac','m5max','qwen4','q4xl','infer',128,4096,true,true).tps,105.806);
  const logged=plan('gpu','rtx5090','flash','gsq20','infer',64,4096,true,true);
  assert(logged.tps===32.259464 && logged.report.rows[0].ctx===4180);
  assert.equal(plan('ssd','gen3','q36','q4xl','infer',16,4096,true,true).tps,4.9155);
  const first=plan('gpu','rtx5080','qwen4','fitq','maya',64,4096,true,true);
  assert(first.tps===58.1 && first.report.rows[0].earlier);
  assert.equal(plan('gpu','rtx5080','qwen4','fitq','maya',32).kind,'estimate');
  const splitGlimmer=plan('gpu','rtx3060','muse30','gsiq3s','strata',64,4096,true,true);
  assert(splitGlimmer.place==='ram' && splitGlimmer.tps===18.8 && splitGlimmer.draft && !splitGlimmer.companion);
  const sample=plan('gpu','rtx5090','muse30','q4xl','strata',64,4096,true,true);
  assert(sample.tps===103.7 && sample.report.rows[0].temp===1 && sample.draftBytes===1645665280);
  assert.equal(plan('gpu','rtx5060','muse30','q4xl','strata',64,4096,true,true).tps,49.9);
  assert.equal(plan('gpu','rtx3090','ink','sq20','strata',64).size,19.374768128);
  assert(!isConditional('strata',PACK.qwen4.sc3) && isConditional('strata',PACK.qwen4.sc));
  assert.equal(PACK.qwen4.q4xl.kl,.0153);
  const pulses=plan('mac','m5max','qwen4','m4text','pulsar',128,4096,true,true);
  assert.equal(pulses.tps,284);
  assert(allReportRows(pulses.report).some(r=>r.tps===473 && r.work==='coding'));
  const qwen=compareModel('gpu','rtx5090','qwen4');
  for (const model of [qwen,compareModel('gpu','rtx3060','qwen27'),compareModel('ssd','gen3','qwen4')]) {
    const before=Object.values(model.choices).flatMap(c=>c.list);
    for (const goal of ['balanced','quality','speed']) {
      const filtered=reportedComparison(model,goal);
      const shown=Object.values(filtered.choices).flatMap(c=>c.list);
      assert.deepEqual(shown,before.filter(p=>p.report && p.place!=='no'));
      assert(shown.every(p=>p.kind!=='estimate'));
      assert.equal(filtered.best,shown.filter(p=>!p.manual).sort((a,b)=>comparePlans(a,b,goal))[0]||null);
      for (const bits of [1,4,8,16]) {
        const ranked=atPrecision(filtered,bits,goal), p=ranked.best || ranked.fallback;
        assert(p.report || (p.why==='reports' && p.tps==null && !p.f));
        assert(setupLink(p,{onlyReports:true}).includes('reported=1'));
      }
    }
  }
  const single=qwen.choices.strata.list.find(p=>p.f==='q4xl');
  const pool=qwen.choices.basalt.list.find(p=>p.f==='bgnv');
  assert(single.tps===588.2 && pool.report.n>=20);
  assert(rankPlan(pool)>rankPlan(single) && rankPlan(pool,'speed')<rankPlan(single,'speed'));
  for (const set of grouped(EVIDENCE.filter(r=>r.release && r.e==='infer'),tupleKey).values()) {
    assert(set.filter(usableTiming).length===1 && set.every(x=>Number(x.ver)<=Number(set[0].ver)));
    assert(set.slice(1).every(x=>x.previous && !usableTiming(x)));
  }
  assert.equal(formatsOf('ollama','kimi','rtx5090').length,0);
  assert(formatsOf('ollama','gem26','m4max').includes('olgnv'));
  assert(!formatsOf('ollama','gem26','halo').includes('olgnv'));
  assert(!formatsOf('ollama','gem26','ddr5').includes('olgnv'));
  assert.equal(allocation('gpu','rtx3060','gem26','olgnv','ollama',128).place,'no');
  assert.equal(allocation('gpu','rtx3090','gem26','olgnv','ollama',128).place,'fit');
  assert(PACK.qwen4.olgnv.table>1e10 && PACK.qwen4.olgnv.lazy.includes('ollama'));
  assert(PACK.q36.olq4m.bytes > PACK.q36.olq4kmmtp.bytes);
  assert(allocation('mac','m4max','qwen4','olq4m','ollama',128).table>13);
  assert.equal(allocation('box','halo','qwen4','olq4m','ollama',128).table,0);
  assert.equal(formatsOf('mlx','qwen4','m5max').length,0);
  assert(formatsOf('omlx','qwen4','m5max').includes('o6e'));
  assert(formatsOf('vllm','qwen27','rtx5090').includes('nvm'));
  assert.equal(plan('gpu','rtx4090','gem12','q4m','llama',0).place,'no');
  assert.equal(plan('cpu','ddr5','gem12','q4m','llama',64,-1).place,'no');
  const pair=plan('gpu','rtx5090','qwen27','iq3xxs','llama',64);
  const plain=pair.report.rows.filter(r=>r.src==='khadim');
  assert(plain.some(r=>r.tps===106.74 && r.ctx===0));
  assert(plain.some(r=>r.tps===102.45 && r.ctx===4096));
  assert(!plain.some(r=>r.tps===17.77 || r.offload || r.pp===r.tps));
  const forced=EVIDENCE.find(r=>r.src==='khadim' && r.tps===17.77);
  assert(forced.reason && !matchesReport(pair,forced));
  const longKV=plan('gpu','rtx5090','qwen27','iq3xxs','llama',64,131072);
  assert.equal(longKV.report.kvType,'Q8_0');
  assert.equal(longKV.tps,58.4);
  assert.equal(longKV.report.otherKV[0].tps,26.89);
  assert.equal(otherKVSpeeds(longKV.report),'Q4_0 KV 26.89 tok/s');
  const maxKV=plan('gpu','rtx5090','qwen27','uq4km','llama',64,262144);
  assert(maxKV.place==='fit' && maxKV.tps===37.18 && maxKV.kv===8712.5/1024);
  assert.equal(maxKV.report.otherKV[0].tps,14.95);
  const streamedKV=plan('gpu','rtx3060','flash','gsq20','strata',64,262144,true);
  assert(streamedKV.kvHost>0 && streamedKV.place==='ram' && streamedKV.draft && streamedKV.tps===37.4);
  const consumer=plan('cpu','ddr5','qwen4','olq4m','llama',64);
  assert(PACK.qwen4.olq4m.blob && consumer.place==='fit');
  const ram=plan('gpu','rtx3060','qwen4','uq4km','llama',32);
  assert.equal(ram.place,'ram');
  assert(ram.report.rows.every(r=>r.ram===32 && !r.draft));
  const bigger=plan('gpu','rtx3060','qwen4','uq4km','llama',128);
  assert(!bigger.report || bigger.report.rows.every(r=>r.ram===128));
  assert.equal(reported({...ram,depth:131072}),null);
  const table=plan('gpu','rtx3090','qwen4','gsiq3s','llama',64);
  const bf=plan('gpu','rtx3090','qwen4','gsiq3stb','llama',64);
  assert(table.size<bf.size && Math.abs(table.weights-bf.weights)<1e-6);
  assert(table.table && bf.table && table.table<bf.table);
  const draft=plan('gpu','rtx3060','qwen4','olq4m','ollama',32,4096,true);
  assert(draft.assisted && draft.plain && !draft.draft,'Slower drafting');
  const prose=plan('gpu','rtx4090','oss20','mx','llama',64,4096,true);
  assert(!prose.draft && prose.assisted.tps===213.268 && prose.assisted.code.tps===328.901);
  const tuned=plan('gpu','rtx5090','flash','q4xl','llama',192);
  assert(tuned.tuned && tuned.tps===62.82 && Math.abs(tuned.plain.other.tps-32.435)<1e-8);
  assert.equal(allocation('gpu','rtx5090','glm','q3k','llama',32).place,'ssd');
  assert.equal(allocation('box','spark','glm','q3k','llama',128).place,'ssd');
  const withHelper=plan('gpu','rtx4090','ink','uq4km','llama',64,4096,true);
  const noHelper=plan('gpu','rtx4090','ink','uq4km','llama',64);
  assert(withHelper.draft && withHelper.companion[0]==='DSpark' && withHelper.need>noHelper.need);
  assert.equal(Math.round((withHelper.size-noHelper.size)*1e9),withHelper.companion[4]);
  const test=makeEstimator([])(ram);
  assert.equal(test.tps,test.baseline,'An empty training set must reduce to the physical prior');
  assert.equal(summarizeReports([{src:'a',tps:5},{src:'a',tps:5},{src:'b',tps:15}]).tps,10);
  assert.equal(summarizeReports([{src:'a',tps:1,range:[1,4],onlyRange:true},{src:'b',tps:15}]).tps,15);
  assert.equal(evaluateModel('ssd','gen4','gem31',16).best.place,'fit','Slow disk build beat a resident option');
  const archive=plan('gpu','pro6000','flash','oldiq4xs','llama',96,131072);
  assert(archive.manual && Math.abs(archive.tps-34.09092)<.0001);
  assert.equal(plan('gpu','pro6000','flash','oldiq4xs','llama',64,131072).kind,'estimate');
  assert(!plan('gpu','pro6000','flash','iq4xs','llama',96,131072).plain?.rows.some(r=>r.hostTable));
  const disk=plan('gpu','rtx3060','flash','oldiq3xxs','llama',32);
  assert(disk.tps===12.22 && disk.place==='ssd');
  assert(disk.manual && disk.report.denseMask && disk.report.rows.every(r=>r.ram===32));
  assert.equal(plan('cpu','ddr4','qwen4','uq4km','llama',128).tps,8.77);
  assert.equal(plan('cpu','ddr5','qwen4','olq4m','llama',32).kind,'estimate');
  assert.equal(plan('gpu','rtx5090','oss20','mx','llama',64,196608).why,'context');
  assert(!atDepth({ctx:12062},16384) && atDepth({ctx:12062},12288));
  assert(!atDepth({ctx:undefined},8192) && atDepth({ctx:8192},8192));
  assert(!atDepth({ctx:11977},8192) && atDepth({ctx:199680},196608));
  assert(atDepth({ctx:223096},229376) && !atDepth({ctx:223096},196608));
  assert(atDepth({ctx:159414},163840) && !atDepth({ctx:159414},131072));
  const matched=EVIDENCE.filter(r=>r.atomicSweep);
  assert(matched.length===4*6 && matched.every(r=>r.h==='spark' && r.f==='dec4xl' && usableTiming(r)));
  assert(matched.filter(r=>r.draft && r.ctx===65536).every(r=>r.totalTime.toFixed(2)===(r.e==='atomic'?'26.13':'33.63')));
  const sweep=EVIDENCE.filter(r=>r.codingSweep);
  assert(sweep.length===13*6 && sweep.every(r=>r.h==='spark' && usableTiming(r)));
  for (const xs of grouped(sweep,r=>[tupleKey(r),r.method].join('/')).values())
    assert.deepEqual([...new Set(xs.map(r=>r.ctx))].sort((a,b)=>a-b),[512,2048,8192,16384,32768,65536]);
  const sparkST=plan('box','spark','qwen4','st400','basalt',128,4096,true,true);
  assert(sparkST.report.method==='DFlash2' && sparkST.tps===120.5047 && sparkST.report.codeOnly);
  assert(sparkST.report.otherMethods.some(r=>r.method==='MTP' && r.tps===110.9226));
  assert(!formatsOf('llama','qwen4','rtx5090').includes('dq4krouted'));
  const long5070=plan('gpu','rtx5070-12gb','qwen4','q4m','llama',32,163840);
  assert(long5070.report && allReportRows(long5070.report).some(r=>r.ctx===159414 && r.tps===53));
  for (const r of EVIDENCE.filter(r=>r.ctx>8192))
    assert(namedDepths.filter(d=>atDepth(r,d)).length<=1,'Ambiguous preset '+r.src);
  assert.equal(routedSize('q36',PACK.q36.q4xl)*ROUTING.q36,1921024*40*8);
  const rates=['sata','gen3','gen4','gen5'].map(h=>plan('ssd',h,'q36','q4xl','infer',16).tps);
  assert(rates.every((v,i)=>v>0 && (!i || v>rates[i-1])));
}


// Use only the fields available when the visitor has no matching report.
// In particular, hide both the measured speed and any test-specific tuning.
// The GB10 stress test overrides the free memory and context of its allocation.
function blindTarget(x) {
  const {t,h,m,f,e,ram,depth,weights,need,fast,available,place,kv,kvMode,kvStride,kvResident,kvHost,conditional,staged,projector,embeddedDraft,hostEmbedding,draftBytes}=x;
  return {t,h,m,f,e,ram,depth,weights,need,fast,available,place,kv,kvMode,kvStride,kvResident,kvHost,conditional,staged,projector,embeddedDraft,hostEmbedding,draftBytes};
}
function exactDepthTest(without8k) {
  // Check that every otherwise eligible source row is reachable through the
  // actual controls, including alternatives to the preferred cache setting.
  const tests=[['Reports CSV row','Device','Reported RAM (GB)','Model','Engine','Tested version','Build ID',
    'Reported tokens','Nearest preset','Drafting','KV type','Expert cache','Workload','Conditions','Trial',
    'Reported tok/s','Range low','Range high','Placement at reported depth','Predicted tok/s','Estimate low',
    'Estimate high','Absolute % error','Source key','Source URL','Weight URL','Study group',
    'Short only tok/s','Short only absolute % error','Projection from preset','Projection from tok/s','Projection sources','Open setup']];
  const errors=[], shortErrors=[], shortRows=new Set(references.flatMap(x=>x.rows));
  let unmatched=0, extra=0;
  for (const [i,r] of EVIDENCE.entries()) {
    if (r.reason || r.peak || r.work==='structured') continue;
    const t=keyOf(r.h), sizes=ramOptions(t,r.h);
    const depth=Object.keys(DEPTHS).map(Number).filter(d=>atDepth(r,d))
      .sort((a,b)=>Math.abs(a-r.ctx)-Math.abs(b-r.ctx))[0];
    assert(depth,'Missing context preset for '+r.src+' at '+r.ctx);
    // Use the reported RAM when available. A fully resident GPU test can
    // also match a different host; prefer the closest available profile.
    const preferred=r.ram || TYPES[t].ram || sizes[0];
    const plans=sizes.map(ram=>plan(t,r.h,r.m,r.f,r.e,ram,depth,!!r.draft))
      .sort((a,b)=>Math.abs(a.ram-preferred)-Math.abs(b.ram-preferred));
    const p=plans.find(x=>allReportRows(r.draft?x.assisted:x.plain).includes(r));
    if (!p) {
      // The community preset records visible GiB, not installed RAM.
      // A split can therefore supply the simple view but not the RAM filter.
      if (r.community) {
        assert(r.hostGiB && !r.ram && plans.every(x=>x.place!=='fit'),r.src);
        const simple=plan(t,r.h,r.m,r.f,r.e,preferred,4096,true,true);
        assert(allReportRows(r.draft?simple.assisted:simple.plain).includes(r),r.src);
        continue;
      }
      // Some tests forced experts onto the CPU when the weights fit on the
      // GPU. They appear in the source list but cannot be marked resident.
      assert(r.offload && plans.every(x=>x.place==='fit'),JSON.stringify(r));
      unmatched++;
      continue;
    }
    if (r.ctx==null || r.ctx<=8192) continue;
    assert(!shortRows.has(r));
    if (EXTRA_DEPTHS[depth]) extra++;
    const sample=allocationAtTokens(t,r.h,r.m,r.f,r.e,r.ram||p.ram,r.ctx,r.draft?p.draftBytes:0);
    assert(sample.place!=='no' && !(sample.place==='fit' && r.offload),JSON.stringify(r));
    // Use the default cache and runtime, with no measured layout or tuning.
    // Hide the entire target band, even if the raw depth differs slightly
    // from the preset. Never invent a draft rate or range midpoint.
    const target=blindTarget(sample);
    const estimate=depth===8192 ? without8k : estimateSpeed;
    const baseline=r.draft || r.onlyRange ? null : estimate(target);
    const anchor=baseline && nearerRun(target,depth);
    const y=anchor ? estimate(target,anchor) : baseline;
    const shortErr=baseline ? 100*Math.abs(baseline.tps/r.tps-1) : null;
    const err=y ? 100*Math.abs(y.tps/r.tps-1) : null;
    if (y) {
      assert(Number.isFinite(err) && y.lo>0 && y.lo<=y.tps && y.tps<=y.hi);
      if (y.anchor) assert(y.anchor.rows.every(s=>s!==r && !atDepth(s,depth) && (s.ctx==null || s.ctx<r.ctx)));
      errors.push(err);
      shortErrors.push(shortErr);
    }
    tests.push([i+2,name(r.h),r.ram,MODELS[r.m].n,ENG[r.e].n,r.ver,r.m+'/'+r.f,r.ctx,DEPTHS[depth],
      r.draft?'Assisted':'Base or unspecified',r.kvType,!!r.cache,r.work,r.test,r.id,r.onlyRange?'':r.tps,
      r.range?.[0],r.range?.[1],sample.place,rounded(y?.tps),rounded(y?.lo),rounded(y?.hi),rounded(err),
      r.src,SRC[r.src][1],fileURL(PACK[r.m][r.f]),studyOf(r),rounded(baseline?.tps),rounded(shortErr),
      y?.anchor && DEPTHS[y.anchor.depth],rounded(y?.anchor?.tps),anchorSources(y?.anchor),
      setupLink(p,{tab:'src',allowDraft:!!r.draft})]);
  }
  artifact('audit/context.csv',csv(tests));
  console.log('Reported depths above 8K',tests.length-1,'extra presets',extra,'point comparisons',errors.length,
    'median',median(errors).toFixed(1),'p90',quantile(errors,.9).toFixed(1),'unmatched forced splits',unmatched,
    'short only',median(shortErrors).toFixed(1),quantile(shortErrors,.9).toFixed(1));
}
function memoryTest() {
  const tests=[['Hardware','Model','Build ID','Runtime','Release','Reported depth','Budget','KV type',
    'Expected KV MiB','Reported KV MiB','Budget MiB','Reported peak VRAM MiB','Absolute % error','Trial','Source']];
  const errors=[];
  for (const r of EVIDENCE.filter(r=>r.peakMiB && r.kvMiB && !r.reason && !r.offload && !r.draft)) {
    // Never take measured cache allocation or peak VRAM as an input here.
    // Q4_0 stores 18 bytes per 32 values, Q8_0 stores 34, FP16 stores 64.
    const depth=Math.max(r.ctx,4096);
    const p=allocation(keyOf(r.h),r.h,r.m,r.f,r.e,r.ram||64,depth);
    const kvMiB=kvCache(r.m,depth)*1024*({Q4_0:18/64,Q8_0:34/64,F16:1}[r.kvType]||1);
    const need=(p.weights+p.reserve)*1024+kvMiB;
    const error=Math.abs(need/r.peakMiB-1)*100;
    assert(Number.isFinite(error) && need<=p.fast*1024 && r.peakMiB<=HW[r.h].mem*1024);
    errors.push(error);
    tests.push([name(r.h),MODELS[r.m].n,r.m+'/'+r.f,ENG[r.e].n,r.ver,r.ctx,depth,r.kvType||'Assume FP16',
      rounded(kvMiB),r.kvMiB,rounded(need),r.peakMiB,rounded(error),r.id,SRC[r.src][1]]);
  }
  artifact('audit/memory.csv',csv(tests));
  const summary=[errors.length,+median(errors).toFixed(1),+quantile(errors,.9).toFixed(1)];
  console.log('Peak VRAM',...summary);
  return summary;
}
function validate(without8k) {
  const log = [['Split','Hardware','Host GB','Model','Engine','Format','Budget','Placement','Reports','Studies',
    'Observed tok/s','Physical prior','Prediction','Estimate low','Estimate high','Absolute % error','Source keys',
    'Build ID','Tuned expert cache','Code only','Weight URL','KV type','Legacy dense mask','Memory cap GiB',
    'Projection from preset','Projection from tok/s','Projection sources']];
  const metrics=[];
  const rowsOf = (examples, getFit, cache=false) => examples.map(x=>{
    const y=getFit(x)({...blindTarget(x),tuned:cache});
    return {x,y,err:Math.abs(y.tps/x.tps-1)*100};
  });
  function collect(label,rows,store=true) {
    if (!rows.length) return;
    const errors=rows.map(r=>r.err);
    const pct=x=>+x.toFixed(1);
    const summary=[label,rows.length,pct(median(errors)),pct(quantile(errors,.9))];
    const raw=median(rows.map(r=>Math.abs(r.y.baseline/r.x.tps-1)*100));
    const coverage=100*rows.filter(r=>r.y.lo<=r.x.tps && r.x.tps<=r.y.hi).length/rows.length;
    console.log(...summary,'raw',pct(raw),'inside',pct(coverage)+'%');
    metrics.push(summary);
    if (store) for (const {x,y,err} of rows) {
      log.push([label,name(x.h),x.rows[0].constrained || (x.place==='fit' && x.t==='gpu' && !x.rows.some(r=>r.hostTable))?'':x.ram,MODELS[x.m].n,ENG[x.e].n,F[x.f].n,
        x.depth,x.place,x.rows.length,x.n,...[x.tps,y.baseline,y.tps,y.lo,y.hi,err].map(rounded),
        [...new Set(x.rows.map(r=>r.src))].join(' '),x.m+'/'+x.f,x.tuned,x.codeOnly,fileURL(PACK[x.m][x.f]),x.kvType,!!x.denseMask,x.cap,
        y.anchor && DEPTHS[y.anchor.depth],rounded(y.anchor?.tps),anchorSources(y.anchor)]);
    }
  }
  // Hold out *every* row for each key, even if a different uploader measured it.
  for (const [name,key] of Object.entries({
    'Build combination':r=>r.key,
    'Entire device':r=>r.h,
    'Entire model':r=>r.m,
    'Entire engine':r=>r.e,
    'All contributing studies':r=>[...new Set(r.rows.map(studyOf))].sort().join(' ')
  })) {
    const seeds=new Map();
    const result=rowsOf(references,r=>{
      const k=key(r);
      if (!seeds.has(k)) {
        const papers=new Set(r.rows.map(studyOf));
        const train=references.filter(x=>name==='All contributing studies'?
          !x.rows.some(s=>papers.has(studyOf(s))):key(x)!==k);
        assert(!train.some(x=>x===r));
        seeds.set(k,makeEstimator(train));
      }
      return seeds.get(k);
    });
    collect(name,result);
    if (name==='Build combination') {
      for (const [place,label] of [['fit','Resident'],['ram','GPU with RAM'],['ssd','Disk streaming']]) {
        collect(label,result.filter(row=>row.x.place===place),false);
      }
      collect('Tuned runs with settings hidden',result.filter(row=>row.x.tuned),false);
      const cached=references.filter(x=>x.tuned);
      assert(cached.every(x=>x.t==='gpu' && x.place==='ram' && x.e==='llama' && MODELS[x.m].moe));
      collect('Expert cache trial',rowsOf(cached,x=>seeds.get(x.key),true));
    }
  }
  // A later collection wave. Avoid both combination and contributor overlap.
  // These sources informed debugging and are not an untouched final test.
  const earlier = EVIDENCE.filter(r=>!r.check && !r.field && !r.wave3 && !r.followup);
  const seen = new Set(referenceSet(earlier).map(x=>x.key));
  const check = referenceSet(EVIDENCE.filter(r=>r.check)).filter(x=>!seen.has(x.key));
  const studies = new Set(check.flatMap(x=>x.rows.map(studyOf)));
  const initial = referenceSet(earlier.filter(r=>!studies.has(studyOf(r))));
  const before = makeEstimator(initial);
  collect('Later collection',rowsOf(check,()=>before));
  const previous = referenceSet(EVIDENCE.filter(r=>!r.wave3 && !r.followup));
  const previousKeys = new Set(previous.map(r=>r.key));
  const fresh = referenceSet(EVIDENCE.filter(r=>r.wave3)).filter(x=>!previousKeys.has(x.key));
  const latestStudies = new Set(fresh.flatMap(x=>x.rows.map(studyOf)));
  const previousFit = makeEstimator(previous.filter(x=>!x.rows.some(r=>latestStudies.has(studyOf(r)))));
  collect('Field follow-up',rowsOf(fresh,()=>previousFit));
  const newTests=referenceSet(EVIDENCE.filter(r=>r.followup));
  const newKeys=new Set(newTests.map(x=>x.key));
  const newAuthors=new Set(newTests.flatMap(x=>x.rows.map(studyOf)));
  const lastFit=makeEstimator(referenceSet(EVIDENCE.filter(r=>!newKeys.has(tupleKey(r))&&!newAuthors.has(studyOf(r)))));
  collect('CPU and archived builds',rowsOf(newTests,()=>lastFit));
  const laptopTests=[];
  for (const batch of grouped(EVIDENCE.filter(r=>r.laptop),tupleKey).values()) {
    const r=batch[0], p=allocation('cpu',r.h,r.m,r.f,r.e,r.ram);
    assert(p.place==='fit' && batch.every(a=>a.reason && !matchesReport(p,a)));
    laptopTests.push({...p,...summarizeReports(batch)});
  }
  collect('Desktop to laptop',rowsOf(laptopTests,r=>makeEstimator(references.filter(x=>x.key!==tupleKey(r)))));
  // PR 36149 artificially constrained free memory on the same GB10. Reserve
  // exactly that available memory. Do not train on this tuple or these tests.
  const stress=EVIDENCE.filter(r=>r.limitGiB);
  const limitedFit=makeEstimator(references.filter(x=>tupleKey(x)!==tupleKey(stress[0])));
  const restricted=[];
  for (const [free,rows] of grouped(stress,r=>r.limitGiB)) {
    const r=rows[0], p=allocation('box',r.h,r.m,r.f,r.e,r.ram,16384);
    const kv=kvCache(r.m,r.ctx), need=p.need+kv-p.kv;
    assert(p.place==='fit' && rows.every(x=>x.reason && !matchesReport(p,x)));
    restricted.push({...p,...summarizeReports(rows),fast:free,available:free,cap:free,depth:r.ctx,
      need,kv,place:need>free?'ssd':'fit'});
  }
  collect('GB10 free GiB stress test',rowsOf(restricted,()=>limitedFit));
  // Satyajit's process limit was not the installed RAM. The same workstation
  // processed two requests with prefetch, two without, then two in memory.
  // There is no model for prefetch depth, so both capped cases use one rate.
  const constrained=[];
  const stressFit=makeEstimator(references.filter(x=>x.e!=='infer'));
  for (const [mode,rows] of grouped(EVIDENCE.filter(r=>r.constrained),r=>r.constrained)) {
    const r=rows[0], cap=mode==='D' ? undefined : 8;
    const p=allocation('ssd',r.h,r.m,r.f,r.e,cap?16:64);
    const kv=kvCache(r.m,r.ctx), need=p.need+kv-p.kv;
    assert(rows.every(x=>x.reason && !matchesReport(p,x)));
    assert(cap ? p.floor<=cap && p.place==='ssd' : p.place==='fit');
    constrained.push({...p,...summarizeReports(rows),fast:cap||p.fast,available:cap||p.available,cap,depth:r.ctx,need,kv});
  }
  collect('InferSSD workstation',rowsOf(constrained,()=>stressFit));
  const streams=references.filter(x=>x.rows.some(r=>r.streamcheck));
  const streamFit=makeEstimator(references.filter(x=>x.e!=='ds4'));
  collect('DwarfStar SSD update',rowsOf(streams,()=>streamFit));
  // Measure context extrapolation separately. A model may see short timings
  // of the same setup here, but no timing from any of the target depths.
  const otherKV=[], nearby=[];
  for (const depth of Object.keys(DEPTHS).map(Number).slice(1)) {
    const tests=[];
    // Short includes tests at 8192, so explicitly refit without the 8K
    // window when testing that depth. Keep unknown depths in Short only.
    const extrapolate=depth===8192 ? without8k : estimateSpeed;
    for (const rows of byTuple.values()) {
      const r=rows[0], t=keyOf(r.h);
      if (!r.e || !r.f) continue;
      for (const ram of ramOptions(t,r.h)) {
        const p=allocation(t,r.h,r.m,r.f,r.e,ram,depth);
        const report=separateSettings(rows.filter(a=>!a.onlyRange && !a.draft && matchesReport(p,a)));
        if (!report) continue;
        const target={...p,...report};
        tests.push(target);
        const anchor=nearerRun(blindTarget(target));
        if (anchor) {
          assert(anchor.depth<depth && anchor.place===p.place && anchor.rows.every(s=>
            !s.work && !s.draft && !s.cache && !atDepth(s,depth) && s.ctx<depth &&
            !target.rows.includes(s) && tupleKey(s)===tupleKey(p)));
          nearby.push(target);
        }
        for (const alternative of report.otherKV||[]) otherKV.push({...p,...alternative});
        if (report && p.place==='fit' && t==='gpu') break;
      }
    }
    collect(DEPTHS[depth]+' from short runs',rowsOf(tests,()=>extrapolate));
  }
  collect('Alternate KV at long context',rowsOf(otherKV,r=>r.depth===8192 ? without8k : estimateSpeed));
  collect('Same targets from short runs',rowsOf(nearby,()=>estimateSpeed));
  collect('Closest shorter preset',rowsOf(nearby,()=>projectSpeed));
  artifact('audit/validation.csv',csv(log));
  return {metrics,memory:memoryTest()};
}

// Evaluate the choice separately from the rate prediction. In each test the
// estimator has never seen the given device and model in combination. Only
// compare tested, unassisted builds with the same placement and workload class.
function choicesTest() {
  const table=[['Device','Model','Host GB','Placement','Code only','Files','Goal',
    'Predicted pick','Predicted tok/s','Actual tok/s','Build selected with actual speeds',
    'Best actual tok/s for goal','Same choice','Utility loss %','Fastest observed tok/s']];
  const summarize={};
  const byPair=grouped(references,x=>x.h+'/'+x.m);
  for (const [pair,group] of byPair) {
    if (group.length<2) continue;
    const fit=makeEstimator(references.filter(x=>x.h+'/'+x.m!==pair));
    const comparable=grouped(group.filter(x=>!x.conditional),x=>[
      x.place,x.t==='gpu' && x.place==='fit'?'':x.ram,x.codeOnly
    ].join('/'));
    for (const items of comparable.values()) {
      if (items.length<2) continue;
      const actual=items.map(x=>({...x,kind:'report',report:x,quality:fidelity(x.m,x.f)}));
      const predicted=actual.map(x=>({...x,...fit(blindTarget(x)),kind:'estimate',report:null}));
      for (const goal of Object.keys(GOALS)) {
        const rank=(a,b)=>comparePlans(a,b,goal);
        const pick=[...predicted].sort(rank)[0], oracle=[...actual].sort(rank)[0];
        const test=actual.find(x=>x.key===pick.key);
        const loss=Math.max(0,100*(1-Math.exp(rankPlan(test,goal)-rankPlan(oracle,goal))));
        assert(Number.isFinite(loss) && loss<=100);
        const format=x=>ENG[x.e].n+' / '+F[x.f].n;
        table.push([name(pick.h),MODELS[pick.m].n,pick.t==='gpu' && pick.place==='fit'?'':pick.ram,
          pick.place,pick.codeOnly,actual.length,goal,format(pick),rounded(pick.tps),rounded(test.tps),format(oracle),
          rounded(oracle.tps),pick.key===oracle.key,rounded(loss),rounded(Math.max(...actual.map(x=>x.tps)))]);
        (summarize[goal] ||= []).push({loss,same:pick.key===oracle.key});
      }
    }
  }
  for (const [goal,tests] of Object.entries(summarize)) {
    const losses=tests.map(x=>x.loss);
    console.log(goal,tests.length,'pools, same pick',tests.filter(x=>x.same).length,
      'within 5% utility',losses.filter(v=>v<=5).length,
      'median loss',median(losses).toFixed(2),'p90',quantile(losses,.9).toFixed(2));
  }
  artifact('audit/recommendations.csv',csv(table));
}

function main(){
  const devices=registry();
  regression();
  // Short and the 8K band overlap. Refit once without the entire band,
  // including the candidate's own near-8K observations, for both tests.
  const without8k=makeEstimator(referenceSet(EVIDENCE.filter(r=>!atDepth(r,8192))));
  exactDepthTest(without8k);
  const {metrics,memory}=validate(without8k);
  choicesTest();
  const checks=simpleMatrix(devices);
  artifact('audit/validation.js','// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.\nconst VALIDATION = '+
    JSON.stringify(metrics,null,2)+';\nconst MEMORY_CHECK = '+JSON.stringify(memory)+';\nconst SIMPLE_VALIDATION = '+
    JSON.stringify(checks.metrics,null,2)+';\nconst CONTRIBUTOR_CHECK = '+JSON.stringify(checks.community)+
    ';\nconst PROJECTION_CHECK = '+JSON.stringify(checks.projection)+';\nconst TRANSFER_CHECK = '+JSON.stringify(checks.transfer)+';\n');
  if(full) matrix(devices);
}
const programs = [registry,regression,blindTarget,exactDepthTest,memoryTest,validate,choicesTest,slider,matrix,main].map(fn=>fn.toString()).join('\n');
const bindings = {assert,console,artifact,csv,rounded,full,exportDir,fs,path,csvLine};
const simple=fs.readFileSync(path.join(__dirname,'simple.cjs'),'utf8');
vm.compileFunction(source+'\n'+programs+'\n'+simple+'\nmain();',Object.keys(bindings))(...Object.values(bindings));

function slider(all,goal) {
  // Check the chart independently against the flat list of builds. For a tie,
  // prefer the higher class. Missing and manual entries cannot win.
  const nearest=(widths,bits)=>[...widths].sort((a,b)=>Math.abs(a-bits)-Math.abs(b-bits)||b-a)[0];
  const list=Object.values(all.choices).flatMap(c=>c.list);
  const classes=grouped(list,p=>Q[F[p.f].c]);
  const engines=Object.entries(all.choices).map(([e,c])=>[e,new Set(c.list.map(p=>Q[F[p.f].c]))]);
  const winners=new Map([...classes].map(([w,group])=>[w,group.filter(p=>p.place!=='no'&&!p.manual)
    .sort((a,b)=>comparePlans(a,b,goal))[0]||null]));
  for (let bits=1;bits<=16;bits++) {
    const choice=atPrecision(all,bits,goal);
    if (!list.length) { assert.equal(choice,all); continue; }
    const width=nearest(classes.keys(),bits);
    assert.equal(choice.target,width);
    assert.equal(choice.best,winners.get(width));
    assert.equal(nominalBits(choice.fallback),width);
    for (const [e,widths] of engines) {
      const c=choice.choices[e];
      assert.equal(c.list,all.choices[e].list);
      if (!widths.size) assert.equal(c.selected.why,'engine');
      else assert.equal(nominalBits(c.selected),nearest(widths,bits));
    }
  }
}

function matrix(devices) {
  const depthKeys=Object.keys(DEPTHS).map(Number);
  const goals=Object.keys(GOALS);
  const engines=Object.keys(ENG);
  const totals=Object.fromEntries(depthKeys.map(d=>[d,{fit:0,ram:0,ssd:0,no:0,unlisted:0,
    estimate:0,report:0,summary:0,range:0,draft:0,picks:0,manual:0}]));
  const positions={fit:1,ram:2,ssd:3,no:4};
  const header=['Device','RAM (GB)','Model','Context','Engine','Revision','Format','File','Support',
    'Download bytes','Working GiB','Cache GiB','Reserve GiB','Lazy GiB','Placement','Reason',
    'Base rate type','Base tok/s','Low','High','Assisted tok/s','Assisted low','Assisted high',
    'Preferred when drafting allowed','Balanced','Speed','Quality','Balanced with draft','Speed with draft','Quality with draft',
    'Main file','Table or draft','Speed sources','Quality KL','Quality study','Build ID',
    'Tuned expert cache','Code only','With draft download bytes','With draft working GiB',
    'Other measured cache setting tok/s','Code tok/s','Assisted code tok/s',
    'Base KV type','Other measured base KV speeds','Assisted KV type','Other measured assisted KV speeds',
    'Optional expert cache estimate','Cache estimate low','Cache estimate high',
    'Agreement %','Log perplexity','Quality targets','KV budget type','Host KV GiB','Measured KV MiB',
    'Reported failure','Failure source','Projection from preset','Projection from tok/s','Projection sources'];
  const rejected=['Device','RAM (GB)','Model','Engine','Reason for no reviewed file'];
  const blocked=['Device','Model','Engine','Build ID','Build','Reason across all RAM and context settings'];
  // Separate the five main context presets from the longer list. Both
  // exports can exceed spreadsheet limits. check-comparisons.py streams them.
  const files=exportDir && ['combinations.csv','unavailable.csv','unsupported.csv','extra-context.csv'].map((file,i)=>{
    const fd=fs.openSync(path.join(exportDir,file),'w');
    fs.writeSync(fd,csvLine([header,rejected,blocked,header][i]));
    return fd;
  });
  let configs=0;
  for (const {t,h} of devices) for (const ram of ramOptions(t,h)) {
    configs++;
    for (const depth of depthKeys) {
      let previous=[Infinity,Infinity];
      for (let bits=1;bits<=16;bits++) {
        const bounds=limits(t,h,ram,bits,depth);
        assert(bounds[0]>=0 && bounds[1]>=bounds[0] && bounds.every((n,i)=>n<=previous[i]));
        previous=bounds;
      }
    }
    let output='', moreOutput='', exclusions='', wrongFormat='';
    for (const m of PICK) {
      const builds=Object.keys(PACK[m]);
      const byEngine=new Map();
      for (const e of engines) {
        const listed = new Set(formatsOf(e,m,h));
        byEngine.set(e,listed);
        if (!listed.size && exportDir) exclusions+=csvLine([name(h),ram,MODELS[m].n,ENG[e].n,unavailable(e,m,h)]);
        for (const f of builds) {
          const pack=PACK[m][f];
          const valid = pack.engines.includes(e) && !platformReason(t,h,e) && !familyReason(e,m,h) && !packReason(e,h,pack);
          assert.equal(listed.has(f),valid,'platform mismatch '+[h,m,e,f]);
          if (valid) continue;
          if (files && ram===ramOptions(t,h)[0]) wrongFormat+=csvLine([name(h),MODELS[m].n,
            ENG[e].n,m+'/'+f,F[f].n,unavailable(e,m,h,f)]);
          for (const depth of depthKeys) {
            totals[depth].unlisted++;
            const p=plan(t,h,m,f,e,ram,depth);
            assert(p.place==='no' && p.why==='engine' && p.reason && p.tps===null);
          }
        }
      }
      const last=new Map();
      for (const depth of depthKeys) {
        const count=totals[depth];
        const modes=[false,true].map(allowed=>goals.map(goal=>evaluateModel(t,h,m,ram,depth,goal,allowed)));
        const plans=modes[0][0];
        const allowed=modes[1][0];
        assert.equal(Object.keys(plans.choices).length,enginesOf(t,h).length);
        const seen=new Set();
        for (const [e,choice] of Object.entries(plans.choices)) {
          assert.equal(choice.list.length,byEngine.get(e).size);
          if (!choice.list.length) assert(choice.selected.why==='engine' && choice.selected.reason);
          for (let idx=0;idx<choice.list.length;idx++) {
            const p=choice.list[idx], a=allowed.choices[e].list[idx], pack=PACK[m][p.f];
            const key=tupleKey(p);
            assert(!seen.has(key) && key===tupleKey(a) && byEngine.get(e).has(p.f),key);
            seen.add(key);
            count[p.place]++;
            assert(p.need>0 && p.size>0 && p.table>=0 && p.kv>0 && p.ram===ram && p.depth===depth,key);
            assert(Math.abs(p.need-p.weights-p.kv-p.reserve)<1e-6,key);
            // A measured Q4/Q8 cache can be smaller than FP16 at a shorter
            // context. Check monotonicity on like-for-like budget assumptions.
            const nominal=p.layout ? allocation(t,h,m,p.f,e,ram,depth) : p;
            if (last.has(key)) {
              assert(positions[nominal.place]>=positions[last.get(key).place] && nominal.need>=last.get(key).need,key);
            }
            last.set(key,nominal);
            if (p.layout) assert(p.report?.kvType===p.kvMode && p.report.rows.every(r=>hasCacheSize(r) && r.ctx===depth),key);
            // v1.3.338 defines GLM54_CONTEXT independently of the checkpoint.
            const maxDepth=e==='abyss' && m==='glm54' ? 32768 : contextLimit(m);
            if (p.place==='no') {
              assert(p.reason && p.tps===null && a.tps===null,key);
              assert.equal(p.why==='context',depth>maxDepth,key);
            } else {
              assert(depth<=maxDepth,key);
              assert(p.place!=='fit' || p.need<=p.fast,key);
              assert(p.place!=='ram' || t==='gpu' && p.need>p.fast && p.need<=p.available,key);
              assert(p.place!=='ssd' || canStream(t,m,e) && p.need>p.available && p.floor<=p.available,key);
              assert(!p.conditional || p.manual,key);
              count[p.kind]++;
              if (p.manual) count.manual++;
              if (a.draft) count.draft++;
              for (const item of [p,a]) {
                assert(Number.isFinite(item.tps) && item.tps>0 && item.lo>0 && item.hi>=item.tps && item.tps>=item.lo,key);
                assert(item.quality.q>0 && item.quality.q<=1,key);
                if (item.report) {
                  assert(item.kind!=='estimate' && item.report.rows.length,key);
                  for (const r of item.report.rows) {
                    assert(!r.reason && !!r.draft===item.draft && tupleKey(r)===key && atDepth(r,depth),key);
                    assert.equal(r.kvType,item.report.kvType,key);
                    if (item.place!=='fit') assert.equal(item.ram,r.ram);
                  }
                } else {
                  assert(item.kind==='estimate' && item.prediction,key);
                  const anchor=item.prediction.anchor;
                  if (anchor) assert(anchor.depth<depth && anchor.place===item.place &&
                    anchor.rows.every(r=>tupleKey(r)===key && !r.draft && !r.onlyRange && !atDepth(r,depth)),key);
                }
              }
            }
            const trial=cacheScenario(p);
            if (trial) {
              assert(!p.manual && p.kind==='estimate' && p.place==='ram' && e==='llama' && MODELS[m].moe,key);
              assert(trial.lo>0 && trial.tps>=trial.lo && trial.hi>=trial.tps && Number.isFinite(trial.tps),key);
            }
            if (files) {
              const origin=p.prediction?.anchor;
              const sources=[...new Set([...allReportRows(p.plain),...allReportRows(p.assisted)].map(x=>SRC[x.src][1]))].join(' ');
              const companion = a.companion ? companionURL(a.companion) :
                e==='pulsar' ? 'https://huggingface.co/'+PULSAR_DRAFT[m][0]+'/tree/'+PULSAR_DRAFT[m][1] :
                pack.extra ? fileURL(pack,true) : pack.aux ? fileURL(pack.aux) : '';
              const row=[name(h),ram,MODELS[m].n,depth,ENG[e].n,ENG[e].ref,F[p.f].n,pack.file||pack.repo,supportLevel(e,m,p.f),
                Math.round(p.size*1e9),...[p.need,p.kv,p.reserve,p.table].map(rounded),p.place,p.reason,
                p.draft?'assisted only':p.kind,p.draft||p.kind==='range'?'':rounded(p.tps),
                ...[p.draft?null:p.lo,p.draft?null:p.hi,p.assisted?.rangeOnly?null:p.assisted?.tps,p.assisted?.lo,p.assisted?.hi].map(rounded),
                a.draft?'draft':a.kind,...modes.flat().map(s=>s.best && tupleKey(s.best)===key?'yes':''),
                fileURL(pack),companion,sources,pack.kl,qualityStudy(pack)?.[2],m+'/'+p.f,
                p.tuned,p.report?.codeOnly,a.draft?Math.round(a.size*1e9):'',a.draft?rounded(a.need):'',
                ...[p.plain?.other,p.plain?.code,p.assisted?.code].map(x=>x&&!x.rangeOnly?rounded(x.tps):''),
                p.plain?.kvType,otherKVSpeeds(p.plain),p.assisted?.kvType,otherKVSpeeds(p.assisted),
                ...[trial?.tps,trial?.lo,trial?.hi].map(rounded),pack.agree,pack.logPpl,pack.targets,
                p.kvMode || 'FP16 budget',rounded(p.kvHost),p.layout?.kvMiB,p.caution?.note,p.caution && SRC[p.caution.src][1],
                origin && DEPTHS[origin.depth],rounded(origin?.tps),anchorSources(origin)];
              assert.equal(row.length,header.length);
              if (MAIN_DEPTHS[depth]) output+=csvLine(row);
              else moreOutput+=csvLine(row);
            }
          }
        }
        for (let i=0;i<modes.length;i++) for (let j=0;j<goals.length;j++) {
          slider(modes[i][j],goals[j]);
          const {choices,best,fallback}=modes[i][j];
          assert(fallback);
          const eligible=Object.values(choices).flatMap(c=>c.list).filter(x=>x.place!=='no' && !x.manual);
          assert.equal(!!best,eligible.length>0);
          if (best) {
            assert(!best.conditional && !best.manual && (i || !best.draft));
            assert.equal(choices[best.e].selected,best);
            const value=rankPlan(best,goals[j]);
            assert(Number.isFinite(value) && eligible.every(x=>value>=rankPlan(x,goals[j])));
            count.picks++;
          }
        }
      }
    }
    if (files) {
      fs.writeSync(files[0],output);
      fs.writeSync(files[1],exclusions);
      fs.writeSync(files[2],wrongFormat);
      fs.writeSync(files[3],moreOutput);
    }
  }
  if (files) for (const fd of files) fs.closeSync(fd);
  const builds=PICK.flatMap(m=>Object.keys(PACK[m])).length;
  const perDepth=configs*builds*engines.length;
  for (const c of Object.values(totals)) {
    assert.equal(c.fit+c.ram+c.ssd+c.no+c.unlisted,perDepth);
    assert.equal(c.fit+c.ram+c.ssd,c.report+c.summary+c.range+c.estimate);
  }
  console.log(configs,'device / memory settings,',perDepth*depthKeys.length,'combinations checked');
  console.table(totals);
  artifact('audit/coverage.json',JSON.stringify({configs,builds,engines:engines.length,perDepth,totals},null,2)+'\n');
}
