# Simulator release notes · 2 January 2027

[Open the simulator](https://fenix-okami.github.io/local-llm-simulator/) · [Browse reported speeds](https://fenix-okami.github.io/local-llm-simulator/#reports) · [Full audit](AUDIT.md) · [Reproduce the checks](AUDIT.md#reproduce-the-review)

## What changed

Pick a model on the **score versus parameter count** chart or in the grid. The default comparison uses **hardware, engine and quantization**. Changing RAM, RAM speed or prompt length does not create another measured setup. **Advanced** lets you explore memory and context limits separately.

The interface includes **AI mini PCs** and [136 SVG illustrations](artwork/SOURCES.md), with one mark per model provider. The project uses the [Apache 2.0 license](LICENSE). [Third-party notices](THIRD_PARTY.md) cover external material.

This update adds the RTX 3090 Ti and [NInfer-all](https://fenix-okami.github.io/local-llm-simulator/#reports&engine=ninfer). Since [the previous release](https://github.com/Fenix-Okami/local-llm-simulator/commit/5685b5464e0b637ff88097b5e863bfa9f3e46abc), reported setups rose from **1,433 to 1,521**, including 87 for NInfer-all. Its [file ledger](audit/ninfer-files.csv) identifies 41 model files and six lookup tables. Its [timing log](audit/ninfer.csv) retains excluded observations and the reason for each exclusion.

## What the numbers mean

Of 115,387 runnable setups, 964 have a single published point, 524 have a median and 33 have a range only. The other 113,866 show estimates. The [8,893 observations](audit/reports.csv) include repeat runs, multiple prompts, alternate settings and excluded rows. Each rate belongs to a specific checkpoint and build. A result from a different GPU or another four-bit file can inform a prediction.

Across 65 devices and 17 models, 331 of 1,105 pairs have reports. Six have only manual options with reports. Balanced chooses a reported speed for **308 of 325** pairs with an eligible measured option. Select [Reported only](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=qwen4&engine=basalt&build=bgnv&reported=1&tab=src) to exclude predictions. [See every pick](audit/picks.csv).

## Where Basalt wins

Balanced selects Basalt for **Qwen4 on all nine desktop RTX 50 profiles**. Across all 17 models it selects Basalt 53 times out of 153, with reports behind 44 picks. The [ranking](AUDIT.md#what-balanced-optimizes) weighs speed, precision, repeatability and memory pressure without a brand preference.

Each link opens the matching Qwen4 sources. Speeds are median generation tokens per second, rounded to one decimal. Prompt, drafting and offload settings vary between studies.

| Desktop GPU | Basalt quant | tok/s | Primary runs | Study groups |
|---|---|---:|---:|---:|
| [5050](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5050&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 152.4 | 2 | 2 |
| [5060](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060-8gb&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 89.6 | 3 | 3 |
| [5060 Ti 8 GB](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060ti-8gb&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 59.4 | 2 | 1 |
| [5060 Ti 16 GB](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 192.6 | 34 | 33 |
| [5070](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070-12gb&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 220.3 | 14 | 12 |
| [5070 Ti](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070&model=qwen4&engine=basalt&build=st400&tab=src) | STQ 4.00 | 372.1 | 2 | 2 |
| [5080](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 350.6 | 32 | 32 |
| [5090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 513.9 | 29 | 29 |
| [5090 D](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090d&model=qwen4&engine=basalt&build=bgnv&tab=src) | NVFP4 | 552.8 | 2 | 2 |

The 5070 Ti result comes from two STQ runs. The 5080 median summarizes 32 NVFP4 runs. A controlled comparison would need the same build, drafting settings and workload on both cards.

## Verification and next steps

- [Estimator test](audit/simple-validation.csv). Withhold each combination in turn. Median absolute percentage error was **11.6%** across 843 base timings. The 90th percentile was **49.0%**. Median error rose from 9.7% for resident models to 30.1% with RAM offload and 37.2% with disk streaming.
- [Earlier forecasts](audit/forecast.csv). Of 150 subsequently measured setups, 64 matched the older prediction's placement, drafting status and context criteria. Median error was **10.7%** and the 90th percentile was **41.4%**.
- [Compatibility](AUDIT.md#what-was-checked). Advanced checks 1,022 builds × 19 engines × 330 hardware and memory settings × 15 context budgets. Of 96,119,100 cases, 9,825,375 have a matching loader before memory and context limits. The other 86,293,725 are excluded.
- [Independent CSV check](tools/check-comparisons.py). The verifier reconstructed all 1,521 reported results from the source rows and reconciled 483,138 Advanced recommendations against the exported tables.
- [Sources](audit/measured.csv). We verified metadata for 1,154 registry entries and reopened all 1,521 default and 777 Advanced report links. The published speeds come from the linked tests. We did not run the model weights on each machine.

### Ranking experiment kept out of the release

Run `node tools/check-balanced.cjs` in a clone with history, or add `--local` for the two snapshot tests. The [diagnostic](tools/check-balanced.cjs) compares the current 0.14 log-score penalty for predictions with 0.06 for resident models, 0.20 for RAM offload and 0.25 for streaming. It leaves displayed speeds unchanged. The target is the Balanced winner when the measured options are revealed.

| Development test | Current exact picks | Experimental exact picks |
|---|---:|---:|
| Hide one base timing among measured alternatives | 444 / 506 | 450 / 506 |
| Keep one base timing visible and withhold the device and model from training | 169 / 468 | 182 / 468 |

In the second test, 29 decisions improved on the revealed score and eight worsened. Replaying seven earlier snapshots found one distinct change, [Inkling on the M3 Ultra](https://fenix-okami.github.io/local-llm-simulator/#device=m3u&model=ink&engine=omlx&build=m4&tab=src). It recurred in three snapshots. These tests share data with development.

### Where to resume

1. Review the [26 oMLX detail pages](audit/omlx-review.csv) collected after the data cutoff. They correspond to existing speed rows among 110 oMLX observations at 4K whose workloads are marked `unspecified`. Check the prompt, expert offload and engine version before reclassifying them. Use the [oMLX importer](tools/import-omlx.py) with the full source set to avoid counting the same run twice.
2. Collect independent results for the same device and model across multiple engines or quants, especially where offload is required. Keep the original forecasts, compare against the new measurements and check for regressions before changing the ranking.
3. Follow the [update procedure](AUDIT.md#reproduce-the-review) and [publishing steps](README.md#publish-an-update).
