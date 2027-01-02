// One active conversation. Disk sizes are decimal GB. Allocations use binary GiB.
// A profile is a working budget, not the largest context advertised by the model.
const GiB = 2 ** 30;
const MAIN_DEPTHS = {4096:'Short', 16384:'16K', 32768:'32K', 65536:'64K', 131072:'128K'};
const EXTRA_DEPTHS = {8192:'8K', 12288:'12K', 20480:'20K', 24576:'24K', 49152:'48K', 98304:'96K', 163840:'160K', 196608:'192K', 229376:'224K', 262144:'256K'};
const DEPTHS = {...MAIN_DEPTHS,...EXTRA_DEPTHS};
const namedDepths=Object.keys(DEPTHS).map(Number).filter(d=>d!==4096);
// The short group deliberately includes up to 8K. Elsewhere, overlapping
// tolerances must not make one run appear measured at two different lengths.
const depthWindow=Object.fromEntries(namedDepths.map((d,i,a)=>[d,[
  (d+(a[i-1]??0))/2, (d+(a[i+1]??Infinity))/2
]]));
// Config limits in tokens. Some model cards label a 262,144 token limit 262K.
const contextLimit = m => ({'128K':131072,'256K':262144,'262K':262144,'1M':1048576})[MODELS[m].ctx];
const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
const sum = xs => xs.reduce((a,b) => a+b,0);
function quantile(xs, q) {
  if (!xs.length) return null;
  const a = [...xs].sort((x,y) => x-y);
  const point = (a.length-1)*q, l = Math.floor(point);
  return a[l]+(a[Math.ceil(point)]-a[l])*(point-l);
}
const median = xs => quantile(xs,.5);
function grouped(xs, key) {
  const groups = new Map();
  for (const x of xs) {
    const k = key(x);
    if (!groups.has(k)) groups.set(k,[]);
    groups.get(k).push(x);
  }
  return groups;
}
const capacity = (h,ram) => DEV[h]?.ram || (HW[h]?.uni ? HW[h].mem : +ram);
const ramOptions = (t,h) => DEV[h]?.ram ? [DEV[h].ram] : TYPES[t].rams || [HW[h].mem];
const referenceRam = (t,h) => capacity(h,TYPES[t].ram);
const hostBudget = r => Math.max(0,r-clamp(.13*r,4,16));

// Estimated KV cache in GiB. For grouped-query attention, each token stores
// both K and V in FP16. Windowed layers only retain their local attention span.
// Latent, recurrent and indexed attention are approximations (see AUDIT.md).
function kvCache(m, depth) {
  const groupedKV = (layers, heads, dim, window=depth) =>
    layers * heads * dim * 4 * Math.min(depth,window);
  const bytes = {
    gem12: groupedKV(8,1,512) + groupedKV(40,8,256,1024),
    gem26: groupedKV(5,2,512) + groupedKV(25,8,256,1024),
    gem31: groupedKV(10,4,512) + groupedKV(50,16,256,1024),
    oss20: groupedKV(12,8,64) + groupedKV(12,8,64,128),
    oss120: groupedKV(18,8,64) + groupedKV(18,8,64,128),
    muse30: groupedKV(13,2,128) + groupedKV(39,2,128,2048),
    ink: groupedKV(8,8,128) + groupedKV(40,8,128,1024),
    qwen27: groupedKV(16,4,256),
    q36: groupedKV(10,2,256),
    qwen4: groupedKV(10,2,256) + 10*64*depth,
    flash: groupedKV(12,2,256) + 12*64*depth,
    nano: groupedKV(8,1,256) + 8*256*depth,
    mflash: groupedKV(12,1,256) + 12*256*depth,
    glm: 11*2*(512+128)*depth,
    glm54: 78*2*(512+64+128)*depth + 28*2*576*Math.min(depth,128),
    ds41: 2*(4*512+8*128)*depth + groupedKV(40,1,512,128),
    kimi: 24*2*(512+64+128)*depth
  };
  return bytes[m]/GiB;
}
const isConditional = (e,p) => Boolean(p.manual===e || p.testedRuntime?.[e] || patchFor(e,p) || (p.legacy && p.listed!==e) || p.convert || (['basalt','ada'].includes(e) && p.m==='q36'));
const splitEngines = ['llama','ik','ollama','mag','infer','ninfer','colibri','strata','atomic','abyss','maya','basalt','ada','exl'];
function canStream(t,m,e) {
  // The desktop SSD profile models CPU file paging. The explicit expert
  // cache requires a GPU backend and unlocked mmap for disk-backed experts.
  if (e==='llama') return t==='ssd' || (!!MODELS[m].moe && ['gpu','mac','box'].includes(t));
  if (!MODELS[m].moe) return false;
  if (e==='ds4') return ['glm','ds41','mflash','nano'].includes(m) || (t==='mac' && m==='qwen4');
  if (e==='maya') return ['ds41','glm','nano'].includes(m);
  if (e==='basalt' || e==='ada') return ['flash','nano','ds41'].includes(m);
  return ['colibri','infer','ninfer','mag','strata','atomic','abyss'].includes(e);
}
// v1.3.338 tools/abyss_setup.py, DENSE27_VRAM and dense_gpu_check. The
// installer rounds file sizes to hundredths of a decimal GB. It can move
// FFN rows to the CPU and, up to 8K only, part of the output head.
function abyssDenseBudget(bytes,depth,vram) {
  const size=Math.round(bytes/1e7)/100, delta=size-17.66;
  const required=(depth<=8192?21:depth<=32768?23.5:depth<=65536?26:depth<=131072?30:40)+delta;
  const ffn=9.5*size/17.66;
  return {required, fits: vram+.5>=required,
    split:vram+.5+ffn>=required || (depth<=8192 && vram>=7.5+Math.max(0,delta-ffn+9.5))};
}
function allocation(t,h,m,f,e,ram,depth=4096,companionBytes=0,layout=null) {
  return allocationAtTokens(t,h,m,f,e,ram,Object.hasOwn(DEPTHS,depth) ? depth : NaN,companionBytes,layout);
}
// The interface uses the listed budgets. The audit can also evaluate a
// published token count without rounding it to a nearby preset.
function allocationAtTokens(t,h,m,f,e,ram,depth,companionBytes=0,layout=null) {
  const no = (why,reason) => ({t,h,m,f,e,ram,depth,place:'no',why,reason,tps:null});
  if (!TYPES[t]?.dev.includes(h)) return no('engine','Unknown device for this hardware class.');
  if (!PACK[m] || !ENG[e] || !formatsOf(e,m,h).includes(f))
    return no('engine',PACK[m] && ENG[e] ? unavailable(e,m,h,f) : 'No matching model and engine.');
  const r = capacity(h,ram), gpu = t==='gpu', host = t==='cpu'||t==='ssd';
  if (!Number.isFinite(r) || r<=0 || !Number.isInteger(depth) || depth<=0)
    return no('budget','Missing or invalid memory or context setting.');
  const p = PACK[m][f], model = MODELS[m];
  // llama.cpp auto mode skips lazy reads on integrated Vulkan and CUDA
  // devices without mmap. Metal supports noncontiguous mappings per file.
  const autoLazy = (e==='llama' || (e==='ollama' && !p.mlxRuntime));
  const onDemand = p.lazy.includes(e) && !(autoLazy && (t==='box' || p.table<=4*GiB));
  const bytes = p.bytes;
  const table = onDemand ? (p.table || 0)/GiB : 0;
  const draftBytes = e==='pulsar' ? PULSAR_DRAFT[m][2] : companionBytes;
  // Basalt v0.12.0 and Ada.4 docs/models/museglimmer.md. During text generation on
  // discrete GPUs the vision tower is staged on the host and the embedded
  // DFlash 2 model is loaded only when speculation is enabled. The same
  // single file must be downloaded either way. Leave unified RAM intact.
  const discreteBasalt = gpu && ['basalt','ada'].includes(e);
  const staged = discreteBasalt && m==='muse30' ? 1.61 : 0;
  // docs/models/qwen38-27b.md specifies post-conversion weights. The
  // embedding is pinned in host memory. The dense stack stays on one GPU.
  const dense27 = discreteBasalt && m==='qwen27';
  const quasar = dense27 && f==='bquasarnvfp4';
  // Text-only Muse GSQ. NInfer-all measures each decoder separately.
  // Keep the BF16 token embedding mapped on the host and omit the
  // vision tower. DFlash2 is bundled in the download and optional.
  const niText = e==='ninfer' && p.niTextGiB;
  // The STQ guide gives decimal text sizes and a measured 1.6 GiB
  // increase with the built-in drafter at the same 65,536-token window.
  const niSTQ = e==='ninfer' && p.niDecoderGB;
  const hostEmbedding = dense27 ? 2.4 : niText ? 2.5 : 0;
  const embeddedDraft = quasar ? 2*GiB : niText ? Math.round(1.7*GiB) : niSTQ ? Math.round(1.6*GiB) :
    staged ? Math.round(1.74*GiB) : 0;
  // Basalt leaves the Qwen4 projector off for text generation. The small
  // text vocabulary and all embedded draft sections remain in the budget.
  const projector = discreteBasalt ? (p.projectorBytes || 0) : 0;
  // Some Colibri builds convert a source checkpoint or repack the dense
  // matrices at load. The download retains the original shard sizes.
  // Only QUASAR has a separate no-draft figure. For the Unsloth file
  // budget its full published 19.8 GiB on-card footprint either way.
  // The RTX 3090 GLM overlay replaces 13.44 GB of dense tensors with
  // 10.48 GB. All six original shards still need to be downloaded.
  const overlaySavings = e==='abyss' && f==='abglm5' ? 2.96e9 : 0;
  const weights = niText ? niText+draftBytes/GiB : niSTQ ? (niSTQ*1e9+draftBytes)/GiB :
    dense27 ? (quasar ? 14+draftBytes/GiB : 19.8) :
    ((p.runtimeBytes||bytes)+draftBytes-embeddedDraft-projector-overlaySavings)/GiB-table-staged;
  const engineReserve = ({vllm:2.4,exl:1.6,basalt:1.6,ada:1.6,strata:1.45,atomic:1.45,abyss:1.45,maya:1.7,pulsar:2.0})[e] || (host ? .65 : 1.05);
  const denseAbyss=e==='abyss' && m==='qwen27' && gpu ? abyssDenseBudget(bytes,depth,HW[h].mem) : null;
  // The Qwen4 STQ guide budgets about 4.5 GiB in total beside routed
  // experts and KV. Some of this is already counted in the file.
  const stq = discreteBasalt && m==='qwen4' && F[f].family==='Basalt STQ';
  const reserve = denseAbyss ? Math.max(.5,denseAbyss.required-bytes/GiB-kvCache(m,depth)) :
    dense27 ? 2 : stq ? Math.max(.5, 4.5+p.routedBytes/GiB-weights) :
    engineReserve + weights*({vllm:.055,omlx:.05,mlx:.04,exl:.03}[e] || .018);
  const freeHost = hostBudget(r);
  const fast = host ? freeHost : HW[h].use;
  // The native Strata Flash-Next profile documents 13.7 KB per token with
  // INT8 KV. A streamed cache keeps the full backing store plus a GPU window.
  const strataINT8 = e==='strata' && m==='flash' && gpu && HW[h].v==='NVIDIA';
  // Basalt's Qwen4 guide quotes 11.8 KB per token for its recommended
  // INT8 KV format. Keep this assumption consistent with the launch line.
  const kvStride = dense27 ? 33*1024 : discreteBasalt && m==='qwen4' ? 11800 : strataINT8 ? 13700 : 0;
  const fullKV = kvStride ? depth*kvStride/GiB : layout ? (layout.kvMiB ?? layout.derivedMiB)/1024 : kvCache(m,depth);
  // Basalt --kv-resident stores only the overflow in host memory. Use
  // 64K blocks and retain room for the layer copy used at prefill.
  const kvResident = dense27 && weights+fullKV+reserve>fast ?
    Math.max(0,Math.floor((fast-weights-reserve)*GiB/(65536*kvStride))*65536) : 0;
  const strataStream = strataINT8 && depth>=65536 && weights+fullKV+reserve>fast && fullKV<=freeHost;
  const kvHost = kvResident ? (depth-kvResident)*kvStride/GiB : strataStream ? fullKV : 0;
  const deviceKV = kvResident ? kvResident*kvStride/GiB : strataStream ? 32768*kvStride/GiB : fullKV;
  const kv = deviceKV+kvHost;
  const need = weights+kv+reserve;
  // Both Basalt guides require every Qwen3.6 expert on a single card.
  const residentOnly = p.mlxRuntime || (m==='q36' && ['basalt','ada'].includes(e));
  // Strata's Glimmer planner can stage overflow FFN layers in pinned
  // host memory even though this checkpoint is dense.
  const split = gpu && !residentOnly && splitEngines.includes(e) &&
    (model.moe || (['strata','atomic','abyss'].includes(e) && m==='muse30') || denseAbyss || ['llama','ik','ollama','infer','mag','colibri'].includes(e));
  const second = kvResident ? freeHost-hostEmbedding : split ? freeHost : 0;
  const available = fast + second;
  const a = {t,h,m,f,e,ram:r,depth,need,kv,reserve,weights,table,fast,second,available,
    kvHost,kvResident,kvStride,kvMode:kvStride?'INT8':layout?.kvType,layout,hostEmbedding,
    size:(bytes+draftBytes+(p.bundled||0)+(p.aux?.bytes||0)-(companionBytes ? (p.draftSize||embeddedDraft) : 0))/1e9,
    draftBytes,staged,projector,embeddedDraft,conditional:isConditional(e,p) ||
      (e==='atomic' && t==='mac' && ['glm','gem26'].includes(m)) ||
      (e==='abyss' && h==='halo')};
  // Integer alignment and the exact split chosen by the runtime can affect borderline fits.
  if (depth>contextLimit(m)) return {...a,...no('context',model.n+' supports up to '+
    contextLimit(m).toLocaleString('en-US')+' tokens. Choose a shorter context.')};
  if (e==='abyss' && m==='glm54' && depth>32768)
    return {...a,...no('context','The Abyss GLM-5.4 profile supports up to 32,768 tokens.')};
  if (f==='kmx40' && r<192)
    return {...a,...no('size','The reviewed r40 preset uses a 186 GB process budget on a 192 GB system.')};
  if (denseAbyss && !denseAbyss.fits) {
    if (!denseAbyss.split) return {...a,...no('vram','The Abyss installer cannot fit this context even with CPU offload.')};
    if (r<32) return {...a,...no('size','The Abyss CPU split needs at least 32 GB of RAM.')};
  }
  if (need<=fast) return {...a,place:'fit'};
  if (dense27) {
    if (kvResident && kvHost<=second) return {...a,place:'ram'};
    return {...a,...no('vram','The Qwen3.8 27B dense stack and runtime need more GPU memory. Only embeddings and cache can use host RAM.')};
  }
  const abyssFloor = e==='abyss' && ({glm54:f==='abglm5'?15:18,mflash:12,nano:10})[m];
  const gpuFloor = Math.min(weights,abyssFloor || ({ds41:5.8,glm:5,flash:4.5,nano:4,ink:3.5})[m] || Math.min(5,.14*weights));
  const pinned = !denseAbyss && ['basalt','ada','strata','atomic','abyss','ninfer','maya','exl','ds4'].includes(e);
  if (gpu && pinned && gpuFloor+deviceKV+engineReserve>fast)
    return {...a,...no('vram','The GPU budget is too small for the shared layers, cache and runtime.')};
  if (need<=available) return {...a,place:'ram'};
  if (canStream(t,m,e)) {
    // Keep the non-streamable trunk and a minimal hot set. Colibri can map
    // portions of the non-expert tensors on Kimi, unlike normal MoE layouts.
    const trunk = Math.min(weights, ({
      qwen4:5,q36:5,ink:6,gem26:5,oss20:4,oss120:5,nano:6,flash:7,
      mflash:15,ds41:10,glm:11,glm54:24,kimi:e==='colibri'?21:48
    })[m] || Math.min(6,.22*weights));
    const floor = kv+engineReserve+trunk + Math.min(4,.04*weights);
    if (available>=floor) return {...a,place:'ssd',floor};
    return {...a,...no('size','The estimated working set exceeds available memory even with disk streaming.'),floor};
  }
  return {...a,...no('size',gpu && !split ? 'The reviewed path needs more GPU memory.' : 'This setup needs more memory than the selected hardware provides.')};
}

// Experts selected per token / total experts per layer. See the configuration
// links in support.js. The model uses these ratios only for expert streaming.
const ROUTING = {
  oss20:4/32, oss120:4/128, gem26:8/128, ink:8/128, q36:8/256, qwen4:8/256,
  flash:10/512, nano:10/512, mflash:10/512, glm:8/288, ds41:6/384, glm54:8/256, kimi:16/896
};
// Layers containing routed experts. For hybrid stacks count the MoE blocks,
// for models with an initial dense section omit that section.
const EXPERT_LAYERS = {
  oss20:24, oss120:36, gem26:30, ink:24, q36:40, qwen4:40, flash:48,
  nano:28, mflash:36, glm:42, ds41:40, glm54:75, kimi:92
};
function routedSize(m,pack) {
  // Total minus active parameters counts the experts that did not fire.
  // Use a GGUF tensor inventory where available instead of uniform precision.
  if (pack.routedBytes) return pack.routedBytes;
  if (pack.expertBytes) return pack.expertBytes;
  if (pack.expertGB) return pack.expertGB*1e9;
  const model=MODELS[m];
  const share=clamp((1-model.act/model.tot)/(1-ROUTING[m]),0,1);
  return ((pack.runtimeBytes||pack.bytes)-(pack.table||0))*share;
}
const driveRate = (t,h) => t==='ssd' ? DEV[h].bw : HW[h]?.ssd || DEV.gen4.bw;
// For a warmed expert cache, approximate selection frequency at fractional
// rank x by 1/(x+k), where k is the fraction chosen per layer. Integrate the
// uncached tail, normalized by the whole distribution. 4/3 is a prior for
// further reuse across adjacent tokens. No test-time cache hits are inputs.
function expertTraffic(p,active,hostRate,io) {
  const {m,f,e,t,fast,need,available,place}=p;
  const pool=routedSize(m,PACK[m][f]);
  const k=ROUTING[m];
  const routed=Math.min(active,pool/1e9*k);
  const miss=capacity=>{
    const fraction=clamp((need-capacity)*GiB/pool,0,1);
    const cold=-Math.log1p(-fraction/(1+k))/Math.log1p(1/k);
    return routed*Math.pow(clamp(cold,0,1),4/3);
  };
  // InferSSD models partial overlap between GPU and host cache slots.
  // On unified memory there is only one pool. Keep the distinction
  // between CPU service and a cold read from the drive.
  const overlap=e==='infer' && t==='gpu' ? .5*Math.min(fast,available-fast) : 0;
  const disk=place==='ssd' ? miss(available-overlap) : 0;
  const slow=t==='gpu' ? miss(fast) : disk;
  // Dispatch, synchronization and per-layer work in a split model. See
  // AUDIT.md for the timing traces, assumptions and held-out errors.
  const overhead=EXPERT_LAYERS[m]*(e==='infer' ? .0005 : .00004);
  return {slow,host:(slow-disk)/hostRate,storage:disk/io,overhead};
}
// Traffic model for one output token. Reading a routed expert costs bandwidth
// only when the router selects it. Looking up an embedding reads a few rows,
// even when the entire table counts against the memory budget.
function traffic(p) {
  const {h,m,e,f,t,weights,need,fast,available,place,kv} = p;
  const model = MODELS[m], pack = PACK[m][f], moe = !!model.moe;
  const cpu = t==='cpu' || t==='ssd', gpu = t==='gpu';
  const bw = t==='ssd' ? DEV.ddr5.bw : (HW[h]||DEV[h]).bw;
  const main = p.hostEmbedding || pack.niDecoderGB ? weights*GiB - (p.draftBytes||0) :
    (pack.runtimeBytes||pack.bytes) - (pack.table || 0) - (p.embeddedDraft || 0) - (p.staged || 0)*GiB - (p.projector || 0);
  let active = main/1e9 * (moe ? model.act/model.tot : .96);
  // Quantized MoEs often retain more precise embeddings and shared projections.
  // Account for those fixed costs, especially in extreme low-bit expert packs.
  if (moe) active = Math.max(active, model.act*.40) + Math.min(.75, .10*model.act);
  const shortCache = p.kvStride ? Math.min(p.depth,8192)*p.kvStride/GiB : kvCache(m,Math.min(p.depth,8192));
  // Indexed attention can read a subset at long depth. Earlier qwen4exp
  // llama.cpp kernels built a dense mask over the whole sequence. Only for
  // those legacy GPU runs, bound head reuse between one and 24/2 passes using
  // their geometric mean. This is traffic, not additional cache allocation.
  const sparse = ['qwen4','nano','flash','mflash','glm','ds41','glm54','kimi'].includes(m);
  const extraRead = p.denseMask && gpu && m==='flash' ? Math.sqrt(24/2) : sparse ? .2 : 1;
  const cache = (shortCache+extraRead*(kv-shortCache))*GiB/1e9;
  const bits = F[f].bits;
  const unpack = bits<2 ? .63 : bits<3 ? .78 : bits<4 ? .91 : 1;
  // For routed experts, use the same dual-channel rate on CPU and for
  // GPU offload. More channels raise peak bandwidth but a single sequence
  // may leave a much larger share of a server's channels idle.
  const desktopEfficiency = .53;
  const cpuEfficiency = DEV[h]?.ch>2 ? .35 : desktopEfficiency;
  const efficiency = cpu ? (moe ? cpuEfficiency : .63) : moe ? .63 : .81;
  const rate = bw*efficiency*unpack;
  const launch = (cpu ? .008 : gpu ? .00055 : .0012)*(moe ? 3.3 : 1);
  // Cold expert misses are expensive even when the transfer is small.
  const spill = clamp((need-fast)/weights,0,1);
  const hostRate = DEV.ddr5.bw*desktopEfficiency*unpack;
  const io = driveRate(t,h) * .48;
  if (p.kvResident) {
    // Every streamed position crosses PCIe for every output token.
    const hostKV = p.kvHost*GiB/1e9;
    const host = hostKV/(MOBILE_GPUS.includes(h) ? 12 : 24);
    const seconds = (active+cache-hostKV)/rate+launch+host;
    return {rate:1/seconds,active,cache,bw,seconds,storage:0,host};
  }
  const cached = moe && (p.tuned || (e==='llama' && place==='ssd' && !cpu) ||
    ['strata','atomic','abyss','maya','basalt','ada','mag','colibri','infer','ninfer'].includes(e));
  if (cached && !cpu && place!=='fit') {
    const {slow,host,storage,overhead}=expertTraffic(p,active,hostRate,io);
    const seconds=(active-slow+cache)/rate+launch+host+storage+overhead;
    return {rate:1/seconds,active,cache,bw,seconds,storage,host};
  }
  // Ordinary layer splits, CPU-only profiles and file paging.
  const locality = cached ? 4 : moe ? 1.5 : 1;
  const inRam = Math.pow(spill,locality);
  let onDisk=0;
  if (place==='ssd') {
    const pool = moe ? routedSize(m,pack) : weights*GiB;
    const stream = moe ? Math.min(active,pool/1e9*ROUTING[m]) : active;
    const diskFraction=clamp((need-available)*GiB/pool,0,1);
    // Shared layers stay in memory. Read only the missing routed experts.
    onDisk = stream/active*Math.pow(diskFraction,moe ? 1.7 : 1);
  }
  const slowShare = gpu ? Math.max(onDisk,inRam) : onDisk;
  const device = (active*(1-slowShare)+cache)/rate;
  const host = gpu ? active*(slowShare-onDisk)/hostRate : 0;
  const storage = active*onDisk/io;
  // Even a small spill has to synchronize dispatch between GPU and CPU.
  // Use a fixed allowance for that round trip across all split layers.
  const sync = gpu && spill>0 ? .006 : 0;
  const seconds = device+host+storage+launch+sync;
  return {rate:1/seconds,active,cache,bw,seconds,storage,host};
}
const tupleKey = r => [r.h,r.m,r.e,r.f].join('/');
const caseKey = r => [r.e,r.m,r.f].join('/');
const fieldCases = grouped(FIELD_NOTES,caseKey);
function fieldNotes(p) {
  return (fieldCases.get(caseKey(p))||[]).filter(r=>r.other ||
    (p.h===r.h && (r.ram==null || p.ram===r.ram) && p.depth>=r.min));
}
const studyOf = r => r.study || r.src;
// A Mac can have a different GPU memory limit or an offload configuration
// outside our presets. Preserve the actual run for manual inspection if it
// fits the physical memory, without raising the automatic budget for estimates.
for (const r of EVIDENCE) {
  if (!r.listing) continue;
  const budget=allocation('mac',r.h,r.m,r.f,r.e,HW[r.h].mem,Math.max(4096,r.ctx));
  if (budget.place==='no') {
    r.combo=budget.why==='size' && budget.need<=budget.ram-4;
    r.reason=r.combo?'Exceeds the default shared memory budget':'Outside the reference Mac configuration';
  }
}
function atDepth(r, depth) {
  if (depth===4096) return !r.long && (r.ctx==null || r.ctx<=8192);
  if (r.ctx==null || Math.abs(r.ctx-depth)>.13*depth) return false;
  const interval=depthWindow[depth];
  return !interval || (r.ctx>interval[0] && r.ctx<=interval[1]);
}
// A model sets the scope. In the default view the only lookup keys inside
// that model are hardware, runtime and quantization. The "combo" flag means
// we reviewed this otherwise excluded run for this less restrictive lookup.
const usableTiming = r => (!r.reason || r.combo===true) && !r.peak && r.work!=='structured' && !!r.e && !!r.f;
// Some publishers include the raw preset JSON alongside the weights
// before submitting a benchmark to the upstream community repository.
const communityPreset = r => !!r.community || r.preset==='community-1';
function matchesReport(p,r) {
  if (tupleKey(p)!==tupleKey(r) || p.place==='no' || !usableTiming(r)) return false;
  if (p.simple) return true;
  if (r.reason || !atDepth(r,p.depth)) return false;
  if (r.offload && p.place==='fit') return false;
  if ((p.place!=='fit' || r.hostTable) && r.ram!==p.ram) return false;
  if (p.t!=='gpu' && r.ram && r.ram!==p.ram) return false;
  return true;
}
// Community tools sometimes record usable memory (e.g. 61.9 GB) or a
// different size of the same Mac. Never round these to a RAM preset.
// In the default comparison they still describe the same three choices.
for (const r of EVIDENCE) {
  if (!(r.localmaxxing || r.dataset || r.atomicTrial || r.qwenTrial || r.abyssTrial || r.geforceTest ||
        r.labRun || r.strataTrial || r.niRun || r.niField) ||
      r.reason || !usableTiming(r)) continue;
  const t=keyOf(r.h);
  const depths=Object.keys(DEPTHS).map(Number).filter(d=>atDepth(r,d));
  const sizes=ramOptions(t,r.h);
  const budgets=depths.flatMap(depth=>sizes.map(ram=>allocation(t,r.h,r.m,r.f,r.e,ram,depth)));
  if (budgets.some(p=>matchesReport(p,r))) continue;
  r.combo=true;
  r.reason=!depths.length?'No matching context preset':
    r.offload && budgets.every(p=>p.place==='fit')?'Forced CPU split':
    !r.ram?'Host RAM unreported for this split':'Outside the advanced memory presets';
}
const byTuple = grouped(EVIDENCE,tupleKey);
const byDeviceModel = grouped(EVIDENCE,r=>r.h+'/'+r.m);
// Within one study collapse repeats first. A reported interval is preserved in
// the table; its midpoint only represents it in summaries, never as an observation.
function summarizeReports(rows) {
  if (!rows.length) return null;
  const points = rows.filter(r=>!r.onlyRange);
  const values = [...grouped(points.length ? points : rows,studyOf).values()].map(rs=>
    median(rs.map(r=>r.onlyRange ? median(r.range) : r.tps)));
  const prose=rows.filter(r=>r.prose>0);
  return {rows, n:values.length, tps:median(values), tuned:rows.every(r=>r.cache),
    prose:prose.length ? median([...grouped(prose,studyOf).values()].map(rs=>median(rs.map(r=>r.prose)))) : null,
    kvType:rows[0].kvType, denseMask:rows.every(r=>r.denseMask),
    codeOnly:rows.every(r=>r.work==='coding'),
    longOnly:rows.every(r=>!atDepth(r,4096)),
    extraction:rows.every(r=>r.work==='extraction'),
    lo:Math.min(...rows.map(r=>r.range?.[0] ?? r.tps)),
    hi:Math.max(...rows.map(r=>r.range?.[1] ?? r.tps)),
    rangeOnly:rows.every(r=>r.onlyRange)};
}
// A manually configured llama.cpp expert cache changes execution. Keep its
// readings separate, even when every other field in a study is identical.
function cacheSettings(rows) {
  const base = summarizeReports(rows.filter(r=>!r.cache));
  const tuned = summarizeReports(rows.filter(r=>r.cache));
  if (!base || !tuned) return base || tuned;
  const faster = !tuned.rangeOnly && tuned.tps>base.tps;
  return {...(faster ? tuned : base), other:faster ? base : tuned};
}
// Separate named drafting algorithms before calculating a median. Prefer
// the better supported setting. Where evidence is tied on the same inputs
// (e.g. the GB10 coding sweep), use the faster measured setting.
function methodSettings(rows) {
  if (!rows[0]?.draft) return cacheSettings(rows);
  const groups=grouped(rows,r=>(r.method || r.draftSpec || '').replace('DFlash 2','DFlash2'));
  const options=[...groups].map(([method,records])=>({...cacheSettings(records),method}));
  if (options.length===1) return options[0];
  // A fixed output budget can yield different completion lengths when
  // answers stop naturally, as in AGmind's paired summary tests.
  // DGX Spark and Strata add fresh prefixes to prevent cache reuse.
  // Pair by requested test instead. Exact matching still uses ctx.
  const inputs=option=>[...new Set(option.rows.map(r=>
    [studyOf(r),r.pairedDepth??r.ctx,r.outputLimit??r.outputTokens,r.work].join('/')))].sort().join(',');
  const paired=options.every(x=>inputs(x)===inputs(options[0]));
  options.sort((a,b)=>Number(a.rangeOnly)-Number(b.rangeOnly) || b.n-a.n ||
    b.rows.length-a.rows.length || (paired ? b.tps-a.tps : 0) || a.method.localeCompare(b.method));
  return {...options[0],otherMethods:options.slice(1)};
}
function kvSettings(rows) {
  if (!rows.length) return null;
  const formats=grouped(rows,r=>r.kvType||'');
  if (formats.size===1) return methodSettings(rows);
  // Match the nominal FP16 budget when possible. Preserve all alternative
  // readings instead of averaging 4-bit and 8-bit cache kernels together.
  const priority=['F16','','Q8_0','Q8','INT8','Q4_0','Q4'];
  const options=[...new Set([...priority,...formats.keys()])].filter(k=>formats.has(k))
    .map(k=>methodSettings(formats.get(k)));
  const primary=options.find(v=>!v.rangeOnly)||options[0];
  return {...primary,otherKV:options.filter(x=>x!==primary)};
}
function separateSettings(rows) {
  // A paired experiment can change the drafter or tune a single knob.
  // Compare with the standard protocol whenever both arms are available.
  const standard=rows.filter(r=>!r.otherProtocol);
  const available=standard.length ? standard : rows;
  const complete=available.filter(r=>!r.partialLog);
  const primary=complete.length ? complete : available;
  // An identified reasoning prompt is comparable across contributors.
  // Keep ad hoc prompts out of its median when both sources exist.
  const reasoning = primary.filter(r=>r.localmaxxing && r.work==='reasoning');
  const other = primary.filter(r=>r.work!=='coding' && !reasoning.includes(r));
  const general = kvSettings(reasoning.length ? reasoning : other);
  const code = kvSettings(primary.filter(r=>r.work==='coding'));
  const result=general && code ? {...general,code} : general || code;
  if (primary.length<rows.length || reasoning.length && other.length)
    result.alternates=rows.filter(r=>!primary.includes(r) || reasoning.length && other.includes(r));
  return result;
}
// A llama.cpp test can state the actual allocation, or a cache stride plus
// fixed recurrent state. Keep allocations and calculations in separate fields.
// Only apply either to the tested device, depth and file. Blind estimates
// use the normal allocation.
// The Glimmer study gives the formats rather than an allocated buffer size.
// Q4_1 is 20 bytes per block of 32 values. Only 13 global layers use it.
// The other 39 layers retain up to 2,048 positions in half precision.
const glimmerCache = r => r.m==='muse30' && r.e==='llama' && r.kvType==='Q4_1 + F16';
const glimmerCacheMiB = depth => 2*2*128*(13*depth*20/32 + 39*Math.min(2048,depth)*2)/2**20;
const hasCacheSize = r => r.kvMiB>0 || (r.kvKiB>0 && r.stateMiB>=0) || glimmerCache(r);
const measuredLayouts=new Map();
for (const [key,rows] of byTuple) {
  for (const depth of new Set(rows.filter(r=>hasCacheSize(r) && r.kvType && r.ctx>8192).map(r=>r.ctx))) {
    const report=separateSettings(rows.filter(r=>!r.reason && !r.draft && !r.offload && !r.peak &&
      r.work!=='structured' && atDepth(r,depth)));
    if (!report?.kvType || !report.rows.every(r=>r.ctx===depth && hasCacheSize(r) && r.fa)) continue;
    const direct=report.rows.filter(r=>r.kvMiB>0);
    const size=direct.length ? {kvMiB:median(direct.map(r=>r.kvMiB))} :
      report.rows.every(glimmerCache) ? {derivedMiB:glimmerCacheMiB(depth),mixed:true} :
      {derivedMiB:median(report.rows.map(r=>r.stateMiB+r.kvKiB*depth/1024))};
    measuredLayouts.set(key+'/'+depth,{...size,kvType:report.kvType});
  }
}
const allReportRows = report => !report ? [] : [...report.rows, ...allReportRows(report.other),
  ...allReportRows(report.code),...(report.otherKV||[]).flatMap(allReportRows),
  ...(report.otherMethods||[]).flatMap(allReportRows),...(report.alternates||[])];
function otherKVSpeeds(report) {
  return (report?.otherKV||[]).map(r=>(r.kvType||'Unspecified')+' KV '+
    (r.rangeOnly ? r.lo+'–'+r.hi : +r.tps.toFixed(4))+' tok/s').join(' · ');
}
// One comparison per combination. Retain all the conditions in the detail
// view. Never average a long-context sweep into a short chat or mix the
// structured-output-heavy aggregate from basalt-bench into conversation.
function typicalReport(rows) {
  if (!rows.length) return null;
  let group=rows;
  function prefer(test) {
    const subset=group.filter(test);
    if (subset.length) group=subset;
  }
  prefer(r=>!r.earlier);
  prefer(r=>!r.otherProtocol);
  prefer(r=>!r.partialLog);
  // A published chat interval is more representative of a short request
  // than a single point at 64K. Keep both in the sources.
  if (group.some(r=>atDepth(r,4096) && !r.peak && r.work==='conversation' && r.onlyRange))
    prefer(r=>atDepth(r,4096));
  prefer(r=>!r.onlyRange);
  prefer(r=>!r.expertOffload);
  prefer(r=>r.work!=='coding' && r.work!=='extraction');
  prefer(r=>atDepth(r,4096));
  prefer(r=>!r.offload);
  prefer(r=>!r.ssdExperts);
  // If there are only longer runs, keep the shortest reported depth
  // together. Its actual depth is shown alongside the number.
  if (!group.some(r=>atDepth(r,4096)) && group.some(r=>r.ctx!=null)) {
    const nearest=Math.min(...group.map(r=>r.ctx??Infinity));
    prefer(r=>r.ctx===nearest);
  }
  prefer(communityPreset);
  prefer(r=>r.work==='conversation');
  prefer(r=>r.localmaxxing && r.work==='reasoning');
  const result=separateSettings(group);
  result.alternates=rows.filter(r=>!group.includes(r));
  return result;
}
function reported(p, assisted=false) {
  const rows=(byTuple.get(tupleKey(p))||[]).filter(r=>!!r.draft===assisted && matchesReport(p,r));
  return p.simple ? typicalReport(rows) : separateSettings(rows);
}
// A reported version can also refer to later development commits. Build
// this secondary breakdown using the actual Git revision in each record.
const onRelease=r=>!!r.commit && r.commit.length>=7 && !!ENG[r.e].commit?.startsWith(r.commit);
const releaseSample=p=>p.report && summarizeReports(p.report.rows.filter(onRelease));

// A separate predictor for the single-GPU Basalt community chat fixture.
// Hold the checkpoint, engine, pack, placement and benchmark protocol fixed.
// Never extrapolate a draft speed across generations, to integrated or
// workstation devices, or from one card. Each peer device has one vote.
const draftPeers=new Map();
for (const rows of byTuple.values()) {
  const runs=rows.filter(r=>r.community && usableTiming(r) && r.draft && !r.ssdExperts &&
    GEFORCE50.includes(r.h) && r.work==='conversation' && atDepth(r,4096));
  if (!runs.length) continue;
  const {h,m,f,e}=runs[0];
  const plain=comparisonAllocation('gpu',h,m,f,e);
  const a=plain.embeddedDraft ? comparisonAllocation('gpu',h,m,f,e,plain.embeddedDraft) : plain;
  if (a.conditional || !['fit','ram'].includes(a.place)) continue;
  const key=caseKey(a);
  if (!draftPeers.has(key)) draftPeers.set(key,[]);
  draftPeers.get(key).push({...a,...summarizeReports(runs)});
}
// A resident run reads weights from GPU memory. A split run is also
// sensitive to how many experts stay resident. Hold pack and placement
// fixed, so the ratio of resident fractions reduces to the VRAM ratio.
// The sublinear exponent is empirical. See the separate snapshot test.
function draftScale(p,a) {
  const bandwidth=HW[p.h].bw/HW[a.h].bw;
  return p.place==='fit' ? bandwidth : (bandwidth*p.fast/a.fast)**(2/3);
}
function draftProjection(p,baseline) {
  if (!p.simple || p.t!=='gpu' || p.conditional || !GEFORCE50.includes(p.h) ||
      !['fit','ram'].includes(p.place)) return null;
  const peers=draftPeers.get(caseKey(p))?.filter(a=>a.h!==p.h && a.place===p.place);
  if (!peers || peers.length<2) return null;
  const scaled=peers.map(a=>a.tps*draftScale(p,a));
  const tps=median(scaled);
  const spread=p.place==='fit'?1.65:3.5;
  return {peers,tps,lo:Math.min(tps/spread,...scaled),hi:Math.max(tps*spread,...scaled),base:baseline.tps};
}
// Each calibration unit is a device/model/engine/format (plus RAM for splits).
// Repeated benchmark uploads, depth sweeps and different prompts cannot create
// extra votes for that combination. Assisted and long-context runs stay separate.
function referenceSet(rows) {
  const examples = [];
  for (const set of grouped(rows,tupleKey).values()) {
    const r = set[0], t=keyOf(r.h);
    if (!t || !r.e || !r.f) continue;
    const plain = set.filter(s=>!s.draft && !s.reason && !s.onlyRange);
    if (!plain.length) continue;
    // RAM is part of the target for offload. When holding one target out,
    // remove every RAM size for that hardware/model/engine/build key.
    for (const ram of ramOptions(t,r.h)) {
      const p = allocation(t,r.h,r.m,r.f,r.e,ram,4096);
      if (p.place==='no') continue;
      const sample = separateSettings(plain.filter(s=>matchesReport(p,s)));
      if (sample) {
        const raw = traffic({...p,tuned:sample.tuned}).rate;
        examples.push({...p,...sample,raw,key:tupleKey(p),err:Math.log(sample.tps/raw)});
      }
      // An unspecified RAM capacity describes one resident CPU result.
      // Do not give that observation another vote for each larger preset.
      if (sample && p.place==='fit' && (t==='gpu' || !plain.some(s=>s.ram))) break;
    }
  }
  return examples;
}
// Learn the residual effect of bandwidth after the memory traffic model.
// Compare the same build across cards within one study, then give each build
// one vote. A benchmark sweep with many cards must not set the slope alone.
function gpuFileModel(examples) {
  const resident=examples.filter(x=>x.t==='gpu' && x.place==='fit' && !MOBILE_GPUS.includes(x.h) &&
    !x.tuned && x.rows.every(r=>!r.offload && !r.expertOffload && atDepth(r,4096)));
  const files=grouped(resident,caseKey);
  const groups={dense:[],moe:[]};
  for (const cards of files.values()) {
    if (cards.length<2) continue;
    const studies=new Map();
    for (const x of cards) {
      for (const [study,rows] of grouped(x.rows,studyOf)) {
        if (!studies.has(study)) studies.set(study,[]);
        studies.get(study).push({bw:HW[x.h].bw,err:Math.log(median(rows.map(r=>r.tps))/x.raw)});
      }
    }
    const slopes=[];
    for (const set of studies.values()) {
      const pairs=[];
      for (let i=0;i<set.length;i++) for (let j=0;j<i;j++) {
        const span=Math.log(set[i].bw/set[j].bw);
        if (Math.abs(span)>=Math.log(1.25)) pairs.push((set[i].err-set[j].err)/span);
      }
      if (pairs.length) slopes.push(median(pairs));
    }
    if (slopes.length) groups[MODELS[cards[0].m].moe?'moe':'dense'].push(median(slopes));
  }
  // With few comparable sweeps retain the physical bandwidth response.
  // A rate can grow more slowly than bandwidth, never faster in this step.
  const factor=xs=>xs.length<5?0:clamp(median(xs),-.5,0);
  return {files,slopes:{moe:factor(groups.moe),dense:factor(groups.dense)}};
}
// Keep the traffic model in the blend even with one matching device.
// Weight falls with bandwidth distance and disagreement among peers.
function fileAdjustment(p,raw,priorRate,examples,slope) {
  const peers=examples.filter(r=>r.h!==p.h);
  if (!peers.length) return null;
  const distance=peers.map(r=>Math.log(HW[p.h].bw/HW[r.h].bw));
  const errors=peers.map((r,i)=>r.err+slope*distance[i]);
  const center=median(errors);
  const disagreement=median(errors.map(e=>Math.abs(e-center)));
  const prior=2*(1+median(distance.map(Math.abs))+2*disagreement);
  const share=peers.length/(peers.length+prior);
  const projected=raw*Math.exp(center);
  return {priorRate,projected,share,slope,matches:peers.map((r,i)=>({
    h:r.h,rows:r.rows,tps:r.tps,adjusted:raw*Math.exp(errors[i])
  }))};
}
// Robust multiplicative corrections. More specific groups shrink toward their
// broader parents when there are few independent combinations. The fit uses
// only reference rows passed to this function, including during validation.
function makeEstimator(examples, compareChips=false, matchFiles=compareChips) {
  const buckets = new Map();
  function features(p) {
    const arch = MODELS[p.m].moe ? 'moe' : 'dense';
    const backend = p.t==='box' ? p.h : p.t;
    const loc = p.place==='ram' ?
      (p.tuned || ['strata','atomic','maya','basalt','ada','mag','colibri','infer','ninfer'].includes(p.e) ||
        (p.e==='abyss' && arch==='moe') ? 'cache' : 'cpu-split') : p.place;
    return [loc,loc+'/'+arch,loc+'/'+backend+'/'+arch,
      loc+'/'+backend+'/'+p.m,loc+'/'+p.h+'/'+p.m,
      loc+'/'+p.h+'/'+p.m+'/'+p.e].map((v,i)=>i+'|'+v);
  }
  for (const r of examples) {
    for (const key of features(r)) {
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key).push(r.err);
    }
  }
  const params = new Map([...buckets].map(([key,v])=>[key,{n:v.length,center:median(v)}]));
  const anchors = grouped(examples,tupleKey);
  const diskExamples=grouped(examples.filter(x=>x.place==='ssd'),caseKey);
  const gpuPeers=gpuFileModel(examples);
  // A chip with many published quantizations should not determine the
  // adjustment for the entire family. Count each resident chip once.
  const chipPeers = new Map();
  const macFiles = new Map();
  if (compareChips) {
    const fit = examples.filter(r=>r.t==='mac' && r.place==='fit');
    const specified=fit.filter(r=>r.rows.every(x=>!x.otherProtocol));
    if (matchFiles) for (const [key,build] of grouped(specified,caseKey)) {
      macFiles.set(key,[...grouped(build,r=>r.h)].map(([h,runs])=>({
        h, bw:HW[h].bw, tps:median(runs.map(r=>r.tps)), err:median(runs.map(r=>r.err)),
        rows:runs.flatMap(r=>r.rows)
      })));
    }
    for (const [m,records] of grouped(fit,r=>r.m)) {
      const chips = [...grouped(records,r=>r.h)].map(([h,xs])=>({
        bw:HW[h].bw, err:median(xs.map(x=>x.err))
      }));
      const center=median(chips.map(x=>x.err));
      const deviation=median(chips.map(x=>Math.abs(x.err-center)));
      chipPeers.set(m,{chips,center,deviation});
    }
  }
  // Matched runtime comparisons remove much of the variation in the host
  // memory, model and file. Count a model once even with many quantizations.
  // Limit any transfer to the same machine, placement and architecture.
  const pairKey = p => [p.h,p.place,MODELS[p.m].moe?'moe':'dense',p.e].join('/');
  const matched = new Map();
  for (const group of grouped(examples,p=>[p.h,p.m,p.f,p.ram,p.place].join('/')).values()) {
    if (group.length<2) continue;
    const center=median(group.map(p=>Math.log(p.tps)));
    for (const p of group) {
      if (!group.some(other=>other.e!==p.e &&
        other.rows.some(r=>p.rows.some(s=>studyOf(r)===studyOf(s))))) continue;
      const key=pairKey(p);
      if (!matched.has(key)) matched.set(key,[]);
      matched.get(key).push({m:p.m,delta:Math.log(p.tps)-center});
    }
  }
  const effects = new Map([...matched].map(([k,observations])=>{
    const models=[...grouped(observations,r=>r.m).values()].map(rs=>median(rs.map(r=>r.delta)));
    return [k,clamp(median(models),-.25,.25)*models.length/(models.length+1)];
  }));
  function estimate(p,nearby=null) {
    const anchor = nearby || (p.depth>4096 && anchors.get(tupleKey(p))?.find(r=>
      r.place===p.place && ((p.place==='fit' && !r.rows.some(x=>x.hostTable)) || p.ram===r.ram))) || null;
    const baseline = traffic(anchor ? {...p,tuned:anchor.tuned,denseMask:anchor.denseMask} : p);
    let correction=0, count=0, level=-1;
    const hierarchy = features(p).map(key=>params.get(key));
    hierarchy.forEach((bucket,i)=>{
      if (!bucket) return;
      // Several nested keys can describe the same observations. Pool those
      // only once. One or two neighbouring points give weak evidence.
      if (bucket.n===hierarchy[i+1]?.n) return;
      const prior = p.place==='fit' ? [20,12,6,3,2,1.5][i] : 6;
      const weight = bucket.n/(bucket.n+prior);
      correction += weight*(bucket.center-correction);
      count=bucket.n;
      level=i;
    });
    // Machine-specific offload behaviour varies more than the useful
    // cross-device signal. Leave the physical prior alone for sparse splits.
    // Do the same for an architecture with no close model on this backend.
    if ((p.place==='ram' && (level<4 || count<4)) || (p.place==='fit' && level<3)) correction=0;
    if (p.place==='ssd') {
      // Do not transfer a storage correction between engines. When the
      // same build has been streamed elsewhere, bridge to the median of
      // those devices in log space. Each device contributes once.
      const peers=(diskExamples.get(caseKey(p))||[]).filter(x=>x.h!==p.h);
      const medians=[...grouped(peers,x=>x.h).values()].map(xs=>median(xs.map(x=>x.tps)));
      count=medians.length;
      level=count?3:-1;
      correction=count ? .5*Math.log(median(medians)/baseline.rate) : 0;
    }
    // Use other chips only when we lack a same-chip observation of this
    // model. Shrink the correction toward the traffic model when bandwidth
    // differs or the peer chips disagree on the size of the correction.
    if (p.t==='mac' && p.place==='fit' && level===3 && chipPeers.has(p.m)) {
      const {chips,center,deviation}=chipPeers.get(p.m);
      const distance=median(chips.map(x=>Math.abs(Math.log(x.bw/HW[p.h].bw))));
      count=chips.length;
      correction=center*count/(count+2)/(1+2*deviation+distance);
    }
    if (level<5 && p.place==='fit') correction += effects.get(pairKey(p)) || 0;
    // If a shorter timing exists for the same build and placement,
    // project its slowdown with the changing attention and offload traffic.
    // Never treat this projection as a timing at the selected depth.
    const factor = anchor ? anchor.tps/anchor.raw : Math.exp(clamp(correction,-1.25,1.25));
    // A single sequence without speculative decoding cannot read more
    // effective weight and KV bytes per second than the memory interface.
    const roof = baseline.bw/(baseline.active+baseline.cache);
    const priorRate = Math.min(roof,baseline.rate*factor);
    // Transfer only the identical engine, model and quant. Mac speeds
    // typically scale with bandwidth to the 2/3 power. For GPUs the slope
    // is the measured correction to the physical traffic model above.
    let macTransfer=null, gpuTransfer=null;
    if (!anchor && p.place==='fit') {
      const key=caseKey(p);
      if (p.t==='mac' && macFiles.has(key))
        macTransfer=fileAdjustment(p,baseline.rate,priorRate,macFiles.get(key),-1/3);
      if (p.t==='gpu' && !MOBILE_GPUS.includes(p.h) && p.depth===4096 && !p.tuned && gpuPeers.files.has(key))
        gpuTransfer=fileAdjustment(p,baseline.rate,priorRate,gpuPeers.files.get(key),
          gpuPeers.slopes[MODELS[p.m].moe?'moe':'dense']);
    }
    const transfer=macTransfer || gpuTransfer;
    const tps=transfer ? Math.min(roof,priorRate*Math.exp(transfer.share*Math.log(transfer.projected/priorRate))) : priorRate;
    const uncertainty = p.place==='ssd' ? 5 : p.place==='ram' ? 3.5 :
      p.t==='cpu' || level<3 ? 2 : level<4 || count<3 ? 1.65 : 1.4;
    const spread = uncertainty*(p.depth>4096?1.3:1)*(p.conditional?1.25:1);
    // If the physical and cross-chip predictions disagree, show their
    // separation in the interval instead of hiding a large discrepancy.
    const rates=transfer ? [priorRate,transfer.projected] : [];
    return {tps,lo:Math.min(tps/spread,...rates),hi:Math.min(roof,Math.max(tps*spread,...rates)),level,count,
      baseline:baseline.rate,anchor,roof,macTransfer,gpuTransfer};
  }
  return estimate;
}
const references = referenceSet(EVIDENCE);
const estimateSpeed = makeEstimator(references);

// A different unified-memory capacity on the same chip can still inform
// the default comparison when the entire model is resident. Keep such
// samples out of the memory-specific Advanced model, never count an
// existing combination twice, and omit unspecified benchmark protocols.
// A short code workload with known settings is a fallback only when
// there are no eligible ordinary prompts for that same device and file.
function residentMacReferences(base) {
  const covered=new Set(base.map(tupleKey)), extra=[];
  for (const [key,rows] of byTuple) {
    const {h,m,e,f}=rows[0];
    if (!e || !f || keyOf(h)!=='mac' || covered.has(key)) continue;
    const p=allocation('mac',h,m,f,e,referenceRam('mac',h),4096);
    if (p.place!=='fit') continue;
    const valid=rows.filter(r=>usableTiming(r) && !r.draft && !r.onlyRange &&
      !r.otherProtocol && r.ram>=p.need && !r.approx &&
      !r.offload && !r.expertOffload && !r.ssdExperts && !r.hostTable && !r.cache && !r.earlier && !r.previous &&
      r.work!=='extraction' && atDepth(r,4096));
    const normal=typicalReport(valid.filter(r=>r.work!=='coding'));
    const sample=normal || typicalReport(valid.filter(r=>r.work==='coding'));
    if (!sample) continue;
    const raw=traffic(p).rate;
    extra.push({...p,...sample,raw,key,err:Math.log(sample.tps/raw),codeFallback:!normal});
  }
  return base.concat(extra);
}
const macReferences=residentMacReferences(references);
const estimateMacSpeed=makeEstimator(macReferences,true);
const comparisonSamples=t=>t==='mac' ? macReferences : references;

// Keep this lookup outside calibration. The original short-only estimator
// remains independently testable. Project forward only, never backward from
// a longer prompt or across a change in placement, task or cache settings.
const shorterRuns = new Map();
for (const [key,rows] of byTuple) {
  const candidates=rows.filter(r=>r.ctx>8192 && !r.reason && !r.draft && !r.work &&
    !r.peak && !r.onlyRange && !r.cache && (!r.kvType || r.kvType==='F16'));
  if (!candidates.length) continue;
  const groups=[];
  for (const depth of Object.keys(DEPTHS).map(Number).reverse()) {
    if (depth<=8192) continue;
    const group=candidates.filter(r=>atDepth(r,depth));
    if (group.length) groups.push({depth,group});
  }
  shorterRuns.set(key,groups);
}
function nearerRun(p, targetPreset=p.depth) {
  if (targetPreset<=12288) return null;
  const groups=shorterRuns.get(tupleKey(p));
  if (!groups) return null;
  for (const {depth,group} of groups) {
    if (depth>=targetPreset) continue;
    const earlier=allocation(p.t,p.h,p.m,p.f,p.e,p.ram,depth);
    if (earlier.place!==p.place) continue;
    const sample=separateSettings(group.filter(r=>r.ctx<p.depth && matchesReport(earlier,r)));
    if (!sample) continue;
    const raw=traffic({...earlier,denseMask:sample.denseMask}).rate;
    return {...earlier,...sample,raw};
  }
  return null;
}
const projectSpeed = p => estimateSpeed(p,nearerRun(p));
const anchorSources = anchor => [...new Set(anchor?.rows.map(r=>SRC[r.src][1]))].join(' ');

// A second scenario for unmeasured llama.cpp splits only. Automatic cache
// sizing depends on free memory at startup. Never rank using this projection.
function cacheScenario(p) {
  if (p.kind!=='estimate' || p.prediction.anchor || p.manual || p.t!=='gpu' ||
      p.place!=='ram' || p.e!=='llama' || !MODELS[p.m].moe) return null;
  const freeForWeights = p.fast-p.kv-p.reserve;
  if (freeForWeights<=Math.min(5,.14*p.weights)) return null;
  return estimateSpeed({...p,tuned:true});
}

// Recommendations compare builds of the same model. These are preferences,
// never benchmark scores or percentages of task performance retained.
const GOALS = {
  balanced: {name:'Balanced', speed:.52},
  speed: {name:'Speed', speed:.87},
  quality: {name:'Quality', speed:.18}
};
const nativeFour = ['oss20','oss120','nano','mflash','ds41','kimi'];
function qualityPrior(bits) {
  const curve = [[1,.10],[2,.34],[3,.64],[4,.86],[5,.94],[6,.98],[8,.995],[16,1]];
  for (let i=1;i<curve.length;i++) {
    const [x0,y0] = curve[i-1], [x1,y1] = curve[i];
    if (bits<=x1) return y0+(y1-y0)*clamp((bits-x0)/(x1-x0),0,1);
  }
  return 1;
}
const qualityIndex = new Map();
function qualityStudy(p) {
  if (p.kl==null && p.agree==null && p.logPpl==null) return null;
  const study=QUALITY_SOURCES[p.study||p.m];
  return p.cardQuality ? [p.repo.split('/')[0]+' · Basalt',study[1],packCard(p)] : study;
}
function fidelity(m,f) {
  const pack = PACK[m][f];
  if (qualityIndex.has(pack)) return qualityIndex.get(pack);
  const cap = nativeFour.includes(m) ? 4 : 16;
  const bits = Math.min(cap,F[f].bits);
  let q = qualityPrior(bits);
  let compared = false;
  if (m==='qwen4' && ['sc','sc3','sb3'].includes(f)) {
    // Same hardware, model, runtime and sampling. AIME repeats the same
    // 30 items, so weight tasks equally and keep the effect small. Use
    // only the three complete Strata arms. Do not extrapolate these
    // counts to GGUF on a different engine or to other model families.
    const peers=STRATA_SCORES.filter(x=>x.e==='strata' && x.total===164 && x.attempts===90);
    const score=x=>(x.passed/x.total+x.correct/x.attempts)/2;
    const result=peers.find(x=>x.f===f);
    if (result && peers.length===3) {
      const mean=peers.reduce((sum,x)=>sum+score(x),0)/peers.length;
      q+=clamp(.15*(score(result)-mean),-.04,.04);
      compared=true;
    }
  } else if (pack.study==='niQ4') {
    // All eight results use the BF16 lookup table. The prompts were
    // generated by this model and resemble the STQ calibration source.
    // Limit the effect of this comparison to a fifth of a precision step.
    const anchor=PACK[m].niud4xsq;
    if (anchor.study===pack.study && anchor.targets===pack.targets) {
      const delta=clamp(4+Math.log2(anchor.kl/pack.kl)-bits,-1,1);
      q=.8*q+.2*qualityPrior(bits+delta);
      compared=true;
    }
  } else if (pack.study==='niSTQ') {
    // Calibrated STQ answers can favor the calibration distribution.
    // Use the held-out text and code only. Keep the gain relative to
    // NVFP4 below half a precision step in this engine.
    const ref=PACK[m].ninv;
    if (ref.study===pack.study && ref.targets===pack.targets) {
      const delta=clamp(Math.log2(ref.kl/pack.kl),-1,1);
      q=.6*q+.4*qualityPrior(4+delta);
      compared=true;
    }
  } else if (pack.study==='niMuse') {
    // Fewer than 2,100 tokens. Use the within-study change in log
    // perplexity as a small correction to the effective precision prior.
    const peers=Object.values(PACK[m]).filter(p=>p.study===pack.study && p.targets===pack.targets);
    if (peers.length===3) {
      const center=median(peers.map(p=>p.logPpl));
      q+=clamp(.15*(center-pack.logPpl),-.03,.03);
      compared=true;
    }
  } else if (pack.study==='ds4fit') {
    // DwarfStar compares two equal-size 2-bit recipes. Use only the pair
    // for this checkpoint. The short Mistral continuations get less weight.
    const peers=Object.values(PACK[m]).filter(p=>p.study===pack.study && p.targets===pack.targets && p.bytes===pack.bytes);
    const loss=p=>p.kl ?? (1-p.agree/100);
    if (peers.length>1) {
      const delta=clamp(Math.log2(median(peers.map(loss))/loss(pack)),-1,1);
      const blend=pack.kl!=null ? .4 : .2;
      q=(1-blend)*q+blend*qualityPrior(bits+delta);
      compared=true;
    }
  } else if (['bq4','bmuse','bds'].includes(pack.study)) {
    // These studies directly compare packs on the same reference rows.
    // Use the observed ordering, including cases where a smaller STQ pack
    // beats a wider pack. Map relative loss to the existing preference
    // curve using the published NVFP4 pack or the widest 1214 STQ tier.
    const ref=PACK[m][pack.study==='bds'?'st325':'bgnv'];
    if (ref.study===pack.study && ref.targets===pack.targets) {
      const equivalent=F[ref.f].bits+Math.log2(ref.kl/pack.kl);
      q=qualityPrior(clamp(equivalent,1,cap));
      compared=true;
    }
  } else if (['abDeep','abNano','xlStd','xlGsq'].includes(pack.study)) {
    // Compare mixed recipes within the same nominal precision, reference
    // model and evaluation, including separate Xylolabs reference engines.
    // Use a log ratio so a twofold improvement balances a twofold loss.
    const family=Object.values(PACK[m]).filter(p=>p.study===pack.study && p.targets===pack.targets &&
      F[p.f].c===F[f].c && p.kl>0);
    if (family.length>1) {
      const center=median(family.map(p=>Math.log2(p.kl)));
      const delta=clamp(center-Math.log2(pack.kl),-1,1);
      q=.6*q+.4*qualityPrior(clamp(bits+delta,1,cap));
      compared=true;
    }
  } else if (pack.kl>0) {
    // Compare divergence only within the same checkpoint, reference and corpus.
    // A halving of KL carries at most one nominal precision step before blending.
    const peers = Object.values(PACK[m]).filter(p=>p.kl>0 && p.study===pack.study);
    const anchor = median(peers.filter(p=>F[p.f].c==='q4').map(p=>p.kl));
    if (anchor && peers.length>1) {
      const step = clamp(4+Math.log2(anchor/pack.kl),Math.max(1,bits-1),Math.min(cap,bits+1));
      // Meazzo tested just 69 positions and renormalized over BF16's top
      // 20 tokens. Use these as a small adjustment within this study.
      const blend=pack.study==='spark27' ? .15 : .4;
      q=(1-blend)*q+blend*qualityPrior(step);
      compared = true;
    }
  }
  const value = {q:clamp(q/qualityPrior(cap),0,1),compared,cap};
  qualityIndex.set(pack,value);
  return value;
}
// Bounded credit for independent reports in close Balanced comparisons.
// The scale is a preference, informed by median absolute log differences
// between studies. It changes only the ranking, never a displayed rate.
const repeatCredit = .16;
function rankPlan(p,goal='balanced',credit=repeatCredit) {
  if (p.place==='no' || p.conditional) return -Infinity;
  const weight = GOALS[goal].speed;
  // Compare a risk-adjusted speed. A sparse estimate is discounted farther
  // than an observed result, and extreme peaks have diminishing returns.
  const reliability=p.simple && goal==='balanced' && p.kind==='summary' ?
    credit*(1-1/Math.sqrt(p.report.n)) : 0;
  const conservative = p.kind==='estimate' ? p.tps*Math.pow(p.lo/p.tps,.38)
    : (p.kind==='range' ? p.lo : p.tps) * (p.report.codeOnly || p.report.extraction ? .8 : 1);
  const cautious=conservative*Math.exp(reliability);
  const pace = cautious/(cautious+18);
  // Keep some sensitivity to relative speed even above interactive rates.
  // A saturation curve alone treats 200 and 400 tok/s as almost identical.
  const relative=p.simple ? ({balanced:.18,speed:.70,quality:0})[goal] : 0;
  const speedUtility=(1-relative)*Math.log(pace)+relative*Math.log(cautious/18);
  const headroom = (p.place==='fit' ? p.fast : p.available)-p.need;
  const tight = p.place==='ssd' ? 0 : .04*clamp(1-headroom/Math.max(1,.06*p.need),0,1);
  const placement = p.place==='ssd' ? .12 : p.place==='ram' ? .025 : 0;
  const observed = p.kind==='estimate' ? 0 : p.kind==='range' ? .009 :
    (p.report.codeOnly || p.report.extraction || p.report.rows.every(r=>r.partialLog) ? .012 : .032)
      + (p.report.n>1 ? .006 : 0);
  const confidence = p.quality.compared ? .006 : 0;
  // In the simple comparison, require a meaningful advantage before taking
  // a prediction over a measured alternative. Keep the penalty small when
  // the user explicitly asks for precision. Never give any engine a bonus.
  const predictionRisk = p.simple && p.kind==='estimate' ?
    ({balanced:.14,speed:.10,quality:.025})[goal] : 0;
  // A weighted geometric mean keeps an unusably slow, high-precision
  // build from scoring well on precision alone. Allow low-bit alternatives.
  return weight*speedUtility + (1-weight)*Math.log(.15+.85*p.quality.q)
    + observed + confidence - tight - placement - predictionRisk;
}
function comparisonAllocation(t,h,m,f,e,extra=0) {
  // RAM is an illustration for the memory bar, never part of the lookup.
  // Keep one fixed reference for predictions. If a real split needs more
  // host space, show its larger budget instead of hiding the measurement.
  const allocate=r=>allocation(t,h,m,f,e,r,4096,extra);
  let p=allocate(f==='kmx40' ? 192 : referenceRam(t,h));
  // Some servers can evict KV pages and leave a bundled drafter unloaded.
  // Permit a published high-water mark only for the named undrafted run.
  // Keep the generic reserve everywhere else, including Advanced.
  if (t==='gpu' && p.why==='size' && !extra && p.weights<=p.fast) {
    const measured=byTuple.get(tupleKey(p))?.filter(r=>r.labAutoKV && !r.draft && usableTiming(r) &&
      !r.offload && !r.ssdExperts && r.labPeak>0 && r.labPeak/1024<=p.fast && r.labPeak/1024>=p.weights);
    if (measured?.length) {
      const peak=Math.max(...measured.map(r=>r.labPeak))/1024;
      p={...p,place:'fit',conditional:true,why:'custom',reason:'Tested with automatic cache placement and drafting off',
        observedPeak:peak,estimatedNeed:p.need,need:peak,referenceLimit:p.fast,kvMode:'INT8'};
    }
  }
  if (t==='mac' && p.why==='size' && p.need<=p.ram-4 &&
      byTuple.get(tupleKey(p))?.some(r=>r.listing && usableTiming(r))) {
    p={...p,place:'fit',conditional:true,referenceLimit:p.fast,fast:p.need,available:p.need,
      why:'custom',reason:'Above the default shared memory budget'};
  }
  if ((p.why==='size' || p.place==='ssd') && (p.second || t==='cpu')) {
    const rows=byTuple.get(tupleKey(p))?.filter(usableTiming) || [];
    if (rows.some(r=>!r.ssdExperts)) {
      const observed=rows.map(r=>r.ram).filter(Number.isFinite);
      for (const r of [...new Set([...ramOptions(t,h),...observed])].sort((a,b)=>a-b)) {
        if (r<=p.ram) continue;
        const next=allocate(r);
        if (next.place==='ram' || next.place==='fit') {
          p=next;
          break;
        }
      }
    }
  }
  return Object.assign(p,{simple:true});
}
function preferAssisted({plain,assisted,simple}) {
  if (!plain) return true;
  // NInfer-all published a second sweep with the runtime defaults.
  // Never infer a drafting gain by contrasting a December 16 INT8
  // technical prompt against a December 28 guide, or disk against RAM.
  if (plain.rows.every(r=>r.niRun) && assisted.rows.every(r=>r.niRun)) {
    const priority=r=>2*Number(!r.earlier)+Number(!r.ssdExperts);
    const first=priority(plain.rows[0]), next=priority(assisted.rows[0]);
    if (first!==next) return next>first;
  }
  // Avoid concluding that speculation helped by comparing a long extraction
  // or a code benchmark to ordinary chat. Keep both sets of timings visible.
  if (simple) {
    const priority=r=>2*Number(r.extraction || r.codeOnly)+Number(r.longOnly);
    if (priority(assisted)!==priority(plain)) return priority(assisted)<priority(plain);
    if (plain.rangeOnly && !assisted.rangeOnly) return true;
  }
  return assisted.codeOnly===plain.codeOnly &&
    (!assisted.kvType || !plain.kvType || assisted.kvType===plain.kvType) &&
    (assisted.rangeOnly ? assisted.lo : assisted.tps)>plain.tps;
}
function plan(t,h,m,f,e,ram,depth=4096,allowDraft=false,simple=false) {
  const layout = depth>8192 && e==='llama' ? measuredLayouts.get([h,m,e,f,depth].join('/')) : null;
  const allocate = bytes=>simple ? comparisonAllocation(t,h,m,f,e,bytes) : allocation(t,h,m,f,e,ram,depth,bytes,layout);
  const p = allocate(0);
  if (p.place==='no') return p;
  // A field failure can happen even when the static budget fits. Retain the
  // conditional decode estimate but require a manual choice for those cases.
  if (fieldCases.has(caseKey(p))) {
    p.caution = fieldNotes(p).find(r=>r.caution);
    if (p.caution) p.conditional=true;
  }
  p.plain = reported(p);
  p.assisted = reported(p,true);
  // Pulsar's released path uses a matched drafter. Without a timing its
  // projection gets no speculative multiplier and is left out of auto picks.
  p.draft = !!p.assisted && (e==='pulsar' || ((simple || allowDraft) && preferAssisted(p)));
  if (p.draft && e!=='pulsar') {
    const index = p.assisted.rows[0].companion;
    const companion = index!=null && p.assisted.rows.every(r=>r.companion===index) ?
      companionsOf(e,m)[index] : null;
    // Strata's Qwen4 loader converts the 790 MB DFlash2 download into a
    // 222.7 MB selector pack. Only the latter counts against active memory.
    const repack = companion?.[0]==='DFlash2' &&
      ({'strata/qwen4':222700000, 'abyss/ink':526000000})[e+'/'+m];
    const extra = repack || companion?.[4] || PACK[m][f].draftSize || p.embeddedDraft;
    if (extra) {
      const withDraft = allocate(extra);
      if (p.assisted.rows.every(r=>matchesReport(withDraft,r))) {
        Object.assign(p,withDraft,{companion});
        if (repack) p.size+=(companion[4]-extra)/1e9;
        // hf download also brings the separate MTP file even when the
        // measured vLLM configuration loads DFlash2 instead.
        if (companion && e==='vllm' && PACK[m][f].draftSize)
          p.size+=PACK[m][f].draftSize/1e9;
      } else p.draft = false;
    }
  }
  p.report = p.draft ? p.assisted : p.plain;
  p.tuned = !!p.report?.tuned;
  if (p.report) {
    const a = p.report, points = a.rows.filter(r=>!r.onlyRange);
    p.kind = a.rangeOnly ? 'range' : points.length>1 ? 'summary' : 'report';
    p.tps = a.tps;
    p.lo = a.lo;
    p.hi = a.hi;
  } else {
    p.kind = 'estimate';
    const baseline=simple && t==='mac' ? estimateMacSpeed(p) : projectSpeed(p);
    const withDraft=simple && p.embeddedDraft ? allocate(p.embeddedDraft) : p;
    const assisted=simple && !p.assisted && draftProjection(withDraft,baseline);
    if (assisted && withDraft!==p) Object.assign(p,withDraft);
    p.prediction = assisted || baseline;
    p.draft=!!assisted;
    p.tuned = !!p.prediction.anchor?.tuned;
    p.tps = p.prediction.tps;
    p.lo = p.prediction.lo;
    p.hi = p.prediction.hi;
  }
  p.quality = fidelity(m,f);
  p.manual = p.conditional || (e==='pulsar' && (!p.draft || (!simple && !allowDraft)));
  return p;
}
function comparePlans(a,b,goal='balanced') {
  const score = rankPlan(b,goal)-rankPlan(a,goal);
  return score || a.size-b.size || TYPES[a.t].eng.indexOf(a.e)-TYPES[b.t].eng.indexOf(b.e)
    || a.f.localeCompare(b.f);
}
// Surface manual-only and blocked paths for inspection, with no automatic
// switch to a similar architecture, a cloud model or another precision.
function evaluateModel(t,h,m,ram,depth=4096,goal='balanced',allowDraft=false,simple=false) {
  const choices = {};
  let best = null;
  for (const e of enginesOf(t,h)) {
    const list = formatsOf(e,m,h).map(f=>plan(t,h,m,f,e,ram,depth,allowDraft,simple));
    const order = (a,b)=>comparePlans(a,b,goal);
    const ready = list.filter(p=>p.place!=='no' && !p.manual);
    const top = ready.sort(order)[0];
    if (top && (!best || order(top,best)<0)) best = top;
    const selected = top || list.find(p=>p.place!=='no') || list[0] || allocation(t,h,m,null,e,ram,depth);
    if (simple) selected.simple=true;
    choices[e] = {list,top,selected};
  }
  const all = Object.values(choices).map(c=>c.selected);
  const fallback = all.find(p=>p.place!=='no') ||
    all.filter(p=>p.f).sort((a,b)=>a.need-b.need)[0] || all[0];
  return {best,choices,fallback};
}
function compareModel(t,h,m,goal='balanced') {
  return evaluateModel(t,h,m,referenceRam(t,h),4096,goal,true,true);
}

// Apply before the width slider so a nearby estimate never masks a
// published result. A missing report says nothing about model support.
function reportedComparison(all,goal='balanced') {
  const choices={}, winners=[];
  for (const [e,c] of Object.entries(all.choices)) {
    const list=c.list.filter(p=>p.report && p.place!=='no');
    const top=list.filter(p=>!p.manual).sort((a,b)=>comparePlans(a,b,goal))[0];
    if (top) winners.push(top);
    const {t,h,m,ram,depth}=c.selected;
    const selected=top || list[0] || {t,h,m,e,ram,depth,f:null,simple:true,place:'no',why:'reports',
      reason:'No published speed matches this selection. Clear Reported only to include estimates.',tps:null};
    choices[e]={list,top,selected};
  }
  const best=winners.sort((a,b)=>comparePlans(a,b,goal))[0]||null;
  const items=Object.values(choices).map(c=>c.selected);
  return {best,choices,fallback:best||items.find(p=>p.report)||items[0]};
}

// The chart's continuous slider describes typical GGUF sizes relative to FP16.
// It is only a guide. Rings and recommendations always use real catalog entries.
const RATIO = [[1,.113],[2,.182],[3,.239],[4,.303],[5,.364],[6,.402],[8,.53],[16,1]];
function fileRatio(bits) {
  const i = Math.max(1,RATIO.findIndex(r=>r[0]>=bits)), [a,b]=[RATIO[i-1],RATIO[i]];
  return a[1]+(b[1]-a[1])*(bits-a[0])/(b[0]-a[0]);
}
function limits(t,h,ram,bits,depth) {
  const host = hostBudget(capacity(h,ram));
  const fast = HW[h]?.use ?? host;
  const cache = median(PICK.map(m=>kvCache(m,depth)));
  const overhead = cache+(HW[h] ? 1.05 : .65);
  const perBillion = 2e9*fileRatio(bits)*1.018/GiB;
  const maximum = budget => Math.max(0,budget-overhead)/perBillion;
  return [maximum(fast), t==='ssd' ? Infinity : maximum(fast+(t==='gpu'?host:0))];
}
const nominalBits = p => Q[F[p.f].c];
function nearestWidth(packs,bits) {
  let width;
  for (const p of packs) {
    const n=nominalBits(p), delta=Math.abs(n-bits)-Math.abs(width-bits);
    if (width===undefined || delta<0 || (delta===0 && n>width)) width=n;
  }
  return width;
}
// Resolve precision before considering fit. A 16-bit build that does not fit
// must never inherit the green ring or the speed of a smaller 4-bit build.
function atPrecision(all,bits,goal) {
  const choices={}, order=(a,b)=>comparePlans(a,b,goal);
  const target=nearestWidth(Object.values(all.choices).flatMap(c=>c.list),bits);
  if (target===undefined) return all;
  const candidates=[];
  for (const [e,c] of Object.entries(all.choices)) {
    if (!c.list.length) { choices[e]=c; continue; }
    const width=nearestWidth(c.list,bits);
    const group=c.list.filter(p=>nominalBits(p)===width);
    const top=group.filter(p=>p.place!=='no' && !p.manual).sort(order)[0];
    const selected=top || group.find(p=>p.place!=='no') || group.reduce((a,b)=>a.need<=b.need?a:b);
    choices[e]={list:c.list,top,selected};
    if (width===target) candidates.push(selected);
  }
  const best=candidates.filter(p=>p.place!=='no'&&!p.manual).sort(order)[0] || null;
  const fallback=best || candidates.find(p=>p.place!=='no') || candidates.reduce((a,b)=>a.need<=b.need?a:b);
  return {best,choices,fallback,target};
}

// Fragment links work when served under the repository's GitHub Pages path.
// The audit pins a build. Copied links also remember automatic selection
// and the current view so comparisons remain interactive after opening.
const siteURL='https://fenix-okami.github.io/local-llm-simulator/';
const packDetailsURL = r => r.pr ? 'https://github.com/jesdga95/basalt/pull/'+r.pr : r.packRef || '';
function setupLink(p,s={},base=siteURL) {
  const values={device:p.h,ram:p.simple?null:capacity(p.h,p.ram),model:p.m,engine:p.e,build:p.f,context:p.simple?null:p.depth,
    goal:s.goal!=='balanced'?s.goal:null,draft:!p.simple&&(s.allowDraft??p.draft)?1:null,
    bits:s.autoBits?null:s.bits,pin:s.pin===null?0:null,auto:s.force===null?1:null,
    reported:p.simple && s.onlyReports?1:null,
    view:s.view==='grid'?'grid':null,tab:s.tab,bench:s.tab==='bench'?s.b:null,os:s.tab==='setup'?s.os:null};
  return base+'#'+Object.entries(values).filter(([,v])=>v!=null)
    .map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
}

const promptTier = r=>r.tier ? (r.ctx===1048576?'1M':r.ctx/1024+'K') : r.promptTier || '';
// Shared by the in-browser CSV and the independent audit export.
function reportRows() {
  return [
    ['Device','RAM (GB)','Model','Engine','Tested build','Quantization','Generation tok/s','Range low','Range high','Prefill tok/s','Context','Drafting','Conditions','Advanced exclusion reason','Source','Source URL','Trial','Reviewed file','Study group','Attribution','Build ID','Workload','Expert cache MiB','Draft file','Source key','llama.cpp KV type','Exact host RAM required for lookup table','Legacy dense mask',
      'Peak VRAM MiB','Reported KV MiB','Resident KV tokens','DwarfStar cache slots','Forced split',
      'Eligible for simple comparison','Prose tok/s','Quant as reported','Visible host GiB','Draft acceptance %','Pack source',
      'Community commit','Verified release commit','Reported tier','Temperature','Release notes line',
      'Reported model name','GPU cores','Benchmark date','Original report URL','KV KiB per token','Fixed state MiB',
      'Structured tok/s','Prefill 16K tok/s','Prefill 64K tok/s','Weighted decode tok/s','Benchmark preset','CPU expert layers',
      'Peak server MiB','CPU decoder blocks','Draft type','Draft maximum','All layers on GPU',
      'Output tokens','Reported window','Separate prefill tokens','Reported peak VRAM GB',
      'LocalMaxxing prompt','Reported model revision','Reported KV type','Prefill 32K tok/s','Expert offload enabled','Trials',
      'First output (s)','Perplexity','Test VRAM budget (GB)','Host CPU','Hardware note','Earlier test','Other protocol'],
    ...EVIDENCE.map(r=>[name(r.h),r.ram,MODELS[r.m].n,ENG[r.e]?.n||r.runtime,r.ver,F[r.f]?.n||r.quant,
      r.onlyRange ? '' : r.tps,r.range?.[0],r.range?.[1],r.pp,r.ctx,r.draft?'Assisted':'Base or unspecified',r.test,
      r.reason || (r.peak?'Peak':r.work==='structured'?'Structured output':''),...SRC[r.src],r.id,
      reportFile(r),studyOf(r),'https://github.com/Fenix-Okami/local-llm-simulator/blob/main/AUDIT.md#credits',
      r.f?r.m+'/'+r.f:'',r.work,r.expertMiB,r.companion!=null?companionURL(companionsOf(r.e,r.m)[r.companion]):'',r.src,r.e==='llama'?r.kvType:'',!!r.hostTable,!!r.denseMask,
      r.peakMiB,r.kvMiB,r.kvResident,r.slots,!!r.offload,usableTiming(r),r.prose,r.reportedQuant,r.hostGiB,r.accept,
      packDetailsURL(r),r.commit,onRelease(r)?ENG[r.e].commit:'',promptTier(r),r.temp,r.tableLine,r.reportedModel,r.cores,r.date,r.reportOrigin,
      r.kvKiB,r.stateMiB,r.structured,r.pp16,r.pp64,r.weighted,r.community?'community-1':r.preset,r.cpuMoe,
      r.serverMiB,r.hostBlocks,r.draftSpec||r.method,r.draftSteps||r.methodSteps,r.fullGPU,
      r.outputTokens,r.window,r.ppTokens,r.peakGB,
      r.localmaxxing ? (r.canonical ? (r.work==='coding'?'code-v1':'reasoning-v1') :
        r.work==='extended'?'extended':'unverified') : '',
      r.revision,r.kvType,r.pp32,r.expertOffload,r.trials,r.firstText,r.perplexity,r.limitGB,r.hostCPU,
      r.hardwareNote,r.earlier,r.otherProtocol])
  ];
}

// The default browser download and offline audit use exactly the same rows.
// A measured interval has no published point value. Its midpoint is for
// playback only, so it stays out of the decode column.
const combinationHeader=['Device','Model','Engine','Quantization','Build ID','Placement','Reason',
  'Speed basis','Decode tok/s','Low','High','Prose tok/s','Drafting','Primary runs','Study groups',
  'Manual only','Download GB','Working GiB','Weight URL','Speed sources','Reports CSV rows',
  'Release chat tok/s','Release prose tok/s','Release reports CSV rows','Projection devices',
  'Projection reports CSV rows','Base estimate tok/s','Release decode tok/s','Release workload','Draft method','Open setup'];
const sourceRow = new Map(EVIDENCE.map((r,i)=>[r,i+2]));
function combinationRow(p) {
  const rows=p.report?.rows||[], no=p.place==='no';
  const release=releaseSample(p), peers=p.prediction?.peers||[];
  const chat=release?.rows.every(r=>r.work==='conversation');
  return [name(p.h),MODELS[p.m].n,ENG[p.e].n,F[p.f].n,p.m+'/'+p.f,p.place,p.reason,
    p.kind,!no && p.kind!=='range'?+p.tps.toFixed(5):'',no?'':+p.lo.toFixed(5),no?'':+p.hi.toFixed(5),
    p.report?.prose==null?'':+p.report.prose.toFixed(5),no?'':p.draft,rows.length,p.report?.n||0,
    !!p.manual,+p.size.toFixed(3),+p.need.toFixed(3),fileURL(PACK[p.m][p.f]),
    [...new Set(rows.map(r=>SRC[r.src][1]))].join(' '),rows.map(r=>sourceRow.get(r)).join(' '),
    chat ? +release.tps.toFixed(5) : '',release?.prose==null?'':+release.prose.toFixed(5),
    release?.rows.map(r=>sourceRow.get(r)).join(' '),peers.map(p=>name(p.h)).join(' / '),
    peers.flatMap(x=>x.rows.map(r=>sourceRow.get(r))).join(' '),peers.length?+p.prediction.base.toFixed(5):'',
    release?.tps==null?'':+release.tps.toFixed(5),release?[...new Set(release.rows.map(r=>r.work||'unspecified'))].join(' / '):'',
    p.report?.method,setupLink(p,{tab:'src'})];
}
