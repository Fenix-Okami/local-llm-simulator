# Model, runtime and speed audit

Reviewed **2 January 2027** for single-machine, single-user text generation. The simulator runs in the browser. It does not download or execute models.

## What was checked

The **default comparison** groups reports by hardware, engine and quantization within a checkpoint. The catalog contains 801 builds across 17 models. Crossing them with 24 devices and 16 engines gives 307,584 paths. Platform and loader checks reject 272,135. Of 35,449 listed combinations, 2,357 exceed the reference budget. Among the 33,092 with speeds, 389 have a single reported value, 308 have a median, 18 have an interval only and 32,377 have an estimate. RAM sizes, clock rates and prompt lengths do not create extra combinations.

The [715 combinations with reports](audit/measured.csv) cover 200 of 408 device and model pairs. In 199 pairs at least one measured option can be selected automatically. Balanced chooses a reported option in 190 of those pairs. The [pick list](audit/picks.csv) and [coverage by device and engine](audit/simple.json) include the gaps. Basalt wins 28 of the 68 Balanced comparisons across the four desktop GeForce RTX 50 profiles. No engine has a ranking bonus.

**Advanced** adds 84 device and memory settings and 12 context budgets. The exhaustive test evaluates **801 × 16 × 84 × 12 = 12,918,528 combinations**. That includes 1,553,100 with a matching loader before memory and context checks, and 11,365,428 blocked by engine, hardware or format rules. The ranking tests cover three goals, with and without measured drafting, in Auto and at every slider position.

These are compatibility and prediction checks. Only the source reports describe runs on physical hardware. A speed is a reported number, a summary of matching reports, a reported interval or an estimate. A missing loader, unsupported context or insufficient memory produces **no speed**. See [coverage by context](audit/coverage.json) for the counts.

| Evidence | What to look for |
|---|---|
| [Engine and model matrix](audit/support.csv) | 272 pairs. 180 have a reviewed path to at least one file. 98 have eligible generation reports in the default view and 89 have candidates before the Advanced budget check. 1,884 engine and build combinations pass the loader check on at least one device. |
| [Weights](audit/builds.csv) and [companions](audit/companions.csv) | Exact build ID, linked revision, sizes, files, separate tables, draft models, vision weights and available quality tests |
| [Quality readings](audit/quality.csv) and [repeatability](audit/study-ranks.csv) | Reference, KL divergence, top-token agreement, individual studies and comparisons with studies hidden |
| [Multipart GGUF files](audit/shards.csv) | All 537 parts of 122 builds. Separate lookup tables have their own links in the weight list. |
| [Reports](audit/reports.csv) | 3,168 observations, including 434 kept as background only. The weight link identifies the reviewed counterpart. A reporter rarely supplies a file hash. |
| [Field notes](audit/field.csv) | Failed prompts, retests without new decode rates and separate observations on other hardware |
| [Original records](audit/legacy.csv) | Disposition of all 270 entries from the earlier simulator |
| [Default speed tests](audit/simple-validation.csv) and [choice tests](audit/simple-recommendations.csv) | Predicted and observed base speeds, misses and ranking changes with measurements hidden |
| [Contributor variation](audit/contributors.csv) and [drafting tests](audit/draft-projections.csv) | Basalt per-person checks and estimates with an entire card held out |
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
| ExLlamaV3 | [v1.7.6](https://github.com/turboderp-org/exllamav3/tree/v1.7.6/exllamav3/architecture) | EXL3 branches have separate rates, head precision, calibration and table choices. Use the release source when the wheel lags. |
| MLX-LM | [v0.32.2](https://github.com/ml-explore/mlx-lm/tree/v0.32.2/mlx_lm/models) | Released text loader, checked separately from MLX-VLM and oMLX. |
| oMLX | [v0.8.10rc1](https://github.com/jundot/omlx/tree/v0.8.10rc1/omlx/patches) | GitHub lists a release candidate as latest. [v0.8.9](https://github.com/jundot/omlx/releases/tag/v0.8.9) is the last stable release reviewed. The candidate adds its own patches. |
| Pulsar | [v1.6.3](https://github.com/loopai-hq/pulsar/releases/tag/v1.6.3) | M3 or newer, macOS 26.4+. The release archive's `install/families.py` and `suggested-models.tsv` determine the target and mandatory draft. |
| Strata | [v0.2.49](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/MODELS.md) | Native packs, GGUF and optional lookup tables. The Qwen3.6 MTP build needs NVIDIA or AMD. The Qwen4 menu and hardware checks are detailed below. |
| Basalt | [v0.12.0](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/index.md) | Blackwell SM 120 or 121. Check the specific `.basalt` pack. GLM conversion and deprecated Qwen3.6 paths are manual. |
| Basalt-Ada | [v0.12.0-ada.4](https://github.com/KurrynDev13/Basalt-Ada/tree/v0.12.0-ada.4) | Ada SM 89 fork. Its timings are kept separate. |
| Project Maya | [v2.0.3](https://github.com/mw00/MayaEngine/blob/v2.0.3/maya_app/install/_hf_catalog.py) | Core 2 tiers, FITQ and exact installer pins. The Linux package is x86-64. An incomplete DeepSeek Maya-S pin is flagged for manual use. Maya 1.x results stay separate. |
| Magnitude | [CLI 0.3.60](https://github.com/magnitudedev/magnitude/blob/@magnitudedev/cli@0.3.60/inference/catalog/models.json) | Check the GGUF family and the engine's own catalog, including alternate recipes. |
| DwarfStar | [18495dcc](https://github.com/antirez/ds4/tree/18495dccf94a1f15c5e3442437dcfc01f1649859) | Custom layouts, single-CUDA restrictions and separate legacy files. [TQ2 and IQ2 builds](https://github.com/antirez/ds4/blob/18495dccf94a1f15c5e3442437dcfc01f1649859/gguf-tools/ds41-fit/README.md) and [Mistral 5 runs](https://github.com/antirez/ds4/blob/18495dccf94a1f15c5e3442437dcfc01f1649859/docs/MISTRAL5.md). |
| Colibri | [v2.5.0](https://github.com/JustVugg/colibri/tree/v2.5.0) | Model-specific readers, expert streaming, dense INT4 and INT8 conversions, FP8 expert overlays, AMD Quark sources and special handling of Kimi’s original checkpoint. |
| InferSSD | [261229.900](https://github.com/wici-ai/inferssd/blob/261229.900/docs/models/compatibility.md) | Native GGUF loaders. Dense profiles require memory for the weights. The Linux ARM64 CUDA path includes the DGX Spark. [Published tests](https://github.com/wici-ai/inferssd/releases/tag/261229.900) give the hardware, backend, file and SSD. |

The public file audit checks metadata, shard continuity, companion sizes and tag payloads without fetching the model weights. Some files require license acceptance. The browser uses a static snapshot of [322 repository revisions and the registry manifests](catalog.js). The file check covers 801 builds, 1 auxiliary conversion source, 37 companions and 19 tag aliases. Ollama tags can move. Recheck before pulling. Drivers, build flags and OS differences can still prevent a launch.

## Reading the timings

The [observations](evidence.js) come from 999 distinct links grouped into 360 studies or contributors. A study can include many permutations from the same project or test bench. The [CSV](audit/reports.csv) preserves the reported version where known, hardware, recipe, source URL, workload, conditions, trial ID when available, context and separate prompt throughput. A named prompt tier such as 8K describes a group. The normalized number in the context column is approximate for those rows. Release notes line numbers start at one in the Markdown release body. Older timings remain attributed to the tested versions. Where Project Maya still accepts the same file, a 1.x timing can appear in the default view tagged with the earlier version. The simulator prefers current results and keeps the older tests out of the Core 2 calibration. Process memory limits are also excluded from calibration.

- **Default comparison** uses 1,257 base or unspecified runs and 1,477 assisted runs. The other 434 remain available for inspection. Peaks, structured rates, unverified checkpoints, materially different hardware and ambiguous quantizations cannot supply speeds. A total of 822 records marked `combo` passed a second review for matching without the Advanced filters. Some reports omit drafting state, so “base or unspecified” should not be read as proof of a disabled drafter.
- **Generation** is single-stream output in tokens per second. Prefill measures input processing. Concurrent throughput is a different workload. The simulator never substitutes prefill for decode or sums concurrent streams.
- **Default matching** uses the same model, device, engine and quant ID throughout. Prefer current tests and the primary protocol, then actual points over ranges, general generation over code, short or unspecified prompts over long prompts, and ordinary placement over forced CPU or disk configurations. When all prompts are long, group the shortest reported length separately. Preserve all other qualifying runs as alternatives. The 4,096-token memory illustration starts at 64 GB system RAM for a discrete GPU or desktop CPU, 16 GB for the desktop SSD profiles and the listed capacity for fixed systems. When a documented split needs more space, show the first adequate host budget. This is a fit estimate. Individual runs can have different capacities and clocks.
- **Advanced matching** adds context and host constraints. A GPU-resident timing can apply at multiple host RAM settings. Splits, disk and lookups explicitly tied to host memory require matching host capacity. Forced CPU splits stay out of resident timings. Visible memory reported by a benchmark does not establish installed RAM.
- **Advanced → Short** budgets 4,096 tokens and groups timings at up to 8,192 tokens or an unspecified depth. The 8K, 12K, 16K, 20K, 32K, 48K, 64K, 96K, 128K, 192K and 256K settings require a reported depth within 13% of the target, using 1,024 tokens per K. The 8K band overlaps Short. The source notes distinguish actual prompts from configured context limits where known. A checkpoint’s maximum context still applies.
- **Repetitions** get a median within each study, then a median across studies. A range-only statement retains both endpoints. Midpoints are used internally if no point measurements exist. Range-only rows never train the estimator. The span beside a summary includes all accepted observations in that group.
- **Workloads and tuning** are kept separate. General generation takes precedence over code and long extraction. Short chat and prose are shown separately when a study reports both. Among comparable short results, the Basalt community fixture takes priority, then conversation timings. First use a cache format with point data, preferring FP16, unspecified, Q8 then Q4. A measured tuned expert cache can be chosen with its settings shown. The default includes observed assisted results automatically. Advanced has a separate opt-in. Prefer the faster of comparable base and assisted results. In the default view, a direct general-generation measurement can also replace a code-only result or range. Pulsar always needs a drafter. Only the narrow desktop Basalt comparison below can project assisted generation. All other estimates use the base model.
- The [Kolta runs](https://huggingface.co/datasets/kolta/llm-speed-on-rented-gpus/tree/a6bea4d71ad3baecf7e8217d763ff6ea802d3f81) for gpt-oss 20B MXFP4 on one RTX 4090 with llama.cpp include both slower assisted prose and faster assisted code. A single maximum would give a misleading chat speed.
- [Khadim Hussain’s RTX 5090 tests](https://huggingface.co/datasets/khadim-hussain/llama-bench-consumer-gpus) of Qwen3.8 27B UD-Q4_K_M on llama.cpp b13016 reported **37.18 tok/s with Q8_0 KV** and **14.95 with Q4_0 KV** at 262,144 tokens. The KV allocations were 8,712.5 and 4,612.5 MiB. The site keeps both rates separate. The selected Q8_0 setup includes `-fa on -ctk q8_0 -ctv q8_0`.

### Basalt community benchmarks

[Basalt v0.12.0](https://github.com/jesdga95/basalt/releases/tag/v0.12.0) targets NVIDIA Blackwell SM 120 and the GB10 family on SM 121. The Ada fork has its own results. Reviewed packs have weight links in [builds.csv](audit/builds.csv). The model guides describe file-backed expert tiers for [Flash-Next](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/qwen38-flash-next.md), [Mistral 5 Nano](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/mistral5.md) and [DeepSeek V4.1](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/deepseek41.md).

[The pinned community snapshot](https://github.com/jesdga95/basalt/tree/5beaed87aca6330bf55f2500f52bad2a49e53fe9/docs/community/runs) has 807 user submissions. The [importer](tools/import-basalt.py) keeps 336 from 194 contributors across 74 combinations. It excludes 138 multi-GPU rigs, 186 other hardware configurations, 33 aggregate-only runs, six other models, 51 different builds or systems and 57 unlisted or unresolved packs. Some nominal labels map to several bitrates. When necessary the **Pack source** column links to the PR naming the actual file. No single 5060, 5070, laptop, 8 GB Ti, 5090 D or Max-Q run is attributed to a different card.

We prioritize the [community preset](https://github.com/jesdga95/basalt/blob/5beaed87aca6330bf55f2500f52bad2a49e53fe9/docs/community.md) within a matching short assisted group. The **conversation** prompt asks for an explanation of B-trees and LSM trees. **Prose** asks for an essay. Each allows up to 1,200 generated tokens. The combined field `decode_tps` includes a long structured JSON task and is excluded. The 16K and 64K prefill rates measure separate input tasks. A submitter contributes one median to a combination, regardless of the number of rigs or power limits tested. Handles and figures are self-reported. Reported formats cannot prove bit-for-bit equality with the linked artifact.

| Qwen4 35B-A3B NVFP4 | Contributing handles | Chat tok/s | Prose tok/s |
|---|---:|---:|---:|
| [RTX 5060 Ti 16 GB](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060&model=qwen4&engine=basalt&build=bgnv&tab=src) | 32 | 188.5 | 153.05 |
| [RTX 5070 Ti](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070&model=qwen4&engine=basalt&build=bgnv&tab=src) | 37 | 315.4 | 263.8 |
| [RTX 5080](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=qwen4&engine=basalt&build=bgnv&tab=src) | 31 | 346.4 | 290.8 |
| [RTX 5090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=qwen4&engine=basalt&build=bgnv&tab=src) | 26 | 514.45 | 420.15 |

On the 5090 the v0.12.0 release also reports **714 conversation / 547 prose** at 400 W in two cold runs. This separate first-party test remains visible under other timings. Community results span several versions. The medians summarize that sample and do not predict a particular machine.

**Release check.** A reported version label can also appear on development builds. We separately matched the recorded Git revision to [v0.12.0](https://github.com/jesdga95/basalt/commit/09a63c28966a905ba28752d74fd99a7ce970c961). There were 26 matching community runs across 16 combinations. For Qwen4 NVFP4 the release-only RTX 5080 result is 424.3 chat and 337.9 prose tok/s from one contributor. The main median retains all 31 contributors. In Speed reports, select the device in the comparison table to open its original sources.

**Variation across people.** In each group with at least three contributors, remove one contributor at a time and compare their median to the median of the others. In [268 comparisons across 29 combinations](audit/contributors.csv), chat had a median absolute percentage difference of 11.6% and a 90th percentile of 32.2%. For prose they were 9.9% and 28.6%. This tests how representative a measured median was for one other person.

**Estimates with drafting.** For a missing Basalt conversation result, require the same model, quant, protocol and memory placement on at least two other GeForce RTX 50 desktop profiles. Scale each card’s chat median by target bandwidth divided by that card’s bandwidth and take the median across cards. Exclude manual, disk, workstation and integrated setups. Six estimates meet the rule. The displayed range spans the scaled values and at least a factor of 1.65 for resident builds or 3.5 for RAM splits. The [31 tests hiding the target card](audit/draft-projections.csv) had a median error of 12.6% and a 90th percentile of 40.7%. The base speed and peer links remain visible. These estimates stay out of the measured list.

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
- **Apple silicon.** The [oMLX importer](tools/import-omlx.py) adds 214 distinct 4K sessions from [public benchmark pages](https://omlx.ai/benchmarks/performance). It matches the displayed model and precision to the reviewed repository name, chip family and core count where published. It excludes SpecPrefill, other chips and previously recorded sessions. A listing identifies the repository by name, without proving a file digest. 201 have no published version in the saved table. The public pages have no dependable contributor ID, so these observations form one study. Results above the reference memory budget require manual selection.
- **GB10 and external GPUs.** The [ASUS GX10 test](https://ai-muninn.com/en/blog/dgx-spark-gemma4-4-machines-4-models-bandwidth) uses the same GB10 processor and 128 GB memory as the DGX Spark. The default comparison groups these by chip and labels the source machine. External GPU runs and runs with swap are marked in the results. They can be much slower than a desktop PCIe connection or a system with free memory.

### Release-specific field reports

- [Strata release archive](https://github.com/Niko1221/Strata/tree/v0.2.49/docs/bench-results) and individual issues. [One RTX 3060](https://github.com/Niko1221/Strata/issues/8964) reported 104.3 tok/s over nine short Qwen4 GSQ IQ3_XXS replies. Agent turns, prompt processing, simultaneous requests and modified builds are distinguished. [Two RTX 5090 tests](https://github.com/Niko1221/Strata/issues/12080) on the same system gave 162.8 and 96.4 short decode tok/s with different engine versions and reserve settings. These observations cannot isolate a version effect.
- The [Basalt Muse Glimmer guide](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/museglimmer.md#stq-packs) specifies how to load the released single-file packs. The four alternative [STQ drafter files](https://huggingface.co/florian862-art/Muse-Glimmer-1.5-30B-STQ-Basalt/tree/22c14a8dfce4b619308b1623782a3b3e0906342d) require [newer loader code](https://github.com/jesdga95/basalt/pull/5181). [Their 5060 Ti results](https://github.com/jesdga95/basalt/issues/5843) remain background only. The [Ada fork](https://github.com/KurrynDev13/Basalt-Ada/releases/tag/v0.12.0-ada.4) has its own Qwen4 verify-window defaults and optional Muse n-gram drafting.

- [Mistral 5 Nano, RTX 4090 and 128 GB of RAM](https://github.com/mw00/MayaEngine/issues/2277). The [v2.0.0 retrieval test](https://github.com/mw00/MayaEngine/issues/2278#issuecomment-8278900029) on Maya-L MXFP4 at 127,603 tokens reported **about 1.8 tok/s** after extending the timeout. The [v2.0.2 retest](https://github.com/mw00/MayaEngine/issues/2278#issuecomment-8290168713) passed on defaults. It documents prefill and total times without a new decode rate. The estimator missed the older test badly at 36.38 tok/s. The historical result and warning are shown with their versions.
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

[Hide all observations for one combination](audit/simple-validation.csv), rebuild the calibration, and predict its base or unspecified result with the 4K reference budget. The test hides host capacity, forced splits, tuning, actual depth and drafting. The base comparison is included even when the displayed option uses a faster assisted timing. Range-only reports cannot serve as point targets. The DDR5 desktop Flash-Next test needs more than the default host budget and is listed as skipped.

| Default test | Comparisons | Median error | 90th percentile |
|---|---:|---:|---:|
| All base timings | 427 | 12.5% | 49.0% |
| Resident | 339 | 9.6% | 36.5% |
| GPU with RAM | 65 | 31.0% | 125.7% |
| Disk streaming | 23 | 31.0% | 55.4% |
| Desktop RTX 50 | 131 | 8.8% | 64.6% |
| Primary base timings | 347 | 11.5% | 44.9% |
| Short or unspecified, ordinary placement | 384 | 11.2% | 39.5% |

Error is `100 × |prediction − observed| / observed`. The uncalibrated median was 16%. The sensitivity bounds included 405 of 427 observations. The largest misses include long retrieval and forced CPU offload. Hiding those settings simplifies lookup but loses information, particularly on a split. Use Advanced for a more specific check.

#### Advanced comparison

For each short target, remove **all RAM settings** of its device/model/engine/build from calibration. Refit and predict the held-out rate. The physical model alone had a median absolute percentage error of **14.0%** across 307 comparisons. With calibration, the median was **9.1%** and the 90th percentile was **36.2%**.

| Test | Comparisons | Median error | 90th percentile |
|---|---:|---:|---:|
| Build combination | 307 | 9.1% | 36.2% |
| Resident | 263 | 7.5% | 28.6% |
| GPU with RAM | 32 | 26.3% | 71.4% |
| Disk streaming | 12 | 34.2% | 55.8% |
| Tuned runs with settings hidden | 7 | 60.5% | 69.7% |
| Expert cache trial | 7 | 20.2% | 51.7% |
| Entire device | 307 | 10.6% | 44.5% |
| Entire model | 307 | 14.0% | 44.1% |
| Entire engine | 307 | 13.5% | 37.8% |
| All contributing studies | 307 | 12.5% | 38.9% |
| Later collection | 82 | 9.1% | 26.1% |
| Field follow-up | 7 | 36.8% | 69.7% |
| CPU and archived builds | 8 | 23.2% | 72.6% |
| Desktop to laptop | 2 | 10.9% | 17.2% |
| GB10 free GiB stress test | 3 | 76.2% | 147.9% |
| InferSSD workstation | 3 | 31.6% | 128.1% |
| DwarfStar SSD update | 3 | 23.3% | 38.1% |

The [validation records](audit/validation.csv) preserve individual misses. These are retrospective comparisons that informed development. The different tests overlap. Reports can share authors, host hardware or benchmarking scripts. Treat the results as a guide, especially on a new computer.

- **Holdouts.** The entire device, model, engine and study tests each remove a larger group from calibration before predicting. The later collections compare against earlier data with overlapping combinations and contributors removed. The field follow-up had a worse median than its physical baseline of 26.3%. The CPU and archived builds group also missed its 22.3% baseline.
- **Expert cache.** The main holdouts hide test-specific tuning. The second cache trial tells the estimator only that the llama.cpp expert cache is enabled. The interface offers that alternative for suitable unmeasured splits. Automatic picks use the ordinary split projection.
- **Disk.** Five of the 12 targets were DwarfStar on Mistral 5 Flash across the DGX Spark, M5 Max and Strix Halo. Six were InferSSD on GLM-5.3 Flash and DeepSeek V4.1 Flash on the Spark and RTX 5090. One was [Flash-Next on an RTX 3060 with 32 GB of system RAM](https://insiderllm.com/guides/qwen3-8-flash-next-rtx-3090-3060-32gb/). Individual SSD profiles lack comparable end-to-end validation. The DwarfStar SSD update hides that engine when predicting three later tests.
- **Stress cases.** The GB10 experiment varied free memory on the same device. Satyajit’s InferSSD workstation used an 8 GiB process limit. The estimator projected 3.42 tok/s against 4.99 and 4.90 with and without prefetch. For the same machine in RAM it projected 13.68 against 5.42 on eight threads, an overestimate of about 152%. Only the four runs with real SSD reads appear as speeds on the Gen3 profile in the default view, with the cap disclosed.

#### Context and memory

The short-only tests may use a short result on the same build. They exclude all long measurements. The final pair of rows compares those predictions against the closer-preset method on the same targets. For 8K, the fit also excludes every known depth in the 8K band. There is only an assisted report at 48K, so it has no unassisted error statistic.

| Projection | Comparisons | Median error | 90th percentile |
|---|---:|---:|---:|
| 8K from short runs | 32 | 2.1% | 10.2% |
| 12K from short runs | 5 | 2.4% | 8.4% |
| 16K from short runs | 76 | 1.4% | 8.5% |
| 20K from short runs | 3 | 18.5% | 19.9% |
| 32K from short runs | 28 | 2.9% | 11.2% |
| 64K from short runs | 16 | 3.7% | 12.4% |
| 96K from short runs | 1 | 17.1% | 17.1% |
| 128K from short runs | 18 | 6.4% | 56.4% |
| 192K from short runs | 2 | 24.4% | 37.0% |
| 256K from short runs | 1 | 1.8% | 1.8% |
| Alternate KV at long context | 8 | 37.0% | 92.8% |
| Same targets from short runs | 40 | 3.1% | 11.0% |
| Closest shorter preset | 40 | 1.4% | 5.8% |

[The exact length check](audit/context.csv) uses each reported length above 8,192 tokens for the 357 eligible observations, including 86 outside the five main buttons. It withholds the whole target band and all longer prompts. Among 195 unassisted point comparisons, using the closer preset when available reduced median error from **3.0% to 2.3%**. The 90th percentile was **46.2%** with either method. The 162 assisted runs retain their actual speeds without a simulated drafting factor.

This row-level calculation includes repeats. Local LLM Advisor contributes 83 of the 195 point comparisons. The test uses the default cache and hides test-specific tuning. At 128K it projected 60.67 tok/s for Qwen3.8 27B IQ3_XXS on an RTX 5090. A Q4_0 cache gave 26.89. The measured results take precedence in the simulator.

[The memory check](audit/memory.csv) withholds actual cache and peak VRAM readings. It uses the reported cache type and a minimum 4K budget. A block of 32 values requires 18 bytes in Q4_0, 34 in Q8_0 and 64 in FP16. The 59 peak VRAM comparisons had a median error of **5.3%** and a 90th percentile of **6.5%**. All are from one RTX 5090 study. Other backends and shared memory machines may behave differently.

## What Balanced optimizes

All three goals rank available runtime and file combinations **for the selected model**. They skip manual and infeasible paths. They do not change the checkpoint to improve a score.

- Discount an estimate toward its lower bound using `rate × (low / rate)^0.38`. Use the lower end for a range and discount code-only and extraction results for a general conversation. Turn the result into `pace = rate / (rate + 18)`. The first few usable tokens per second matter more than moving from 200 to 210.
- Balanced in the default view gives repeated point results a small advantage in close calls. For `n` studies multiply the rate used for ranking by `exp(0.16 × (1 − 1 / √n))`. One source gets a factor of 1. Ten get about 1.12. The display and CSV retain the observed speeds. The scale follows the median absolute log difference of 0.160 across 2,453 study pairs for 83 measured options. These pairs can overlap.
- Start with a saturating precision preference. Cap the gain for native four-bit checkpoints at four bits. When the study provides a comparable four-bit reference, adjust 40% of the preference using KL divergence. Halving the divergence relative to the study’s median four-bit build can add up to one precision step. Larger divergences reduce the preference.
- In Advanced the speed term is `log(pace)`. In the default comparison mix in `log(rate / 18)` with a share of 18% for Balanced, 70% for Speed and zero for Quality. That preserves some distinction between already fast builds. For example, 400 tok/s halves the waiting time for long replies relative to 200 tok/s.
- The score is `w × speed term + (1 − w) × log(0.15 + 0.85 × fidelity)` with small allowances for repeated measurements, tested quality, memory headroom and placement. The speed weight is 0.52 for Balanced, 0.87 for Speed and 0.18 for Quality. In the default comparison, subtract 0.14, 0.10 or 0.025 respectively for an estimate. This gives a published measurement the advantage when the options are close. Break ties by download size, engine order and build ID. These constants are preferences.

There are 120 [quality readings](audit/quality.csv) across 117 builds and 12 checkpoints. Of those, 116 have KL divergence. In total 107 builds have comparable peers used in ranking. [Strata’s eight Qwen4 probes](https://github.com/Niko1221/Strata/blob/v0.2.49/terminal/strata_control/qwen4_family.py#L1875-L2052) identify the first shard by digest. 3 files also have measurements on other corpora. Both readings appear separately. Only the primary study of a build can affect the ranking. Basalt v0.12.0 contributes 24 results. Its [Qwen4](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/precision/qwen4-35b-a3b.md#quality-against-bf16) and [Muse](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/precision/museglimmer.md#stq-packs) quality suites compare the same assistant positions per checkpoint. Its [1214 STQ table](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/precision/deepseek41.md#1214-stq-packs) uses the native 1214 reference. For these three groups use the observed KL ordering on the existing precision preference curve. Start at the published NVFP4 or widest 1214 STQ tier, shift by `log2(reference KL / build KL)` and clamp to the supported range. The resulting value expresses a relative preference. KV formats and runtime kernels can differ. Single-pack comparisons are shown without a ranking boost.

Six DwarfStar builds have equal-size IQ2 and TQ2 comparisons within the same checkpoint. DeepSeek uses 40% adjustment from KL over 46,080 targets. Mistral 5 Nano and Flash use a lighter 20% adjustment from top-token disagreement over 844 and 759 targets respectively. Both the paired loss and precision shift are bounded within that comparison.

See [builds.csv](audit/builds.csv) for measurements, links and units. Atomic Chat used its Qwen4 neutral evaluation during recipe selection. The DeepSeek reference is native MXFP4. Maya compares against Maya-L. Comparisons stay within each study, checkpoint, corpus and reference. Checkpoint benchmark scores cannot guarantee the performance of a specific quantization.

[Default recommendation checks](audit/simple-recommendations.csv) use measured alternatives to assess how much the prediction changes a decision. Hide one primary base result and keep all other point results, including drafting. Balanced selected the same option in **250 of 306** tests and stayed within 5% of the best value of the preference function in **285**. When hiding every rate for a device and model, comparing only base point results, it picked the same option in **62 of 87** groups and came within 5% in **75**. Manual paths and intervals are excluded. The tests overlap and measure consistency with these preferences.

[Repeatability checks](audit/study-ranks.csv) compare two options for the same model and device. Withhold one study from each and remove both study IDs from both sets. Score the withheld results with one study per option. Compare training decisions with and without the extra credit when the remaining study counts differ. Across 647 cases, weighting each of 29 matchups equally, agreement rose from 76.7% to 81.7%. Both versions came within 5% of the best preference value in 97.4% of cases. These retrospective comparisons informed the preference and cannot establish a universal advantage.

[Advanced ranking validation](audit/recommendations.csv) removes every timing for the device and model together, predicts the measured options, and compares each pick to the same rule using their actual speeds. The 68 groups compare the same placement and workload class. Balanced chose the same option in **46 of 68** and came within **5% of the best value of this preference function in 64 of 68**. This measures the effect of speed errors on selection. It cannot establish generated answer quality or prove an untested option is best.

## Reproduce the review

Run from the repository root with recent Node.js. No npm packages are required.

```sh
node tools/audit.cjs --quick
node tools/audit.cjs
node artwork/export.cjs
```

The quick check validates catalogs, targeted regressions, data exports, report matching and grouped holdouts. The full check also walks every combination, verifies that blocked choices have no speed, checks placement as context grows under the same cache assumptions, and recomputes each recommendation against the eligible set. The slider adds 1,645,056 model, hardware, budget, goal, drafting and bit-width checks. After reviewing an input change, run `node tools/audit.cjs --write` to refresh the checked-in files. Update this document when the counts or error summaries change.

To export the detailed comparisons locally, allow about 800 MB of free space.

```sh
SIMULATOR_EXPORT=../comparisons node tools/audit.cjs
python3 tools/check-comparisons.py ../comparisons
```

The second command reconstructs the reported medians from the referenced observations, verifies the release subsets and recomputes the desktop projections. It independently reads the exported CSVs and catalogs. It checks every expected slot for missing or duplicated results, validates rate bounds and weight URLs, follows source keys and reconciles recommendations against the totals.

- **simple.csv** has one row per default combination. The [measured subset](audit/measured.csv) includes source URLs, one-based source row numbers and links to the same setup in the browser. The [default totals](audit/simple.json) count each device, model, engine and quant once.
- **combinations.csv** contains 647,125 rows for the five main context buttons. **extra-context.csv** contains 905,975 rows for the seven additional choices. Both include matching loaders with memory or context failures. Filter by model, device, RAM, context and a goal column equal to `yes`. Rates are numeric unless a source gives only an interval. Files that require a drafter can say `assisted only`. Primary and companion downloads, assisted rates, placements, cache settings and source links have separate columns.
- **unsupported.csv** records 272,135 device, engine and file exclusions once each. These apply to every RAM and context setting of that device, accounting for the other 11,365,428 checks.
- **unavailable.csv** summarizes 13,765 engine and checkpoint pairs without a usable loader on the selected hardware and RAM. These are summaries of existing exclusions.
- Join comparisons, builds and reports using **Build ID** and the applicable device, engine and settings. In `context.csv`, **Reports CSV row** uses one-based records counting the header. **Open setup** selects the matching preset, device, engine and build and opens Speed reports. For a fully resident GPU run with no listed RAM option, the link uses the closest host capacity or the default if unreported. The source row preserves the reported host capacity. The projection columns identify the preset and timing used to scale a longer estimate. A missing report is different from a zero rate.

The optional network checks need Python 3, Node.js, curl and an authenticated GitHub CLI for the version check. Omit the cache for a fresh file audit. Stable file revisions can be reused while refreshing mutable Ollama manifests. The Epoch check compares all named points and prints any unmatched checkpoints for manual review.

```sh
python3 tools/check-versions.py
python3 tools/import-basalt.py
python3 tools/import-inferssd.py
python3 tools/check-release-reports.py
python3 tools/check-field-reports.py
python3 tools/check-files.py
python3 tools/check-epoch.py
```

The [field report check](tools/check-field-reports.py) reads issue bodies, individual comments, engine documentation and pinned studies using GitHub CLI. For linked benchmark rows it restricts the search to the cited lines. It checks the presence of 1,383 numeric values across 544 observations from 86 source documents, including reported intervals and prefill rates. A matching number alone cannot establish which device or workload it describes. Review the source and run conditions as well. The [release table check](tools/check-release-reports.py) cross-checks 434 speed, prefill and quality values against 10 releases and eight Strata probes. The [InferSSD importer](tools/import-inferssd.py) parses the versioned tables and elapsed-time log. The [Basalt importer](tools/import-basalt.py) separately recreates the community rows from the pinned upstream snapshot.

When a check flags a newer version, review loader and platform changes before editing [support.js](support.js). A new version string alone cannot establish support. When adding a build, record the exact snapshot, byte count, shards, companion requirements and applicable engine keys in [catalog.js](catalog.js). Add attribution and identifying conditions when adding a row to [evidence.js](evidence.js). Give ambiguous observations a `reason` so they remain visible without becoming calibration targets.

For the oMLX sample save English HTML pages from the benchmark directory in one folder. Use the 4K context and hide SpecPrefill. Include the individual report pages when available. Run `python3 tools/import-omlx.py --source saved-html` to compare with the snapshot, adding `--write` only when deliberately updating it. Live rankings and the records on the first page change over time. Every accepted observation links to the corresponding performance page by ID.

## Credits

The [Basalt community data](https://github.com/jesdga95/basalt/blob/5beaed87aca6330bf55f2500f52bad2a49e53fe9/docs/community.md) is credited per submitter in [reports.csv](audit/reports.csv). See the [MIT license and changes](THIRD_PARTY.md). To verify the extraction, run `python3 tools/import-basalt.py`. An offline copy of the pinned checkout can be supplied with `--source DIRECTORY`.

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
