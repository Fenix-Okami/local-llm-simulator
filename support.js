// A capability audit, not a claim that every listed combination has been run.
// Release and source links refer to the reviewed revisions, never a moving main.
const AS_OF = '2027-01-02';
// Names accepted by the respective Strata launch catalogs.
const STRATA_MODELS = {
  nano:{scnano:'Compact',sunano:'Ultra',gsiq2s:'GSQ-RCO-IQ2_S',gsiq2xs:'GSQ-RCO-IQ2_XS',
    gsstd2xxs:'GSQ-RCO-IQ2_XXS',gsstd3xxs:'GSQ-RCO-IQ3_XXS',gsiq3s:'GSQ-RCO-IQ3_S'},
  muse30:{gsiq2s:'GSQ-RCO-IQ2_S',gsiq2xs:'GSQ-RCO-IQ2_XS',gsstd3xxs:'GSQ-RCO-IQ3_XXS',gsiq3s:'GSQ-RCO-IQ3_S'}
};
const ENG = {
  llama: {
    n:'llama.cpp', repo:'ggml-org/llama.cpp', ref:'v1.3.0', date:'2026-12-31',
    docs:['src/llama-arch.cpp','tools/quantize/README.md','src/llama-model.cpp','docs/moe-cache.md','docs/speculative.md'],
    t:'GGUF on CPU or GPU', note:'Keep every numbered shard together. The loader can split layers, map large tables on demand and cache experts. The disk-backed expert cache needs a GPU and unlocked memory mapping.'
  },
  ik: {
    n:'ik_llama.cpp', repo:'ikawrakow/ik_llama.cpp', ref:'08f38a355e4941ccb0817609686024f29e8816a1', date:'2027-01-02',
    docs:['README.md','src/llama-arch.cpp'], t:'CPU and CUDA kernels',
    note:'Use AVX2 or newer, ARM NEON or CUDA. The fork has its own IQ_K formats and warns against Unsloth _XL files. Its Metal and Vulkan paths are outside this audit.'
  },
  ollama: {
    n:'Ollama', repo:'ollama/ollama', ref:'v0.40.26', date:'2026-12-24',
    docs:['docs/gpu.mdx','docs/import.mdx','server/sched.go','cmake/mlx/CMakePresets.json','mlxrunner/model/qwen4_exp/ple_host.go','mlxrunner/model/deepseek_v41/engram_host.go'], t:'Local library tags',
    note:'Local tags can change. GGUF and Safetensors use different runners. The MLX profile covers Apple silicon and supported CUDA 13 installations. Equivalent weight payloads are grouped.'
  },
  vllm: {
    n:'vLLM', repo:'vllm-project/vllm', ref:'v0.36.0', date:'2026-12-25',
    docs:['vllm/model_executor/models/registry.py','docs/features/quantization/README.md','vllm/model_executor/layers/quantization/__init__.py'],
    t:'CUDA serving', note:'Single-GPU CUDA profile with a short context. Weight-only INT4, FP8, MXFP4 and ModelOpt NVFP4 have different kernel requirements. Multi-user throughput is excluded.'
  },
  exl: {
    n:'ExLlamaV3', repo:'turboderp-org/exllamav3', ref:'v1.8.0', date:'2027-01-02',
    docs:['README.md','exllamav3/architecture/architectures.py','doc/convert.md'], t:'EXL3 checkpoints',
    note:'Download the exact EXL3 branch. The rate is in bits per weight. Some branches use different output-head or lookup-table precision. MoE experts can move to the CPU.'
  },
  mlx: {
    n:'MLX-LM', repo:'ml-explore/mlx-lm', ref:'v0.32.2', date:'2026-10-16',
    docs:['mlx_lm/models','mlx_lm/utils.py','mlx_lm/models/gemma4.py','mlx_lm/models/gemma4_text.py'], t:'Apple silicon',
    note:'This is the released MLX-LM text loader. The format needs a matching model module. Separate MLX-VLM and oMLX runs have their own runtime and settings.'
  },
  omlx: {
    n:'oMLX', repo:'jundot/omlx', ref:'v0.8.10rc1', stable:'v0.8.9', date:'2027-01-01',
    docs:['README.md','omlx/patches','omlx/patches/mlx_vlm_qwen4_exp_compat/residency.py','omlx/model_settings.py'], t:'Mixed precision on Mac',
    note:'The current release candidate includes patches for newer architectures. The last stable release is v0.8.9. Match the oQ recipe, including its suffix, before comparing results.'
  },
  pulsar: {
    n:'Pulsar', repo:'loopai-hq/pulsar', ref:'v1.6.3', date:'2027-01-01',
    docs:['README.md','docs/BENCHMARKS.md'], t:'Drafting on Mac',
    note:'M3 or newer and macOS 26.4 or later. Use the listed checkpoint and its matched drafter. The single-request result can vary substantially between code and prose.'
  },
  strata: {
    n:'Strata', repo:'Niko1221/Strata', ref:'v0.2.49', date:'2027-01-01',
    docs:['docs/MODELS.md','docs/DETAILS.md','docs/COMMUNITY_BENCHMARKS.md','tools/release_grid/models.lock.json',
      'terminal/data/qwen4-builds.json','terminal/strata_control/qwen4_family.py','docs/QWEN4_35B.md',
      'terminal/setup.py','terminal/strata_control/mac_fit.py','docs/MAC.md','docs/GYRO.md','docs/QUANTS.md','docs/NVFP4.md',
      'docs/MUSE_GLIMMER.md','docs/NEMOCHONK.md','terminal/strata_control/nemochonk_family.py',
      'terminal/strata_control/glimmer_family.py','terminal/strata_cli/launch/settings.py',
      'terminal/strata_cli/launch/cmd.py'], t:'Mixtures in GPU and RAM',
    note:'Choose a native pack or a listed GGUF in setup. GSQ-RCO builds can need a separate lookup table. Qwen3.6 uses the MTP build on NVIDIA or AMD.'
  },
  abyss: {
    n:'Abyss', repo:'zephel01/Abyss', ref:'v1.3.338', date:'2027-01-02',
    commit:'a4f3bcc974c09dcc47628761b8b7e703bc347d13',
    docs:['docs/MODELS.md','tools/abyss_setup.py','README.md','docs/MANUAL.md','docs/DGX-SPARK.md',
      'docs/SMALL-VRAM.md','docs/amd/README.md','docs/deepseek41/README.md','docs/qwen38/README.md','docs/WINDOWS.md',
      'tools/dense_overlay.py','tools/iq_pack.py','CHANGELOG.md'],
    t:'GPU, RAM and NVMe expert cache',
    note:'Keeps frequently used experts on the GPU and reads others from RAM or NVMe. Check the exact installer preset. When weights spill to disk, some presets skip experts to speed up generation.'
  },
  atomic: {
    n:'Atomic Engine', repo:'AtomicBot-ai/atomic-engine', ref:'atomic-v0.1.66-r24', date:'2027-01-01',
    commit:'7e54cce8b0fa5828986a49d7c2e3695857c7f4c6',
    docs:['README.md','docs/QWEN4_NATIVE.md','docs/QWEN4_POLY.md','docs/MUSE_GLIMMER.md','docs/models/qwen4.md',
      'docs/models/qwen36.md','docs/models/inkling.md','docs/models/gemma4.md','docs/models/glm.md','docs/models/ds41-r2.md',
      'terminal/setup.py','docs/BACKENDS.md','docs/ds41-r2-weights.json','tools/muse_auto.py'], t:'CUDA and Metal expert cache',
    note:'The native worker can keep active experts on the GPU and fetch others as needed. On Qwen4, keep the original and MTP-v2 files separate. Follow the model guide for draft and selector files.'
  },
  basalt: {
    n:'Basalt', repo:'jesdga95/basalt', ref:'v0.12.0', date:'2026-12-28',
    commit:'09a63c28966a905ba28752d74fd99a7ce970c961',
    docs:['README.md','docs/models/index.md','docs/arm64.md','docs/models/museglimmer.md',
      'docs/models/qwen38-flash-next.md','docs/models/mistral5.md','docs/models/deepseek41.md',
      'docs/models/qwen38-27b.md','docs/models/glm-5-3-flash.md','docs/models/qwen4-35b-a3b.md',
      'docs/models/gemma4.md','docs/models/inkling2.md','include/basalt/core/model_format.hpp',
      'docs/model-file/qwen4-35b-a3b.md','tools/convert/convert.py','tools/convert/model_sections.py'], t:'Blackwell and Spark',
    note:'Requires Blackwell SM 120 or 121. Use a .basalt pack with its bundled drafters. Local conversions are labeled separately. Qwen3.6 is a deprecated opt-in.'
  },
  ada: {
    n:'Basalt-Ada', repo:'KurrynDev13/Basalt-Ada', ref:'v0.12.0-ada.4', date:'2027-01-02',
    docs:['README.md','docs/models/index.md','docs/models/museglimmer.md','docs/models/qwen4-35b-a3b.md',
      'docs/models/qwen38-flash-next.md','docs/models/mistral5.md','docs/models/deepseek41.md',
      'docs/models/qwen38-27b.md','docs/models/glm-5-3-flash.md'], t:'Ada graphics cards',
    note:'This fork targets Ada SM 89. It has its own kernels for Basalt packs. Speeds from the Blackwell build are kept separate.'
  },
  maya: {
    n:'Project Maya', repo:'mw00/MayaEngine', ref:'v2.0.3', date:'2027-01-01',
    docs:['docs/MODELS.md','maya_app/install/_hf_catalog.py','docs/MEMORY.md','docs/LEGACY_MODELS.md','models/production-catalogue.json'], t:'Maya tiers and FITQ',
    note:'Use Maya Core 2 and its matching tier, tokenizer and companions. Older Flash-Next results used the retired runtime.'
  },
  mag: {
    n:'Magnitude', repo:'magnitudedev/magnitude', ref:'@magnitudedev/cli@0.3.60', date:'2026-12-30',
    docs:['inference/catalog/models.json','docs/models.mdx'], t:'GGUF across memory tiers',
    note:'The engine lists supported GGUF families and can move experts between the GPU, RAM and disk. Run its local assessment for a final fit check.'
  },
  ds4: {
    n:'DwarfStar', repo:'antirez/ds4', ref:'18495dccf94a1f15c5e3442437dcfc01f1649859', date:'2026-12-30',
    docs:['docs/MODELS.md','download_model.sh','docs/SSD_STREAMING.md','gguf-tools/ds41-fit/README.md','docs/DGX_SPARK.md','docs/MISTRAL5.md','docs/QWEN38_FLASH_NEXT.md'], t:'Custom GGUF layouts',
    note:'Use the named DwarfStar downloads. TQ2 needs a recent build. DeepSeek V4.1 can stream on one Spark. Qwen4 expert streaming requires Metal. Flash-Next uses older files. The GLM FP8 archive has no inference path.'
  },
  colibri: {
    n:'Colibri', repo:'JustVugg/colibri', ref:'v2.5.0', date:'2026-12-28',
    docs:['README.md','docs/benchmarks.md','docs/kimi_k3.md','docs/qwen36.md','docs/qwen38.md','docs/inkling.md','docs/nemochonk.md','c/tools/convert_nemochonk_int4.py'], t:'Stream from NVMe',
    note:'Uses model-specific readers on CPU, Metal, Vulkan or CUDA. Large mixtures can read experts from local storage. The original Kimi K3.1 Pro checkpoint needs about 1.56 TB.'
  },
  ninfer: {
    n:'NInfer-all', repo:'iamwavecut/ninfer-all', ref:'2027-01-02.8', date:'2027-01-02',
    commit:'30c8c028e1118f7eb787194aa976e7099753b6a1',
    docs:['docs/models.md','docs/gpus.md','docs/serving.md','catalog/models.json','docs/memory.md',
      'docs/gpu-comparison.md','docs/performance/gpu-comparison-2026-12.md','docs/qwen4-validation.md',
      'docs/qwen4-35b-a3b.md','docs/server-options.md','docs/performance/methodology.md',
      'docs/muse-glimmer.md','docs/mistral5.md','docs/performance/field-reports.md',
      'docs/release-archive-linux.md','docs/release-archive-windows.md','site/logo.svg'],
    t:'Native CUDA files',
    note:'NInfer-all loads its own .ninfer files. Some models use a second lookup table. The server selects a draft method and can move routed experts to RAM or disk.'
  },
  infer: {
    n:'InferSSD', repo:'wici-ai/inferssd', ref:'261229.900', date:'2026-12-29',
    docs:['docs/models/compatibility.md','README.md','docs/models/deepseek-v41-engram.md'], t:'Cache routed experts',
    note:'Supports native GGUF loaders. Expert streaming applies to mixtures. Dense models in this profile need enough RAM or GPU memory for the weights.'
  }
};
// A single manual layout for Kimi. The upstream Colibri loader retains its
// own release, setup steps and measurements for the unsplit checkpoint.
const COLIBRI_R40 = {
  n:'Colibri · CyberRSR Windows fork', repo:'CyberRSR/colibri', ref:'kimi-k31-pro-4090-r40',
  commit:'b2b2f9bc6f67ecddf9ac8ed67b57ce19fe465755', date:'2027-01-01',
  docs:['docs/kimi_k31_4090.md','docs/experiments/kimi-k31-coding-r40/README.md',
    'docs/experiments/kimi-k31-coding-r40/speed.csv','docs/experiments/kimi-k31-coding-r34/README.md',
    'c/tools/k3_download.py','c/tools/start_kimi_k31_pro_4090.ps1','c/tools/k38_pack.py']
};
const versionOf = e => {
  const r = ENG[e].ref;
  return r.startsWith('@') ? r.slice(r.lastIndexOf('@')+1) : r.length === 40 ? r.slice(0,8) : r;
};
const releaseURL = (e, ref = ENG[e].ref) =>
  'https://github.com/' + ENG[e].repo + (ref.length === 40 ? '/commit/' : '/releases/tag/') + ref;
const docsURL = (e, file = ENG[e].docs[0]) =>
  'https://github.com/' + ENG[e].repo + (/\.[a-z]+$/.test(file) ? '/blob/' : '/tree/') + ENG[e].ref + '/' + file;
const classOf = bits => Object.keys(Q).reduce((a,b) => Math.abs(Q[b]-bits) < Math.abs(Q[a]-bits) ? b : a);
const F = Object.fromEntries(Object.entries(FORMATS).map(([id,[n,bits,family]]) =>
  [id, {n,bits,family,c:classOf(bits)}]));
const PACK = Object.fromEntries(PICK.map(m => [m, Object.fromEntries(
  Object.entries(BUILDS[m]).map(([f,[engines,bytes,repo,file,details = {}]]) => [f, {
    m, f, engines:engines.split(' '), bytes, repo, file, ...details, lazy:details.lazy?.split(' ') || []
  }])
)]));
function fileURL(pack, companion = false) {
  if (pack.repo === 'ollama') return 'https://ollama.com/library/'+pack.file;
  const source = companion && pack.extraRepo || pack.repo;
  const [repo] = source.split('@');
  const path = companion ? pack.extra : pack.file;
  const base = 'https://huggingface.co/'+repo+'/';
  return base+(path ? 'blob/' : 'tree/')+REVISIONS[source]+(path ? '/'+path.split('/').map(encodeURIComponent).join('/') : '');
}
// The STQ DFlash 2 loader landed after v0.12.0. Keep these downloads
// independent of the standard STQ weights and the released engine matrix.
const previewURL = pack => fileURL({...pack,file:pack.preview.file});
const packCard = pack => fileURL({...pack,file:'README.md'});
function reportFile(r) {
  const pack = PACK[r.m]?.[r.f];
  if (r.preview) return previewURL(PACK[r.m][r.preview]);
  return pack ? fileURL(pack) : '';
}
// Paired lookup tables use pack.extra, even if the first filename contains
// "-00001-of-00002". Only expand explicitly counted multipart weights.
function weightParts(pack) {
  if (pack.members) return pack.members;
  if (!pack.file) return [];
  if (pack.count>1 && pack.file.endsWith('-01.basalt'))
    return Array.from({length:pack.count},(_,i)=>pack.file.slice(0,-9)+String(i+1).padStart(2,'0')+'.basalt');
  return Array.from({length:pack.count||1},(_,i)=>
    pack.file.replace('-00001-of-','-'+String(i+1).padStart(5,'0')+'-of-'));
}
const companionsOf = (e,m) => COMPANIONS[e+'/'+m] || [];
const companionURL = ([,repo,revision,file]) => 'https://huggingface.co/'+repo+'/blob/'+revision+'/'+file.split('/').map(encodeURIComponent).join('/');
const sizeOf = (m,f) => PACK[m]?.[f]?.bytes / 1e9;
const keyOf = h => Object.keys(TYPES).find(t => TYPES[t].dev.includes(h));
const GEFORCE50 = GPU_FAMILIES.desktop;
const MOBILE_GPUS = [...GPU_FAMILIES.laptop,...GPU_FAMILIES.mobilePro];
const ADA_GPUS = [...GPU_FAMILIES.ada,'laptop4070','ada2000','ada6000'];
const BLACKWELL = [...GEFORCE50,...MOBILE_GPUS.filter(h=>!ADA_GPUS.includes(h)),
  ...GPU_FAMILIES.pro.filter(h=>h.startsWith('pro')),'spark'];
const ADA_PLUS = [...ADA_GPUS,...BLACKWELL];
const platformReason = (t,h,e) => {
  if (e==='ninfer' && h==='spark') return 'NInfer-all has no SM 12.1 build for GB10.';
  if (!TYPES[t]?.dev.includes(h) || !TYPES[t].eng.includes(e)) return 'No reviewed backend for this hardware class.';
  if (e === 'basalt' && !BLACKWELL.includes(h)) return 'Requires a Blackwell GPU.';
  if (e === 'ada' && !ADA_GPUS.includes(h)) return 'Requires an Ada GPU.';
  if (e === 'ds4' && t === 'gpu' && !ADA_PLUS.includes(h)) return 'This CUDA profile starts with Ada.';
  if (e === 'vllm' && h === 'halo') return 'This serving profile uses CUDA.';
  if (e === 'ik' && h === 'halo') return 'Only the CPU and CUDA paths are reviewed for this fork.';
  if (e === 'atomic' && h === 'halo') return 'The reviewed native worker uses CUDA or Apple Metal.';
  if (e === 'maya' && h === 'spark') return 'The reviewed Core 2 Linux packages require x86-64. The Spark run uses an earlier engine.';
  return '';
};
const enginesOf = (t,h) => TYPES[t].eng.filter(e => !platformReason(t,h,e));
function familyReason(e,m,h) {
  if (e==='abyss' && h==='spark' && !['flash','glm'].includes(m))
    return 'The Spark guide covers Flash-Next and GLM-5.3 Flash. Its DeepSeek V4.1 tests used an earlier checkpoint.';
  if (e==='abyss' && h==='halo' && !['glm','flash','muse30'].includes(m))
    return 'This profile covers the reviewed AMD families on the experimental Radeon backend.';
  if (e==='atomic' && h==='spark' && !['qwen4','muse30'].includes(m))
    return 'Only Qwen4 and Muse Glimmer were verified with the ARM64 CUDA worker.';
  if (e==='atomic' && m==='glm' && HW[h]?.v==='NVIDIA' && HW[h].mem<16)
    return 'The GLM installer reserves about 12 GiB beside the expert cache. Use a larger GPU.';
  if (e==='atomic' && m==='ds41' && HW[h]?.v==='Apple') return 'The DeepSeek V4.1 worker requires CUDA 13.';
  if (e==='atomic' && m==='flash') return 'The release delegates Flash-Next to a separate upstream worker.';
  if (e==='atomic' && m==='nano') return 'The listed Nano checkpoint is the NemoChonk preview. Match the exact published weights.';
  if (e === 'strata' && m === 'q36' && HW[h]?.v === 'Apple') return 'Strata lists NVIDIA and AMD only for Qwen3.6.';
  if (e === 'maya' && m === 'flash') return 'Flash-Next requires legacy Maya.';
  if (e === 'ik' && ['glm54','kimi'].includes(m)) return 'The reviewed registry lacks this architecture revision.';
  if (e === 'ollama' && ['kimi','glm','glm54'].includes(m)) return 'No local tag was found in the library. Cloud tags are excluded.';
  if (e === 'mlx' && !Object.values(PACK[m]).some(p => p.engines.includes(e))) return 'No matching checkpoint was verified for released MLX-LM. Check oMLX separately.';
  return '';
}
function packReason(e,h,p) {
  if (p.f==='kmx40' && h!=='rtx4090')
    return 'The r40 compact bank was verified only with the Windows RTX 4090 fork.';
  if (e==='abyss' && p.f==='abglm5' && h!=='rtx3090')
    return 'The GLM-5.4 dense overlay was verified only on the RTX 3090.';
  if (e==='abyss' && h==='spark' && !['abs1','ab16'].includes(p.f))
    return 'This preset has no verified DGX Spark recipe in the release guide.';
  if (p.f==='air2xxs' && ['strata','llama'].includes(e) && !['rtx4090','rtx5090'].includes(h))
    return 'The seven-shard Atomic R2 layout was tested on 24 GB and 32 GB cards in this engine.';
  if (p.testedRuntime?.[e] && !p.testedRuntime[e].includes(HW[h]?.v))
    return 'This custom pack was verified on a different platform.';
  if (e==='atomic' && p.atomicDevice && !p.atomicDevice.includes(h) && !p.atomicDevice.includes(HW[h]?.v))
    return 'Only the engine’s documented or measured hardware is included for this file.';
  if (e==='strata' && p.m==='flash') {
    // The GPU vendor matrix is narrower than the shared download list.
    if (p.strata[0]==='nvfp4' && HW[h]?.v!=='NVIDIA')
      return 'Strata supports Flash-Next NVFP4 packs on NVIDIA only.';
    if (HW[h]?.v==='Apple' && ['gsiq2xs','oldiq4xs','q4xl','q8'].includes(p.f))
      return 'This file is absent from the Strata Mac installer. Select the pinned Q4_K_XL or the four-part IQ4_XS instead.';
  }
  if (e==='strata' && p.m==='qwen4' && ['gsq2kxl','gsq2kxltb'].includes(p.f) && HW[h]?.v==='Apple')
    return 'Strata lists CUDA, HIP and SYCL for this Q2_K_XL build. Metal is excluded.';
  if (e==='llama' && p.blob && keyOf(h)!=='cpu') return 'The registry GGUF was tested as a direct file on CPU only.';
  if (p.blackwell && !BLACKWELL.includes(h)) return 'This recipe targets Blackwell GPUs.';
  if (p.f === 'tw4' && h !== 'rtx3090') return 'The overlay recipe was reviewed on the RTX 3090 only.';
  if (e === 'ds4' && p.m === 'ds41' && p.f === 'dmx' && HW[h]?.v === 'NVIDIA') return 'Only Q2 and TQ2 streaming were confirmed for DeepSeek V4.1 on single-device CUDA.';
  if (e==='llama' && p.f==='dq4krouted' && h!=='spark') return 'This DwarfStar file was verified in llama.cpp on DGX Spark only.';
  if (p.cpu && keyOf(h) !== 'cpu') return 'CPU layout only.';
  if (e==='ollama' && p.mlxRuntime && !['mac','gpu'].includes(keyOf(h)) && h!=='spark')
    return 'This tag uses the MLX runner. Only Apple silicon and CUDA are covered for this build.';
  if (e==='vllm') {
    if (/NVFP4|MXFP8/.test(F[p.f].n) && !BLACKWELL.includes(h)) return 'Only the native Blackwell path was reviewed for this file.';
    if (/FP8/.test(F[p.f].n) && !ADA_PLUS.includes(h)) return 'This FP8 profile requires Ada or newer.';
  }
  return '';
}
const formatIndex = new Map();
function formatsOf(e,m,h) {
  const key = [e,m,h].join('/');
  if (!formatIndex.has(key)) {
    const allowed = PACK[m] && ENG[e] && !platformReason(keyOf(h),h,e) && !familyReason(e,m,h);
    const items = allowed ? Object.values(PACK[m]).filter(p => p.engines.includes(e) && !packReason(e,h,p)) : [];
    formatIndex.set(key, Object.freeze(items.sort((a,b) => a.bytes-b.bytes).map(p => p.f)));
  }
  return formatIndex.get(key);
}
function unavailable(e,m,h,f) {
  return platformReason(keyOf(h),h,e) || familyReason(e,m,h) ||
    (e==='strata' && m==='qwen4' && ['uiq1s','uiq1m','iq2xxs'].includes(f) && 'Strata excludes mixed gate and up projections in this Unsloth build.') ||
    (PACK[m]?.[f]?.engines.includes(e) && packReason(e,h,PACK[m][f])) ||
    'No matching build was confirmed in the reviewed release.';
}
// These labels describe strength of compatibility evidence, never speed.
const patchFor = (e,p) => (!p.patchEngine || p.patchEngine===e) && p.patch;
function supportLevel(e,m,f) {
  const pack = PACK[m][f];
  if (pack.communityPack) return 'Community pack';
  if (e==='atomic' && pack.atomicVariant) return 'Listed by engine';
  if (e==='llama' && pack.blob) return 'Registry GGUF';
  if (patchFor(e,pack) || pack.manual===e || pack.testedRuntime?.[e]) return 'Custom setup';
  if (e==='abyss' && pack.abyss) return 'Listed by engine';
  if (pack.convert) return 'Conversion required';
  if (pack.legacy && pack.listed!==e) return 'Legacy file';
  if (pack.prepare) return 'Local preparation';
  if (['basalt','ada'].includes(e) && m === 'q36') return 'Opt-in pack';
  if (pack.listed === e) return 'Listed by engine';
  if (['llama','mag','mlx','vllm'].includes(e) || (e === 'ik' && F[f].family === 'GGUF')) return 'Loader match';
  if (e === 'infer' && !['ds41','mflash','glm','flash','nano','q36','qwen4','muse30','ink'].includes(m)) return 'Loader match';
  if (e === 'omlx' && F[f].family === 'MLX') return 'Loader match';
  if (e === 'colibri' && ['GGUF','GSQ-RCO'].includes(F[f].family)) return 'Loader match';
  return e === 'ollama' ? 'Registry tag' : 'Engine pack';
}

// Model configuration sources for the attention and sizing assumptions.
const CONFIG = {
  gem12: 'https://huggingface.co/google/gemma-4-12B-it/blob/43c9d014b231474fa7212dbb48a762566c2b255d/config.json',
  oss20: 'https://huggingface.co/openai/gpt-oss-20b/blob/6cee5e81ee83917806bbde320786a8fb61efebee/config.json',
  gem26: 'https://huggingface.co/google/gemma-4-26B-A4B-it/blob/4d7ae4984b7db7de8f8457170b3f1a419ee76d52/config.json',
  ink: 'https://huggingface.co/thinkingmachines/Inkling-2-Mini/blob/5703cc202c340ac1bfcaa761345d5fd4cfc1d21c/config.json',
  qwen27: 'https://huggingface.co/Qwen/Qwen3.8-27B/blob/37561816e66b5b9153b1b64c10968c18c1e6f4a0/config.json',
  muse30: 'https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/4bc2b4050e6e7ea0d989131dbe55d7eb5b1a72aa/config.json',
  gem31: 'https://huggingface.co/google/gemma-4-31B-it/blob/842da3794eaa0b77d5f08bae87a17459d91ff475/config.json',
  q36: 'https://huggingface.co/Qwen/Qwen3.6-35B-A3B/blob/345d467b117d1fd5eda9b879a5988de9ae5f47a7/config.json',
  qwen4: 'https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/c93e56b88723044caa5fb44d752795e41f7a0cc8/config.json',
  nano: 'https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/blob/001e8a39c5a0559a4da5683056bcc5547f0a2a18/params.json',
  oss120: 'https://huggingface.co/openai/gpt-oss-120b/blob/b5c939de8f754692c1647ca79fbf85e8c1e70f8a/config.json',
  flash: 'https://huggingface.co/Qwen/Qwen3.8-Flash-Next/blob/812d96e10a0dd82b69d749e68693698cf6c36daa/config.json',
  mflash: 'https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview/blob/5941d164b2d55751022d52304750b9878eafac29/params.json',
  glm: 'https://huggingface.co/zai-org/GLM-5.3-Flash/blob/46a050bec13002ad29ee795c16e61cf4fa3c4a9c/config.json',
  ds41: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/blob/1589ebaad349c28fa53ee02584ff0b48c1728522/config.json',
  glm54: 'https://huggingface.co/zai-org/GLM-5.4/blob/76230bee7e48092fc83695c3eace8090793b94c8/config.json',
  kimi: 'https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/c51ef0766d2cef8b78c972f97710245f9866c939/config.json',
};
