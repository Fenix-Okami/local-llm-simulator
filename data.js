// Everything the page shows comes from this file.
// Edit this file to add hardware, models, engines or runs. The README explains the format.
// Reported runs were collected from the public pages in SRC on 1 January 2027.
const SRC = {
  eci:   ['Epoch AI, Epoch Capabilities Index', 'https://epoch.ai/benchmarks/eci'],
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

// mem: total GB, use: GB a model can realistically occupy, bw: memory bandwidth GB/s
const HW = {
  rtx3060:{n:'RTX 3060',      v:'NVIDIA',mem:12, use:12, bw:360, p:'$357 used'},
  rtx5060:{n:'RTX 5060 Ti',   v:'NVIDIA',mem:16, use:16, bw:448, p:'$799 new'},
  rtx5070:{n:'RTX 5070 Ti',   v:'NVIDIA',mem:16, use:16, bw:896, p:'$1,325 used'},
  rtx5080:{n:'RTX 5080',      v:'NVIDIA',mem:16, use:16, bw:960, p:'about $2,200'},
  rtx3090:{n:'RTX 3090',      v:'NVIDIA',mem:24, use:24, bw:936, p:'$1,700 used'},
  rtx4090:{n:'RTX 4090',      v:'NVIDIA',mem:24, use:24, bw:1008,p:'$3,182 used'},
  rtx5090:{n:'RTX 5090',      v:'NVIDIA',mem:32, use:32, bw:1792,p:'$6,546 used'},
  pro6000:{n:'RTX PRO 6000',  v:'NVIDIA',mem:96, use:96, bw:1792,p:'$16,290'},
  rx7900: {n:'RX 7900 XTX',   v:'AMD',   mem:24, use:24, bw:960, p:'$1,275 used'},
  r9700:  {n:'Radeon R9700',  v:'AMD',   mem:32, use:32, bw:640, p:'from $1,900'},
  b70:    {n:'Arc Pro B70',   v:'Intel', mem:32, use:32, bw:608, p:''},
  halo:   {n:'Strix Halo',    v:'AMD',   mem:128,use:110,bw:256, p:'from $2,779',uni:1},
  spark:  {n:'DGX Spark',     v:'NVIDIA',mem:128,use:116,bw:273, p:'$6,950',uni:1},
  m4pro:  {n:'Mac M4 Pro',    v:'Apple', mem:48, use:36, bw:273, p:'',uni:1},
  m5pro:  {n:'Mac M5 Pro',    v:'Apple', mem:64, use:48, bw:307, p:'',uni:1},
  m4max:  {n:'Mac M4 Max',    v:'Apple', mem:128,use:96, bw:546, p:'',uni:1},
  m5max:  {n:'Mac M5 Max',    v:'Apple', mem:128,use:96, bw:614, p:'$5,099',uni:1},
  m3u:    {n:'Mac M3 Ultra',  v:'Apple', mem:512,use:384,bw:819, p:'',uni:1},
  m5u:    {n:'Mac M5 Ultra',  v:'Apple', mem:512,use:384,bw:1200,p:'',uni:1}
};

// f16: GB at 16 bit for the part that must sit in fast memory. moe: active/total billions
const MODELS = {
  qwen8:  {n:'Qwen3 8B',            by:'Alibaba',f16:16.4,arch:'Dense, 8B',                      ctx:'40K', lic:'Apache 2.0',gg:'unsloth/Qwen3-8B-GGUF',hf:'Qwen/Qwen3-8B',old:1,d:'The old speed yardstick. Almost every card has a result for it.'},
  gem12:  {n:'Gemma 4 12B',         by:'Google', f16:24,  arch:'Dense, 12B',                     ctx:'256K',lic:'Apache 2.0',gg:'unsloth/gemma-4-12b-it-GGUF',d:'The best fit for a 12 GB card or a 16 GB laptop.'},
  oss20:  {n:'gpt-oss 20B',         by:'OpenAI', only4:12.1,moe:1,act:3.6,tot:21,arch:'Mixture, 3.6B of 21B active',ctx:'128K',lic:'Apache 2.0',gg:'ggml-org/gpt-oss-20b-GGUF',hf:'openai/gpt-oss-20b',d:'Ships in 4 bit. Very fast on any 16 GB card.'},
  gem26:  {n:'Gemma 4 26B',         by:'Google', f16:52,moe:1,act:3.8,tot:25,arch:'Mixture, 3.8B of 25B active',ctx:'256K',lic:'Apache 2.0',gg:'unsloth/gemma-4-26B-A4B-it-GGUF',d:'Close to the 31B in quality at three times the speed.'},
  qwen27: {n:'Qwen3.8 27B',         by:'Alibaba',f16:54.7,arch:'Dense, 27B',                     ctx:'262K',lic:'Apache 2.0',gg:'unsloth/Qwen3.8-27B-GGUF',hf:'Qwen/Qwen3.8-27B',mlx:'mlx-community/Qwen3.8-27B-4bit',d:'The most tested 24 GB model of late 2026.'},
  muse30: {n:'Muse Glimmer 1.5',    by:'Meta',   f16:55.7,arch:'Dense, 30B',                     ctx:'1M',  lic:'Apache 2.0',gg:'unsloth/Muse-Glimmer-1.5-30B-GGUF',hf:'meta-models/Muse-Glimmer-1.5-30B',d:''},
  gem31:  {n:'Gemma 4 31B',         by:'Google', f16:64,  arch:'Dense, 31B',                     ctx:'256K',lic:'Apache 2.0',gg:'unsloth/gemma-4-31B-it-GGUF',hf:'google/gemma-4-31B-it',d:'A strong general model, with vision built in.'},
  q36:    {n:'Qwen3.6 35B-A3B',     by:'Alibaba',f16:70,moe:1,act:3,tot:35,arch:'Mixture, 3B of 35B active',  ctx:'262K',lic:'Apache 2.0',gg:'unsloth/Qwen3.6-35B-A3B-GGUF',hf:'Qwen/Qwen3.6-35B-A3B',d:'The speed favorite for 24 GB cards and Macs.'},
  qwen4:  {n:'Qwen4 35B-A3B',       by:'Alibaba',f16:72,moe:1,act:3,tot:35,arch:'Mixture, 3B of 35B active',  ctx:'1M',  lic:'Apache 2.0',gg:'unsloth/Qwen4-35B-A3B-GGUF',hf:'Qwen/Qwen4-35B-A3B',d:'Adds a 20B lookup table that can stay on the SSD.'},
  llama70:{n:'Llama 3.x 70B',       by:'Meta',   f16:141, arch:'Dense, 70B',                     ctx:'128K',lic:'Llama license',gg:'unsloth/Llama-3.3-70B-Instruct-GGUF',hf:'meta-llama/Llama-3.3-70B-Instruct',old:1,d:'Older. Shows how slow a big dense model is.'},
  oss120: {n:'gpt-oss 120B',        by:'OpenAI', only4:63.4,moe:1,act:5.1,tot:117,arch:'Mixture, 5.1B of 117B active',ctx:'128K',lic:'Apache 2.0',gg:'ggml-org/gpt-oss-120b-GGUF',hf:'openai/gpt-oss-120b',d:'Made for 96 GB and up. Good on unified memory.'},
  flash:  {n:'Qwen3.8 Flash-Next',  by:'Alibaba',f16:258,moe:1,act:6,tot:125,arch:'Mixture, 6B of 125B active',ctx:'262K',lic:'Qwen Community',gguf:['q2_0','iq3xxs','iq3s','iq4xs','q4xl','q5m','q6k','q8'],gg:'unsloth/Qwen3.8-Flash-Next-GGUF',hf:'Qwen/Qwen3.8-Flash-Next',d:'The top GPQA score here. Adds a 51B lookup table.'},
  nano:   {n:'Mistral 5 Nano',      by:'Mistral',gbs:{q2k:38.3,q3k:49.9,mx:53.4,q8:58},moe:1,act:6.7,tot:95.2,arch:'Mixture, 6.7B of 95B active',ctx:'1M',lic:'Mistral open weight',gg:'unsloth/NemoChonk-Nano-95B-A7B-Preview-GGUF',hf:'mistralai/NemoChonk-Nano-95B-A7B-Preview',d:''},
  mflash: {n:'Mistral 5 Flash',     by:'Mistral',gbs:{q2k:120.3,q3k:175.2,q4m:233.3},moe:1,act:24.1,tot:422,arch:'Mixture, 24B of 422B active',ctx:'1M',lic:'Mistral open weight',gg:'ggml-org/NemoChonk-Flash-422B-A24B-Preview-GGUF',d:''},
  glm:    {n:'GLM-5.3 Flash',       by:'Z.ai',   gbs:{q2k:108.7,iq3xxs:120.4,q4xl:199.7,q5m:240.3,q6k:291.8,q8:350},moe:1,act:18,tot:320,arch:'Mixture, 18B of 320B active',ctx:'1M',lic:'MIT',gg:'unsloth/GLM-5.3-Flash-GGUF',d:''},
  ds41:   {n:'DeepSeek V4.1 Flash', by:'DeepSeek',gbs:{iq2xxs:170,q3k:253,q4xl:350,q8:413},moe:1,act:16,tot:552,arch:'Mixture, 16B of 552B active',ctx:'1M',lic:'MIT',gg:'vcruz305/DeepSeek-V4.1-Flash-GGUF',d:''},
  ink:    {n:'Inkling 2 Mini',      by:'Thinking Machines',f16:52.2,gguf:['iq4nl','q8','bf16'],moe:1,act:5.4,tot:26.4,ctx:'1M',lic:'Apache 2.0',gg:'ggml-org/Inkling-2-Mini-GGUF',d:''},
  glm54:  {n:'GLM-5.4',             by:'Z.ai',   gbs:{iq2s:232.9,iq3s:331.1,q4m:427.6},moe:1,act:40,tot:754,ctx:'',lic:'',gg:'',d:''},
  kimi:   {n:'Kimi K3.1 Pro',       by:'Moonshot',gbs:{mx:1560},moe:1,act:104,tot:2800,arch:'Mixture, 104B of 2,800B active',ctx:'1M',lic:'Kimi license',gg:'',d:''}
};

// How wide each class is, in bits
const Q = {q1:1,q2:2,q3:3,q4:4,q5:5,q6:6,q8:8,bf16:16};
// Named formats. c: class, r: size next to the 16-bit file, tag: name on Hugging Face, b: badge, d: one line about it
const F = {
  iq1s:  {n:'IQ1_S',    c:'q1',r:.113,tag:'UD-IQ1_S', d:'About 1 bit for most weights. Expect clear quality loss'},
  q2_0:  {n:'Q2_0',     c:'q2',r:.15, tag:'Q2_0',     d:'2-bit files trained to lose less, made for big mixtures'},
  iq2xxs:{n:'IQ2_XXS',  c:'q2',r:.14, tag:'UD-IQ2_XXS',d:'For models that are far too big otherwise'},
  iq2xs: {n:'IQ2_XS',   c:'q2',r:.15, tag:'UD-IQ2_XS',d:'For models that are far too big otherwise'},
  iq2s:  {n:'IQ2_S',    c:'q2',r:.154,tag:'IQ2_S',    d:'For models that are far too big otherwise'},
  q2k:   {n:'Q2_K_XL',  c:'q2',r:.182,tag:'UD-Q2_K_XL',d:'Smallest one worth using'},
  stq:   {n:'STQ-Trellis',c:'q2',r:.17,d:'Basalt packs at 1.5 to 4 bits, size varies by pack'},
  iq3xxs:{n:'IQ3_XXS',  c:'q3',r:.199,tag:'UD-IQ3_XXS',d:'Squeezes a model onto a smaller card'},
  iq3s:  {n:'IQ3_S',    c:'q3',r:.219,tag:'IQ3_S',    d:'Squeezes a model onto a smaller card'},
  q3k:   {n:'Q3_K_XL',  c:'q3',r:.239,tag:'UD-Q3_K_XL',d:'The best of the 3-bit files'},
  iq4xs: {n:'IQ4_XS',   c:'q4',r:.263,tag:'UD-IQ4_XS',d:'4-bit for when memory is tight'},
  iq4nl: {n:'IQ4_NL',   c:'q4',r:.338,tag:'IQ4_NL',   b:'Recommended',d:'The default file for this model'},
  q4m:   {n:'Q4_K_M',   c:'q4',r:.303,tag:'Q4_K_M',   b:'Most popular',d:'The usual default'},
  q4xl:  {n:'Q4_K_XL',  c:'q4',r:.324,tag:'UD-Q4_K_XL',b:'Recommended',d:'A little bigger and more accurate than Q4_K_M'},
  q5m:   {n:'Q5_K_M',   c:'q5',r:.364,tag:'UD-Q5_K_M',d:'A step up when you have room'},
  q6k:   {n:'Q6_K',     c:'q6',r:.402,tag:'UD-Q6_K',  d:'Very close to the original'},
  q8:    {n:'Q8_0',     c:'q8',r:.53, tag:'Q8_0',     d:'Nearly the same as the original'},
  nv:    {n:'NVFP4',    c:'q4',r:.31, b:'Recommended',d:'4-bit format that RTX 50 cards read natively'},
  mx:    {n:'MXFP4',    c:'q4',r:.31, tag:'MXFP4',    d:'The 4-bit format this model was released in'},
  w4:    {n:'INT4',     c:'q4',r:.303,b:'Most popular',d:'AWQ, GPTQ and W4A16 checkpoints'},
  fp8:   {n:'FP8',      c:'q8',r:.52, d:'8-bit, nearly the same as the original'},
  bf16:  {n:'BF16',     c:'bf16',r:1, tag:'BF16',     d:'The original weights'},
  e3:    {n:'EXL3 3.0', c:'q3',r:.19, d:'3 bits for each weight'},
  e4:    {n:'EXL3 4.0', c:'q4',r:.25, b:'Recommended',d:'4 bits for each weight'},
  e5:    {n:'EXL3 5.0', c:'q5',r:.3125,d:'5 bits for each weight'},
  e6:    {n:'EXL3 6.0', c:'q6',r:.375,d:'6 bits for each weight'},
  e8:    {n:'EXL3 8.0', c:'q8',r:.5,  d:'8 bits for each weight'},
  o2:    {n:'oQ2e',     c:'q2',r:.17, d:'oMLX mix for very big models'},
  m4:    {n:'MLX 4-bit',c:'q4',r:.281,b:'Most popular',d:'The plain MLX conversion'},
  o4:    {n:'oQ4e',     c:'q4',r:.295,b:'Recommended',d:'oMLX mix that gives important layers more bits'},
  o6:    {n:'oQ6e',     c:'q6',r:.41, d:'oMLX mix for better accuracy'},
  m8:    {n:'MLX 8-bit',c:'q8',r:.53, d:'Nearly the same as the original'},
  sc:    {n:'Compact',  c:'q2',r:.16, d:'Strata pack for small cards'},
  sb:    {n:'Balanced', c:'q4',r:.31, b:'Recommended',d:'Strata pack for most machines'},
  su:    {n:'Ultra',    c:'q5',r:.39, d:'Strata pack with the best quality'},
  ms:    {n:'Maya-S',   c:'q2',r:.18, b:'Recommended',d:'Project Maya tier, small'},
  mm:    {n:'Maya-M',   c:'q3',r:.23, d:'Project Maya tier, medium'},
  ml:    {n:'Maya-L',   c:'q4',r:.31, d:'Project Maya tier, large'},
  fitq:  {n:'FITQ 4.0', c:'q4',r:.25, b:'Recommended',d:'The file Project Maya suggests'},
  d2:    {n:'2-bit mix',c:'q2',r:.182,d:'DwarfStar file with 2-bit experts'},
  d4:    {n:'4-bit mix',c:'q4',r:.303,d:'DwarfStar file with 4-bit experts'}
};
// Exact file sizes in GB where the publisher lists them. Qwen4 leaves out its lookup table, which stays on the SSD
const SIZES = {
  muse30:{q2k:12.4,iq3xxs:13.1,iq4xs:15.7,q4xl:15.7,nv:16.4,q5m:19.2,q8:29.6,bf16:55.7},
  gem31:{q2k:11.8,iq3xxs:11.8,iq4xs:16.4,q4m:18.3,q4xl:18.8,q5m:21.7,q6k:25.2,q8:32.6,bf16:61.4},
  q36:  {q2k:12.3,iq3xxs:13.2,iq4xs:17.7,q4m:22.1,q4xl:22.4,q5m:26.5,q6k:29.3,q8:36.9,bf16:69.4},
  qwen4:{iq1s:10.8,iq3xxs:17.3,q4xl:25.1,iq4xs:20.9,q4m:24.1,sc:11.5,sb:22.6,su:28.1},
  ink:  {iq4nl:17.6,q8:27.8}, nano:{sc:38.2,su:50.7}, glm54:{m4:422.4}
};
const GG = ['q2k','iq3xxs','iq4xs','q4m','q4xl','q5m','q6k','q8','bf16'];
// The two models I found 1-bit files for
MODELS.qwen27.gguf = MODELS.qwen4.gguf = ['iq1s', ...GG];

// f: speed relative to llama.cpp when the model fits. o: the same when experts sit in system RAM.
// fm: formats the engine loads ('gguf' or a list for each model, '*' is the default). sup: models the project lists (missing means any).
// ssd: share of raw SSD speed it turns into useful reads. d: drafts ahead by default.
const ENG = {
  llama: {n:'llama.cpp', f:1,   o:1,  fm:'gguf',ssd:.45,t:'Runs on everything'},
  ik:    {n:'ik_llama.cpp',f:1.24,o:1,fm:'gguf',t:'llama.cpp tuned for CPUs'},
  ollama:{n:'Ollama',    f:.9,  o:.9, fm:'gguf',t:'Easiest to start with'},
  vllm:  {n:'vLLM',      f:1.1, o:.32,fm:{'*':['w4','nv','fp8','bf16'],nano:['mx'],kimi:['mx']},t:'Best for many users'},
  exl:   {n:'ExLlamaV3', f:1.13,o:1,  fm:{'*':['e3','e4','e5','e6','e8']},moeOff:1,t:'Good at low bits'},
  mlx:   {n:'MLX',       f:1.17,      fm:{'*':['m4','o4','o6','m8','bf16'],nano:['mx','o4'],ds41:['o2','o4'],glm:['o4','m8'],mflash:['o4'],glm54:['m4'],kimi:['mx']},t:'Made for Apple silicon'},
  pulsar:{n:'Pulsar',    f:2.1,       fm:{'*':['m4']},d:1,sup:['qwen27','q36','qwen4','muse30','ink'],t:'Fast drafting on a Mac'},
  strata:{n:'Strata',    f:1.4, o:4,  d:1,sup:['qwen4','flash','q36','muse30','nano','ds41','ink'],t:'Built for RAM offloading',
    fm:{qwen4:['sc','iq3xxs','iq4xs','sb','q4xl','su'],flash:['q2_0','iq3xxs','iq3s','iq4xs','nv','q4xl','q8'],q36:['q4xl','q6k','q8'],muse30:['iq3xxs','iq3s','iq4xs','nv','q4xl','q6k','q8'],nano:['sc','su'],ds41:['iq2xxs'],ink:['iq3s','q4xl']}},
  basalt:{n:'Basalt',    f:2.4, o:5.5,d:1,sup:['gem12','gem26','gem31','qwen27','muse30','q36','qwen4','nano','flash','glm','ds41','ink'],t:'RTX 50 series and newer',
    fm:{'*':['nv'],gem12:['fp8'],nano:['mx'],flash:['q2_0','iq3xxs','iq3s','iq4xs','nv','q8'],qwen4:['stq','nv'],muse30:['stq','nv'],ds41:['stq','nv'],glm:['iq3xxs','q4xl']}},
  ada:   {n:'Basalt-Ada',f:2,   o:4.4,d:1,sup:['gem12','gem26','gem31','qwen27','q36','qwen4','flash','ds41','ink'],t:'Basalt for RTX 40 cards',
    fm:{'*':['nv'],gem12:['fp8'],qwen27:['iq4xs','q4xl','nv'],qwen4:['iq4xs','q4xl','nv'],q36:['q4xl','nv'],flash:['iq2xxs','iq3xxs','iq4xs','nv'],ds41:['iq2xxs']}},
  maya:  {n:'Project Maya',f:1.3,o:3, d:1,ssd:4,sup:['qwen4','nano','glm','ds41','flash','ink'],t:'Uses GPU, RAM and SSD',
    fm:{qwen4:['iq3s','fitq','q4xl'],nano:['ms','mm','ml'],glm:['ms','mm','ml'],ds41:['ms','mm','q4xl'],flash:['iq2xs','q5m'],ink:['ml','q4xl']}},
  mag:   {n:'Magnitude', f:1.4, o:2,  fm:'gguf',d:1,ssd:4,sup:['qwen4','flash','glm','ds41','muse30'],t:'Uses GPU, RAM and SSD'},
  ds4:   {n:'DwarfStar', f:1,         fm:{nano:['mx'],flash:['d2','d4'],glm:['d2'],ds41:['d2','d4']},ssd:1,sup:['nano','flash','glm','ds41'],t:'Small C engine for big mixtures'},
  colibri:{n:'Colibri',  f:.45,       fm:'gguf',ssd:1,sup:['qwen27','q36','qwen4','flash','glm','ds41','kimi'],t:'Streams experts from disk'},
  infer: {n:'InferSSD',  f:.6,        fm:'gguf',ssd:4,sup:['q36','qwen4','flash','ds41'],t:'Streams with a smart cache'}
};

// [hardware, model, quant class, quant as reported, engine ('' = not stated), tok/s, prompt tok/s, source, flags, note]
// flags: s = speculative decoding added on top, d = engine drafts ahead by default, r = spills into system RAM or SSD
const RUNS = [
['rtx5090','qwen8','q4','Q4_K_XL','llama',145.3,6956,'hc'],['pro6000','qwen8','q4','Q4_K_XL','llama',140.6,7588,'hc'],
['rtx4090','qwen8','q4','Q4_K_XL','llama',104.3,0,'hc'],['rtx5080','qwen8','q4','Q4_K_XL','llama',94.1,0,'hc'],
['rtx5070','qwen8','q4','Q4_K_XL','llama',87.5,0,'hc'],['rtx3090','qwen8','q4','Q4_K_XL','llama',87.5,2572,'hc'],
['rtx5060','qwen8','q4','Q4_K_XL','llama',51.4,1448,'hc'],['rtx3060','qwen8','q4','Q4_K_XL','llama',42.0,0,'hc'],
['r9700','qwen8','bf16','FP16','vllm',27.7,0,'r9700'],

['rtx5090','gem12','q4','not stated','llama',142,0,'r5090'],['rtx4090','gem12','q4','QAT Q4_0','llama',99.7,0,'r4090'],
['rtx5070','gem12','q4','QAT Q4_0','llama',92.5,0,'r5070'],['rtx3060','gem12','q4','not stated','llama',38.5,0,'r3060'],
['halo','gem12','q4','QAT Q4_0','llama',25.9,0,'rhalo'],['halo','gem12','bf16','BF16','llama',8.36,178,'hup'],

['rtx5090','oss20','q4','MXFP4','llama',282.5,9848,'oss'],['pro6000','oss20','q4','MXFP4','llama',286.9,11522,'oss'],
['rtx4090','oss20','q4','MXFP4','llama',222,8022,'oss'],['rtx5080','oss20','q4','MXFP4','llama',204.9,7477,'oss'],
['rtx5070','oss20','q4','MXFP4','llama',189.5,6340,'oss'],['rtx3090','oss20','q4','MXFP4','llama',161.8,5171,'oss'],
['rtx5060','oss20','q4','MXFP4','llama',111.5,3839,'oss'],['rtx3060','oss20','q4','MXFP4','llama',30.6,2230,'oss','r'],
['r9700','oss20','q4','not stated','llama',163.3,0,'r9700'],['b70','oss20','q4','MXFP4','llama',134.2,0,'rb70'],
['halo','oss20','q4','MXFP4','llama',67.2,0,'rhalo'],['spark','oss20','q4','MXFP4','llama',83.4,4506,'spark'],
['m4max','oss20','q4','MXFP4','llama',92.4,1277,'oss','','36 GB model'],['m3u','oss20','q4','MXFP4','llama',115.5,2816,'oss'],

['rtx5090','gem26','q4','Q4_K_M','llama',232.4,0,'r5090'],['rtx5090','gem26','q4','Q4_K_M','ollama',186,0,'muninn'],
['rtx4090','gem26','q4','UD-IQ4_XS','llama',161.4,0,'r4090'],['rtx5080','gem26','q4','UD-Q4_K_XL','llama',162,4919,'lpG4'],
['rtx5070','gem26','q4','UD-IQ4_XS','llama',59.4,0,'r5070','r'],['rtx5060','gem26','q4','4-bit','',95.2,3476,'lpG4'],
['b70','gem26','q8','UD-Q8_K_XL','llama',122.2,0,'rb70'],['halo','gem26','q4','QAT Q4_0','llama',65.8,1785,'hup'],
['halo','gem26','q4','4-bit','ollama',51.8,0,'rhalo'],['halo','gem26','bf16','F16','ollama',21.1,0,'hup'],
['spark','gem26','q4','Q4_K_M','ollama',39,0,'muninn'],['spark','gem26','q8','FP8','vllm',38.9,0,'nvf'],
['spark','gem26','bf16','BF16','vllm',23.7,3105,'nvf'],['m4max','gem26','q4','4-bit','',88.1,1408,'lpG4'],
['m5max','gem26','q4','4-bit','',113,2645,'lpG4','','median of 3'],['m3u','gem26','q4','4-bit','',87.8,2595,'lpG4'],

['rtx3090','qwen27','q4','Q4_K_M','llama',43.6,1516,'tps'],['rtx3090','qwen27','q5','Q5_K_M','llama',36.7,0,'kingy'],
['rtx3090','qwen27','q6','Q6_K','llama',34.0,0,'kingy'],['rtx3090','qwen27','q4','W4A16','vllm',32.6,0,'r3090','','card limited to 250 W'],
['rtx4090','qwen27','q4','Q4_K_M','llama',48.9,3424,'tps'],['rtx4090','qwen27','q5','Q5_K_M','llama',41.8,0,'kingy'],
['rtx4090','qwen27','q6','Q6_K','llama',38.7,0,'kingy'],['rtx4090','qwen27','q4','W4A16','vllm',54.3,0,'cfg'],
['rtx4090','qwen27','q4','Q4_K_M','ollama',39.9,0,'cfg'],['rtx5090','qwen27','q4','Q4_K_M','llama',77.7,0,'kingy'],
['rtx5090','qwen27','q6','Q6_K','llama',62.3,0,'kingy'],['rtx5090','qwen27','q8','Q8_0','llama',50.8,0,'kingy'],
['rtx5090','qwen27','q4','W4A16','vllm',85.7,0,'cfg'],['rtx5090','qwen27','q4','Q4_K_M','ollama',76.8,0,'cfg'],
['pro6000','qwen27','q4','AD-Q4_K_M','',67,0,'hack'],['pro6000','qwen27','q5','AD-Q5_K_M','',57,0,'hack'],
['pro6000','qwen27','q6','AD-Q6_K','',49,0,'hack'],['pro6000','qwen27','q8','Q8_0','',50,0,'hack'],
['rtx5080','qwen27','q3','UD-Q3_K_XL','llama',55.7,0,'kingy'],['rtx5080','qwen27','q4','UD-IQ4_XS','llama',53.0,0,'kingy'],
['rtx5070','qwen27','q4','4-bit','',54.7,0,'lpQ38'],['rtx5060','qwen27','q4','UD-IQ4_XS','llama',27.6,0,'r5060'],
['rtx3060','qwen27','q4','not stated','llama',5.2,0,'r3060','r','range 5.2 to 6.7'],['rx7900','qwen27','q4','4-bit','llama',38.6,0,'lpCpp','','median of 5'],
['r9700','qwen27','q4','UD-Q4_K_XL','llama',26.7,0,'r9700'],['r9700','qwen27','q5','UD-Q5_K_M','llama',24.5,0,'r9700'],
['r9700','qwen27','q6','UD-Q6_K','llama',23.2,0,'r9700'],['r9700','qwen27','q4','Q4_K_M','ollama',30,0,'r9700'],
['r9700','qwen27','q4','AWQ INT4','vllm',22,0,'r9700'],['b70','qwen27','q4','Q4_K_M','llama',27.8,0,'rb70'],
['halo','qwen27','q3','UD-Q3_K_XL','llama',15.8,0,'rhalo'],['halo','qwen27','q4','UD-Q4_K_M','llama',12.8,0,'rhalo'],
['halo','qwen27','q6','UD-Q6_K','llama',9.7,0,'rhalo'],['halo','qwen27','q8','Q8_0','llama',7.8,0,'rhalo'],
['spark','qwen27','q4','4-bit','',11.6,0,'lpSpk'],['m5max','qwen27','q4','4-bit','mlx',31.8,0,'rm5'],
['m5u','qwen27','q4','4-bit','',50,1800,'lpQ38'],['m5u','qwen27','q8','MXFP8','ollama',47.2,0,'rm5u'],
['m5u','qwen27','bf16','BF16','mlx',19.7,0,'rm5u'],['m3u','qwen27','bf16','BF16','mlx',12.5,0,'rm3u'],

['rtx4090','muse30','q4','UD-Q4_K_XL','llama',53.7,0,'r4090','','Glimmer 1.0, same size'],['m5u','muse30','q4','Meta INT4','llama',54,0,'rm5u'],
['m5max','muse30','q4','4.7 bpw','mlx',23.8,0,'rm5'],['m5max','muse30','q8','oQ8e','mlx',18,0,'rm5'],
['halo','muse30','q4','Q4_K_M','llama',12.4,357,'hup','','Glimmer 1.0, same size'],

['rtx5090','gem31','q4','Q4_K_M','llama',71.3,0,'r5090'],['rtx5090','gem31','q4','Q4_K_M','ollama',62,0,'muninn'],
['rtx4090','gem31','q4','not stated','llama',43.8,0,'r4090'],['halo','gem31','q4','Q4_K_M','llama',11.3,0,'rhalo'],
['halo','gem31','q6','Q6_K','llama',8.1,0,'rhalo'],['halo','gem31','q8','Q8_0','llama',6.5,0,'rhalo'],
['halo','gem31','q4','Q4_K_M','ollama',9.7,0,'hup'],['spark','gem31','q4','Q4_K_M','ollama',9,0,'muninn'],
['spark','gem31','q4','AWQ INT4','vllm',10.6,0,'nvf'],['spark','gem31','q8','AWQ INT8','vllm',6.5,0,'nvf'],
['spark','gem31','bf16','BF16','vllm',3.7,0,'nvf'],['m5max','gem31','q4','Q4_K_M','ollama',15,168,'lpG4','','64K context'],

['rtx5090','q36','q4','Q4_K_M','llama',274,0,'r5090'],['rtx4090','q36','q4','Q4_K_M','llama',160.6,0,'r4090'],
['rtx3090','q36','q4','Q4_K_M','llama',162.2,0,'r3090'],['pro6000','q36','q4','NVFP4','vllm',261,0,'r6000'],
['r9700','q36','q4','Q4_K_M','llama',117.7,0,'r9700'],['r9700','q36','q5','Q5_K_M','llama',109.7,0,'r9700'],
['rx7900','q36','q4','UD-Q4_K_XL','llama',87.2,0,'r7900'],['b70','q36','q4','GPTQ INT4','vllm',120,0,'rb70'],
['halo','q36','q4','Q4_K_M','llama',62,0,'rhalo'],['halo','q36','q8','Q8_0','llama',54,0,'rhalo'],
['halo','q36','q4','4-bit','ollama',54.4,0,'rhalo'],['spark','q36','q4','NVFP4','vllm',78.1,0,'rig'],
['m4max','q36','q4','4-bit','mlx',140.3,0,'rm4'],['m5max','q36','q4','4-bit','mlx',145.8,0,'rm5','','36 GB model'],
['m5u','q36','q4','4-bit','mlx',157,0,'rm5u'],['m5u','q36','q4','UD-Q4_K_XL','llama',134,0,'rm5u'],

['rtx5090','qwen4','q4','4-bit','llama',169,0,'ai','','prose prompt'],['rtx4090','qwen4','q4','Q4_K_M','llama',136.2,0,'lpQ4'],
['rtx3090','qwen4','q4','4-bit','',167.2,0,'lpQ4','','median of 2'],['rtx5080','qwen4','q4','Ollama default','ollama',68.4,0,'r5080','r'],
['rtx5060','qwen4','q4','IQ4_XS','llama',60,0,'lpQ4','r','range 60 to 67'],['halo','qwen4','q4','UD-Q4_K_XL','llama',51.8,0,'rhalo','','8K context'],
['m5max','qwen4','q4','UD-Q4_K_XL','llama',91.2,0,'rm5'],['m5max','qwen4','q4','4-bit','ollama',90,0,'rm5'],
['m5max','qwen4','q4','oQ4e','mlx',123.9,0,'rm5','','oMLX server'],['m5max','qwen4','q6','oQ6e','mlx',121.6,0,'rm5','','oMLX server'],
['m4max','qwen4','q4','oQ4e','mlx',118.7,0,'rm4','','oMLX server'],['m4max','qwen4','q6','oQ6e','mlx',105.8,0,'rm4','','oMLX server'],
['m3u','qwen4','q4','oQ4e','mlx',141.4,0,'rm3u','','oMLX server'],['m3u','qwen4','q6','oQ6e','mlx',127.8,0,'rm3u','','oMLX server'],
['m5u','qwen4','q6','oQ6e','mlx',148.7,0,'rm5u','','oMLX server'],

['pro6000','llama70','q4','Q4_K_XL','llama',28.2,0,'hc'],['spark','llama70','q4','Q4_K_M','ollama',4.4,0,'cfgbox'],
['halo','llama70','q4','Q4_K_M','llama',5.0,0,'rhalo'],['m3u','llama70','q4','not stated','llama',14.1,0,'rm3u'],
['m5u','llama70','q4','4-bit','mlx',25.2,0,'rm5u'],

['pro6000','oss120','q4','MXFP4','llama',196.3,5518,'oss'],['halo','oss120','q4','MXFP4','llama',56.6,720,'cfgbox'],
['spark','oss120','q4','MXFP4','llama',58.7,2444,'spark'],['spark','oss120','q4','MXFP4','ollama',41.1,0,'cfgbox'],
['m5max','oss120','q4','4-bit','mlx',114,0,'lpOss'],['m5u','oss120','q4','MXFP4','mlx',121.4,0,'rm5u'],
['m5u','oss120','q4','MXFP4','ollama',95,0,'rm5u'],['rtx3090','oss120','q4','Q4_K_M','llama',18.1,0,'r3090','r','pages from SSD'],

['pro6000','flash','q3','IQ3_S','llama',102.9,0,'r6000'],['halo','flash','q4','i1-Q4_K_M','llama',30.6,0,'rhalo'],
['m5max','flash','q4','UD-IQ4_XS','llama',44.4,0,'rm5'],['m5max','flash','q4','oQ4e','mlx',50,0,'rm5','','range 50 to 58'],
['m5u','flash','q4','UD-Q4_K_XL','llama',46.1,0,'rm5u','','32K context'],['rtx5090','flash','q4','4-bit','',40,1250,'lpQ38','r','median of 8'],
['rtx4090','flash','q4','4-bit','',33.6,1944,'lpQ38','r'],['rtx3090','flash','q4','4-bit','',18,190,'lpQ38','r','median of 6'],
['r9700','flash','q4','4-bit','',31.3,1002,'lpQ38','r'],['rtx3060','flash','q4','4-bit','',24,175,'lpQ38','r','median of 3'],

['rtx3090','qwen27','q4','Q4_K_M','llama',50.9,0,'rig','s','reasoning prompt'],['rtx4090','qwen27','q4','Q4_K_M','ollama',76.2,0,'cfg','s'],
['rtx5090','qwen27','q4','Q4_K_M','ollama',129.7,0,'cfg','s'],['rtx5090','qwen27','q4','W4A16','vllm',135.3,0,'cfg','s'],
['rtx5090','qwen27','q4','Q4_K_M','llama',136.7,0,'r5090','s'],['rtx5060','qwen27','q4','UD-IQ4_XS','llama',50.2,0,'r5060','s'],
['pro6000','qwen27','q4','NVFP4','vllm',150,0,'r6000','s'],['b70','qwen27','q4','GPTQ INT4','vllm',66,0,'rb70','s','prose prompt'],
['halo','qwen27','q6','Q6_K','llama',18,0,'rig','s'],['spark','qwen27','q4','not stated','vllm',19,0,'rig','s'],
['m4max','qwen27','q4','oQ4e','mlx',53.3,274,'lpQ38','s','prose prompt'],['rtx5090','qwen4','q4','4-bit','llama',224,0,'ai','s'],
['m5max','qwen4','q4','4-bit','llama',119,0,'ai','s'],['rx7900','q36','q4','UD-Q4_K_XL','llama',135.2,0,'r7900','s'],
['spark','flash','q4','NVFP4 mix','vllm',43.8,0,'nvfn','s'],

['m4pro','q36','q4','MLX 4-bit','mlx',94.7,0,'rm4p','','oMLX server'],['m4pro','qwen4','q4','MLX 4-bit','mlx',85.3,0,'rm4p','','oMLX server'],
['m5pro','gem26','q4','MLX 4-bit','mlx',85.1,0,'rm5p'],['m5pro','q36','q4','MLX 4-bit','mlx',100.2,0,'rm5p'],['m5pro','q36','q6','oQ6e','mlx',33.9,0,'rm5p','','oMLX server'],
['m5pro','qwen27','q4','MLX 4-bit','mlx',17.7,0,'rm5p'],['m5pro','qwen4','q4','UD-Q4_K_M','llama',52.5,0,'rm5p','','48 GB model'],
['m5pro','muse30','q4','QAT INT4','mlx',16.4,0,'rm5p'],['m5pro','muse30','q4','Q4_K','llama',18.2,0,'rm5p'],['m5pro','muse30','q8','oQ8e','mlx',9.8,0,'rm5p'],
['halo','qwen4','q8','Q8_0','llama',40.4,971,'lilt'],
['spark','nano','q4','MXFP4','llama',36.1,0,'nanos'],['spark','nano','q4','MXFP4','ds4',34.6,0,'ds4s','','39.6 with drafting on'],
['halo','nano','q4','MXFP4','ds4',32.9,0,'ds4h','','37.6 with drafting on'],['halo','nano','q4','MXFP4','llama',31,0,'nanou'],
['m5max','nano','q4','MXFP4','ds4',69.6,1187,'ds4m','','77.5 with drafting on'],
['spark','glm','q2','UD-Q2_K_XL','llama',17.7,0,'glms'],['spark','glm','q3','UD-IQ3_XXS','llama',15.2,0,'glms','','only 1 GB left free'],
['halo','glm','q2','IQ2_XXS','llama',30.4,0,'hup'],
['m5u','ds41','q2','2-bit S','',58.9,0,'saty','','Local Code app'],['m3u','ds41','q4','not stated','mlx',49,0,'rm3u','','oMLX server'],
['m3u','mflash','q4','not stated','mlx',15.5,0,'mfu','','Inferencer app'],['m5u','mflash','q4','oQ4e','mlx',61.8,0,'rm5u','','oMLX server'],

['rtx5090','gem12','q8','FP8','basalt',215,11999,'bas','d'],['rtx5090','gem26','q4','NVFP4','basalt',435.2,22510,'bas','d'],
['rtx5090','gem31','q4','NVFP4','basalt',135.3,6893,'bas','d'],['rtx5090','qwen27','q4','NVFP4','basalt',242.5,14013,'bas','d'],
['rtx5090','q36','q4','NVFP4','basalt',628,29567,'bas','d'],['rtx5090','muse30','q4','NVFP4','basalt',263.2,13049,'bas','d'],
['rtx5090','flash','q4','NVFP4','basalt',180,6492,'senn','rd','121 GB of RAM'],['rtx5090','flash','q4','NVFP4','strata',123,4129,'senn','rd','121 GB of RAM'],
['rtx5090','nano','q4','MXFP4','basalt',860.1,18997,'bas','rd','community run, prompt type not stated'],
['rtx5090','flash','q3','IQ3_S','basalt',227,0,'akita','rd','range 223 to 231'],['rtx5090','flash','q3','IQ3_S','strata',183,0,'akita','rd','range 158 to 208'],
['rtx5090','flash','q2','Q2_0','basalt',388,0,'akita','rd','range 377 to 400'],['rtx5090','flash','q2','Q2_0','strata',241,0,'akita','rd','range 223 to 259'],
['rtx5060','qwen4','q4','NVFP4','basalt',404.1,11066,'bas','rd','community run, prompt type not stated'],['rtx5080','qwen4','q4','NVFP4','basalt',610.3,13613,'bas','rd','community run, prompt type not stated'],
['rtx4090','qwen4','q4','NVFP4','ada',276,15400,'adaq','rd','prose, 738 on structured text'],['rtx4090','flash','q3','IQ3_XXS','ada',163,6341,'ad4','rd','Basalt-4090 fork, prose, 105 without drafting'],
['rtx4090','flash','q3','IQ3_XXS','strata',147,5279,'ad4','rd','prose'],
['rtx3090','flash','q3','IQ3_XXS','strata',118.9,2187,'st90','rd','78 without drafting'],['rtx3090','flash','q3','IQ3_XXS','llama',19.1,753,'st90','r'],
['rtx3060','flash','q3','IQ3_XXS','strata',41.5,945,'st90','rd','range 40 to 43'],
['rtx5060','flash','q3','IQ3_S','strata',48.2,343,'stc','rd','128 GB of RAM'],['rtx5060','flash','q3','IQ3_XXS','llama',9.3,0,'ngram','r','range 8.2 to 10.4'],
['halo','flash','q4','UD-IQ4_XS','strata',59.2,969,'stc','d'],['halo','flash','q3','IQ3_XXS','strata',53.5,0,'akita','d','range 50 to 57'],['halo','flash','q2','Q2_0','strata',60,0,'akita','d','range 55 to 65'],
['rtx3060','q36','q5','UD-Q5_K_XL','llama',64.4,0,'rust','r'],['rtx3060','q36','q3','Q3_K_M','llama',67.5,0,'rust','r'],['rtx3060','q36','q2','Q2','llama',68.4,0,'rust','r'],
['rtx3060','flash','q2','IQ2_XS','llama',25.6,0,'rust','r','32 GB of RAM plus SSD'],
['spark','ds41','q2','IQ2_XXS','mag',44,0,'mag','rd','vendor figure'],['rtx5090','ds41','q2','IQ2_XXS','mag',29,0,'mag','rd','vendor figure'],
['m5pro','ds41','q2','IQ2_XXS','mag',15,0,'mag','rd','vendor figure'],['rtx3090','ds41','q2','IQ2_XXS','mag',15,0,'mag','rd','vendor figure'],['rtx3060','ds41','q2','IQ2_XXS','mag',6,0,'mag','rd','vendor figure'],
['spark','flash','q2','Q2_0','mag',92,0,'mag','d','vendor figure'],['rtx5090','flash','q2','Q2_0','mag',92,0,'mag','rd','vendor figure'],['m5pro','flash','q2','Q2_0','mag',56,0,'mag','rd','vendor figure'],
['spark','glm','q2','2-bit','mag',36,0,'mag','d','vendor figure'],['rtx5090','qwen4','q4','NVFP4','mag',241,0,'mag','d','vendor figure'],
['rtx5090','glm','q3','EXL3 3.05 bpw','maya',30.1,0,'r5090','rd','128 GB of RAM'],['rtx5090','ds41','q2','Maya-S','maya',24.9,0,'r5090','rd','128 GB of RAM plus SSD'],
['rtx5090','ink','q4','NVFP4','vllm',158.2,0,'inkp','','prose prompt'],['rtx5090','ink','q4','NVFP4','basalt',351.2,0,'bas','d'],
['rtx3090','ink','q4','W4A16','vllm',73.5,0,'r3090'],['halo','ink','q4','UD-Q4_K_XL','llama',23.9,0,'inkp'],
['m5max','ink','q4','MLX 4-bit','mlx',91.6,0,'inkm'],['m5max','ink','q4','oQ4e','mlx',71.7,0,'inkm','','1K context'],['m5pro','ink','q4','IQ4_NL','llama',30,0,'rm5p'],
['m5max','ink','q4','Pulsar default','pulsar',197,0,'rm5','d'],['m5max','qwen4','q4','MLX 4-bit','pulsar',473,0,'rm5','d','vendor figure, one request'],
['m5max','muse30','q4','Meta INT4','pulsar',222,0,'rm5','d','vendor figure, one request'],
['m5u','glm54','q4','MLX 4-bit','mlx',13.9,0,'glm54','','oMLX server, 512 GB model'],['m3u','glm54','q4','4-bit','mlx',10.8,0,'glm54'],
['m5u','muse30','q4','MLX 4-bit','mlx',57.2,0,'rm5u','','oMLX server'],
['spark','qwen4','q8','FP8','vllm',43.7,0,'hwb'],['rtx5090','qwen27','q4','NVFP4','llama',84.8,0,'r5090'],
['halo','nano','q4','MXFP4 and BF16','llama',19.8,0,'rhalo','','bigger mixed file'],
['rtx5060','flash','q3','IQ3_XXS','basalt',342,0,'r5060','rd'],['rtx5060','flash','q4','UD-IQ4_XS','basalt',300,0,'r5060','rd'],
['rtx5060','flash','q4','NVFP4','basalt',307,0,'r5060','rd'],['rtx5060','flash','q8','Q8_0','basalt',112,0,'r5060','rd'],
['rtx5060','flash','q2','Q2_0','strata',93,0,'r5060','rd'],
['rtx5090','muse30','q4','4-bit','mag',376,0,'r5090','d'],['rtx3090','muse30','q4','4-bit','mag',159,0,'r3090','d'],
['spark','ds41','q8','Q8_0','llama',1.6,2.7,'infer','r','streams from SSD']
];

// Side by side engine tests, one machine and one model each
const ENGINE_TESTS = [
 {n:'RTX 4090',m:'Qwen3.8 27B, 4-bit',s:'cfg',one:[['vLLM',54.3],['llama.cpp',49.5],['Ollama',39.9]],many:[['vLLM',300,8.6],['llama.cpp',306,6.5],['Ollama',39,101.7]],t:'On one RTX 4090, vLLM and llama.cpp tie under load. The card runs out of memory for more requests.'},
 {n:'RTX 5090',m:'Qwen3.8 27B, 4-bit',s:'cfg',one:[['vLLM',85.7],['llama.cpp',77.8],['Ollama',76.8]],many:[['vLLM',936,2.3],['llama.cpp',369,6.6],['Ollama',74,54.1]],t:'Alone, the three engines are within 12%. With 32 people asking at once, vLLM is 2.5 times faster than llama.cpp.'},
 {n:'RTX 4070 Ti SUPER',m:'Qwen3.8 27B, 3-bit',s:'exl',one:[['ExLlamaV3',41.9],['llama.cpp',37]],t:'ExLlamaV3 is about 13% faster here, and its 3-bit file also drifts less from the 8-bit original. Midpoints of the reported ranges.'},
 {n:'Mac M5 Max',m:'Qwen4 35B-A3B, 4-bit',s:'rm5',one:[['oMLX (MLX)',123.9],['llama.cpp',91.2],['Ollama',90],['mlx-lm (MLX)',78]],t:'MLX is the fastest and the slowest here. The server built around it matters as much as the library.'},
 {n:'Strix Halo',m:'Qwen3.6 35B-A3B, 4-bit',s:'rhalo',one:[['llama.cpp Vulkan',62],['Ollama',54.4],['llama.cpp ROCm',51]],t:'On AMD unified memory, the Vulkan build of llama.cpp beats the ROCm build by about 20%.'}
];

// Qwen3.8 27B at each bit width. kl/top: distance from the 16-bit original. pass: 300 tasks
const LADDER = [
 {q:'q1',n:'1-bit', bits:1, gb:6.7, pass:43.0,top:76.3,tps:{}},
 {q:'q2',n:'2-bit', bits:2, gb:9.9, pass:79.4,top:87.2,tps:{}},
 {q:'q3',n:'3-bit', bits:3, gb:13.1,pass:79.9,top:92.4,tps:{halo:15.8}},
 {q:'q4',n:'4-bit', bits:4, gb:17.7,pass:79.6,top:96.0,tps:{rtx3090:42.8,rtx4090:49,rtx5090:77.7,halo:12.8}},
 {q:'q5',n:'5-bit', bits:5, gb:19.9,pass:null,top:97.3,tps:{rtx3090:36.7,rtx4090:41.8}},
 {q:'q6',n:'6-bit', bits:6, gb:22,  pass:80.8,top:97.9,tps:{rtx3090:34,rtx4090:38.7,rtx5090:62.3,halo:9.7}},
 {q:'q8',n:'8-bit', bits:8, gb:29,  pass:81.3,top:98.9,tps:{rtx5090:50.8,halo:7.8}},
 {q:'bf16',n:'16-bit',bits:16,gb:54.7,pass:80.3,top:100,tps:{}}
];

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

// ---- the picker -----------------------------------------------------------
// Tier 1 and tier 2. bw for SSDs and RAM is GB/s. ram: fixed amount for servers.
const DEV = {
  sata:{n:'SATA SSD',mem:'0.55 GB/s',bw:.55},gen3:{n:'PCIe 3 NVMe',mem:'3.5 GB/s',bw:3.5},gen4:{n:'PCIe 4 NVMe',mem:'7 GB/s',bw:7},gen5:{n:'PCIe 5 NVMe',mem:'14 GB/s',bw:14},
  ddr4:{n:'DDR4 desktop',mem:'51 GB/s',bw:51,ch:2},ddr5:{n:'DDR5 desktop',mem:'90 GB/s',bw:90,ch:2},
  xeon:{n:'Used dual Xeon',mem:'256 GB DDR4',bw:188,ch:8,ram:256},epyc:{n:'EPYC server',mem:'384 GB DDR5',bw:460,ch:12,ram:384}
};
const TYPES = {
  ssd: {n:'SSD',d:'Model streams from disk',dev:['sata','gen3','gen4','gen5'],eng:['llama','colibri','infer','mag'],g:['Fits fully in RAM','Streams from the SSD','Will not run'],ram:16,rams:[16,32,64,128],home:['gen4','infer','qwen4']},
  cpu: {n:'RAM and CPU only',d:'No graphics card',dev:['ddr4','ddr5','xeon','epyc'],eng:['llama','ik','ollama','colibri','mag'],g:['Fits fully in RAM','Spills onto the SSD','Will not fit'],ram:64,rams:[16,32,64,128],home:['ddr5','llama','q36']},
  box: {n:'AI mini PCs',d:'128 GB shared memory',dev:['halo','spark'],eng:['llama','ollama','vllm','strata','basalt','mag','ds4'],g:['Fits fully','Spills onto the SSD','Will not fit'],home:['spark','llama','oss120']},
  mac: {n:'Mac',d:'Apple silicon',dev:['m4pro','m5pro','m4max','m5max','m3u','m5u'],eng:['mlx','llama','ollama','pulsar','strata','mag','ds4'],g:['Fits fully','Spills onto the SSD','Will not fit'],home:['m5max','mlx','qwen4']},
  gpu: {n:'NVIDIA GPUs',d:'Graphics cards',dev:['rtx3060','rtx5060','rtx5070','rtx5080','rtx3090','rtx4090','rtx5090','pro6000'],eng:['llama','ollama','vllm','exl','strata','basalt','ada','maya','mag'],g:['Fits fully on the card','Needs RAM offloading','Will not fit'],ram:64,rams:[32,64,128,256],home:['rtx4090','llama','qwen27']}
};
const PICK = ['gem12','oss20','gem26','ink','qwen27','muse30','gem31','q36','qwen4','nano','oss120','flash','mflash','glm','ds41','glm54','kimi'];
const NO50 = ['rtx3060','rtx3090','rtx4090','halo'];
const engOn = (h, e) => e === 'basalt' ? !NO50.includes(h) : e === 'ada' ? h === 'rtx4090' : true;
const enginesOf = (t, h) => TYPES[t].eng.filter(e => engOn(h, e));
const name = h => (HW[h] || DEV[h]).n;

// Runs on plain RAM or straight from an SSD: [device, model, quant class, quant label, engine, tok/s, source, note]
const COLD = [
['xeon','q36','q4','UD-Q4_K_XL','ik',26.6,'xeon',''],['xeon','oss20','q4','MXFP4','ik',31,'xeon',''],['xeon','oss120','q4','not stated','ik',20,'xeon','one of the two CPUs'],
['xeon','oss120','q4','not stated','llama',16.1,'xeon','one of the two CPUs'],['xeon','qwen27','q4','not stated','ik',7,'xeon',''],
['ddr5','q36','q4','not stated','colibri',6,'coli','Ryzen 7 PRO 8700GE'],['ddr5','qwen4','q4','UD-Q4_K_XL','colibri',11.3,'coli','Core i5-13500, range 9.6 to 13, RAM type not stated'],
['ddr5','flash','q2','UD-IQ2_XS','colibri',7.9,'coli','Core i5-13500, range 7.5 to 8.2, RAM type not stated'],
['gen4','q36','q4','UD-Q4_K_XL','infer',5,'saty','8 GB memory budget, SSD model not stated'],['gen4','kimi','q4','MXFP4','colibri',.11,'coli','measured on Kimi K3, which is the same size']
];
// The nearest published runs when nobody has tested a bare SSD
const NEAR = {
  ds41:['With an RTX 5060 Ti and 8 GB of RAM, InferSSD reached 2.6 tokens per second, Colibri 0.9 and llama.cpp 0.24.','saty'],
  glm:['With an RTX 3060 and 32 GB of RAM, RustingStrata reached 1.6 tokens per second and llama.cpp 0.6.','rust'],
  flash:['With an RTX 3060 and 32 GB of RAM, RustingStrata reached 33 tokens per second and llama.cpp 25.6.','rust']
};

// ---- formats --------------------------------------------------------------
const OLD = ['rtx3060','rtx3090'], FP4 = ['rtx5060','rtx5070','rtx5080','rtx5090','pro6000','spark'];
// The formats one engine can load for one model on one device, smallest first
function formatsOf(e, m, h) {
  const M = MODELS[m], E = ENG[e];
  if (E.sup && !E.sup.includes(m)) return [];
  if (M.only4) return e === 'exl' ? [] : ['mx'];
  let L = E.fm === 'gguf' ? M.gguf || (M.gbs ? Object.keys(M.gbs) : GG) : E.fm[m] || E.fm['*'] || [];
  if (M.gbs && E.fm !== 'gguf') { const have = Object.keys(M.gbs).map(k => F[k].c); L = L.filter(f => have.includes(F[f].c) || SIZES[m]?.[f]); }
  // FP8 needs an RTX 40 card or newer, and only RTX 50 class chips run NVFP4 natively
  if (e === 'vllm' || e === 'strata') L = L.filter(f => !(f === 'fp8' && OLD.includes(h)) && !(f === 'nv' && !FP4.includes(h)));
  return [...L].sort((a, b) => sizeOf(m, a) - sizeOf(m, b) || F[a].r - F[b].r);
}
const sizeOf = (m, f) => { const M = MODELS[m]; return M.only4 || SIZES[m]?.[f] || (M.gbs ? M.gbs[f] || M.gbs[Object.keys(M.gbs).find(k => F[k].c === F[f].c)] || M.gbs[Object.keys(M.gbs).sort((a, b) => Math.abs(F[a].r - F[f].r) - Math.abs(F[b].r - F[f].r))[0]] : M.f16 * F[f].r); };
// The wanted format if the engine has it, otherwise the closest one
const formatFor = (m, want, e, h) => { const L = formatsOf(e, m, h); return L.includes(want) ? want : [...L].sort((a, b) => Math.abs(Q[F[a].c] - Q[F[want].c]) - Math.abs(Q[F[b].c] - Q[F[want].c]) || !F[a].b - !F[b].b || Math.abs(F[a].r - F[want].r) - Math.abs(F[b].r - F[want].r))[0]; };
const LABEL = [[/INT8/,'fp8'],[/NVFP4/,'nv'],[/MXFP4/,'mx'],[/IQ4_XS/,'iq4xs'],[/IQ4_NL/,'iq4nl'],[/IQ3_S/,'iq3s'],[/IQ3_XXS/,'iq3xxs'],[/IQ2_XXS/,'iq2xxs'],[/IQ2_XS/,'iq2xs'],[/Q2_0/,'q2_0'],[/Q2_K/,'q2k'],[/Q3_K/,'q3k'],[/Q4_K_XL/,'q4xl'],[/Q4_K/,'q4m'],[/Q5_K/,'q5m'],[/Q6_K/,'q6k'],[/Q8_/,'q8'],[/FP8/,'fp8'],[/BF16|FP?16/,'bf16'],[/oQ4e/,'o4'],[/oQ6e/,'o6'],[/oQ8e/,'m8'],[/W4A16|AWQ|GPTQ/,'w4'],[/^MLX 4|^4-bit/,'m4']];
const MAIN = ['q4m','q4xl','m4','w4','nv','mx','sb','q3k','iq3s','q2k','q5m','q6k','q8','fp8','m8'];
const ofClass = (L, c) => MAIN.find(f => F[f].c === c && L.includes(f)) || L.find(f => F[f].c === c);
// Every run gets a named format at [10]. A label nobody lists for that engine becomes the usual format of the same class
function nameRuns(R, label) { for (const r of R) { const L = r[4] ? formatsOf(r[4], r[1], r[0]) : [], k = LABEL.find(([x]) => x.test(r[label]))?.[1]; r.f = k && (L.includes(k) || !L.length && F[k].c === r[2]) ? k : ofClass(L, r[2]) || ofClass(Object.keys(F), r[2]); } }
nameRuns(RUNS, 3); nameRuns(COLD, 3);
const fits = (h, m, f) => sizeOf(m, f) + 1.2 <= HW[h].use;
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
// Speed next to a Q4_K_M file, read off the measured ladders by size: [size, dense, mixture]
const RATE = [[.14,1.65,1.13],[.182,1.5,1.1],[.239,1.2,1.05],[.303,1,1],[.364,.86,.93],[.402,.79,.9],[.53,.64,.87],[1,.38,.45]];
const qf = (m, f) => { const r = Math.max(.14, F[f].r), i = Math.max(1, RATE.findIndex(x => x[0] >= r)), a = RATE[i - 1], b = RATE[i], k = MODELS[m].moe ? 2 : 1; return a[k] + (b[k] - a[k]) * (r - a[0]) / (b[0] - a[0]); };
// The slider picks any width from 1 to 16 bits. Files exist for only some of them, so each width maps to the nearest class.
// fileRatio is the size of a typical GGUF file next to the 16-bit one. Files run larger than the bits suggest, because some layers keep more
const CLASS_FILE = {q1:'iq1s',q2:'q2k',q3:'q3k',q4:'q4m',q5:'q5m',q6:'q6k',q8:'q8',bf16:'bf16'};
const classOf = bits => Object.keys(Q).reduce((a, c) => Math.abs(Q[c] - bits) <= Math.abs(Q[a] - bits) ? c : a);
const RATIO = [[1,.113],[2,.182],[3,.239],[4,.303],[5,.364],[6,.402],[8,.53],[16,1]];
const fileRatio = bits => { const i = Math.max(1, RATIO.findIndex(r => r[0] >= bits)), [a, b] = [RATIO[i - 1], RATIO[i]]; return a[1] + (b[1] - a[1]) * (bits - a[0]) / (b[0] - a[0]); };
// The most parameters, in billions, that fit in fast memory and then in fast memory plus RAM
function limits(t, h, ram, bits) {
  const per = 2 * fileRatio(bits), H = HW[h], fit = H ? H.use - 1.2 : (DEV[h].ram || ram) - 6;
  return [fit / per, t === 'gpu' ? (fit + ram - 6) / per : t === 'ssd' ? Infinity : fit / per];
}
const has = (r, f) => (r[8] || '').includes(f);
// Any run converted to "Q4_K_M in llama.cpp" so that runs can be compared
const norm = r => r[5] / qf(r[1], r.f) / (r[4] ? ENG[r[4]].f : 1);
// GB read per token
const readGB = (m, f) => sizeOf(m, f) * (MODELS[m].moe ? MODELS[m].act / MODELS[m].tot : 1);

// ---- speed ----------------------------------------------------------------
const MOE_EXP = .7;
function bandwidthGuess(h, m, skip) {
  const pool = RUNS.filter(r => r[1] === m && r[0] !== skip && !/[srd]/.test(r[8] || ''));
  if (!pool.length) return null;
  const same = pool.filter(r => !!HW[r[0]].uni === !!HW[h].uni);
  // Dense models follow bandwidth closely. Mixtures gain less from it, so the ratio is softened.
  const p = MODELS[m].moe ? MOE_EXP : 1, by = {};
  for (const r of (same.length ? same : pool)) (by[r[0]] ||= []).push(norm(r) * (HW[h].bw / HW[r[0]].bw) ** p);
  return median(Object.values(by).map(median));
}
// Plain RAM: dense models read at about 72% of bandwidth, mixtures are anchored on measured 30B class runs
const cpuSpeed = (bw, m, q) => MODELS[m].moe ? 20 * 1.86 / readGB(m, q) * (bw / 90) ** .7 : .72 * bw / readGB(m, q);
// llama.cpp speed with everything in fast memory
function dryBase(h, m, q) {
  const mine = RUNS.filter(r => r[0] === h && r[1] === m && !/[srd]/.test(r[8] || ''));
  const near = [...mine].sort((a, b) => (Math.abs(F[a.f].r - F[q].r) + (a[4] === 'llama' ? 0 : .03)) - (Math.abs(F[b.f].r - F[q].r) + (b[4] === 'llama' ? 0 : .03)))[0];
  if (near) return {v: norm(near) * qf(m, q), run: near};
  const g = bandwidthGuess(h, m); return g && {v: g * qf(m, q)};
}
// Returns {place: 'fit' | 'ram' | 'ssd' | 'no', why, tps, kind: 'run' | 'scaled' | 'guess', run, parts: [fast, ram, ssd] in GB}
function plan(t, h, m, q0, e, ram) {
  const E = ENG[e], M = MODELS[m], T = TYPES[t];
  if (E.sup && !E.sup.includes(m)) return {place: 'no', why: 'engine'};
  const q = formatFor(m, q0, e, h); if (!q) return {place: 'no', why: 'engine'};
  const gb = sizeOf(m, q), R = {q, gb}, slow = r => r.tps < .5 ? {...r, place: 'no', why: 'slow'} : r;
  if (t === 'ssd' || t === 'cpu') {
    const d = DEV[h], room = (d.ram || ram) - 6, bw = t === 'cpu' ? d.bw : 90, disk = t === 'ssd' ? d.bw : 7;
    const f = e === 'ik' && h === 'xeon' ? 2.2 : E.f === 1.4 ? 1.1 : E.f, hot = cpuSpeed(bw, m, q) * f;
    const hit = COLD.find(r => r[0] === h && r[1] === m && r.f === q && r[4] === e), kin = COLD.find(r => r[0] === h && r[1] === m && r.f === q);
    R.parts = [0, Math.min(gb, room), Math.max(0, gb - room)];
    if (gb <= room) R.place = 'fit', R.tps = hot, R.kind = 'guess';
    else {
      if (!E.ssd) return {...R, place: 'no', why: 'memory', need: gb, got: room};
      R.place = 'ssd'; R.kind = 'guess';
      R.tps = 1 / (1 / hot + (M.moe ? readGB(m, q) * (1 - room / gb) : gb) / (disk * (M.moe ? E.ssd : Math.min(E.ssd, .8))));
    }
    if (hit) R.tps = hit[5], R.kind = 'run', R.cold = hit;
    else if (kin && R.place === 'fit' && t === 'cpu') R.tps = kin[5] * f / (kin[4] === 'ik' && h === 'xeon' ? 2.2 : ENG[kin[4]].f), R.kind = 'scaled', R.cold = kin;
    return slow(R);
  }
  const H = HW[h], own = RUNS.filter(r => r[0] === h && r[1] === m && !has(r, 's'));
  const home = t === 'mac' ? 'mlx' : 'llama';
  const hit = own.find(r => r.f === q && r[4] === e) || (e === home && own.find(r => r.f === q && !r[4]));
  const roomy = fits(h, m, q) || own.some(r => !has(r, 'r') && sizeOf(m, r.f) >= sizeOf(m, q));
  const fast = Math.min(gb, H.use - 1.2), ramRoom = t === 'gpu' ? ram - 6 : 0, over = roomy ? 0 : gb - fast;
  const inRam = Math.min(over, ramRoom), inSsd = over - inRam;
  R.parts = [gb - over, inRam, inSsd]; R.place = !over ? 'fit' : inSsd > .01 ? 'ssd' : 'ram';
  if (inSsd > .01 && !(E.ssd && M.moe && (t !== 'gpu' || e !== 'llama'))) return {...R, place: 'no', why: 'memory', need: gb, got: H.use + Math.max(0, ramRoom)};
  if (R.place === 'ram' && !(E.o && (!E.moeOff || M.moe))) return {...R, place: 'no', why: 'memory', need: gb, got: H.use};
  if (hit) return slow({...R, tps: hit[5], kind: 'run', run: hit});
  // Another bit width of the same model, machine and engine, if it sits in the same place
  const kin = own.filter(r => r[4] === e && has(r, 'r') === (R.place !== 'fit')).sort((a, b) => Math.abs(F[a.f].r - F[q].r) - Math.abs(F[b.f].r - F[q].r))[0];
  const base = dryBase(h, m, q);
  if (!base) return {...R, place: 'no', why: 'slow'};
  const model = (qq, lay, rr = ramRoom) => {
    const g = sizeOf(m, qq), b = base.v * qf(m, qq) / qf(m, q), F = lay === 'fit' ? E.f : 1;
    if (lay === 'fit') return b * F;
    const f = Math.min(g, H.use - 1.2), o = g - f, r = Math.min(o, rr), s = o - r, c = cpuSpeed(90, m, qq);
    if (!M.moe) return (E.o || 1) / (f / g / b + o / g / c);
    // Engines that cache busy experts on the card soften the cost of slow RAM
    return 1 / (f / g / (b * E.f) + OFF * r / g / (c * (E.o || 1)) + (s > 0 ? readGB(m, qq) * (s / g) / (7 * (E.ssd || .45)) : 0));
  };
  R.tps = model(q, R.place); R.kind = R.place === 'fit' && base.run ? 'scaled' : 'guess'; R.run = base.run;
  if (kin) { const lay = R.place, k = model(kin.f, lay, t !== 'gpu' ? 0 : e === 'mag' ? 58 : e === 'maya' ? 122 : Infinity); /* the RAM those testers had */ if (k > 0) R.tps *= kin[5] / k; R.kind = 'scaled'; R.run = kin; }
  // Ollama and ExLlamaV3 offload much like llama.cpp, so a spilled llama.cpp run is the better guide
  else if (R.place === 'ram' && (e === 'ollama' || e === 'exl')) { const L = plan(t, h, m, q, 'llama', 1e4); if (L.place === 'ram' && L.run && has(L.run, 'r')) R.tps = L.tps * E.o, R.kind = 'scaled', R.run = L.run; }
  return slow(R);
}
const OFF = .45;

// ---- words for the result card ------------------------------------------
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
  rtx3060:'The cheapest card here. It holds small models fully, and bigger mixtures run with help from system RAM.',
  rtx5060:'A new chip that reads NVFP4 natively, with the slowest memory of the RTX 50 cards here.',
  rtx5070:'The same 16 GB as the 5060 Ti, with memory that is twice as fast.',
  rtx5080:'Only a little faster than the 5070 Ti for this job, with the same 16 GB.',
  rtx3090:'Old, but 24 GB of fast memory keeps it popular. It cannot use FP8 or NVFP4.',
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
  llama:'Most home setups start here. It runs GGUF files on almost anything and can split a model between card and RAM.',
  ik:'A fork of llama.cpp tuned for processors.',
  ollama:'The easiest install. It is usually a bit slower than plain llama.cpp.',
  vllm:'Built to serve many people at once. For one person it is close to llama.cpp, and it wants the whole model on the card.',
  exl:'Uses its own EXL3 files, which lose less than GGUF at low bits.',
  mlx:"Apple's own library. The server around it matters too, and oMLX is the fastest one I found.",
  pulsar:'A Mac engine that drafts several tokens ahead. It supports only a few models.',
  strata:'Made for mixtures that are bigger than the card. Busy experts stay on the card and the rest wait in RAM.',
  basalt:'Written for RTX 50 class chips, with its own model files and drafting turned on.',
  ada:'A port of Basalt for RTX 40 cards, which the original does not support.',
  maya:'Spreads huge mixtures over the card, RAM and SSD, using its own set of files.',
  mag:'Streams experts from RAM and SSD and reads GGUF files. Most speeds I found come from its makers.',
  ds4:'A small C engine for a few big mixtures, aimed at Macs first.',
  colibri:'Reads experts from disk, so it can run models far bigger than your memory, slowly.',
  infer:'Streams from the SSD and tries to guess which experts are needed next.'
};
// Developers, and the size tiers by total parameters in billions
const DEVS = {zai:'Z.ai',meta:'Meta',mistral:'Mistral',deepseek:'DeepSeek',qwen:'Alibaba',ink:'Thinking Machines',kimi:'Moonshot',gemma:'Google',openai:'OpenAI'};
const TIERS = [['Small','Under 30B',30],['Medium','30B to 50B',50],['Large','90B to 180B',200],['Huge','Over 300B',1e9]];
// Release date of the open weights, and a line for the card
const INFO = {
  glm54: ['2026-12-23',754,"Z.ai's newest flagship. At home it needs a 512 GB Mac.",'zrel'],
  muse30:['2026-12-18',30,'The best model under 50B here for coding and tool calls. It also reads images and video.','aamuse'],
  nano:  ['2026-12-17',95,'Near the top for tool calls. Few of its weights are active, so it copes well with RAM offloading.','mrel'],
  mflash:['2026-12-17',422,'The best tool-calling score here, but too big for most homes.','mrel'],
  ds41:  ['2026-12-14',552,'Close to the top on all three scores, if you have the memory. First released in September, and this is the December update.','dsrel'],
  qwen4: ['2026-12-04',35,'The newest Qwen for home machines. It also has a 20B lookup table that can stay on the SSD.','aaq4'],
  ink:   ['2026-11-20',26,'It runs its middle layers three times for each token, so it is slower than its size suggests.','irel'],
  kimi:  ['2026-11-05',2800,'The best general and coding scores here, and by far the biggest download.','krel'],
  flash: ['2026-08-26',125,'Built for a card with plenty of RAM behind it. It also has a 51B lookup table.','aaqfn'],
  glm:   ['2026-08-26',320,'The smaller GLM, with an open MIT license. It starts to fit at 128 GB of memory.','aaglm'],
  qwen27:['2026-08-14',27,'The model with the most published speeds here. Qwen4 35B has since replaced it.','aaq27'],
  gem12: ['2026-06-03',12,'A good first model for a 12 GB card or a 16 GB laptop.','grel'],
  q36:   ['2026-04-16',35,'Very fast, but old. Qwen4 35B has since replaced it.','aaq36'],
  gem26: ['2026-03-31',25,'Close to the 31B in quality at about three times the speed. Weak at tool calls.','grel'],
  gem31: ['2026-03-31',31,'The bigger Gemma. Weak at tool calls by today\'s standards.','grel'],
  oss120:['2025-08-05',117,'Released in 4 bit and fast for its size, but it scores near zero on current agent tests.','aaoss'],
  oss20: ['2025-08-05',21,'Released in 4 bit and very fast on a 16 GB card. Its scores are low by now.','aaoss']
};
// Epoch Capabilities Index, read on 1 January 2027: score, then the low and high end of its interval.
// Epoch has not scored gem12 or flash yet, so the chart lists them below the axis.
const ECI = {
  kimi: [161.21,159.02,163.71], ds41: [160.33,157.49,163.56], mflash: [160.05,157.7,162.75], glm54: [157.48,155.31,159.84],
  nano: [156.97,154.75,159.42], muse30: [156.39,154.21,158.76], glm: [153.43,151.67,155.3], ink: [150.88,149.11,152.74],
  qwen4: [150.69,148.6,152.84], qwen27: [150.66,148.91,152.49], gem31: [145.9,144.1,147.73], q36: [143.84,142,145.63],
  gem26: [141.24,139.04,143.46], oss120: [139.6,137.79,141.35], oss20: [134.72,132.21,137.15]
};
for (const m in INFO) [MODELS[m].rel, MODELS[m].size, MODELS[m].d, MODELS[m].rs] = INFO[m];
MODELS.ink.arch = 'Mixture, 26B, 3.4B active'; MODELS.glm54.arch = 'Mixture, 40B of 754B active'; MODELS.glm54.ctx = '1M'; MODELS.glm54.lic = 'GLM license';

// ---- the recommended engine ----------------------------------------------
// Start from the simple choice for the device. Another engine replaces it only when it is clearly faster,
// and only if someone has published a speed for it with this model, or the model has to spill out of fast memory.
// One engine at the wanted bit width: the wanted format, or a smaller one of the same width that avoids a slow spill
function tryEngine(t, h, m, want, e, ram) {
  const good = p => p.place === 'fit' || p.place === 'ram', first = plan(t, h, m, want, e, ram);
  if (first.why === 'engine' || first.place === 'fit') return first;
  const L = formatsOf(e, m, h).reverse().filter(f => F[f].c === F[first.q].c && sizeOf(m, f) < first.gb).map(f => plan(t, h, m, f, e, ram));
  return L.find(p => p.place === 'fit') || good(first) && first || L.find(good) || first.place !== 'no' && first || L.find(p => p.place !== 'no') || first;
}
function bestEngine(t, h, m, want, ram) {
  const moe = MODELS[m].moe;
  // Compare engines at about the same bit width, so a 4-bit pack never answers for an 8-bit choice
  const all = enginesOf(t, h).map(e => ({e, p: tryEngine(t, h, m, want, e, ram)})).filter(x => x.p.q), off = x => Math.abs(Q[F[x.p.q].c] - Q[F[want].c]), min = Math.min(...all.map(off));
  const L = all.filter(x => x.p.place !== 'no' && off(x) <= min + 1);
  if (!L.length) return null;
  const easy = {mac: 'mlx', ssd: 'infer'}[t] || 'llama', home = L.find(x => x.e === easy) || L.find(x => x.e === 'llama');
  const order = {fit: 0, ram: 1, ssd: 2}, need = {run: 1.2, scaled: 1.3, guess: 1.5};
  const proof = x => x.p.kind === 'run' || (x.p.place === 'fit' ? RUNS.some(r => r[1] === m && r[4] === x.e) : moe && !['vllm', 'exl'].includes(x.e));
  const C = L.filter(x => x !== home && x.e !== 'ollama' && proof(x) && (!home || (order[x.p.place] < order[home.p.place] ? x.p.tps > home.p.tps : x.p.tps > home.p.tps * need[x.p.kind]))).sort((a, b) => b.p.tps - a.p.tps);
  const top = C[0] || home || L.sort((a, b) => b.p.tps - a.p.tps)[0];
  return {...top, home: home && home !== top ? home : null};
}
