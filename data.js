// Device profiles, model cards and public evaluation sources.
// The engine matrix, file manifests and performance reports live in separate scripts.
const SRC = {
  m5disk:['Apple · M5 Max 8 TB SSD read/write ceiling','https://www.apple.com/newsroom/2026/03/apple-introduces-macbook-pro-with-all-new-m5-pro-and-m5-max/'],
  eci:   ['Epoch AI, Epoch Capabilities Index', 'https://epoch.ai/benchmarks/eci'],
  eciData:['Epoch AI, ECI scores and intervals (CSV)', 'https://epoch.ai/data/eci_scores.csv'],
  grel:  ['Google, Gemma releases', 'https://ai.google.dev/gemma/docs/releases?hl=en'],
  mrel:  ['Mistral, Mistral 5 Nano and Flash release notes', 'https://docs.mistral.ai/llms/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview/llms.txt'],
  dsrel: ["Let's Data Science, DeepSeek V4.1 Flash 1214", 'https://letsdatascience.com/news/deepseek-releases-v41-flash-1214-with-open-weights-and-compu-e8a3ce5f'],
  krel:  ['TechNode, Kimi K3.1 Pro weights', 'https://technode.com/2026/11/05/moonshot-ai-releases-kimi-k3-1-pro-model-weights/'],
  zrel:  ['NYU Shanghai, GLM-5.4 weights', 'https://rits.shanghai.nyu.edu/ai/z-ai-releases-glm-5-4-weights-for-its-754b-loop-transformer/'],
  irel:  ['Artificial Analysis, Inkling 2 Mini release', 'https://artificialanalysis.ai/articles/inkling-2-mini/?lid=sZxw5Sa9X3EBSFxq'],
  ud:    ['Unsloth, Qwen3.8 27B GGUF files', 'https://huggingface.co/unsloth/Qwen3.8-27B-GGUF'],
  ud36:  ['Unsloth, Qwen3.6 35B GGUF files', 'https://huggingface.co/unsloth/Qwen3.6-35B-A3B-GGUF'],
  ud4:   ['Unsloth, Qwen4 35B guide and sizes', 'https://unsloth.ai/docs/models/qwen4-35b-a3b'],
  qpop:  ['Toni Sagrista, guide to quantization formats', 'https://tonisagrista.com/blog/2026/quantization/'],
  vfmt:  ['vLLM docs, quantization formats', 'https://docs.vllm.ai/en/latest/features/quantization/formats/'],
  vhw:   ['vLLM docs, formats by GPU generation', 'https://docs.vllm.ai/en/latest/quantization/'],
  basr:  ['Basalt README', 'https://raw.githubusercontent.com/jesdga95/basalt/HEAD/README.md'],
  strr:  ['Strata README, models and packs', 'https://raw.githubusercontent.com/Niko1221/Strata/main/README.md'],
  magr:  ['Magnitude README', 'https://github.com/magnitudedev/magnitude'],
  pulsar:['Pulsar releases', 'https://github.com/loopai-hq/pulsar/releases'],
  pq:    ['PromptQuorum, local engines compared', 'https://www.promptquorum.com/local-llms/local-ai-engines-compared'],
  ink:   ['ComputingForGeeks, Inkling 2 Mini files and engines', 'https://computingforgeeks.com/run-inkling-2-mini-locally/'],
  inkp:  ['Petronella, Inkling 2 Mini benchmarks', 'https://petronellatech.com/ai/llm-benchmarks/models/inkling-2-mini/'],
  inkm:  ['LLMCheck, Inkling 2 Mini on M5 Max', 'https://llmcheck.net/models/inkling-2-mini-on-m5-max/'],
  glm54: ['LLMCheck, GLM-5.4 on a Mac', 'https://llmcheck.net/blog/glm-5-4-mac/'],
  hwb:   ['Hardware Busters, Qwen4 on DGX Spark and RTX 5090', 'https://hwbusters.com/systems/qwen4-benchmarks-dgx-spark-rtx-5090/'],
  aaauto:['Artificial Analysis, AutomationBench-AA', 'https://artificialanalysis.ai/evaluations/automationbench-aa'],
  aaq4:  ['Artificial Analysis, Qwen4 35B', 'https://artificialanalysis.ai/models/qwen4-35b-a3b'],
  aamuse:['Artificial Analysis, Muse Glimmer 1.5', 'https://artificialanalysis.ai/models/muse-glimmer-1-5'],
  aamis: ['Artificial Analysis, Mistral 5 Flash and Nano', 'https://artificialanalysis.ai/models/comparisons/mistral-5-0-flash-vs-mistral-5-0-nano'],
  aadk:  ['Artificial Analysis, DeepSeek V4.1 Flash and Kimi K3.1 Pro', 'https://artificialanalysis.ai/models/comparisons/deepseek-v4-1-flash-vs-kimi-k3-1-pro'],
  aagem: ['Artificial Analysis, Gemma 4 26B and 31B', 'https://artificialanalysis.ai/models/comparisons/gemma-4-26b-a4b-vs-gemma-4-31b'],
  aag12: ['Artificial Analysis, Gemma 4 12B and gpt-oss 20B', 'https://artificialanalysis.ai/models/comparisons/gemma-4-12b-vs-gpt-oss-20b'],
  aaq27: ['Artificial Analysis, Qwen3.8 27B', 'https://artificialanalysis.ai/models/qwen3-8-27b'],
  aaqfn: ['Artificial Analysis, Qwen3.8 Flash-Next', 'https://artificialanalysis.ai/models/qwen3-8-flash-next'],
  aaq36: ['Artificial Analysis, Qwen3.6 35B', 'https://artificialanalysis.ai/models/releases/qwen3-6-35b-a3b'],
  aaink: ['Artificial Analysis, Inkling 2 Mini', 'https://artificialanalysis.ai/ja/models/inkling-2-mini'],
  aag54: ['Artificial Analysis, GLM-5.4', 'https://artificialanalysis.ai/models/releases/glm-5-4'],
  hermes:['IONOS, run Hermes Agent locally', 'https://www.ionos.com/digitalguide/server/configuration/run-hermes-agent-locally/'],
  hc:    ['Hardware Corner, GPU ranking (llama-bench, 16K context)', 'https://www.hardware-corner.net/gpu-ranking-local-llm/'],
  cfg:   ['ComputingForGeeks, Ollama vs vLLM vs llama.cpp', 'https://computingforgeeks.com/ollama-vs-vllm-vs-llama-cpp/'],
  cfgbox:['ComputingForGeeks, DGX Spark vs Strix Halo vs Mac Studio', 'https://computingforgeeks.com/dgx-spark-vs-strix-halo-vs-mac-studio/'],
  oss:   ['llama.cpp discussion 15396, gpt-oss guide', 'https://github.com/ggml-org/llama.cpp/discussions/15396'],
  spark: ['llama.cpp repository, DGX Spark benches', 'https://github.com/ggml-org/llama.cpp/blob/master/benches/dgx-spark/dgx-spark.md'],
  kingy: ['Kingy AI, Qwen3.8-27B quant speeds (8K context filled)', 'https://kingy.ai/blog/qwen3-8-27b-best-quantization-gguf/'],
  tps:   ['tps-bench, Qwen3.8-27B Q4_K_M scored run', 'https://dev.to/tps_bench_ff02724955399bc/qwen38-27b-q4km-on-an-rtx-4090-489-toks-and-our-first-scored-run-4j4d'],
  hack:  ['Hack-Log, Qwen3.8 27B quant levels on RTX PRO 6000', 'https://note.com/hacklog_stealth/n/n5d80db68f3f0?hl=en'],
  rig:   ['RigBase, measured home rigs, Oct 2026 digest', 'https://dev.to/rigbase/what-gpu-do-you-need-for-qwen38-qwen36-gemma-4-and-gpt-oss-locally-measured-oct-2026-1eg6'],
  r3060: ['RigBase, RTX 3060', 'https://getrigbase.com/gpus/rtx-3060-12gb/'],
  r5060: ['RigBase, RTX 5060 Ti', 'https://getrigbase.com/gpus/rtx-5060-ti-16gb/'],
  r5070: ['RigBase, RTX 5070 Ti', 'https://getrigbase.com/gpus/rtx-5070-ti/'],
  r5080: ['RigBase, RTX 5080', 'https://getrigbase.com/gpus/rtx-5080/'],
  r3090: ['RigBase, RTX 3090', 'https://getrigbase.com/gpus/rtx-3090/'],
  r4090: ['RigBase, RTX 4090', 'https://getrigbase.com/gpus/rtx-4090/'],
  r5090: ['RigBase, RTX 5090', 'https://getrigbase.com/gpus/rtx-5090/'],
  r6000: ['RigBase, RTX PRO 6000', 'https://getrigbase.com/gpus/rtx-pro-6000/'],
  r7900: ['RigBase, RX 7900 XTX', 'https://getrigbase.com/gpus/radeon-rx-7900-xtx/'],
  r9700: ['RigBase, Radeon AI PRO R9700', 'https://getrigbase.com/gpus/radeon-ai-pro-r9700/'],
  rb70:  ['RigBase, Arc Pro B70', 'https://getrigbase.com/gpus/intel-arc-pro-b70/'],
  rhalo: ['RigBase, Strix Halo', 'https://getrigbase.com/gpus/strix-halo/'],
  rm4:   ['RigBase, M4 Max', 'https://getrigbase.com/gpus/apple-m4-max/'],
  rm5:   ['RigBase, M5 Max', 'https://getrigbase.com/gpus/apple-m5-max/'],
  rm3u:  ['RigBase, M3 Ultra', 'https://getrigbase.com/gpus/apple-m3-ultra/'],
  rm5u:  ['RigBase, M5 Ultra', 'https://getrigbase.com/gpus/apple-m5-ultra/'],
  lpQ38: ['llamaperf, Qwen3.8 community reports', 'https://llamaperf.com/model/qwen3-8'],
  lpQ4:  ['llamaperf, Qwen4 community reports', 'https://llamaperf.com/model/qwen4'],
  lpG4:  ['llamaperf, Gemma 4 community reports', 'https://llamaperf.com/model/gemma-4'],
  lpOss: ['llamaperf, gpt-oss community reports', 'https://llamaperf.com/model/gpt-oss'],
  lpCpp: ['llamaperf, llama.cpp medians', 'https://llamaperf.com/engine/llama-cpp'],
  lpSpk: ['llamaperf, DGX Spark', 'https://llamaperf.com/gpu/dgx-spark'],
  hup:   ['huppiflupp, Strix Halo speed list', 'https://github.com/huppiflupp/strix-halo-llm-speeds'],
  muninn:['ai-muninn, Gemma 4 on four machines', 'https://ai-muninn.com/en/blog/dgx-spark-gemma4-4-machines-4-models-bandwidth'],
  nvf:   ['NVIDIA forum, Gemma 4 on DGX Spark', 'https://forums.developer.nvidia.com/t/gemma-4-day-1-inference-on-nvidia-dgx-spark-preliminary-benchmarks/365503'],
  nvfn:  ['NVIDIA forum, Flash-Next on one DGX Spark', 'https://forums.developer.nvidia.com/t/fitting-qwen3-8-flash-next-180b-onto-one-dgx-spark-44-tok-s-at-four-bits/382117'],
  ai:    ['Artificial Ignorance, quoting Unsloth tests', 'https://www.artificialignorance.net/qwen4-35b-a3b-vs-qwen3-8-27b/'],
  exl:   ['Efrain Garay, ExLlamaV3 vs llama.cpp', 'https://efraingaray.com/en/blog/exllamav3-vs-llamacpp-16gb/'],
  vc:    ['VRAM Calculator, superalesha 300-task quant test', 'https://vramcalculator.com/qwen-3-8-27b-quantization/'],
  arx:   ['arXiv 2601.14277, llama.cpp quantization study', 'https://arxiv.org/html/2601.14277v1'],
  gem:   ['Google, Gemma 4 model card', 'https://huggingface.co/google/gemma-4-31B-it'],
  q38:   ['Qwen, Qwen3.8-27B model card', 'https://huggingface.co/Qwen/Qwen3.8-27B'],
  qfn:   ['Qwen, Qwen3.8-Flash-Next model card', 'https://huggingface.co/Qwen/Qwen3.8-Flash-Next'],
  q4:    ['Qwen, Qwen4-35B-A3B model card', 'https://huggingface.co/Qwen/Qwen4-35B-A3B'],
  muse:  ['Meta, Muse Glimmer 1.5 model card', 'https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B'],
  gpqa:  ['BenchLM, GPQA Diamond board', 'https://benchlm.ai/benchmarks/gpqa-diamond'],
  aaoss: ['Artificial Analysis, gpt-oss-120b', 'https://artificialanalysis.ai/models/gpt-oss-120b'],
  alek:  ['Aleksei Aleinikov, MMLU-Pro on a 24 GB card', 'https://www.alekseialeinikov.com/en/blog/topics/ai/muse-glimmer-1-5-30b-24gb-gpu-benchmark-vram-speed-quality'],
  ada:   ['Basalt-Ada README, RTX 40 series port', 'https://github.com/KurrynDev13/Basalt-Ada'],
  adaq:  ['TekBlueprint, Basalt-Ada with Qwen4 on an RTX 4090', 'https://tekblueprint.org/recipes/basalt-ada-qwen4-35b-rtx4090/'],
  ad4:   ['Basalt-4090 fork, Flash-Next on one RTX 4090', 'https://github.com/antoinewakim/Basalt-4090'],
  bas:   ['Basalt engine page, decode on prose', 'https://basaltllm.com/engine/'],
  senn:  ['Senn Tech, what the Basalt numbers support', 'https://senn-tech.com/en/blog/basalt-inference-engine-rtx-5090-numbers'],
  akita: ['Fabio Akita, Strata and Basalt on home hardware', 'https://akitaonrails.com/en/2026/10/27/llm-benchmark-best-open-source-llms-for-home-hardware/'],
  st90:  ['InsiderLLM, Strata vs llama.cpp on an RTX 3090', 'https://insiderllm.com/guides/strata-vs-llama-cpp-rtx-3090/'],
  stc:   ['Strata community benchmarks', 'https://github.com/Niko1221/Strata/blob/main/docs/COMMUNITY_BENCHMARKS.md'],
  strata:['Strata README', 'https://github.com/Niko1221/Strata'],
  maya:  ['Project Maya README', 'https://raw.githubusercontent.com/mw00/project-maya/main/README.md'],
  mag:   ['ExplainX, quoting Magnitude benchmarks', 'https://explainx.ai/blog/magnitude-expert-streaming-ssd-ram-deepseek-v4-1-flash-single-gpu-github-trending-december-2026'],
  ds4:   ['DwarfStar (ds4) README', 'https://github.com/antirez/ds4'],
  ds4m:  ['Context Studios, DwarfStar on M5 Max', 'https://www.contextstudios.ai/local-ai/antirez--ds4-mistral5-nano-mxfp4-m5max'],
  ds4h:  ['Context Studios, DwarfStar on Strix Halo', 'https://www.contextstudios.ai/local-ai/antirez--ds4-mistral5-nano-mxfp4-strixhalo.md'],
  ds4s:  ['Context Studios, DwarfStar on DGX Spark', 'https://www.contextstudios.ai/local-ai/antirez--ds4-mistral5-nano-mxfp4-1x-spark'],
  nanos: ['Classmethod, Mistral 5 Nano on DGX Spark', 'https://dev.classmethod.jp/en/articles/dgx-spark-mistral-5-nano-first-touch/'],
  glms:  ['Classmethod, GLM-5.3 Flash on DGX Spark', 'https://dev.classmethod.jp/en/articles/dgx-spark-glm-5-3-flash-first-touch/'],
  coli:  ['Colibri README', 'https://raw.githubusercontent.com/JustVugg/colibri/main/README.md'],
  infer: ['InferSSD speed snapshot, Oct 2026', 'https://www.x-cmd.com/install/inferssd/'],
  saty:  ['Satyajit, InferSSD and Local Code tests', 'https://ai.satyajit.si/articles/inferssd-and-local-code'],
  rust:  ['RustingStrata benchmarks, RTX 3060', 'https://github.com/RustingStudio/RustingStrata/blob/main/docs/BENCHMARKS.md'],
  xeon:  ['Retake Data, CPU benchmark on dual Xeon 6230', 'https://retakedata.com/posts/2026/10/cpu-llm-benchmark/'],
  hearth:['Hearthscale, local AI without a GPU', 'https://hearthscale.com/blog/local-ai-without-gpu'],
  rm5p:  ['RigBase, M5 Pro', 'https://getrigbase.com/gpus/apple-m5-pro/'],
  rm4p:  ['RigBase, M4 Pro', 'https://getrigbase.com/gpus/apple-m4-pro/'],
  lilt:  ['Lilting, Qwen4 on EVO-X2 and M1 Max', 'https://lilting.ch/en/articles/qwen4-35b-a3b-evo-x2-m1max-test'],
  ngram: ['ga5in, Flash-Next on an RTX 5060 Ti', 'https://ga5in.com/blog/2026-08-28-qwen-flash-next-ngram-paging'],
  glmu:  ['Unsloth, GLM-5.3 Flash file sizes', 'https://unsloth.ai/docs/models/glm-5.3-flash.md'],
  dsu:   ['ModelFit, DeepSeek V4.1 Flash file sizes', 'https://modelfit.io/blog/deepseek-v4-1-flash-mac-memory-requirements/'],
  mfu:   ['Atomic Chat, Mistral 5 Flash file sizes', 'https://atomic.chat/blog/guides/how-to-run-mistral-5-flash-locally'],
  nanou: ['Local AI Master, Mistral 5 Nano file sizes', 'https://localaimaster.com/blog/mistral-5-nano-local-setup'],
  kimiu: ['OpenClaw DC, Kimi K3.1 Pro size', 'https://openclawdc.com/blog/can-i-run-kimi-k3-1-pro-locally/'],
  aaglm: ['Artificial Analysis, GLM-5.3 Flash', 'https://artificialanalysis.ai/models/glm-5-3-flash'],
  used:  ['CanIRunLocal, used GPU prices, 23 Dec 2026', 'https://dev.to/canirunlocal/used-gpu-prices-december-2026-what-12gb-16gb-and-24gb-cards-actually-sell-for-14a'],
  buy:   ['Adrian Collier, local AI buying list, Dec 2026', 'https://adriancollier.com/articles/what-should-you-buy-to-run-local-ai-at-home-in-december-2026-every-gpu-and-every-box-from-240-to-22-299']
};

// VRAM variants, laptop GPUs and lower-power workstation editions have
// separate device IDs. System RAM and clock speeds are not device IDs.
const GPU_FAMILIES = {
  overview:['rtx3060','rtx5060','rtx5070','rtx5080','rtx3090','rtx4090','rtx5090','pro6000'],
  ampere:['rtx3060','rtx3060ti','rtx3070','rtx3070ti','rtx3080','rtx3080ti','rtx3090','rtx3090ti'],
  ada:['rtx4060','rtx4060ti-8gb','rtx4060ti','rtx4070','rtx4070s','rtx4070ti','rtx4080','rtx4080s','rtx4090'],
  desktop:['rtx5050','rtx5060-8gb','rtx5060ti-8gb','rtx5060','rtx5070-12gb','rtx5070','rtx5080','rtx5090','rtx5090d'],
  laptop:['laptop4070','laptop5050','laptop5060','laptop5070','laptop5070-12gb','laptop5070ti','laptop5080','laptop5090'],
  pro:['a4000','ada2000','ada6000','pro2000','pro4000sff','pro4000','pro4500','pro5000','pro5000-72gb','pro6000mq','pro6000','pro6000server'],
  mobilePro:['laptoppro1000','laptoppro2000','laptoppro5000']
};
const geforceSpec = 'https://www.nvidia.com/en-us/geforce/graphics-cards/compare/';
const laptopSpec = 'https://www.nvidia.com/en-us/geforce/laptops/50-series/';
const mobileProSpec = 'https://www.nvidia.com/en-us/products/workstations/professional-laptops/compare/';
const proSpec = sku => 'https://www.nvidia.com/en-us/products/workstations/professional-desktop-gpus/rtx-pro-'+sku+'/';
// mem: total GiB, use: GiB available before model buffers, bw: memory bandwidth GB/s
const rtx = (n,mem,bw,spec=geforceSpec,p='') => ({n:'RTX '+n,v:'NVIDIA',mem,use:mem,bw,spec,p});
const HW = {
  rtx3060:{n:'RTX 3060',      v:'NVIDIA',mem:12, use:12, bw:360, p:'$357 used'},
  rtx3060ti:rtx('3060 Ti',8,448,'https://www.msi.com/Graphics-Card/GeForce-RTX-3060-Ti-VENTUS-2X-8G-OCV1-LHR/Specification'),
  rtx3070:rtx('3070',8,448,'https://www.msi.com/Graphics-Card/GeForce-RTX-3070-VENTUS-3X-OC/Specification'),
  a4000:rtx('A4000',16,448,'https://www.pny.com/nvidia-rtx-a4000'),
  ada2000:rtx('2000 Ada',16,224,'https://www.pny.com/nvidia-rtx-2000-ada'),
  ada6000:rtx('6000 Ada',48,960,'https://www.pny.com/nvidia-rtx-6000-ada'),
  rtx3070ti:rtx('3070 Ti',8,608,'https://www.msi.com/Graphics-Card/GeForce-RTX-3070-Ti-VENTUS-3X-8G-OC/Specification'),
  rtx3080:rtx('3080 10 GB',10,760,'https://www.msi.com/Graphics-Card/GeForce-RTX-3080-VENTUS-3X-10G-OC/Specification'),
  rtx3080ti:rtx('3080 Ti',12,912,'https://www.msi.com/Graphics-Card/GeForce-RTX-3080-Ti-VENTUS-3X-12G-OC/Specification'),
  rtx4060:rtx('4060',8,272,'https://www.msi.com/Graphics-Card/GeForce-RTX-4060-VENTUS-2X-BLACK-8G-OC/Specification'),
  'rtx4060ti-8gb':rtx('4060 Ti 8 GB',8,288,'https://www.msi.com/Graphics-Card/GeForce-RTX-4060-Ti-VENTUS-2X-BLACK-8G-OC/Specification'),
  rtx4060ti:rtx('4060 Ti 16 GB',16,288,'https://www.msi.com/Graphics-Card/GeForce-RTX-4060-Ti-VENTUS-2X-BLACK-16G-OC/Specification'),
  rtx4070:rtx('4070',12,504,'https://www.msi.com/Graphics-Card/GeForce-RTX-4070-VENTUS-2X-12G-OC/Specification'),
  rtx4070s:rtx('4070 SUPER',12,504,'https://www.msi.com/Graphics-Card/GeForce-RTX-4070-SUPER-12G-VENTUS-2X-OC/Specification'),
  rtx4070ti:rtx('4070 Ti',12,504,'https://www.msi.com/Graphics-Card/GeForce-RTX-4070-Ti-VENTUS-3X-12G-OC/Specification'),
  rtx4080:rtx('4080',16,716.8,'https://www.msi.com/Graphics-Card/GeForce-RTX-4080-16GB-VENTUS-3X-OC/Specification'),
  rtx4080s:rtx('4080 SUPER',16,736,'https://www.msi.com/Graphics-Card/GeForce-RTX-4080-SUPER-16G-VENTUS-3X-OC/Specification'),
  rtx5050:rtx('5050',8,320),
  'rtx5060-8gb':rtx('5060',8,448),
  'rtx5060ti-8gb':rtx('5060 Ti 8 GB',8,448),
  rtx5060:rtx('5060 Ti',16,448,geforceSpec,'$799 new'),
  'rtx5070-12gb':rtx('5070',12,672),
  rtx5070:rtx('5070 Ti',16,896,geforceSpec,'$1,325 used'),
  rtx5080:rtx('5080',16,960,geforceSpec,'about $2,200'),
  rtx3090:{n:'RTX 3090',      v:'NVIDIA',mem:24, use:24, bw:936, p:'$1,700 used'},
  rtx3090ti:rtx('3090 Ti',24,1008,'https://www.msi.com/Graphics-Card/GeForce-RTX-3090-Ti-SUPRIM-X-24G/Specification'),
  rtx4090:{n:'RTX 4090',      v:'NVIDIA',mem:24, use:24, bw:1008,p:'$3,182 used'},
  rtx5090:{...rtx('5090',32,1792,geforceSpec,'$6,546 used'),ssd:14},
  // The 32 GB D has a 512-bit interface at 28 Gbps. The D V2 is a different SKU.
  rtx5090d:rtx('5090 D',32,1792,'https://www.msi.cn/Graphics-Card/GeForce-RTX-5090-D-32G-SUPRIM-SOC/Specification'),
  laptop4070:rtx('4070 Laptop',8,256,'https://www.notebookcheck.net/NVIDIA-GeForce-RTX-4070-Laptop-GPU-GPU-Benchmarks-and-Specs.675690.0.html'),
  laptop5050:rtx('5050 Laptop',8,384,laptopSpec),
  laptop5060:rtx('5060 Laptop',8,384,laptopSpec),
  laptop5070:rtx('5070 Laptop 8 GB',8,384,laptopSpec),
  'laptop5070-12gb':rtx('5070 Laptop 12 GB',12,384,laptopSpec),
  laptop5070ti:rtx('5070 Ti Laptop',12,672,laptopSpec),
  laptop5080:rtx('5080 Laptop',16,896,laptopSpec),
  laptop5090:rtx('5090 Laptop',24,896,laptopSpec),
  laptoppro1000:rtx('PRO 1000 Laptop',8,384,mobileProSpec),
  laptoppro2000:rtx('PRO 2000 Laptop',8,384,mobileProSpec),
  laptoppro5000:rtx('PRO 5000 Laptop',24,896,mobileProSpec),
  pro2000:rtx('PRO 2000',16,288,proSpec('2000')),
  pro4000sff:rtx('PRO 4000 SFF',24,432,proSpec('4000-sff')),
  pro4000:rtx('PRO 4000',24,672,proSpec('4000')),
  pro4500:rtx('PRO 4500',32,896,proSpec('4500')),
  pro5000:rtx('PRO 5000 48 GB',48,1344,proSpec('5000')),
  'pro5000-72gb':rtx('PRO 5000 72 GB',72,1344,proSpec('5000')),
  pro6000mq:rtx('PRO 6000 Max-Q',96,1792,proSpec('6000-max-q')),
  pro6000:rtx('PRO 6000',96,1792,proSpec('6000'),'$16,290'),
  pro6000server:rtx('PRO 6000 Server',96,1597,'https://www.nvidia.com/en-us/data-center/rtx-pro-6000-blackwell-server-edition/'),
  rx7900: {n:'RX 7900 XTX',   v:'AMD',   mem:24, use:24, bw:960, p:'$1,275 used'},
  r9700:  {n:'Radeon R9700',  v:'AMD',   mem:32, use:32, bw:640, p:'from $1,900'},
  b70:    {n:'Arc Pro B70',   v:'Intel', mem:32, use:32, bw:608, p:''},
  halo:   {n:'Strix Halo',    v:'AMD',   mem:128,use:110,bw:256, p:'from $2,779',uni:1},
  spark:  {n:'DGX Spark',     v:'NVIDIA',mem:128,use:116,bw:273, p:'$6,950',uni:1,ssd:14},
  m4pro:  {n:'Mac M4 Pro',    v:'Apple', mem:48, use:36, bw:273, p:'',uni:1},
  m5pro:  {n:'Mac M5 Pro',    v:'Apple', mem:64, use:48, bw:307, p:'',uni:1},
  m4max:  {n:'Mac M4 Max',    v:'Apple', mem:128,use:96, bw:546, p:'',uni:1},
  m5max:  {n:'Mac M5 Max',    v:'Apple', mem:128,use:96, bw:614, p:'$5,099',uni:1,ssd:14.5},
  m3u:    {n:'Mac M3 Ultra',  v:'Apple', mem:512,use:384,bw:819, p:'',uni:1},
  m5u:    {n:'Mac M5 Ultra',  v:'Apple', mem:512,use:384,bw:1200,p:'',uni:1}
};

// Parameter counts exclude lookup tables. Inkling's repeated layers make 3.4B
// physically active weights about 5.4B of work per decoded token.
const MODELS = {
  gem12: {"n":"Gemma 4 12B","by":"Google","arch":"Dense, 12B","ctx":"256K","lic":"Apache 2.0","d":"A good first model for a 12 GB card or a 16 GB laptop.","rel":"2026-06-03","size":12,"rs":"grel","hf":"google/gemma-4-12B-it"},
  oss20: {"n":"gpt-oss 20B","by":"OpenAI","moe":1,"act":3.6,"tot":21,"arch":"Mixture, 3.6B of 21B active","ctx":"128K","lic":"Apache 2.0","d":"Released in MXFP4. It can run on modest hardware when the cache and weights fit together.","rel":"2025-08-05","size":21,"rs":"aaoss","hf":"openai/gpt-oss-20b"},
  gem26: {"n":"Gemma 4 26B","by":"Google","moe":1,"act":3.8,"tot":25,"arch":"Mixture, 3.8B of 25B active","ctx":"256K","lic":"Apache 2.0","d":"The smaller active part of this mixture helps it decode quickly compared with the dense 31B model.","rel":"2026-03-31","size":25,"rs":"grel","hf":"google/gemma-4-26B-A4B-it"},
  ink: {"n":"Inkling 2 Mini","by":"Thinking Machines","moe":1,"act":5.4,"tot":26.4,"ctx":"1M","lic":"Apache 2.0","d":"It runs its middle layers three times for each token, so it is slower than its size suggests.","rel":"2026-11-20","size":26,"rs":"irel","arch":"Mixture, 3.4B active, 5.4B with repeated layers","hf":"thinkingmachines/Inkling-2-Mini"},
  qwen27: {"n":"Qwen3.8 27B","by":"Alibaba","arch":"Dense, 27B","ctx":"262K","lic":"Apache 2.0","d":"A dense model with several public tests across quantization levels.","rel":"2026-08-14","size":27,"rs":"aaq27","hf":"Qwen/Qwen3.8-27B"},
  muse30: {"n":"Muse Glimmer 1.5","by":"Meta","arch":"Dense, 30B","ctx":"1M","lic":"Apache 2.0","d":"A dense 30B model with image and video input. Use the 1.5 checkpoint for the scores here.","rel":"2026-12-18","size":30,"rs":"aamuse","hf":"meta-models/Muse-Glimmer-1.5-30B"},
  gem31: {"n":"Gemma 4 31B","by":"Google","arch":"Dense, 31B","ctx":"256K","lic":"Apache 2.0","d":"A dense, multimodal model. The larger weight file makes memory bandwidth important.","rel":"2026-03-31","size":31,"rs":"grel","hf":"google/gemma-4-31B-it"},
  q36: {"n":"Qwen3.6 35B-A3B","by":"Alibaba","moe":1,"act":3,"tot":35,"arch":"Mixture, 3B of 35B active","ctx":"262K","lic":"Apache 2.0","d":"This mixture activates about 3B parameters per token. It has a separate MTP build for assisted generation.","rel":"2026-04-16","size":35,"rs":"aaq36","hf":"Qwen/Qwen3.6-35B-A3B"},
  qwen4: {"n":"Qwen4 35B-A3B","by":"Alibaba","moe":1,"act":3,"tot":35,"arch":"Mixture, 3B of 35B active","ctx":"1M","lic":"Apache 2.0","d":"Only about 3B weights are active per token. A separate 20B lookup table can stay on disk in supported engines.","rel":"2026-12-04","size":35,"rs":"aaq4","hf":"Qwen/Qwen4-35B-A3B"},
  nano: {"n":"Mistral 5 Nano","by":"Mistral","moe":1,"act":6.7,"tot":95.2,"arch":"Mixture, 6.7B of 95B active","ctx":"1M","lic":"Mistral open weight","d":"Near the top for tool calls. Few of its weights are active, so it copes well with RAM offloading.","rel":"2026-12-17","size":95,"rs":"mrel","hf":"mistralai/NemoChonk-Nano-95B-A7B-Preview"},
  oss120: {"n":"gpt-oss 120B","by":"OpenAI","moe":1,"act":5.1,"tot":117,"arch":"Mixture, 5.1B of 117B active","ctx":"128K","lic":"Apache 2.0","d":"Released in MXFP4. Only about 5B parameters are active per token.","rel":"2025-08-05","size":117,"rs":"aaoss","hf":"openai/gpt-oss-120b"},
  flash: {"n":"Qwen3.8 Flash-Next","by":"Alibaba","moe":1,"act":6,"tot":125,"arch":"Mixture, 6B of 125B active","ctx":"262K","lic":"Qwen Community","d":"Built for a card with plenty of RAM behind it. It also has a 51B lookup table.","rel":"2026-08-26","size":125,"rs":"aaqfn","hf":"Qwen/Qwen3.8-Flash-Next"},
  mflash: {"n":"Mistral 5 Flash","by":"Mistral","moe":1,"act":24.1,"tot":422,"arch":"Mixture, 24B of 422B active","ctx":"1M","lic":"Mistral open weight","d":"Most of its weights are idle on each token. Getting the active experts into fast memory is the challenge.","rel":"2026-12-17","size":422,"rs":"mrel","hf":"mistralai/NemoChonk-Flash-422B-A24B-Preview"},
  glm: {"n":"GLM-5.3 Flash","by":"Z.ai","moe":1,"act":18,"tot":320,"arch":"Mixture, 18B of 320B active","ctx":"1M","lic":"MIT","d":"A sparse model with 18B active parameters. A small quant or expert streaming can reduce memory pressure.","rel":"2026-08-26","size":320,"rs":"aaglm","hf":"zai-org/GLM-5.3-Flash"},
  ds41: {"n":"DeepSeek V4.1 Flash","by":"DeepSeek","moe":1,"act":16,"tot":552,"arch":"Mixture, 16B active, separate Engram tables","ctx":"1M","lic":"MIT","d":"The December 1214 checkpoint. Its large Engram lookup tables can stay on disk in some engines.","rel":"2026-12-14","size":552,"rs":"dsrel","hf":"deepseek-ai/DeepSeek-V4.1-Flash-1214"},
  glm54: {"n":"GLM-5.4","by":"Z.ai","moe":1,"act":40,"tot":754,"ctx":"1M","lic":"GLM license","d":"This large, looped model needs substantial working memory even after quantization.","rel":"2026-12-23","size":754,"rs":"zrel","arch":"Mixture, 40B of 754B active","hf":"zai-org/GLM-5.4"},
  kimi: {"n":"Kimi K3.1 Pro","by":"Moonshot","moe":1,"act":104,"tot":2800,"arch":"Mixture, 104B of 2,800B active","ctx":"1M","lic":"Kimi license","d":"Kimi K3.1 Pro ships in MXFP4. Its original weights take about 1.56 TB before the runtime and cache.","rel":"2026-11-05","size":2800,"rs":"krel","hf":"moonshotai/Kimi-K3.1-Pro"},
};

const Q = {q1:1,q2:2,q3:3,q4:4,q5:5,q6:6,q8:8,bf16:16};

// a = run by Artificial Analysis, l = reported by the lab that made the model
const AAS = ['aaq4','aamuse','aamis','aadk','aaglm','aag54','aaqfn','aaq27','aaq36','aaink','aagem','aag12','aaoss'];
const BENCH = {
  auto:{n:'AutomationBench',g:'tool',max:100,u:'%',d:'The main tool-calling test. 100 private business jobs in finance, HR, marketing, operations, sales and support. Each is run three times, and breaking a rule scores zero.',src:['aaauto',...AAS],
    v:{glm54:[57.6,'a'],mflash:[79.3,'a'],ds41:[75.8,'a'],nano:[75.2,'a'],kimi:[73.2,'a'],flash:[54.8,'a'],muse30:[54.7,'a'],glm:[54,'a'],qwen4:[49.1,'a'],ink:[38.3,'a'],gem31:[8.8,'a'],gem26:[3.9,'a'],oss120:[0,'a']}},
  tau:{n:'τ³-Banking',g:'tool',max:100,u:'%',d:'The model finds the right policy in about 700 documents, then makes several tool calls. It passes only if the final records are correct.',src:['aaq27','aaglm','aaqfn','aaq36','aaoss'],
    v:{qwen27:[48,'a'],glm:[47.2,'a'],flash:[45.4,'a'],oss120:[12.8,'a'],q36:[9.3,'a']}},
  ent:{n:'EnterpriseOps-Gym',g:'tool',max:100,u:'%',d:'Long office workflows that need many tool calls across company apps.',src:['aaq27','aaink','aaglm','aaoss'],
    v:{qwen27:[44.2,'a'],ink:[42,'a'],glm:[33.2,'a'],oss120:[25.5,'a']}},
  tb:{n:'Terminal-Bench 4.1',g:'code',max:100,u:'%',d:'Finishing hard jobs in a terminal without help. Older models score zero.',src:AAS,
    v:{glm54:[46.5,'a'],kimi:[69.2,'a'],ds41:[55.6,'a'],mflash:[44.4,'a'],muse30:[34.8,'a'],nano:[33.8,'a'],glm:[32.8,'a'],flash:[24.2,'a'],qwen4:[21.7,'a'],qwen27:[5.6,'a'],ink:[5.6,'a'],q36:[0,'a'],gem31:[0,'a'],gem26:[0,'a'],gem12:[0,'a'],oss120:[0,'a'],oss20:[0,'a']}},
  fc:{n:'FrontierCode 2.0',g:'code',max:50,u:'%',d:'Hard coding tasks that the best models still fail most of the time. The bar scale stops at 50%.',src:AAS,
    v:{glm54:[28.2,'a'],ds41:[28.4,'a'],nano:[28.2,'a'],flash:[27.1,'a'],muse30:[26.2,'a'],kimi:[25.5,'a'],mflash:[24.9,'a'],glm:[17.2,'a'],qwen4:[16.1,'a'],ink:[15.1,'a'],qwen27:[14.9,'a'],gem31:[0,'a'],gem26:[0,'a'],gem12:[0,'a'],oss120:[0,'a']}},
  aa:{n:'AA Index',g:'gen',max:50,u:'',d:'Artificial Analysis combines many tests into one number. Version 5.1.1, except Qwen3.8 27B and Flash-Next, which only have version 5.0.2. The bar scale stops at 50.',src:AAS,
    v:{glm54:[37,'a'],kimi:[43,'a'],ds41:[40,'a'],mflash:[37,'a'],nano:[34,'a'],muse30:[31,'a'],flash:[28,'a'],glm:[26,'a'],qwen4:[24,'a'],qwen27:[20,'a'],ink:[19,'a']}},
  hled:{n:'HLE-Diamond',g:'gen',max:50,u:'%',d:"The hardest, double-checked questions from Humanity's Last Exam. The bar scale stops at 50%.",src:AAS,
    v:{glm54:[36.9,'a'],kimi:[37.3,'a'],ds41:[33.1,'a'],mflash:[32.7,'a'],muse30:[24.7,'a'],nano:[24.6,'a'],glm:[18.2,'a'],flash:[16.3,'a'],qwen27:[15.3,'a'],ink:[15.2,'a'],qwen4:[11.1,'a'],gem31:[7.2,'a'],gem26:[6.2,'a'],gem12:[5.2,'a'],oss20:[4.8,'a'],oss120:[3.8,'a']}},
  gpqa:{n:'GPQA Diamond',max:100,u:'%',d:'Graduate science questions written so that a web search does not help. Most models now score close together, so it is not part of the combined score.',src:['gpqa','q4','aaglm'],
    v:{flash:[92.3,'a'],qwen27:[90.5,'a'],qwen4:[86.9,'l'],gem31:[85.7,'a'],q36:[84.1,'a'],gem26:[79.2,'a'],oss120:[78.2,'a'],glm:[91.2,'a'],gem12:[75.3,'a'],oss20:[68.8,'a']}},
  swe:{n:'DeepSWE 1.1',max:100,u:'%',d:'Long software tasks in real repositories. Each lab ran its own model, so it is not part of the combined score.',src:['muse','q4','qfn','q38'],
    v:{muse30:[74.1,'l'],qwen4:[61.8,'l'],flash:[58.7,'l'],qwen27:[42.2,'l']}}
};
// Three combined scores. Each test is rescaled so that the best model here gets 100, then averaged.
// alt: tests to fall back on when none of the main ones were run. Those are measured against the main test's best score.
const SCORES = {
  gen: {n:'General',     of:['aa','hled'],alt:[]},
  tool:{n:'Tool calling',of:['auto'],     alt:['tau','ent']},
  code:{n:'Coding',      of:['tb','fc'],  alt:[]}
};
const topOf = k => Math.max(...PICK.map(m => BENCH[k].v[m]?.[0] || 0));
function score(m, s) {
  const {of, alt} = SCORES[s], mean = a => a.reduce((x, y) => x + y, 0) / a.length, L = of.filter(k => BENCH[k].v[m]);
  if (L.length) return {v: Math.round(mean(L.map(k => BENCH[k].v[m][0] / topOf(k) * 100))), part: L.length < of.length, used: L};
  const A = alt.filter(k => BENCH[k].v[m]);
  return A.length ? {v: Math.round(mean(A.map(k => BENCH[k].v[m][0])) / topOf(of[0]) * 100), part: true, used: A} : null;
}

// Epoch Capabilities Index, read on 1 January 2027: score, then the low and high end of its interval.
// Epoch has not scored gem12 or flash yet, so the chart lists them below the axis.
const ECI = {
  kimi: [161.21,159.02,163.71], ds41: [160.33,157.49,163.56], mflash: [160.05,157.7,162.75], glm54: [157.48,155.31,159.84],
  nano: [156.97,154.75,159.42], muse30: [156.39,154.21,158.76], glm: [153.43,151.67,155.3], ink: [150.88,149.11,152.74],
  qwen4: [150.69,148.6,152.84], qwen27: [150.66,148.91,152.49], gem31: [145.9,144.1,147.73], q36: [143.84,142,145.63],
  gem26: [141.24,139.04,143.46], oss120: [139.6,137.79,141.35], oss20: [134.72,132.21,137.15]
};
// Exact row names in the public CSV. Scores describe the model, not each repack.
const EPOCH_NAMES = {
  kimi:'Kimi K3.1 Pro',
  ds41:'DeepSeek V4.1 Flash 1214',
  mflash:'Mistral 5 Flash Preview',
  glm54:'GLM-5.4',
  nano:'Mistral 5 Nano Preview',
  muse30:'Muse Glimmer 1.5',
  glm:'GLM-5.3-Flash',
  ink:'Inkling 2 Mini',
  qwen4:'Qwen4-35B-A3B',
  qwen27:'Qwen 3.8 27B',
  gem31:'Gemma 4 31B IT',
  q36:'Qwen 3.6 35B-A3B',
  gem26:'Gemma 4 26B A4B',
  oss120:'gpt-oss-120b',
  oss20:'gpt-oss-20b'
};

// ---- the picker -----------------------------------------------------------
// Tier 1 and tier 2. bw for SSDs and RAM is GB/s. ram: fixed amount for servers.
const DEV = {
  sata:{n:'SATA SSD',mem:'0.55 GB/s',bw:.55},gen3:{n:'PCIe 3 NVMe',mem:'3.5 GB/s',bw:3.5},gen4:{n:'PCIe 4 NVMe',mem:'7 GB/s',bw:7},gen5:{n:'PCIe 5 NVMe',mem:'14 GB/s',bw:14},
  ddr4:{n:'DDR4 desktop',mem:'51 GB/s',bw:51,ch:2},ddr5:{n:'DDR5 desktop',mem:'90 GB/s',bw:90,ch:2},
  xeon:{n:'Used dual Xeon',mem:'256 GB DDR4',bw:188,ch:8,ram:256},epyc:{n:'EPYC server',mem:'384 GB DDR5',bw:460,ch:12,ram:384}
};
const TYPES = {
  ssd: {n:'SSD',d:'Model streams from disk',dev:['sata','gen3','gen4','gen5'],eng:['llama','colibri','infer','mag'],g:['Fits fully in RAM','Streams from the SSD','Will not run'],ram:16,rams:[16,32,64,128],home:['gen4','infer','qwen4']},
  cpu: {n:'RAM and CPU only',d:'No graphics card',dev:['ddr4','ddr5','xeon','epyc'],eng:['llama','ik','ollama','colibri','mag','infer'],g:['Fits fully in RAM','Spills onto the SSD','Will not fit'],ram:64,rams:[16,32,64,96,128],home:['ddr5','llama','q36']},
  box: {n:'AI mini PCs',d:'128 GB shared memory',dev:['halo','spark'],eng:['llama','ik','ollama','vllm','strata','atomic','abyss','basalt','maya','mag','ds4','colibri','infer'],g:['Fits fully','Spills onto the SSD','Will not fit'],home:['spark','llama','oss120']},
  mac: {n:'Mac',d:'Apple silicon',dev:['m4pro','m5pro','m4max','m5max','m3u','m5u'],eng:['mlx','omlx','llama','ollama','pulsar','strata','atomic','mag','ds4','colibri','infer'],g:['Fits fully','Spills onto the SSD','Will not fit'],home:['m5max','omlx','qwen4']},
  gpu: {n:'NVIDIA GPUs',d:'Graphics cards',dev:[...new Set(Object.values(GPU_FAMILIES).flat())],eng:['llama','ik','ollama','vllm','exl','strata','atomic','abyss','basalt','ada','ninfer','maya','mag','ds4','colibri','infer'],g:['Fits on the card','Uses system RAM','Streams from SSD','Will not fit'],ram:64,rams:[32,64,96,128,192,256],home:['rtx4090','llama','qwen27']}
};
const PICK = ['gem12','oss20','gem26','ink','qwen27','muse30','gem31','q36','qwen4','nano','oss120','flash','mflash','glm','ds41','glm54','kimi'];
const name = h => (HW[h] || DEV[h]).n;

// One or two sentences about each device, engine and model
const ABOUT = {
  sata:'The slowest option. Every gigabyte takes about two seconds to read.',
  gen3:'Reads half as fast as the PCIe 4 drives in most recent PCs.',
  gen4:'What most recent PCs have. It reads 7 GB a second, and RAM is more than ten times faster.',
  gen5:'The fastest home drives. RAM is still about six times faster.',
  ddr4:'Two memory channels and no graphics card, so small mixtures are the sensible choice.',
  ddr5:'Two memory channels and no graphics card. A fast card reads its memory about ten times quicker.',
  xeon:'Two older server CPUs. Slow next to a graphics card, but with room for big mixtures.',
  epyc:'Twelve memory channels make it faster than both AI mini PCs here, with three times the memory.',
  rtx3060:'The 12 GB card holds small models fully. Larger mixtures can run with help from system RAM.',
  rtx3060ti:'The 8 GB GDDR6 model has 448 GB/s of bandwidth. Larger models use system memory or storage.',
  rtx3070:'The 8 GB card uses a 256-bit memory bus. Watch the extra space required by a draft model.',
  rtx3070ti:'The 8 GB Ti uses 19 Gb/s GDDR6X over a 256-bit bus. That gives 608 GB/s. Reserve space for the KV cache before choosing a draft model.',
  rtx3080:'The 10 GB version uses a 320-bit memory bus. At 19 Gb/s per pin that gives 760 GB/s. The 12 GB version uses a wider bus.',
  rtx3080ti:'The 3080 Ti has 12 GB of GDDR6X on a 384-bit bus. The rated bandwidth is 912 GB/s. The 10 GB RTX 3080 has its own results.',
  rtx4060:'The 8 GB desktop card has 272 GB/s of memory bandwidth. Larger models need help from the host.',
  'rtx4060ti-8gb':'The 8 GB Ti has the same peak bandwidth as the 16 GB version. The smaller buffer changes how many experts fit.',
  rtx4060ti:'The 16 GB Ti can hold more experts and a longer prompt in VRAM. Both Ti editions use a 128-bit bus.',
  rtx4070:'This profile uses the desktop card with 12 GB of GDDR6X and 504 GB/s of bandwidth.',
  laptop4070:'The mobile 4070 has 8 GB and 256 GB/s of bandwidth. Power limits and cooling vary by notebook.',
  rtx5060:'The 16 GB 5060 Ti reads NVFP4 directly. Its 8 GB counterpart has a separate profile.',
  rtx5070:'The same 16 GB as the 5060 Ti, with memory that is twice as fast.',
  rtx5080:'Only a little faster than the 5070 Ti for this job, with the same 16 GB.',
  rtx3090:'24 GB of memory at 936 GB/s. This Ampere card lacks native FP8 and NVFP4 instructions. Some runtimes unpack those weights to a supported format.',
  rtx3090ti:'24 GB of GDDR6X at 21 Gb/s on a 384-bit bus. The Ti reaches 1,008 GB/s of peak bandwidth. The benchmark used a single card.',
  a4000:'A 140 W single-slot Ampere card. The Qwen4 test exposed 15,352 MiB of VRAM with ECC enabled.',
  ada2000:'A low-profile 70 W Ada card. It has 16 GB of GDDR6 and a 128-bit memory bus.',
  ada6000:'The 48 GB RTX 6000 Ada has a 384-bit GDDR6 bus. The Blackwell RTX PRO 6000 has its own results.',
  rtx4090:'Fast memory with enough room for a 30B model at 4 bits. It runs FP8, but not NVFP4 at full speed.',
  rtx5090:'The fastest memory on a home card. It also reads NVFP4 natively.',
  pro6000:'A workstation card with the memory speed of a 5090 and three times the room.',
  halo:'The processor and graphics share one pool of memory. Big mixtures fit, but big dense models are slow.',
  spark:'An NVIDIA AI mini PC with one shared pool of memory. It holds about the same models as Strix Halo and also runs Basalt.',
  m4pro:'Processor and graphics share the memory. Best with mixtures that use few weights for each token.',
  m5pro:'Processor and graphics share the memory. A little faster than the M4 Pro, with more room here.',
  m4max:'Twice the memory speed of the M4 Pro, and room for 100B class mixtures.',
  m5max:'Twice the memory speed of the M5 Pro, and room for 100B class mixtures.',
  m3u:'Enough memory for models that fit on no single graphics card.',
  m5u:'The fastest memory of any Mac here, with room for huge models.',
};
// Developers, and the size tiers by total parameters in billions
const DEVS = {zai:'Z.ai',meta:'Meta',mistral:'Mistral',deepseek:'DeepSeek',qwen:'Alibaba',ink:'Thinking Machines',kimi:'Moonshot',gemma:'Google',openai:'OpenAI'};
const TIERS = [['Small','Under 30B',30],['Medium','30B to 50B',50],['Large','90B to 180B',200],['Huge','Over 300B',1e9]];
