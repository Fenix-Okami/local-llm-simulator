# Model, runtime and speed audit

Reviewed **1 January 2027** for single-machine, single-user text generation. The simulator runs in the browser. It does not download or execute models.

## What was checked

The audit covers 17 checkpoints, 16 engines, 24 device profiles, 82 device and memory settings, 786 builds and five context budgets. There are **5,156,160** combinations in the exhaustive test, including negative cases. Each build belongs to one checkpoint. The audit also tests all three ranking goals with measured drafting on and off.

These are compatibility and prediction checks. Only the reports describe runs on physical hardware. Every speed is either a reported number, a summary of matching reports, a reported interval or an estimate. A missing loader or insufficient memory produces **no speed**.

| Evidence | What to look for |
|---|---|
| [Engine and model matrix](audit/support.csv) | 272 pairs. 180 have a listed file before platform and memory checks. The restart point for each review is the linked release and loader. |
| [Weights](audit/builds.csv) and [companions](audit/companions.csv) | Exact build ID, linked revision, sizes, files, separate tables, draft models, vision weights and available quality tests |
| [Reports](audit/reports.csv) | 1,713 observations, including 432 kept for context only. Each row has its source and a study identifier. The file link identifies the reviewed counterpart. A reporter rarely gives a file hash. |
| [Original records](audit/legacy.csv) | Disposition of all 270 entries from the earlier simulator |
| [Rate validation](audit/validation.csv) | Predictions, physical baseline, observations, errors and source keys. Join the keys to the reports. |
| [Recommendation checks](audit/recommendations.csv) | Decisions with device/model timings hidden, compared with the same decision rule using actual rates |
| [Coverage](audit/coverage.json) | Counts by context, placement and speed type. Counts include the different host RAM choices for resident GPUs. |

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
| Strata | [v0.2.49](https://github.com/Niko1221/Strata/blob/v0.2.49/docs/MODELS.md) | Native packs, listed GGUF variants and companion tables. The Qwen3.6 path requires MTP weights on NVIDIA or AMD. |
| Basalt | [v0.12.0](https://github.com/jesdga95/basalt/blob/v0.12.0/docs/models/index.md) | Blackwell SM 120 or 121. Check the specific `.basalt` pack. GLM conversion and deprecated Qwen3.6 paths are manual. |
| Basalt-Ada | [v0.12.0-ada.3](https://github.com/KurrynDev13/Basalt-Ada/tree/v0.12.0-ada.3) | Ada SM 89 fork. Its timings are kept separate. |
| Project Maya | [v2.0.3](https://github.com/mw00/MayaEngine/blob/v2.0.3/maya_app/install/_hf_catalog.py) | Core 2 tiers, FITQ and exact installer pins. The Linux package is x86-64. An incomplete DeepSeek Maya-S pin is flagged for manual use. Earlier Maya results stay separate. |
| Magnitude | [CLI 0.3.60](https://github.com/magnitudedev/magnitude/blob/@magnitudedev/cli@0.3.60/inference/catalog/models.json) | Check the GGUF family and the engine's own catalog, including alternate recipes. |
| DwarfStar | [18495dcc](https://github.com/antirez/ds4/tree/18495dccf94a1f15c5e3442437dcfc01f1649859) | Custom layouts, single-CUDA restrictions and separate legacy files. A downloadable archive alone does not establish an inference path. |
| Colibri | [v2.5.0](https://github.com/JustVugg/colibri/tree/v2.5.0) | Model-specific readers, expert streaming and special handling of Kimi's original checkpoint. |
| InferSSD | [261229.900](https://github.com/wici-ai/inferssd/blob/261229.900/docs/models/compatibility.md) | Native GGUF loaders. Dense profiles require memory for the weights. ARM64 CUDA excluded pending confirmation. |

The public file audit checks metadata, shard continuity, companion sizes and tag payloads without fetching full model weights. Some public files can still require license acceptance. The browser uses a static snapshot of [318 repository revisions and the registry manifests](catalog.js). Ollama tags can move. Recheck before pulling. Ordinary setup commands assume the reviewed installer and backend are available. Driver, build flags and OS differences can still prevent a launch.

## Reading the timings

The [observations](evidence.js) come from 280 distinct links grouped into 101 studies. A study can include many permutations from the same project or test bench. The [CSV](audit/reports.csv) preserves the reported version where known, the hardware, recipe, source URL, workload, conditions, trial ID when available, context and separate prompt throughput. Tests of older releases are historical evidence. A reviewed loader does not retroactively change the engine someone tested.

- **869 base or unspecified, 412 assisted, 432 context only.** These are counts before checking the selected device, memory and context. Unspecified drafting is possible. A peak, a structured output rate, a different checkpoint, a changed file size, unclear engine or quantization, incompatible offload, or an unreconciled hardware variant stays out of calibration where identified.
- **Generation** is single-stream output in tokens per second. Prefill measures input processing. Concurrent throughput is a different workload. The simulator never substitutes prefill for decode or sums concurrent streams.
- **Matches** require the device, checkpoint, runtime and specific build key. A GPU-resident measurement can apply at multiple host RAM settings. Split and disk placements require a reported host capacity matching the selected capacity. An explicit offload report cannot time a fully resident setup. For example, forcing fewer layers onto an RTX 5090 on purpose can make a nominally identical build much slower.
- **Short** budgets 4,096 tokens and groups timings at up to 8,192 tokens or an unspecified depth. The four longer settings require a reported depth within 13% of the target. Reported prompt length, cache fill and configured maximum length are often different quantities. The source notes matter.
- **Repetitions** get a median within each study, then a median across studies. A range-only statement retains both endpoints. Midpoints are used internally if no point measurements exist. Range-only rows never train the estimator. The span beside a summary includes all accepted observations in that group.
- **Workloads and tuning** are kept separate. General generation takes precedence over code. A faster measured tuned expert cache can be selected with its settings shown. Drafting has a separate display and an explicit opt-in for recommendations. When a base measurement is available, assisted decoding must improve on it in the same workload class. Pulsar always needs a drafter. No speed multiplier is assumed for an unmeasured drafter.
- **Example.** The [Kolta runs](https://huggingface.co/datasets/kolta/llm-speed-on-rented-gpus/tree/a6bea4d71ad3baecf7e8217d763ff6ea802d3f81) for gpt-oss 20B MXFP4 on one RTX 4090 with llama.cpp include both slower assisted prose and faster assisted code. A single maximum across those rows would give a misleading chat speed.

## Memory and decode estimator

[simulator.js](simulator.js) implements these steps. The coefficients are modeling assumptions. The linked files, reports and model configs supply the inputs.

1. **Place the weights.** Disk size uses decimal GB. Working memory uses GiB and includes the weight files, applicable draft, attention cache, engine reserve and a size-dependent allocation margin. On-demand table bytes are deducted only for reviewed engines and backends. Some table splits are approximate. A table on disk still contributes to download size. The OS allowance for ordinary host RAM is 13%, bounded between 4 and 16 GiB. Shared-memory machines use device-specific budgets. A discrete GPU has an independent host budget only when its loader supports splitting.
2. **Estimate cache.** Use layer and head counts in the linked checkpoint configs. A standard FP16 layer stores two vectors of two bytes per KV element per retained token. Local layers use their attention window. Indexed, recurrent, compressed and latent attention use model-specific approximations. Actual cache precision, layer sharing, batch size, graph capture and allocator behavior can change a borderline fit.
3. **Reject impossible placements.** The order is resident, host split, then disk where supported. Check minimum device layers and non-streamable memory before admitting offload. On an SSD profile, a model that fits in RAM runs from RAM after load. Buying a faster SSD will not generally improve that steady-state rate.
4. **Estimate seconds per token.** Divide active weight and cache traffic by effective bandwidth. Dense weights use most of the file. Mixture-of-experts models use the active fraction of the computational weights with an allowance for higher precision shared work. Large embedding lookups access only a few rows. Include low-bit unpacking, kernel launch, host transfer, storage and synchronization costs. Offloaded expert traffic depends on an assumed hot set. Unspecified PC host memory and disk use the DDR5 and Gen4 profiles. This is a steady-state model, excluding cold starts and prefill.
5. **Calibrate.** On short, unassisted point measurements, take the log of observed speed divided by that physical estimate. Pool medians by placement, architecture, backend, model, device and runtime. Shrink sparse groups toward their parents and avoid repeating identical groups. Leave sparse host splits at the physical prior. Small engine adjustments require a matched comparison on the same device and file with a shared study. For longer contexts, prefer a short result for that build and placement scaled by the change in modeled traffic. Cap estimates by the device's effective weight and attention traffic ceiling. Never cap source measurements.
6. **Show uncertainty.** Resident sensitivity factors range from 1.4 to 2, host splits use 3.5 and disk uses 5. Increase them for longer contexts and manual paths. These are deliberately broad scenario ranges. They do not have a statistical coverage guarantee. Disk misses, speculative acceptance and CPU/PCIe effects can dominate the result.

### Validation

For each short target, remove **all RAM settings** of its device/model/engine/build from calibration. Refit the corrections and predict the held-out rate. Errors are `100 × |prediction − observed| / observed`. Results are per comparison, so a repeated upload cannot create extra calibration targets. The physical prior alone had a median error of **12.2%** across the 264 comparisons.

| Held out | Comparisons | Median absolute % error | 90th percentile |
|---|---:|---:|---:|
| Whole build combination | 264 | 7.8% | 32.8% |
| Resident subset | 234 | 7.4% | 30.0% |
| GPU and host split subset | 27 | 19.6% | 93.9% |
| Disk subset | 3 | 41.5% | 65.7% |
| Entire device | 264 | 9.8% | 36.2% |
| Entire model | 264 | 12.2% | 36.4% |
| Entire engine | 264 | 12.4% | 39.7% |
| All contributing studies | 264 | 10.2% | 34.4% |
| Additional collection, new combinations | 82 | 8.1% | 28.4% |
| Field follow-up, new combinations | 7 | 23.1% | 47.0% |

Most comparisons are resident. **The three disk comparisons come from one DwarfStar setup on DGX Spark.** There is no comparable end-to-end validation for each standalone SSD profile. The seven new field combinations did worse than the 13.8% median physical baseline. These checks informed development and are retrospective. Reports can share authors, host hardware or benchmarking scripts. They cannot prove accuracy for a new computer.

[Validation rows](audit/validation.csv) also cover a separate constrained-memory GB10 test and projections from short timings to 16K, 32K, 64K and 128K. The latter allow a short measurement of the same build. Those median errors range from 1.4% to 6.4% on 15 to 74 comparisons per depth. They measure context scaling, a different task from predicting a wholly unmeasured build.

## What Balanced optimizes

All three goals rank available runtime and file combinations **for the selected model**. They skip manual and infeasible paths. They do not change the checkpoint to improve a score.

- Discount an estimate toward its lower bound using `rate × (low / rate)^0.38`. Use the lower end for a range and discount code-only results for a general conversation. Turn the result into `pace = rate / (rate + 18)`. The first few usable tokens per second matter more than moving from 200 to 210.
- Use a saturating precision preference. A repack of a native 4-bit model cannot regain precision by expanding to 16 bits. Where available, blend in 40% of a within-study adjustment based on KL divergence from the same reference. Each halving of divergence relative to the study's median four-bit build can add up to one precision step before blending. The reverse applies for worse results.
- Rank by `w × log(pace) + (1 − w) × log(0.15 + 0.85 × fidelity)` with small allowances for repeated measurements, tested quantization, low memory headroom and placement. Speed weight is 0.52 for Balanced, 0.87 for Speed and 0.18 for Quality. Break ties by download size, engine order and build ID. These weights are preferences, not measured accuracy percentages.

There are 77 build-specific divergence measurements across seven checkpoints. 74 have comparable peers with a four-bit anchor. See the links in [builds.csv](audit/builds.csv). Atomic Chat's Qwen4 neutral evaluation was used during recipe selection. Treat it as a calibration comparison. The DeepSeek reference is native MXFP4. Maya compares against Maya-L. Results from different studies, corpora or references are never put on a common KL scale. The model chart and model benchmarks describe the checkpoints. They cannot guarantee a score for an individual quantization.

[Ranking validation](audit/recommendations.csv) removes every timing for the device and model together, predicts the available measured options, and compares each pick to a reranking using actual speeds. The 60 groups compare the same placement and workload class. Balanced chose the identical option in **41 of 60**, and came within 5% of the best value of this preference function in **59 of 60**. This checks the impact of speed errors on selection. It does not test generated answer quality or prove an untested option is best.


## Reproduce the review

Run from the repository root with recent Node.js. No npm packages are required.

```sh
node tools/audit.cjs --quick
node tools/audit.cjs
node artwork/export.cjs
```

The quick check validates the catalogs, targeted regressions, data exports and grouped holdouts. The full check also walks every combination, checks that blocked choices have no speed, checks that increasing context does not make placement easier, verifies matching rules and recomputes each recommendation against the eligible set. After reviewing an input change, run `node tools/audit.cjs --write` to refresh the checked-in files. Update this document if the counts or error summaries change.

To export all the detailed comparisons locally, allow about 300 MB of free space.

```sh
SIMULATOR_EXPORT=../comparisons node tools/audit.cjs
```

- **combinations.csv** has 623,295 build × engine × hardware × RAM × context rows with a matching loader, including memory failures. Filter by model, device, RAM, context and a goal column equal to `yes`. Rates are numeric unless the report only gives an interval. Files that always require a drafter can say `assisted only`. Primary and companion downloads, base and assisted rates, placements, tuning and links are separate columns.
- **unsupported.csv** records 267,149 device, engine and file exclusions once each. These apply to all RAM and context settings, accounting for the other 4,532,865 checks. **unavailable.csv** summarizes the engine and model pairs with no applicable file per hardware setting. Do not add those summaries to the total again.
- Use **Build ID** to join the comparisons, builds and reports. A missing report is different from a zero rate.

Two optional checks use the network. They need Python 3, Node.js, curl and an authenticated GitHub CLI for the version check. Omit the cache for a fresh file audit. Stable file revisions can be reused while refreshing mutable Ollama manifests.

```sh
python3 tools/check-versions.py
python3 tools/check-files.py
```

When a check flags a newer version, review loader and platform changes before editing [support.js](support.js). A new version string alone cannot establish support. When adding a build, record the exact snapshot, byte count, shards, companion requirements and applicable engine keys in [catalog.js](catalog.js). Add attribution and identifying conditions when adding a row to [evidence.js](evidence.js). Give ambiguous observations a `reason` so they remain visible without becoming calibration targets.

## Credits

All [reported observations](audit/reports.csv) link to their source. Thanks to the authors and contributors of the runtime projects, public benchmark collections, model cards, GitHub discussions, Hugging Face discussions and independent test reports. The exported data selects and normalizes fields, groups repeated studies, reconciles build names and units, adds checks and annotations, and rounds or aggregates some values. Predictions and recommendations are derived here. No source endorses the predictions.

Please retain the individual attributions, links and modifications when redistributing data. Where authors use [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/), those terms apply to their contributions. Other sources retain their own terms. The project's Apache license covers its own code and original artwork.

- [LLM Speed](https://llm-speed.com/data/llm-speed-runs-2026-11-06.csv), signed run export of 6 November 2026.
- Data: Local LLM Advisor ([localllmadvisor.com](https://localllmadvisor.com)), [benchmark data and Strata runs](https://huggingface.co/datasets/LocalLLMAdvisor/local-llm-advisor-benchmarks).
- [Khadim Hussain](https://huggingface.co/datasets/khadim-hussain/llama-bench-consumer-gpus), [GPUwerk](https://huggingface.co/datasets/gpuwerkcom/dgx-spark-vllm-benchmarks), [TPSBench](https://huggingface.co/datasets/TPSBench/tpsbench-gpu-benchmark-results), [Does It Run Local](https://huggingface.co/datasets/DoesItRunLocal/measured-local-llm-benchmarks) and [Kolta](https://huggingface.co/datasets/kolta/llm-speed-on-rented-gpus), including the [run script](https://huggingface.co/datasets/kolta/llm-speed-on-rented-gpus/blob/a6bea4d71ad3baecf7e8217d763ff6ea802d3f81/run.sh).
- Grant Williams, with heavy help from AI models made by several companies, [Graphometer](https://graphometer.ai). [Expert cache measurements and license](https://huggingface.co/datasets/grantwilliams-ai/llama-cpp-expert-cache-16-large-models/blob/main/LICENSE).
- Pratik GX, [1,000 Rewrites Later](https://huggingface.co/datasets/pratikgx/1000-rewrites-later), [Inkling and Qwen](https://huggingface.co/datasets/pratikgx/inkling-2-mini-m5-pro-mac-mini-bench) and [Muse Glimmer](https://huggingface.co/datasets/pratikgx/muse-glimmer-15-30b-m5-pro-mac-mini-bench).
- [Retake Data](https://retakedata.com/data/cpu-llm-study-2026/benchmarks.csv), [huppiflupp](https://github.com/huppiflupp/strix-halo-llm-speeds/blob/main/models.csv), RigBase, oMLX contributors and the individual authors linked on each row.
- Atomic Chat, Project Maya and Avifenesh for per-build quality measurements, with exact study links in [builds.csv](audit/builds.csv).
