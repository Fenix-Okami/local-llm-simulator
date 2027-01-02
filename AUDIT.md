# Model, runtime and speed audit

Reviewed **2 January 2027** for single-machine, single-user text generation. The simulator runs in the browser. It does not download or execute models.

## What was checked

The **default comparison** groups reports by hardware, engine and quantization within a checkpoint. The catalog contains 822 builds across 17 models. Crossing them with 41 devices and 16 engines gives 539,232 paths. Platform and loader checks reject 473,554. Of 65,678 listed combinations, 4,629 exceed the reference budget. Among the 61,049 with speeds, 555 have a single reported value, 374 have a median, 18 have an interval only and 60,102 have an estimate. RAM sizes, clock rates and prompt lengths do not create extra combinations.

The [947 combinations with reports](audit/measured.csv) cover 262 of 697 device and model pairs. In 260 pairs at least one measured option can be selected automatically. Balanced chooses a reported option in 247 of those pairs. The [pick list](audit/picks.csv) and [coverage by device and engine](audit/simple.json) include the gaps. Basalt wins 48 of the 136 Balanced comparisons across the eight desktop GeForce RTX 50 profiles. No engine has a ranking bonus.

**Advanced** adds 186 device and memory settings and 13 context budgets. The exhaustive test evaluates **822 × 16 × 186 × 13 = 31,801,536 combinations**. That includes 4,027,192 with a matching loader before memory and context checks, and 27,774,344 blocked by engine, hardware or format rules. The ranking tests cover three goals, with and without measured drafting, in Auto and at every slider position.

These are compatibility and prediction checks. Only the source reports describe runs on physical hardware. A speed is a reported number, a summary of matching reports, a reported interval or an estimate. A missing loader, unsupported context or insufficient memory produces **no speed**. See [coverage by context](audit/coverage.json) for the counts.

| Evidence | What to look for |
|---|---|
| [Engine and model matrix](audit/support.csv) | 272 pairs. 180 have a reviewed path to at least one file. 100 have eligible generation reports in the default view and 93 have candidates before the Advanced budget check. 1,932 engine and build combinations pass the loader check on at least one device. |
| [Weights](audit/builds.csv) and [companions](audit/companions.csv) | Exact build ID, linked revision, sizes, files, separate tables, draft models, vision weights and available quality tests |
| [Quality readings](audit/quality.csv) and [repeatability](audit/study-ranks.csv) | Reference, KL divergence, top-token agreement, individual studies and comparisons with studies hidden |
| [Multipart weights](audit/shards.csv) | All 602 files for GGUF, Basalt and Strata across 128 builds. Separate lookup tables have their own links in the weight list. |
| [Reports](audit/reports.csv) | 4,214 observations, including 491 kept as background only. The weight link identifies the reviewed counterpart. A reporter rarely supplies a file hash. |
| [Field notes](audit/field.csv) | Failed prompts, retests without new decode rates and separate observations on other hardware |
| [Original records](audit/legacy.csv) | Disposition of all 270 entries from the earlier simulator |
| [Default speed tests](audit/simple-validation.csv) and [choice tests](audit/simple-recommendations.csv) | Predicted and observed base speeds, misses and ranking changes with measurements hidden |
| [Contributor variation](audit/contributors.csv) and [drafting tests](audit/draft-projections.csv) with [new contributors](audit/draft-transfer.csv) | Basalt per-person checks and estimates with an entire card held out |
| [Advanced rate validation](audit/validation.csv) | Predictions, physical baseline, observations, errors and source keys. Join the keys to the reports. |
| [Actual prompt depths](audit/context.csv) | Every eligible Advanced run above 8,192 tokens, its source row, matching preset and unassisted prediction when applicable |
| [Peak VRAM](audit/memory.csv) | Per-run memory budgets and observed allocations on the RTX 5090 |
| [Chart data](audit/epoch.csv) | Rounded parameter counts, Epoch names, scores, intervals, sources and license |
| [Recommendation checks](audit/recommendations.csv) | Decisions with device/model timings hidden, compared with the same decision rule using actual rates |
| [Advanced coverage](audit/coverage.json) | Counts by context, placement and speed type. Counts include the different host RAM choices for resident GPUs. |

### Score versus parameter count

The chart uses 15 scores and their published confidence intervals from the [Epoch Capabilities Index](https://epoch.ai/benchmarks/eci). The other two checkpoints, Gemma 4 12B and Qwen3.8 Flash-Next, have no matching score in the snapshot. Their icons sit below the axis and no numeric score is imputed. The horizontal axis is logarithmic, using the rounded total model sizes in [data.js](data.js). Qwen4 and Flash-Next exclude their 20B and 51B lookup tables on this axis. Downloads include the actual table weights and the memory check follows the selected engine’s mapping behavior.

In Auto the chart uses a four-bit guide and can select any build. The slider chooses the nearest available nominal precision before evaluating fit, favoring the higher class on an equal distance. The file list tells you which recipe matched. The bands are estimates. Each ring uses the selected file, engine, context and memory. Leaders connect displaced icons to their coordinates. Epoch scores describe checkpoints and stay fixed when the build changes.

### What a match means

1. Start with the published release or source commit. Read model registrations, feature flags, platform restrictions, conversion instructions, install catalogs and file layout. Compare against the actual checkpoint architecture. Inspect [the rules and source list](support.js) for all the linked files, including negative cases.
2. Check the exact container, packing recipe, repository, branch or registry manifest. An EXL3 rate, an MLX rate, GGUF Q4_K_M and NVFP4 may all be called 4-bit. They are separate builds. Selecting a nominal precision only narrows the list. It never authorizes a loader.
3. Apply device requirements before memory and ranking. “Engine pack”, “Listed by engine” and “Registry tag” have explicit upstream counterparts. “Loader match” means the architecture and format match reviewed code. It still needs a real launch to prove the specific combination. Files that require conversion, a patch, a manual branch, legacy handling or an opt-in are inspectable and excluded from automatic picks.
4. “No build” means the snapshot could not establish a supported path. It can also mean a missing public weight file or lack of evidence on one platform. Newer releases, other operating systems, multi-GPU installations, model forks and unlisted third-party conversions may differ.

### Release decisions

| Engine | Reviewed source | Important distinction |
|---|---|---|
| llama.cpp | [v1.3.0](https://github.com/ggml-org/llama.cpp/tree/v1.3.0) | GGUF, separate or embedded tables, [expert cache](https://github.com/ggml-org/llama.cpp/blob/v1.3.0/docs/moe-cache.md) and [draft families](https://github.com/ggml-org/llama.cpp/blob/v1.3.0/docs/speculative.md). CPU paging and GPU expert caching use different paths. |
| ik_llama.cpp | [f68c64b7](https://github.com/ikawrakow/ik_llama.cpp/tree/f68c64b7e967d54e85968103ca7fdd1f4884aed2) | CPU and CUDA, including IQ_K. The project warns against Unsloth `_XL`. Older timings with those files remain visible. |
| Ollama | [v0.40.26](https://github.com/ollama/ollama/tree/v0.40.26) | Local library only. 59 distinct packs, 19 weight aliases. Manifest, minimum runtime, components and digests checked. Safetensors use [the MLX runner](https://github.com/ollama/ollama/blob/v0.40.26/mlxrunner/server.go) on supported Apple silicon and CUDA 13 installations. This is different from standalone MLX-LM. |
| vLLM | [v0.36.0](https://github.com/vllm-project/vllm/blob/v0.36.0/vllm/model_executor/models/registry.py) | Single CUDA device. Checkpoint and kernel requirements narrow generic format support. The audited native FP8 path starts with Ada and the NVFP4 and MXFP8 paths use Blackwell. |
| ExLlamaV3 | [v1.8.0](https://github.com/turboderp-org/exllamav3/blob/v1.8.0/exllamav3/architecture/architectures.py) | The release adds Ernie 5.5. The reviewed checkpoints retain their loaders. [EXL3 branches](https://github.com/turboderp-org/exllamav3/blob/v1.8.0/doc/convert.md) have separate rates, head precision, calibration and table choices. |
| MLX-LM | [v0.32.2](https://github.com/ml-explore/mlx-lm/tree/v0.32.2/mlx_lm/models) | The released [text loader](https://github.com/ml-explore/mlx-lm/blob/v0.32.2/mlx_lm/models/gemma4.py) accepts the original Gemma 4 BF16 text weights, strips vision and audio, and delegates to the dense or MoE model. [Gemma 4 Unified](https://github.com/ml-explore/mlx-lm/blob/v0.32.2/mlx_lm/utils.py#L59) maps to the same loader. MLX-VLM and oMLX runs are separate. |
| oMLX | [v0.8.10rc1](https://github.com/jundot/omlx/tree/v0.8.10rc1/omlx/patches) | GitHub lists a release candidate as latest. [v0.8.9](https://github.com/jundot/omlx/releases/tag/v0.8.9) is the last stable release reviewed. The candidate adds its own patches. |
| Pulsar | [v1.6.3](https://github.com/loopai-hq/pulsar/releases/tag/v1.6.3) | M3 or newer, macOS 26.4+. The release archive's `install/families.py` and `suggested-models.tsv` determine the target and mandatory draft. |
| Strata | [v0.2.49](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/MODELS.md) | Native packs, GGUF and optional lookup tables. The Qwen3.6 MTP build needs NVIDIA or AMD. The Qwen4 and Flash-Next menus and hardware checks are detailed below. |
| Basalt | [v0.12.0](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/index.md) | Blackwell SM 120 or 121. Check the specific `.basalt` pack. GLM conversion and deprecated Qwen3.6 paths are manual. |
| Basalt-Ada | [v0.12.0-ada.4](https://github.com/KurrynDev13/Basalt-Ada/tree/v0.12.0-ada.4) | Ada SM 89 fork. Its timings are kept separate. |
| Project Maya | [v2.0.3](https://github.com/mw00/MayaEngine/blob/v2.0.3/maya_app/install/_hf_catalog.py) | Core 2 tiers, FITQ and exact installer pins. The Linux package is x86-64. An incomplete DeepSeek Maya-S pin is flagged for manual use. Maya 1.x results stay separate. |
| Magnitude | [CLI 0.3.60](https://github.com/magnitudedev/magnitude/blob/@magnitudedev/cli@0.3.60/inference/catalog/models.json) | Check the GGUF family and the engine's own catalog, including alternate recipes. |
| DwarfStar | [18495dcc](https://github.com/antirez/ds4/tree/18495dccf94a1f15c5e3442437dcfc01f1649859) | Custom layouts, single-CUDA restrictions and separate legacy files. [TQ2 and IQ2 builds](https://github.com/antirez/ds4/blob/18495dccf94a1f15c5e3442437dcfc01f1649859/gguf-tools/ds41-fit/README.md) and [Mistral 5 runs](https://github.com/antirez/ds4/blob/18495dccf94a1f15c5e3442437dcfc01f1649859/docs/MISTRAL5.md). |
| Colibri | [v2.5.0](https://github.com/JustVugg/colibri/tree/v2.5.0) | Model-specific readers, expert streaming, dense INT4 and INT8 conversions, FP8 expert overlays, AMD Quark sources and special handling of Kimi’s original checkpoint. |
| InferSSD | [261229.900](https://github.com/wici-ai/inferssd/blob/261229.900/docs/models/compatibility.md) | Native GGUF loaders. Dense profiles require memory for the weights. The Linux ARM64 CUDA path includes the DGX Spark. [Published tests](https://github.com/wici-ai/inferssd/releases/tag/261229.900) give the hardware, backend, file and SSD. |

The public file audit checks metadata, shard continuity, companion sizes and tag payloads without fetching the model weights. Some files require license acceptance. The browser uses a static snapshot of [339 repository revisions and the registry manifests](catalog.js). The file check covers 822 builds, 1 auxiliary conversion source, 37 companions and 19 tag aliases. Ollama tags can move. Recheck before pulling. Drivers, build flags and OS differences can still prevent a launch.

## Reading the timings

The [observations](evidence.js) come from 1,691 distinct links grouped into 505 studies or contributors. A study can include many permutations from the same project or test bench. The [CSV](audit/reports.csv) preserves the reported version where known, hardware, recipe, source URL, workload, conditions, trial ID when available, context and separate prompt throughput. A named prompt tier such as 8K describes a group. The normalized number in the context column is approximate for those rows. Release notes line numbers start at one in the Markdown release body. Older timings remain attributed to the tested versions. Where Project Maya still accepts the same file, a 1.x timing can appear in the default view tagged with the earlier version. The simulator prefers current results and keeps the older tests out of the Core 2 calibration. Process memory limits are also excluded from calibration.

- **Default comparison** uses 1,556 base or unspecified runs and 2,167 assisted runs. The other 491 remain available for inspection. Peaks, structured rates, unverified checkpoints, materially different hardware and ambiguous quantizations cannot supply speeds. A total of 1177 records marked `combo` passed a second review for matching without the Advanced filters. Some reports omit drafting state, so “base or unspecified” should not be read as proof of a disabled drafter.
- **Generation** is single-stream output in tokens per second. Prefill measures input processing. Concurrent throughput is a different workload. The simulator never substitutes prefill for decode or sums concurrent streams.
- **Default matching** uses the same model, device, engine and quant ID throughout. Prefer current tests and the primary protocol, then actual points over ranges, general generation over code, short or unspecified prompts over long prompts, and ordinary placement over forced CPU or disk configurations. When all prompts are long, group the shortest reported length separately. Preserve all other qualifying runs as alternatives. The 4,096-token memory illustration starts at 64 GB system RAM for a discrete GPU or desktop CPU, 16 GB for the desktop SSD profiles and the listed capacity for fixed systems. When a documented split needs more space, show the first adequate host budget. This is a fit estimate. Individual runs can have different capacities and clocks.
- **Advanced matching** adds context and host constraints. A GPU-resident timing can apply at multiple host RAM settings. Splits, disk and lookups explicitly tied to host memory require matching host capacity. Forced CPU splits stay out of resident timings. Visible memory reported by a benchmark does not establish installed RAM.
- **Advanced → Short** budgets 4,096 tokens and groups timings at up to 8,192 tokens or an unspecified depth. The 8K, 12K, 16K, 20K, 24K, 32K, 48K, 64K, 96K, 128K, 192K and 256K settings require a reported depth within 13% of the target, using 1,024 tokens per K. The 8K band overlaps Short. The source notes distinguish actual prompts from configured context limits where known. A checkpoint’s maximum context still applies.
- **Repetitions** get a median within each study, then a median across studies. A range-only statement retains both endpoints. Midpoints are used internally if no point measurements exist. Range-only rows never train the estimator. The span beside a summary includes all accepted observations in that group.
- **Workloads and tuning** are kept separate. General generation takes precedence over code and long extraction. Short chat and prose are shown separately when a study reports both. Among comparable short results, the Basalt community fixture takes priority, then conversation timings. First use a cache format with point data, preferring FP16, unspecified, Q8 then Q4. A measured tuned expert cache can be chosen with its settings shown. The default includes observed assisted results automatically. Advanced has a separate opt-in. Prefer the faster of comparable base and assisted results. In the default view, a direct general-generation measurement can also replace a code-only result or range. Pulsar always needs a drafter. Only the narrow desktop Basalt comparison below can project assisted generation. All other estimates use the base model.
- The [Kolta runs](https://huggingface.co/datasets/kolta/llm-speed-on-rented-gpus/tree/a6bea4d71ad3baecf7e8217d763ff6ea802d3f81) for gpt-oss 20B MXFP4 on one RTX 4090 with llama.cpp include both slower assisted prose and faster assisted code. A single maximum would give a misleading chat speed.
- [Khadim Hussain’s RTX 5090 tests](https://huggingface.co/datasets/khadim-hussain/llama-bench-consumer-gpus) of Qwen3.8 27B UD-Q4_K_M on llama.cpp b13016 reported **37.18 tok/s with Q8_0 KV** and **14.95 with Q4_0 KV** at 262,144 tokens. The KV allocations were 8,712.5 and 4,612.5 MiB. The site keeps both rates separate. The selected Q8_0 setup includes `-fa on -ctk q8_0 -ctv q8_0`.

### NVIDIA GPU profiles

The device menu keeps the original eight shortcuts. The [desktop comparison](https://www.nvidia.com/en-us/geforce/graphics-cards/compare/), [laptop specifications](https://www.nvidia.com/en-us/geforce/laptops/50-series/) and [workstation references](artwork/SOURCES.md#hardware) provide VRAM and nominal memory bandwidth. The simulator separates cards that share a name but differ in memory or power class. The device IDs `rtx5060` and `rtx5070` continue to point to **16 GB Ti** cards so existing links keep their meaning. A notebook GPU is its own profile. Within a profile, actual power limits, host memory, cooling, and clock settings vary by machine.

### Basalt community benchmarks

[Basalt v0.12.0](https://github.com/jesdga95/basalt/releases/tag/v0.12.0) targets NVIDIA Blackwell SM 120 and the GB10 family on SM 121. The Ada fork has its own results. Reviewed packs have weight links in [builds.csv](audit/builds.csv). The model guides describe file-backed expert tiers for [Flash-Next](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/qwen38-flash-next.md), [Mistral 5 Nano](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/mistral5.md) and [DeepSeek V4.1](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/deepseek41.md).

[The pinned community snapshot](https://github.com/jesdga95/basalt/tree/c749b1a7325c7ff77ede4847ae7479bc8905ccd6/docs/community/runs) has 951 user submissions. The [importer](tools/import-basalt.py) keeps 518 from 272 contributors across 157 combinations. It excludes 190 multi-GPU runs, 24 other hardware configurations, 44 aggregate-only runs, 21 other model submissions, 79 different builds or systems and 75 unlisted or unresolved packs. Some nominal labels map to several bitrates. The **Pack source** links identify the submission PR for those we could resolve. Where a report uses a nominal format, the linked download is an example of that format. We cannot verify its exact bytes from a name alone.

We prioritize the [community preset](https://github.com/jesdga95/basalt/blob/c749b1a7325c7ff77ede4847ae7479bc8905ccd6/docs/community.md) within a matching short group. The **conversation** prompt asks for an explanation of B-trees and LSM trees. **Prose** asks for an essay. Each allows up to 1,200 generated tokens. The combined field `decode_tps` includes a long structured JSON task and is excluded. The 16K and 64K prefill rates measure separate input tasks. A submitter contributes one median to a combination, regardless of the number of rigs or power limits tested. Handles and figures are self-reported. Reported formats cannot prove bit-for-bit equality with the linked artifact.

| Qwen4 35B-A3B NVFP4 | Contributors | Chat tok/s | Prose tok/s |
|---|---:|---:|---:|
| [RTX 5050](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5050&model=qwen4&engine=basalt&build=bgnv&tab=src) | 2 | 152.4 | 134.95 |
| [RTX 5060](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060-8gb&model=qwen4&engine=basalt&build=bgnv&tab=src) | 3 | 89.6 | 82 |
| [RTX 5060 Ti 16 GB](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060&model=qwen4&engine=basalt&build=bgnv&tab=src) | 33 | 192.6 | 158.4 |
| [RTX 5070](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070-12gb&model=qwen4&engine=basalt&build=bgnv&tab=src) | 12 | 220.28 | 190 |
| [RTX 5070 Ti 16 GB](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070&model=qwen4&engine=basalt&build=bgnv&tab=src) | 42 | 324 | 265.25 |
| [RTX 5080](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=qwen4&engine=basalt&build=bgnv&tab=src) | 32 | 350.6 | 291.7 |
| [RTX 5090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=qwen4&engine=basalt&build=bgnv&tab=src) | 29 | 513.9 | 415 |
| [RTX 5070 Laptop 8 GB](https://fenix-okami.github.io/local-llm-simulator/#device=laptop5070&model=qwen4&engine=basalt&build=bgnv&tab=src) | 4 | 149.3 | 141.1 |
| [RTX 5070 Laptop 12 GB](https://fenix-okami.github.io/local-llm-simulator/#device=laptop5070-12gb&model=qwen4&engine=basalt&build=bgnv&tab=src) | 1 | 157.1 | 130.4 |
| [RTX 5090 Laptop](https://fenix-okami.github.io/local-llm-simulator/#device=laptop5090&model=qwen4&engine=basalt&build=bgnv&tab=src) | 4 | 281.1 | 239.8 |

The 5060 Ti 8 GB has no equivalent NVFP4 chat run in this sample. Its projected rate stays outside the table. [Browse the full measurement list](https://fenix-okami.github.io/local-llm-simulator/#reports&model=qwen4&engine=basalt&build=bgnv).

On the desktop 5090 the v0.12.0 release also reports **714 conversation / 547 prose** at 400 W in two cold runs. This separate first-party test remains visible under other timings. Community results span several versions. The medians summarize that sample and do not predict a particular machine.

**Release check.** A reported version label can also appear on development builds. We separately matched the recorded Git revision to [v0.12.0](https://github.com/jesdga95/basalt/commit/09a63c28966a905ba28752d74fd99a7ce970c961). There were 48 matching community runs across 25 combinations. For Qwen4 NVFP4 the release-only RTX 5080 result is 424.3 chat and 337.9 prose tok/s from one contributor. The main median retains all 32 contributors. In Speed reports, select the device in the comparison table to open its original sources.

**Variation across people.** In each group with at least three contributors, remove one contributor at a time and compare their median to the median of the others. In [365 comparisons across 45 combinations](audit/contributors.csv), chat had a median absolute percentage difference of 12.4% and a 90th percentile of 34.8%. For prose they were 10.2% and 31.5%. This measures how representative each reported median was for one other person.

**Estimates with drafting.** When the combination lacks a report, require Basalt chat measurements for the same checkpoint, pack, protocol and placement on two or more other GeForce RTX 50 desktops. Exclude manual, disk, laptop, workstation and integrated setups. For a resident model multiply the reference speed by the target to reference memory bandwidth ratio. For a split, the factor is `(bandwidth ratio × VRAM ratio)^(2/3)`. The fraction of weights that fits on the card matters when an expert cache must swap. The exponent is an empirical choice. Take the median across cards. The displayed range spans the scaled values and at least a factor of 1.65 for resident builds or 3.5 for splits. The 30 projections stay out of the measured list.

The [current test hiding one card at a time](audit/draft-projections.csv) covers 52 cases with median error 8.7% and 90th percentile 36.4%. That test includes data used for method selection. An earlier [807-submission snapshot](https://github.com/jesdga95/basalt/tree/5beaed87aca6330bf55f2500f52bad2a49e53fe9/docs/community/runs) supplied 42 eligible tests when choosing the scaling rule. On that set, including VRAM reduced median error from 16.9% to 11.2%. The [separate snapshot test](audit/draft-transfer.csv) makes predictions from that earlier snapshot, excludes the target card, then compares only new runs by contributors absent from the entire earlier snapshot. In **16 runs across eight cases**, the bandwidth-only median error was **43.4%** and the revised median was **26.6%**. The largest error was **100.3%**. These are new submissions, which can include measurements made earlier. Small samples and host transfers make any such projection uncertain.

### Basalt loading and placement

- **Qwen3.8 27B.** The [QUASAR guide](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/qwen38-27b.md) places the 2.4 GiB token embedding in pinned RAM. The GPU holds 14 GiB of weights with `--spec 0` or 16 GiB with DFlash 2. Add a 2 GiB runtime allowance and 33 KiB per position for INT8 KV on discrete cards. The [RTX 5080 report](https://github.com/jesdga95/basalt/issues/1156) could not start a session with 16 GB of VRAM. When the cache exceeds the remaining budget, keep whole 64K blocks on the device with `--kv-resident` and transfer the overflow from RAM. Model effective link throughput at 12 GB/s for laptops and 24 GB/s for desktops. The [RTX 5090 Laptop sweep](https://github.com/ViktorIXAI/basalt-27b-express/blob/f9818ec7468a2b427ed0230cef96597d5180f4d5/README.md#L1-L34) gives 38.3 and 100.1 tok/s at 4,163 tokens without and with drafting, down to 4.7 and 5.1 at 256,115. The four segments of an answer are one run. JSON and suffix drafting remain separate.
- **GLM-5.3 Flash.** [Convert all GGUF parts](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/glm-5-3-flash.md) from the first shard, then run `--spec 0`. The [one-card 5080 column](https://github.com/jesdga95/basalt/blob/09a63c28966a905ba28752d74fd99a7ce970c961/docs/models/glm-5-3-flash.md#L164-L165) reports 15.22 chat and 16.78 prose tok/s for IQ1_S. The 5090 community run names Q4_K_XL and does not specify a GGUF digest. These local conversions remain manual.
- **DeepSeek V4.1 Flash 1214.** [Native MXFP4](https://huggingface.co/jesdga/DeepSeek-V4.1-Flash-1214-Basalt) has two parts totaling 510,747,237,457 bytes. Keep them together and open part one. [UD-IQ2_XXS](https://huggingface.co/void-mckenzie/DeepSeek-V4.1-Flash-1214-UD-IQ2_XXS-MXFP8E-Basalt) with IQ4_NL, Q5_K or MXFP8 Engram tables has three different download sizes. Only the named variant receives a timing.

### Engine benchmark tables

- [InferSSD](infer-runs.js) published 92 prefill and decode results across five releases. For the 28 matching combinations, take the latest available result for the 4K prompt tier. Display older runs separately. The [release table](https://github.com/wici-ai/inferssd/releases/tag/261229.900) reports 20.471 tok/s on an RTX 5090 and 22.094 on a DGX Spark for DeepSeek V4.1 Flash GSQ IQ1_M. The hosts have 32 GB and 128 GB of RAM respectively. Both used PCIe 5.0 drives. For four additional RTX 5090 Flash-Next tests, the [raw log](https://github.com/wici-ai/inferssd/blob/261229.900/docs/benchmarks/decode-estimate-rtx5090.json) gives elapsed times. Use `128 / (T256 − T128)` to recover the last 128 tokens per second. These are observed durations under memory limits.
- [Strata](https://github.com/Niko1221/Strata/releases/tag/v0.2.49) tables in [release-runs.js](release-runs.js) keep the short and 4K columns distinct. Prefer sampled short decoding where the study also publishes greedy rates. Use the final column for a before-and-after test and retain the prompt tier. The [v0.2.45 tests](https://github.com/Niko1221/Strata/releases/tag/v0.2.45) span multiple prompt lengths, so one card and quant can have many rows. On one RTX 5090 with Qwen4 UD-Q4_K_XL the release data shows 588.2 tok/s on a short task and 494.8 at 4K. Basalt’s community fixture uses a different prompt, drafter and sampling protocol.
- [Pulsar](https://github.com/loopai-hq/pulsar/releases/tag/v1.6.0) reported 284 tok/s across 81 short Qwen4 chats and 96 across 59 Muse Glimmer chats. [oMLX](https://github.com/jundot/omlx/releases/tag/v0.8.10rc1) reported 121 tok/s across agent turns and 151 on TypeScript on one M5 Ultra with DeepSeek V4.1 Flash oQ2.5h. Renaming text already in the prompt reached 726 tok/s and stays out of the general comparison.

### Matched files and benchmark protocols

- **Strata and Qwen4.** [check-files.py](tools/check-files.py) matches the [release manifest](https://github.com/Niko1221/Strata/blob/v0.2.49/terminal/data/qwen4-builds.json) to 27 base checkpoint files using their first shard digests. Eight ISTA-DASLab builds accept a [40.96 GB BF16 table](https://github.com/Niko1221/Strata/blob/v0.2.49/terminal/strata_control/qwen4_family.py#L2069-L2070) in addition to the default Q8 table. The check covers the CUDA, HIP and Metal filters. GSQ Q2_K_XL omits Metal. Strata [excludes UD-IQ1_S, UD-IQ1_M and UD-IQ2_XXS](https://github.com/Niko1221/Strata/blob/v0.2.49/terminal/strata_control/qwen4_family.py#L2043) for their mixed projections.
- [cmsbond007 on an RTX 5070 Ti](https://github.com/cmsbond007/qwen4-strata-5070ti/blob/88e88578d65ba9c125396fb4f5954cc771586c71/profiles/observed.json) used the BF16 table. Keep the desktop MTP and isolated server trials separate, with failed task checks as background only. [adeism’s RTX 4090 experiment](https://github.com/adeism/qwen4-35b-a3b-rtx4090-audit/blob/3bf5b20521c36c00d3d0725753ab1c22f7814291/docs/engines/strata-q4kxl-v35.md#L112) compares MTP with DFlash2 at about 120K and 234K input tokens. The older UD-Q4_K_XL file has different weights. The current release’s [DFlash2 setup](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/QWEN4_35B.md#13-dflash2-through-the-server-opt-in-nvidia-drafting-config-chosen-packs-and-the-qwen4-tap) converts the 790 MB download to a 222.7 MB runtime pack.
- [ildargiv’s RTX 3060](https://github.com/ildargiv/rtx3060-strata-tuning/blob/b24d2c0ec043c5c03d822f8442b84c2c666b2494/journal/entries/003.md#L38-L43) ran Flash-Next at 44.2 tok/s on a 7K probe. Tuning expert routing raised this to 61.0. The 262K setting was the maximum window. The [5090 hybrid suite](https://github.com/ibockowsky/rtx5090-hybrid-llm-bench/blob/9caadb19fb7428a101b552bab86025b81b96433a/benchmarks/speed.py#L90-L97) uses the faster of two warm runs. Those numbers stay outside the default comparison.
- [cpacsm75’s 450 W RTX 5090 study](https://github.com/cpacsm75/qwen38-flash-next-bench/blob/bb95454439f71463236dce2c5a15f1e47ea31f88/BASALT_2026-11-16_040_ALLPACKS.md#L8-L23) reported 251 chat tok/s for Flash-Next NVFP4-DQ6_K and 238 for NVFP4-DQ8 on Basalt 0.4.0. The corresponding top-token agreement with BF16 was 91.67% and 92.06%. The quality comparison keeps the earlier Q8 measurement separate. The community fixture still has priority for typical chat.
- **Colibri.** [An RTX 5060 Ti](https://github.com/JustVugg/colibri/issues/2127) generated 9.99 tok/s with 27B INT4 and the default reserve. Reducing the reserve let the output head fit on the GPU at 12.01 tok/s. Keep the tuned run separate. The [Flash-Next guide](https://github.com/JustVugg/colibri/blob/v2.5.0/docs/qwen38.md#routed-experts-as-int4-g64) reports CPU generation under explicit expert limits. For conversions, the download column uses the original weights and the memory budget uses the converted representation.
- **Apple silicon.** The [oMLX importer](tools/import-omlx.py) adds 478 additional single-request timings from [public benchmark pages](https://omlx.ai/benchmarks/performance). It uses 4K leaderboard entries and the 1K to 128K single-request tables on individual pages. It matches the displayed model and precision to the reviewed repository name, chip family and core count where published. It excludes SpecPrefill, other chips and previously recorded sessions. A listing identifies the repository by name, without proving a file digest. 406 have no published version in the saved table. The public pages have no dependable contributor ID, so these observations form one study. The LM Studio Gemma 26B 4-bit and 6-bit files preserve 90 more 8-bit projections than the MLX Community releases. Their [4-bit](https://omlx.ai/benchmarks/performance/rs90o04m) and [6-bit](https://omlx.ai/benchmarks/performance/qalqzp6h) runs are attributed to the recipes with matching names. Results above the reference memory budget require manual selection.
- **GB10 and external GPUs.** The [ASUS GX10 test](https://ai-muninn.com/en/blog/dgx-spark-gemma4-4-machines-4-models-bandwidth) uses the same GB10 processor and 128 GB memory as the DGX Spark. The default comparison groups these by chip and labels the source machine. External GPU runs and runs with swap are marked in the results. They can be much slower than a desktop PCIe connection or a system with free memory.

### Flash-Next in Strata

The [v0.2.49 installer](https://github.com/Niko1221/Strata/blob/v0.2.49/terminal/setup.py) and [Mac fit table](https://github.com/Niko1221/Strata/blob/v0.2.49/terminal/strata_control/mac_fit.py) list different choices. There are 22 reviewed Flash-Next options on NVIDIA, 19 on Strix Halo and 15 on Apple silicon before checking memory. The [file check](tools/check_flash.py) compares sizes and published SHA-256 digests for 64 GGUF shards and 53 files across the three NVFP4 downloads to the installer entries.

- The installer’s `UD-IQ4_XS` has three GGUF parts. `UD-IQ4_XS-v31` has four. Their tensor types differ. The original and re-sharded versions of `UD-Q4_K_XL` also have separate links. Select the local directory for v3.1 to avoid a different default download.
- [Gyro on a 3060](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/GYRO.md#L296-L297) reached 62.5 tok/s with Gyro-S and 54.8 with Gyro-M. [NVFP4](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/NVFP4.md) needs NVIDIA. GPTQ, NVIDIA and QAD use different files. QAD needs temporary storage for conversion. The [RTX PRO 5000 72 GB run](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/NVFP4.md#L217-L219) reached 159 tok/s in short chat.
- [An RTX 5080](https://github.com/Niko1221/Strata/issues/8851) with the NVIDIA NVFP4 pack reached 60.1 tok/s with MTP and 64.6 with a custom DFlash 2 pack in engine 0.1.73. The earlier 0.1.70 pair measured 68.0 and 72.9. Prefer the newer standard drafter and keep the other results in the detail view.
- [An RTX 5070 Ti](https://github.com/Niko1221/Strata/issues/791) with GSQ IQ3_S reached 118.3 tok/s with 512 input tokens. The next eight depths, from 1,024 through 131,072, ranged from 95.9 to 100.4. Only the single-card runs from that series enter this profile.

### Individual benchmark reports

Use the original run and identify the model, device, file, engine and generation metric. The speed table links to both the citation and the reviewed download. A linked file with the same recipe does not establish which revision the tester loaded. A report can include an earlier tag, power limit, patched binary or different memory capacity. The source table keeps those notes, and separates excluded results for the same combination from tests on different builds.

- [A Ryzen 7 7700 with a 12 GB RTX 5070](https://github.com/Moro-1025/local_llm/blob/698e254a02a7497f669ab23775f1d8c6e721d215/README.md#L371-L374) ran Qwen3.8 27B UD-Q4_K_M at 5.9 tok/s in llama.cpp with only 39 of 65 layers on GPU. [Ollama on a second 5070](https://github.com/Pyghast/local-llm-benchmarks/blob/7413e080acb394ee60f193a0d2e90dfe99a29ca0/README.md#L24) reported 7.47 tok/s for Q4_K_M with 48% on GPU. RAM and test protocols differ.
- [The 5080 sweep](https://github.com/mberatsanli/qwen38-27b-local/blob/8a96b2a155dde973547a579ec3b0b6d643438fc7/benchmarks/RESULTS.md#L23-L47) tested UD-Q3_K_XL through 131,072 filled tokens. At that depth, generation was 33.70 tok/s. For those exact depths, use the reported 18 KiB/token Q4_0 or 34 KiB/token Q8_0 plus 149 MiB of fixed state. At 32K there is an F16 result at 64 KiB/token. Calculated memory is distinct from a directly reported cache allocation. Unseen depths keep the standard budget.
- [Inkling 2 Mini on a 5080 Laptop](https://llamaperf.com/report/5fb53ccb-878c-4acf-ac05-dcb66b0339f3) measured 81.7 tok/s in the short IQ4_NL test. At 8K the card overflowed into system memory at 4.9 tok/s. The slower test stays visible as an excluded run.
- [Basalt on a 5060 Ti](https://github.com/jesdga95/basalt/issues/1548) reported 294.8 tok/s over a mixed workload. The underlying submission gives 169.6 for conversation, 150.7 for prose and 404.4 for structured output. Only the conversation measurement enters the chat comparison.
- [Ollama on a 5090](https://llamaperf.com/report/634a1b9c-b7e9-43aa-86ab-9f569eb3047b) reports 225.73 tok/s on the dense 27B Q4_K_M. Ordinary decoding would need to read approximately 18 GB per token, exceeding nominal bandwidth at this rate. Drafting is unspecified. This entry stays outside the recommendation and calibration sets.

### Release-specific field reports

- [Strata release archive](https://github.com/Niko1221/Strata/tree/v0.2.49/docs/bench-results) and individual issues. [One RTX 3060](https://github.com/Niko1221/Strata/issues/8964) reported 104.3 tok/s over nine short Qwen4 GSQ IQ3_XXS replies. Agent turns, prompt processing, simultaneous requests and modified builds are distinguished. [Two RTX 5090 tests](https://github.com/Niko1221/Strata/issues/12080) on the same system gave 162.8 and 96.4 short decode tok/s with different engine versions and reserve settings. These observations cannot isolate a version effect.
- The [Basalt Muse Glimmer guide](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/museglimmer.md#stq-packs) specifies how to load the released single-file packs. The four alternative [STQ drafter files](https://huggingface.co/florian862-art/Muse-Glimmer-1.5-30B-STQ-Basalt/tree/22c14a8dfce4b619308b1623782a3b3e0906342d) require [newer loader code](https://github.com/jesdga95/basalt/pull/5181). [Their 5060 Ti results](https://github.com/jesdga95/basalt/issues/5843) remain background only. The [Ada fork](https://github.com/KurrynDev13/Basalt-Ada/releases/tag/v0.12.0-ada.4) has its own Qwen4 verify-window defaults and optional Muse n-gram drafting.

- [Mistral 5 Nano, RTX 4090 and 128 GB of RAM](https://github.com/mw00/MayaEngine/issues/2277). The [v2.0.0 retrieval test](https://github.com/mw00/MayaEngine/issues/2278#issuecomment-8278900029) on Maya-L MXFP4 at 127,603 tokens reported **about 1.8 tok/s** after extending the timeout. The [v2.0.2 retest](https://github.com/mw00/MayaEngine/issues/2278#issuecomment-8290168713) passed on defaults. It documents prefill and total times without a new decode rate. The estimator missed the older test badly at 66.68 tok/s at the reported length. The historical result and warning are shown with their versions.
- [DeepSeek V4.1 Flash Maya-XS on the same machine](https://github.com/mw00/MayaEngine/issues/2495#issuecomment-8290504184). On Windows with Maya v2.0.3, an 88 GB expert budget and a 262,144-token context ceiling, short inference worked. A 127,603-token prompt timed out and a 249,603-token prompt hit a VRAM check during prefill. No decode rate exists for either failure. The simulator leaves this setup available for manual inspection and excludes it from automatic picks for this GPU and RAM at 128K and above. This is a precaution at 192K, which was between the two tests. Different settings and operating systems can behave differently.
- [InferSSD on an Intel integrated GPU](https://github.com/wici-ai/inferssd/issues/951#issuecomment-8056489633) and [a separate RTX 3080 comparison](https://github.com/wici-ai/inferssd/issues/342) are linked to related files for reference. Neither machine is in the picker. Those two reports remain background only.

## Memory and decode estimator

[simulator.js](simulator.js) implements these steps. The coefficients are modeling assumptions. The linked files, reports and model configs supply the inputs.

1. **Place the weights.** Disk size uses decimal GB. Working memory uses GiB and includes the weight files, applicable draft, attention cache, engine reserve and a size-dependent allocation margin. On-demand table bytes are deducted only for reviewed engines and backends. Some table splits are approximate. A table on disk still contributes to download size. For discrete Basalt and Basalt-Ada text generation on Muse Glimmer, stage the 1.61 GiB vision tower on the host and load the 1.74 GiB DFlash 2 drafter only with speculation. Both remain in the download. The OS allowance for ordinary host RAM is 13%, bounded between 4 and 16 GiB. Shared-memory machines use device-specific budgets. A discrete GPU has an independent host budget only when its loader supports splitting.
2. **Estimate cache.** Use layer and head counts in the linked checkpoint configs. A standard FP16 layer stores two vectors of two bytes per KV element per retained token. Local layers use their attention window. Indexed, recurrent, compressed and latent attention use model-specific approximations. For ten matching llama.cpp setups we have a specific measured KV allocation, flash attention setting, format and depth. The UI uses that layout only on the matching build and device. Blind tests use the default budget. Strata’s native NVIDIA Flash-Next profile assumes INT8 KV at 13.7 kB per token, with a full host store and 32,768-token GPU window for streamed cache from 64K. The WSL path can differ. Actual precision, layer sharing, batch size, graph capture and allocator behavior affect a borderline fit.
3. **Reject impossible placements.** The order is resident, host split, then disk where supported. Check minimum device layers and non-streamable memory before admitting offload. On an SSD profile, a model that fits in RAM runs from RAM after load. Buying a faster SSD will not generally improve that steady-state rate.
4. **Estimate seconds per token.** Divide active weight and cache traffic by effective bandwidth. Dense weights use most of the file. Mixture-of-experts models use the active fraction of the computational weights with an allowance for higher precision shared work. Embedding lookups access a few rows. Include low-bit unpacking, kernel launch, host transfer, storage and synchronization costs. Offloaded expert traffic depends on an assumed hot set. Unspecified PC host memory and storage use the DDR5 and Gen4 profiles. The RTX 5090 and DGX Spark reference systems use a 14 GB/s Gen5 drive as in the InferSSD tables. This is a steady-state model, excluding cold starts and prefill.
5. **Calibrate.** On short, unassisted point measurements, take the log of observed speed divided by that physical estimate. Pool medians by placement, architecture, backend, model, device and runtime. Shrink sparse groups toward their parents and avoid repeating identical groups. Leave sparse host splits at the physical prior. For disk placement, use only peers streaming the same file on the same engine on other devices. Move halfway in log space from the physical rate toward the median of their device medians. Without such a peer use the physical rate. Small engine adjustments require a matched comparison on the same device and file with a shared study. For longer contexts, prefer the closest eligible shorter preset for that device, build, engine and placement, followed by the short result. Scale its rate by the change in modeled traffic. Closer presets above 8K require a general unassisted point result without tuned expert caching or an explicit non-FP16 cache. The result shows the starting preset and source. Cap estimates by the device's effective weight and attention traffic ceiling. Never cap source measurements.
6. **Show uncertainty.** Resident sensitivity factors range from 1.4 to 2, host splits use 3.5 and disk uses 5. Increase them for longer contexts and manual paths. These are deliberately broad scenario ranges. They do not have a statistical coverage guarantee. Disk misses, speculative acceptance and CPU/PCIe effects can dominate the result.

For CPU execution the effective bandwidth assumption before unpack costs is 63% for dense models and 53% for routed models on two channels. The multi-channel server assumption for routed models is 35%. A single sequence can leave memory channels idle. A typical PC drive defaults to 7 GB/s and the M5 Max profile assumes the [8 TB configuration’s 14.5 GB/s ceiling](https://www.apple.com/newsroom/2026/03/apple-introduces-macbook-pro-with-all-new-m5-pro-and-m5-max/). The model uses 48% of the drive rating for effective storage bandwidth.

On disk, count only selected experts that miss in memory. The router fractions come from the model configs in [builds.csv](audit/builds.csv). The default fraction of computational weight bytes assigned to experts is `(1 − active parameters / total parameters) / (1 − selected experts / total experts)`. A tensor inventory takes precedence. For Qwen3.6 35B UD-Q4_K_XL, [Satyajit’s measurements](https://ai.satyajit.si/articles/inferssd-and-local-code) give 1,921,024 bytes × 40 layers × 256 experts. Eight experts per layer are active per token. For CPU and DwarfStar disk placements the assumed miss rate is the missing fraction of the expert pool raised to 1.7.

With a GPU expert cache, model more frequent experts as more likely to be resident. For a missing fraction `f` and selected fraction `k`, estimate the missed share of routed reads as `(−log(1 − f / (1 + k)) / log(1 + 1 / k))^(4/3)`. This integrates the uncached tail of a rank distribution proportional to `1 / (rank + k)` with ranks from 0 to 1, then applies an allowance for reuse across tokens. GPU misses served by host RAM pay a host cost. Only misses across both pools pay the drive cost. For InferSSD on discrete GPUs assume the caches overlap by half the smaller pool. Add 0.50 ms per routed layer for InferSSD dispatch and synchronization, 0.04 ms elsewhere on cached splits. The [decode traces](https://github.com/wici-ai/inferssd/blob/261229.900/docs/benchmarks/decode-estimate-rtx5090.json) and [timing breakdown](https://github.com/wici-ai/inferssd/issues/395) informed these assumptions. They are not independent tests of them. Drive queues, route locality, operating system caches and prefetch can change the result substantially.

For indexed attention, the model generally charges 20% of additional cache reads beyond 8K. The earlier Flash-Next llama.cpp kernels tested on GPUs with a dense mask read across the full sequence. Projections from those short measurements use a separate traffic assumption, the geometric mean of one pass and the 24-to-2 query to KV head ratio. This adjustment was informed by the [historical results](https://github.com/LukaszGawendaAI/Qwen3.8-Flash-Next-VRAM-Benchmark) and applies only when the short anchor identifies that path.

### Validation

#### Default comparison

[Hide all observations for one combination](audit/simple-validation.csv), rebuild the calibration, and predict its base or unspecified result with the 4K reference budget. The test hides host capacity, forced splits, tuning, actual depth and drafting. The base comparison is included even when the displayed option uses a faster assisted timing. Range-only reports cannot serve as point targets. 4 runs need more memory than the reference setup provides and appear with the reason in the final columns of the CSV.

| Default test | Comparisons | Median error | 90th percentile |
|---|---:|---:|---:|
| All base timings | 522 | 12.4% | 43.1% |
| Resident | 410 | 9.8% | 35.3% |
| GPU with RAM | 86 | 26.7% | 86.0% |
| Disk streaming | 26 | 33.1% | 62.0% |
| Desktop RTX 50 | 146 | 10.2% | 61.7% |
| Primary base timings | 429 | 11.8% | 41.1% |
| Short or unspecified, ordinary placement | 462 | 11.1% | 38.6% |

Error is `100 × |prediction − observed| / observed`. The uncalibrated median was 16.7%. The sensitivity bounds included 494 of 522 observations. The largest misses include long retrieval and forced CPU offload. Hiding those settings simplifies lookup but loses information, particularly on a split. Use Advanced for a more specific check.

#### Advanced comparison

For each short target, remove **all RAM settings** of its device/model/engine/build from calibration. Refit and predict the held-out rate. The physical model alone had a median absolute percentage error of **14.5%** across 355 comparisons. With calibration, the median was **9.9%** and the 90th percentile was **35.6%**.

| Test | Comparisons | Median error | 90th percentile |
|---|---:|---:|---:|
| Build combination | 355 | 9.9% | 35.6% |
| Resident | 299 | 8.5% | 30.1% |
| GPU with RAM | 42 | 25.9% | 68.0% |
| Disk streaming | 14 | 34.2% | 64.4% |
| Tuned runs with settings hidden | 7 | 60.5% | 69.7% |
| Expert cache trial | 7 | 20.2% | 50.4% |
| Entire device | 355 | 11.6% | 41.7% |
| Entire model | 355 | 14.5% | 42.6% |
| Entire engine | 355 | 13.8% | 40.2% |
| All contributing studies | 355 | 12.6% | 38.0% |
| Later collection | 82 | 9.3% | 26.0% |
| Field follow-up | 7 | 36.7% | 69.7% |
| CPU and archived builds | 8 | 23.4% | 72.7% |
| Desktop to laptop | 2 | 10.7% | 16.9% |
| GB10 free GiB stress test | 3 | 76.2% | 147.9% |
| InferSSD workstation | 3 | 31.6% | 128.1% |
| DwarfStar SSD update | 3 | 23.3% | 38.1% |

The [validation records](audit/validation.csv) preserve individual misses. These are retrospective comparisons that informed development. The different tests overlap. Reports can share authors, host hardware or benchmarking scripts. Treat the results as a guide, especially on a new computer.

- **Holdouts.** The entire device, model, engine and study tests each remove a larger group from calibration before predicting. The later collections compare against earlier data with overlapping combinations and contributors removed. The field follow-up had a worse median than its physical baseline of 26.3%. The CPU and archived builds group also missed its 22.3% baseline.
- **Expert cache.** The main holdouts hide test-specific tuning. The second cache trial tells the estimator only that the llama.cpp expert cache is enabled. The interface offers that alternative for suitable unmeasured splits. Automatic picks use the ordinary split projection.
- **Disk.** Five of the 14 targets were DwarfStar on Mistral 5 Flash across the DGX Spark, M5 Max and Strix Halo. Six were InferSSD on GLM-5.3 Flash and DeepSeek V4.1 Flash on the Spark and RTX 5090. One was [Flash-Next on an RTX 3060 with 32 GB of system RAM](https://insiderllm.com/guides/qwen3-8-flash-next-rtx-3090-3060-32gb/). The two [M5 Max targets](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/MAC.md#L230-L234) used UD-Q5_K_XL in Strata and llama.cpp. Individual SSD profiles lack comparable end-to-end validation. The DwarfStar SSD update hides that engine when predicting three later tests.
- **Stress cases.** The GB10 experiment varied free memory on the same device. Satyajit’s InferSSD workstation used an 8 GiB process limit. The estimator projected 3.42 tok/s against 4.99 and 4.90 with and without prefetch. For the same machine in RAM it projected 13.68 against 5.42 on eight threads, an overestimate of about 152%. Only the four runs with real SSD reads appear as speeds on the Gen3 profile in the default view, with the cap disclosed.

#### Context and memory

The short-only tests may use a short result on the same build. They exclude all long measurements. The final pair of rows compares those predictions against the closer-preset method on the same targets. For 8K, the fit also excludes every known depth in the 8K band. There is only an assisted report at 48K, so it has no unassisted error statistic.

| Projection | Comparisons | Median error | 90th percentile |
|---|---:|---:|---:|
| 8K from short runs | 34 | 2.7% | 11.9% |
| 12K from short runs | 7 | 3.0% | 16.1% |
| 16K from short runs | 89 | 1.5% | 7.9% |
| 20K from short runs | 3 | 18.5% | 19.9% |
| 24K from short runs | 1 | 14.1% | 14.1% |
| 32K from short runs | 34 | 2.9% | 11.9% |
| 48K from short runs | 1 | 29.7% | 29.7% |
| 64K from short runs | 22 | 5.2% | 40.6% |
| 96K from short runs | 1 | 17.1% | 17.1% |
| 128K from short runs | 21 | 6.7% | 125.7% |
| 192K from short runs | 3 | 12.1% | 34.5% |
| 256K from short runs | 3 | 1.8% | 14.4% |
| Alternate KV at long context | 12 | 5.1% | 78.7% |
| Same targets from short runs | 44 | 3.7% | 15.3% |
| Closest shorter preset | 44 | 1.5% | 6.9% |

[The exact length check](audit/context.csv) uses each reported length above 8,192 tokens for the 488 eligible observations, including 126 outside the five main buttons. It withholds the whole target band and all longer prompts. Among 264 unassisted point comparisons, using the closer preset when available reduced median error from **4.0% to 3.1%**. The 90th percentile was **45.5%** with short tests alone and **42.2%** with the closer preset. The 224 assisted runs retain their actual speeds without a simulated drafting factor.

This row-level calculation includes repeats. Local LLM Advisor contributes 83 of the 264 point comparisons. The test uses the default cache and hides test-specific tuning. At 128K it projected 60.67 tok/s for Qwen3.8 27B IQ3_XXS on an RTX 5090. A Q4_0 cache gave 26.89. The measured results take precedence in the simulator.

[The memory check](audit/memory.csv) withholds actual cache and peak VRAM readings. It uses the reported cache type and a minimum 4K budget. A block of 32 values requires 18 bytes in Q4_0, 34 in Q8_0 and 64 in FP16. The 59 peak VRAM comparisons had a median error of **5.3%** and a 90th percentile of **6.5%**. All are from one RTX 5090 study. Other backends and shared memory machines may behave differently.

## What Balanced optimizes

All three goals rank available runtime and file combinations **for the selected model**. They skip manual and infeasible paths. They do not change the checkpoint to improve a score.

- Discount an estimate toward its lower bound using `rate × (low / rate)^0.38`. Use the lower end for a range and discount code-only and extraction results for a general conversation. Turn the result into `pace = rate / (rate + 18)`. The first few usable tokens per second matter more than moving from 200 to 210.
- Balanced in the default view gives repeated point results a small advantage in close calls. For `n` studies multiply the rate used for ranking by `exp(0.16 × (1 − 1 / √n))`. One source gets a factor of 1. Ten get about 1.12. The display and CSV retain the observed speeds. The scale follows the median absolute log difference of 0.161 across 3,110 study pairs for 109 measured options. These pairs can overlap.
- Start with a saturating precision preference. Cap the gain for native four-bit checkpoints at four bits. When the study provides a comparable four-bit reference, adjust 40% of the preference using KL divergence. Halving the divergence relative to the study’s median four-bit build can add up to one precision step. Larger divergences reduce the preference.
- In Advanced the speed term is `log(pace)`. In the default comparison mix in `log(rate / 18)` with a share of 18% for Balanced, 70% for Speed and zero for Quality. That preserves some distinction between already fast builds. For example, 400 tok/s halves the waiting time for long replies relative to 200 tok/s.
- The score is `w × speed term + (1 − w) × log(0.15 + 0.85 × fidelity)` with small allowances for repeated measurements, tested quality, memory headroom and placement. The speed weight is 0.52 for Balanced, 0.87 for Speed and 0.18 for Quality. In the default comparison, subtract 0.14, 0.10 or 0.025 respectively for an estimate. This gives a published measurement the advantage when the options are close. Break ties by download size, engine order and build ID. These constants are preferences.

There are 129 [quality readings](audit/quality.csv) across 126 builds and 12 checkpoints. Of those, 125 have KL divergence. In total 114 builds have comparable peers used in ranking. [Strata’s eight Qwen4 probes](https://github.com/Niko1221/Strata/blob/v0.2.49/terminal/strata_control/qwen4_family.py#L1875-L2052) identify the first shard by digest. 3 files also have measurements on other corpora. Both readings appear separately. Only the primary study of a build can affect the ranking. Basalt v0.12.0 contributes 24 results. Its [Qwen4](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/precision/qwen4-35b-a3b.md#quality-against-bf16) and [Muse](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/precision/museglimmer.md#stq-packs) quality suites compare the same assistant positions per checkpoint. Its [1214 STQ table](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/precision/deepseek41.md#1214-stq-packs) uses the native 1214 reference. For these three groups use the observed KL ordering on the existing precision preference curve. Start at the published NVFP4 or widest 1214 STQ tier, shift by `log2(reference KL / build KL)` and clamp to the supported range. The resulting value expresses a relative preference. KV formats and runtime kernels can differ. Single-pack comparisons are shown without a ranking boost.

Six DwarfStar builds have equal-size IQ2 and TQ2 comparisons within the same checkpoint. DeepSeek uses 40% adjustment from KL over 46,080 targets. Mistral 5 Nano and Flash use a lighter 20% adjustment from top-token disagreement over 844 and 759 targets respectively. Both the paired loss and precision shift are bounded within that comparison.

See [builds.csv](audit/builds.csv) for measurements, links and units. Atomic Chat used its Qwen4 neutral evaluation during recipe selection. The DeepSeek reference is native MXFP4. Maya compares against Maya-L. Comparisons stay within each study, checkpoint, corpus and reference. Checkpoint benchmark scores cannot guarantee the performance of a specific quantization.

[Default recommendation checks](audit/simple-recommendations.csv) use measured alternatives to assess how much the prediction changes a decision. Hide one primary base result and keep all other point results, including drafting. Balanced selected the same option in **326 of 389** tests and stayed within 5% of the best value of the preference function in **371**. When hiding every rate for a device and model, comparing only base point results, it picked the same option in **75 of 105** groups and came within 5% in **92**. Manual paths and intervals are excluded. The tests overlap and measure consistency with these preferences.

[Repeatability checks](audit/study-ranks.csv) compare two options for the same model and device. Withhold one study from each and remove both study IDs from both sets. Score the withheld results with one study per option. Compare training decisions with and without the extra credit when the remaining study counts differ. Across 683 cases, weighting each of 30 matchups equally, agreement rose from 81.9% to 86.9%. Both versions came within 5% of the best preference value in 99.4% of cases. These retrospective comparisons informed the preference and cannot establish a universal advantage.

[Advanced ranking validation](audit/recommendations.csv) removes every timing for the device and model together, predicts the measured options, and compares each pick to the same rule using their actual speeds. The 75 groups compare the same placement and workload class. Balanced chose the same option in **53 of 75** and came within **5% of the best value of this preference function in 70 of 75**. This measures the effect of speed errors on selection. It cannot establish generated answer quality or prove an untested option is best.

## Reproduce the review

Run from the repository root with recent Node.js. No npm packages are required.

```sh
node tools/audit.cjs --quick
node tools/audit.cjs
node artwork/export.cjs
```

The quick check validates catalogs, targeted regressions, data exports, report matching and grouped holdouts. The full check also walks every combination, verifies that blocked choices have no speed, checks placement as context grows under the same cache assumptions, and recomputes each recommendation against the eligible set. The slider adds 3,946,176 model, hardware, budget, goal, drafting and bit-width checks. After reviewing an input change, run `node tools/audit.cjs --write` to refresh the checked-in files. Update this document when the counts or error summaries change.

To export the detailed comparisons locally, allow at least 2 GB of free space.

```sh
SIMULATOR_EXPORT=../comparisons node tools/audit.cjs
python3 tools/check-comparisons.py ../comparisons
```

The second command reconstructs the reported medians from the referenced observations, verifies the release subsets and recomputes the desktop projections. It independently reads the exported CSVs and catalogs. It checks every expected slot for missing or duplicated results, validates rate bounds and weight URLs, follows source keys and reconciles recommendations against the totals.

- **simple.csv** has one row per default combination. The [measured subset](audit/measured.csv) includes source URLs, one-based source row numbers and links to the same setup in the browser. The [default totals](audit/simple.json) count each device, model, engine and quant once.
- **combinations.csv** contains 1,548,920 rows for the five main context buttons. **extra-context.csv** contains 2,478,272 rows for the eight additional choices. Both include matching loaders with memory or context failures. Filter by model, device, RAM, context and a goal column equal to `yes`. Rates are numeric unless a source gives only an interval. Files that require a drafter can say `assisted only`. Primary and companion downloads, assisted rates, placements, cache settings and source links have separate columns.
- **unsupported.csv** records 473,554 device, engine and file exclusions once each. These apply to every RAM and context setting of that device, accounting for the other 27,774,344 checks.
- **unavailable.csv** summarizes 27,433 engine and checkpoint pairs without a usable loader on the selected hardware and RAM. These are summaries of existing exclusions.
- Join comparisons, builds and reports using **Build ID** and the applicable device, engine and settings. In `context.csv`, **Reports CSV row** uses one-based records counting the header. **Open setup** selects the matching preset, device, engine and build and opens Speed reports. For a fully resident GPU run with no listed RAM option, the link uses the closest host capacity or the default if unreported. The source row preserves the reported host capacity. The projection columns identify the preset and timing used to scale a longer estimate. A missing report is different from a zero rate.

The optional network checks need Python 3, Node.js, curl and an authenticated GitHub CLI for the version check. Omit the cache for a fresh file audit. Stable file revisions can be reused while refreshing mutable Ollama manifests. The Epoch check compares all named points and prints any unmatched checkpoints for manual review.

```sh
python3 tools/check-versions.py
python3 tools/import-basalt.py
python3 tools/check-draft-transfer.py
python3 tools/import-inferssd.py
python3 tools/check-release-reports.py
python3 tools/check-field-reports.py
python3 tools/check-files.py
python3 tools/check-epoch.py
```

The [field report check](tools/check-field-reports.py) reads issue bodies, individual comments, engine documentation and pinned studies using GitHub CLI. For linked benchmark rows it restricts the search to the cited lines. It checks the presence of 2,336 numeric values across 1070 observations from 163 source documents, including reported intervals and prefill rates. A matching number alone cannot establish which device or workload it describes. Review the source and run conditions as well. The [release table check](tools/check-release-reports.py) cross-checks 434 speed, prefill and quality values against 10 releases and eight Strata probes. The [InferSSD importer](tools/import-inferssd.py) parses the versioned tables and elapsed-time log. The [Basalt importer](tools/import-basalt.py) separately recreates the community rows from the pinned upstream snapshot.

When a check flags a newer version, review loader and platform changes before editing [support.js](support.js). A new version string alone cannot establish support. When adding a build, record the exact snapshot, byte count, shards, companion requirements and applicable engine keys in [catalog.js](catalog.js). Add attribution and identifying conditions when adding a row to [evidence.js](evidence.js). Give ambiguous observations a `reason` so they remain visible without becoming calibration targets.

The [llamaperf checker](tools/check-llamaperf.py) uses only individual pages. Save the source URLs in [reports.csv](audit/reports.csv) ending in `/report/<uuid>` as `<uuid>.html`. Run `python3 tools/check-llamaperf.py --source saved-reports`. It checks the hardware name, model, engine, original quant label, source link if present and 135 values in 78 observations from 53 reports. Review the protocol by hand. The checker ignores device comparison tables.

For the oMLX sample save English HTML pages from the benchmark directory in one folder. Use the 4K context and hide SpecPrefill. Include individual report pages to check the other depths. Skip batch totals and ambiguous rounded depths. Run `python3 tools/import-omlx.py --source saved-html` to compare with the snapshot, adding `--write` only when deliberately updating it. Live rankings and the records on the first page change over time. Every accepted observation links to the corresponding performance page by ID.

## Credits

- [llamaperf](https://llamaperf.com/) individual reports and their linked submitters. [AGmind Systems Lab](https://llamaperf.com/report/6ce759c0-fc0c-42ab-8621-00e785b28205) document-session timing under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with labels and units normalized. See [reports.csv](audit/reports.csv) for individual attributions.

The [Basalt community data](https://github.com/jesdga95/basalt/blob/c749b1a7325c7ff77ede4847ae7479bc8905ccd6/docs/community.md) is credited per submitter in [reports.csv](audit/reports.csv). See the [MIT license and changes](THIRD_PARTY.md). To verify the extraction, run `python3 tools/import-basalt.py`. An offline copy of the pinned checkout can be supplied with `--source DIRECTORY`.

All [reported observations](audit/reports.csv) link to their source. Thanks to the authors and contributors of the runtime projects, public benchmark collections, model cards, GitHub discussions, Hugging Face discussions and independent test reports. The exported data selects and normalizes fields, groups repeated studies, reconciles build names and units, adds checks and annotations, and rounds or aggregates some values. Predictions and recommendations are derived here. No source endorses the predictions.

Please retain the individual attributions, links and modifications when redistributing data. Where authors use [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/), those terms apply to their contributions. Other sources retain their own terms. The project's Apache license covers its own code and original artwork.

- Epoch AI, [Epoch Capabilities Index](https://epoch.ai/benchmarks/eci), [scores and confidence intervals](https://epoch.ai/data/eci_scores.csv), retrieved 1 January 2027. Selected, matched by name and plotted here under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [LLM Speed](https://llm-speed.com/data/llm-speed-runs-2026-11-06.csv), signed run export of 6 November 2026.
- Data from Local LLM Advisor ([localllmadvisor.com](https://localllmadvisor.com)), [benchmark data and Strata runs](https://huggingface.co/datasets/LocalLLMAdvisor/local-llm-advisor-benchmarks).
- [Khadim Hussain](https://huggingface.co/datasets/khadim-hussain/llama-bench-consumer-gpus), [GPUwerk](https://huggingface.co/datasets/gpuwerkcom/dgx-spark-vllm-benchmarks), [TPSBench](https://huggingface.co/datasets/TPSBench/tpsbench-gpu-benchmark-results), [Does It Run Local](https://huggingface.co/datasets/DoesItRunLocal/measured-local-llm-benchmarks) and [Kolta](https://huggingface.co/datasets/kolta/llm-speed-on-rented-gpus), including the [run script](https://huggingface.co/datasets/kolta/llm-speed-on-rented-gpus/blob/a6bea4d71ad3baecf7e8217d763ff6ea802d3f81/run.sh).
- Grant Williams, with heavy help from AI models made by several companies, [Graphometer](https://graphometer.ai). [Expert cache measurements and license](https://huggingface.co/datasets/grantwilliams-ai/llama-cpp-expert-cache-16-large-models/blob/main/LICENSE).
- Pratik GX, [1,000 Rewrites Later](https://huggingface.co/datasets/pratikgx/1000-rewrites-later), [Inkling and Qwen](https://huggingface.co/datasets/pratikgx/inkling-2-mini-m5-pro-mac-mini-bench) and [Muse Glimmer](https://huggingface.co/datasets/pratikgx/muse-glimmer-15-30b-m5-pro-mac-mini-bench).
- [Retake Data](https://retakedata.com/data/cpu-llm-study-2026/benchmarks.csv), [huppiflupp](https://github.com/huppiflupp/strix-halo-llm-speeds/blob/main/models.csv), RigBase, oMLX contributors and the individual authors linked on each row.
- [Satyajit](https://ai.satyajit.si/articles/inferssd-and-local-code), [InsiderLLM](https://insiderllm.com/guides/qwen3-8-flash-next-rtx-3090-3060-32gb/), [LukaszGawendaAI](https://github.com/LukaszGawendaAI/Qwen3.8-Flash-Next-VRAM-Benchmark), [MrRetslav](https://github.com/MrRetslav/veltra-public), [haschka](https://github.com/haschka/qe2), [sjshamsi](https://github.com/sjshamsi/Llama-Benchmarking-T14) and [moyanshuai](https://github.com/moyanshuai/qwen4-35b-a3b-cpu-setup) for storage, GPU and CPU reports.
- [gsiolim-source](https://github.com/mw00/MayaEngine/issues/2278) for the Windows long-prompt tests, [Chikati](https://github.com/wici-ai/inferssd/issues/951#issuecomment-8056489633) and [InferSSD contributors](https://github.com/wici-ai/inferssd/issues/342) for additional device reports.
- Atomic Chat, Project Maya, Avifenesh and [DwarfStar](https://github.com/antirez/ds4/tree/18495dccf94a1f15c5e3442437dcfc01f1649859) for per-build quality measurements, with exact study links in [builds.csv](audit/builds.csv).
