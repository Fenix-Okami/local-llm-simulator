# local-llm-simulator

Compare hardware, engines and quantizations for a selected model. See reported generation speeds, the packs behind them and estimates where there is no matching run.

[Open the simulator on GitHub Pages](https://fenix-okami.github.io/local-llm-simulator/) · [Release notes and verification](HANDOFF.md) · [RTX 50 results](HANDOFF.md#where-basalt-wins)

## Run locally

The simulator is a static page with no build step. From the extracted folder, start a local server and open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). This also works in browsers that block local file URLs.

```
python3 -m http.server 8000 --bind 127.0.0.1
```

## Publish an update

GitHub Pages serves the root of the `gh-pages` branch. The `.nojekyll` file tells Pages to publish the static files directly. To publish the latest version of `main` from GitHub, run these commands after your changes land on `main`.

```sh
git fetch origin main
git push origin refs/remotes/origin/main:refs/heads/gh-pages
```

## Compare builds

Use [**Reported only**](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=qwen4&engine=basalt&build=bgnv&reported=1&tab=src) beside the optimization goal to limit the chart, grid and build choices to published speeds. A model without a matching result shows **No reports**. Clear the box to restore predictions. **Advanced** returns to comparing all compatible options.

[Browse reported speeds](https://fenix-okami.github.io/local-llm-simulator/#reports) to explore published measurements without estimates. The button shows the number of combinations for the selected device. Filter by hardware, model, engine or quant, then select a quant to inspect the original reports. The link preserves the filters and **Download CSV** exports matching rows. Try [the Basalt comparison for Qwen4 NVFP4](https://fenix-okami.github.io/local-llm-simulator/#reports&model=qwen4&engine=basalt&build=bgnv).

1. Choose a device. Under **NVIDIA GPUs**, use the Device menu for RTX 30, RTX 40, RTX 50, laptop or workstation cards. **Balanced** is the default preference. **Speed** and **Quality** change how the builds rank.
2. Choose a checkpoint. Use the score versus parameter count chart or switch to the grid grouped by developer and size.
3. Inspect the suggested engine and quantization. Pin an engine or choose a different quant. **Speed reports** compares published results for this model across engines. Select a quant in that table to see its original runs.
4. Use the detail tabs to see weight and companion links, per-build quality tests, engine releases, memory estimates, setup guidance and the original speed reports. Expand **All GGUF shards** in Setup for a multipart build or download the [complete parts list](audit/shards.csv). Download the current comparison or the full report list in **Speed reports**.
5. **Copy setup link** preserves the selection and current tab. The default lookup uses the device, engine and quantization within the selected model. **Advanced** enables specific RAM, context and draft settings. Existing links with RAM and context reopen in Advanced.

Try [Basalt on the RTX 5080 with Qwen4 NVFP4](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=qwen4&engine=basalt&build=bgnv&tab=src). For more specific memory budgets, try the [RTX 5090 cache comparison at 256K](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&ram=64&model=qwen27&engine=llama&build=uq4km&context=262144&tab=src), [a projection from 32K to 128K on the RTX 3090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx3090&ram=64&model=flash&engine=llama&build=gsstd3xxs&context=131072&tab=src) or [a reported prefill failure](https://fenix-okami.github.io/local-llm-simulator/#device=rtx4090&ram=128&model=ds41&engine=maya&build=mayaxsiq1s&context=262144&tab=src). Scroll to **Speed reports** for individual runs and conditions.

Compare [eight Qwen3.8 27B builds on one RTX 5090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=qwen27&engine=llama&build=aug3xxs&tab=quant), including task scores, or [inspect the vLLM test with and without MTP](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=qwen27&engine=vllm&build=unsnv&tab=src).

The simulated output uses a fixed text sample. All calculations run in the browser. The page does not load weights or send your configuration to a model server.

## Reading the chart

The default view plots the [Epoch Capabilities Index](https://epoch.ai/benchmarks/eci) against the model’s rounded parameter count on a logarithmic axis. Hover or focus an icon to see the score interval, file and decode speed. Select a model by clicking, tapping or pressing Enter. Where points overlap, a line connects the icon to its coordinates.

The [chart data](audit/epoch.csv) contains 15 published scores. Gemma 4 12B and Qwen3.8 Flash-Next appear below the axis because Epoch did not publish matching scores. Qwen4 and Flash-Next use parameter counts excluding their 20B and 51B lookup tables. The download and memory calculations account for the tables separately. Scores describe checkpoints. Individual weight files can perform differently.

Colored bands approximate capacity at the indicated bit width. Rings use actual build sizes and engine-specific memory rules. Auto ranks all builds with a four-bit background guide. Move the 1–16 bit slider to compare the closest available precision. The file label gives the actual recipe. Select Auto to clear the constraint. Chart and Grid share the same selections.

## Evidence and limits

The [2 January 2027 audit](AUDIT.md) covers 17 checkpoints, 19 engines, 65 hardware profiles, 1,022 builds and 8,893 source observations. The default view checks **124,239 compatible combinations** before the memory check. Of 115,387 with a speed, **1,521 have published measurements or ranges**. These cover 331 device and model pairs. Balanced picks a measured option for 308 of the 1,083 pairs with an automatic choice. The simulator labels predicted speeds as estimates. Speed reports also link to the same engine and quant on other hardware when available.

For [Gemma 4 12B on a 12 GB RTX 5070](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070-12gb&model=gem12&engine=llama&build=q4m&tab=src), the speed estimate links to the actual runs on other cards. In [151 tests with the target combination hidden](AUDIT.md#transferring-speeds-between-gpus), using other GPUs running the same file reduced median error from 6.7% to 5.0%.

See [Qwen4 on an RTX 3080](https://fenix-okami.github.io/local-llm-simulator/#device=rtx3080&model=qwen4&engine=colibri&build=gsstd3xxs&tab=src) and [the same quant on an RTX 3090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx3090&model=qwen4&engine=colibri&build=gsstd3xxs&tab=src). In one contributor’s tests, Colibri ran fastest with Vulkan at 62 tok/s on the 3080 and CUDA with MTP at 110.8 on the 3090. The report tables show both backends and two prompt lengths.

**Why are so many speeds estimated?** Each file, model and engine can produce a different speed on the same card. A measurement of one 4-bit pack can help predict another, but only the tested pack gets the reported rate. Multiple prompts, draft settings and repeat trials can all describe one setup. Choose **Browse reported speeds** for the measurements alone.

- [Reported results only](audit/measured.csv) lists speeds, original source links and one-click setups.
- [Recommendations](audit/picks.csv) compares the three goals for each device and model.
- [Coverage](audit/simple.json), [compatibility matrix](audit/support.csv) and [weight files](audit/builds.csv) document the checks and remaining gaps.

The [release tables](AUDIT.md#engine-benchmark-tables) include [DeepSeek V4.1 Flash with InferSSD](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=ds41&engine=infer&build=gsiq1m&tab=src) and [Qwen4 with Strata](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=qwen4&engine=strata&build=q4xl&tab=src). The source table keeps short, long, greedy, sampled and older runs distinct.

[Kimi K3.1 Pro on one RTX 4090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx4090&model=kimi&engine=colibri&build=kmx40&tab=src) shows 1.84 tok/s for a [Windows Colibri fork](AUDIT.md#kimi-k31-pro-on-one-rtx-4090). Its four-SSD layout requires about 5.72 TB. This is a manual option.

[NInfer-all results](https://fenix-okami.github.io/local-llm-simulator/#reports&engine=ninfer) include 87 measured setups. Compare [Qwen4 STQ on a 12 GB 5070](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070-12gb&model=qwen4&engine=ninfer&build=nist3qt4&tab=src), [Glimmer on a 3060](https://fenix-okami.github.io/local-llm-simulator/#device=rtx3060&model=muse30&engine=ninfer&build=nigs2s&tab=src) or [Qwen3.8 against llama.cpp on a 5070 Ti](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070&model=qwen27&engine=ninfer&build=nigs3&tab=src). The [audit](AUDIT.md#ninfer-all-on-nvidia-cards) explains table selection, repeat runs and memory.

[Compare three tasks on an RTX 4090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx4090&model=qwen4&engine=strata&build=sc3&tab=src), [inspect Qwen4 accuracy on a 6000 Ada](https://fenix-okami.github.io/local-llm-simulator/#device=ada6000&model=qwen4&engine=strata&build=sc3&tab=src) or [compare Glimmer on an RTX 5080](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=muse30&engine=basalt&build=st300&tab=src). The [physical GPU audit](AUDIT.md#physical-gpu-comparisons) explains why each task has its own generation speed.

[Compare Qwen4 on a 12 GB RTX 5070](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070-12gb&model=qwen4&engine=llama&build=gs3iq4&tab=src) with the same Python prompt across three engines, or [see how drafting changes with context on Spark](https://fenix-okami.github.io/local-llm-simulator/#device=spark&model=qwen27&engine=vllm&build=unsnv&tab=src).

[Compare three Qwen4 quants on one RTX 5070 Ti](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070&model=qwen4&engine=basalt&build=st400&tab=src). With the same power label, software revision and benchmark settings, one contributor saw **418.6 tok/s** with NVFP4, **386** with STQ 3.00 and **371** with STQ 4.00. [See all 27 comparisons](audit/basalt-pairs.csv).

[See the RTX 5070 Ti Laptop tests](https://fenix-okami.github.io/local-llm-simulator/#device=laptop5070ti&model=qwen4&engine=basalt&build=bgnv&tab=src) for a comparison of MTP, DFlash2 and unassisted generation. On the [RTX 5050](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5050&model=flash&engine=strata&build=gsiq2xs&tab=src), the report shows engine and end-to-end rates for Flash-Next.

[Browse all Basalt runs](https://fenix-okami.github.io/local-llm-simulator/#reports&source=basalt) or [only multi-GPU systems](https://fenix-okami.github.io/local-llm-simulator/#reports&source=basalt&multi=1). Change **Metric** to compare chat, prose, structured output, combined decode or prefill. Each contributor links to the original submission. The CSV includes every metric for the filtered rows.

The [Basalt sample](AUDIT.md#basalt-community-benchmarks) includes 560 single-GPU runs from 285 contributors. For Qwen4 NVFP4 with drafting, the chat medians are 192.6 tok/s on the RTX 5060 Ti 16 GB, 324 tok/s on the RTX 5070 Ti 16 GB, 350.6 tok/s on the RTX 5080, 513.9 tok/s on the RTX 5090. The [comparison](https://fenix-okami.github.io/local-llm-simulator/#reports&model=qwen4&engine=basalt&build=bgnv) separates laptop and desktop GPUs and shows prose alongside chat. Results span versions and power limits. The release commit has a separate breakdown.

[Qwen4 on an RTX 5090 Laptop](https://fenix-okami.github.io/local-llm-simulator/#device=laptop5090&model=qwen4&engine=basalt&build=bgnv&tab=src) includes a [release comparison](https://github.com/jesdga95/basalt/issues/6046) with a faster short chat and slower 216K decode. [Four clients on an RTX 5080](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5080&model=qwen4&engine=basalt&build=bgnv&tab=src) reached 80.5 tok/s per request at the median and 268 tok/s combined on a translation workload. These appear in the report details. The single-chat ranking excludes combined throughput.

[Compare Basalt packs](AUDIT.md#basalt-pack-comparisons) on the same hardware. On one RTX 5090 Laptop, Qwen4 generated 388.2 chat tok/s with NVFP4, 267.6 with UD-Q4_K_XL and DFlash 2, and 234 with the DMTP variant. The 5060 Ti 8 GB has a separate [long-prompt result](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060ti-8gb&model=qwen4&engine=basalt&build=bgnv&tab=src) at 59.4 tok/s with drafting off.

[Compare all 13 Muse tasks](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=muse30&engine=basalt&build=st200&tab=src) on the RTX 5090. With Basalt STQ 2.00 the median was 508.39 tok/s on ten short prompts and 231.92 on three longer Python tasks. [Atomic’s studies](AUDIT.md#atomic-engine-and-other-runtimes) also compare [Qwen4 on the same files](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060&model=qwen4&engine=atomic&build=acviq2xsple&tab=src) and [DeepSeek’s speed and accuracy with two routing modes](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=ds41&engine=atomic&build=air2xxs&tab=src).

[Compare Qwen4 on DGX Spark](https://fenix-okami.github.io/local-llm-simulator/#device=spark&model=qwen4&engine=basalt&build=bgnv&tab=src) across six prompt lengths with drafting off, MTP or DFlash 2. The table uses three runs per setting and 256 output tokens each. On the [12 GB RTX 5070](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5070-12gb&model=q36&engine=llama&build=mtuiq4nl&tab=src) the long-prompt table goes past 159,000 input tokens. [Methods and attribution](AUDIT.md#dgx-spark-and-qwen4) cover both studies.

**Reports** describe single-stream generation. The default comparison allows different amounts of RAM and different context lengths. We prefer short conversational tests and use measured drafting when it improves a comparable result. The memory bar uses a 4K reference budget. Expand **Advanced** to check a specific memory and context budget. The [observation log](audit/reports.csv) includes the actual versions and conditions where known. [Field notes](audit/field.csv) cover failures and related hardware.

[Muse Glimmer on an RTX 4080 SUPER](https://fenix-okami.github.io/local-llm-simulator/#device=rtx4080s&model=muse30&engine=llama&build=gsiq2xs&tab=src) reached 109.61 tok/s with GSQ IQ2_XS and DFlash2 at 32K. At 128K the same setup reached 93.09. The [recalculation](AUDIT.md#muse-glimmer-on-geforce-cards) covers 3,945 warm requests. For an [RTX 5060 Ti 16 GB example](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060&model=muse30&engine=llama&build=ora31&tab=src), compare 33.1 tok/s without drafting and 51.2 with drafting on Ora 3.1 bpw.

[Compare Basalt on the 5060 Ti 16 GB](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5060&model=muse30&engine=basalt&build=st350&tab=src). One contributor measured Muse Glimmer at **156.9 tok/s** with STQ 3.00 and **151.5 tok/s** with STQ 3.50 on the LocalMaxxing reasoning prompt. [See prompt-specific rates and original reports](AUDIT.md#localmaxxing-single-stream-reports). Chat, reasoning and code timings stay separate.

[Basalt with a locally converted DeepSeek pack](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=ds41&engine=basalt&build=cbdq2&tab=src) reached 103.4–111.8 tok/s in chat across four RTX 5090 runs by one contributor. The [conversion notes](AUDIT.md#owner-conversions-in-basalt) also link the original Qwen4 and Flash-Next inputs and distinguish desktop and laptop reports.

[Compare Abyss on the RTX 5090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&model=ds41&engine=abyss&build=ld132&tab=src) with [the RTX 3090 GLM-5.4 experiment](https://fenix-okami.github.io/local-llm-simulator/#device=rtx3090&model=glm54&engine=abyss&build=abglm5&tab=src). The [test notes](AUDIT.md#abyss-on-geforce-and-dgx-spark) separate full routing, skipped experts, first-token latency and generation speed. [Mistral 5 Flash](AUDIT.md#mistral-5-flash-on-other-systems) includes 12 more publisher rates on other or unspecified rigs.

[Compare vLLM with the default and tuned settings](https://fenix-okami.github.io/local-llm-simulator/#device=pro6000mq&model=q36&engine=vllm&build=nvm&tab=src), [inspect Qwen4 on M4 Max](https://fenix-okami.github.io/local-llm-simulator/#device=m4max&model=qwen4&engine=llama&build=ac2&tab=src) or [see how the Auto 3 results change by task](https://fenix-okami.github.io/local-llm-simulator/#device=rtx4070&model=qwen4&engine=atomic&build=ac2&tab=src). Each comparison links to the source timings.

**Estimates** use active weights, bandwidth, cache and placement. In [843 tests of the default comparison](audit/simple-validation.csv), the median absolute error was **11.6%** and the 90th percentile was **49%**. Resident builds had a median error of 9.7%. Splits between GPU and RAM had 30.1%. Disk streaming had 37.2%. 33 unmeasured Basalt builds use a separate [drafting estimate](audit/draft-projections.csv) from at least two other desktop RTX 50 cards running the same pack. The [independent contributor test](audit/draft-transfer.csv) found a 26.6% median error across eight cases. The interface identifies each reference. See the [Advanced checks](audit/validation.csv), [long prompts](audit/context.csv) [peak VRAM comparisons](audit/memory.csv) and [Mac generation holdouts](audit/apple-transfer.csv).

[Comparing Mac estimates](AUDIT.md#transferring-speeds-between-mac-chips) on 231 resident builds put 214 measured speeds inside the estimated ranges. When the same build has run on other Macs, Speed reports links the individual tests and shows how much they affected the estimate.

[Hiding both the device and its source studies](AUDIT.md#new-hardware-and-independent-studies) raised median error to **16.1%** and the 90th percentile to **51.9%**. A public rate for the exact hardware, engine and quant is usually the better starting point.

[Replaying an earlier public version](audit/forecast.csv) against 64 newly added comparable results gave 10.7% median error. The 86 measurements with a different drafting status stay out of that calculation.

**Balanced** compares usable generation speed and likely fidelity for the selected checkpoint. It discounts uncertain predictions, tight fits and slow offload. Repeated reports get a small advantage in close calls. [Quality data](audit/quality.csv) compares quantizations tested under the same conditions. **Speed** and **Quality** change those priorities. Basalt wins 53 of 153 desktop GeForce RTX 50 comparisons under Balanced. 44 of these picks use published numbers. For [Qwen4](https://fenix-okami.github.io/local-llm-simulator/#reports&model=qwen4&engine=basalt), all 9 desktop profiles pick a measured Basalt option. The [method and ranking checks](AUDIT.md#what-balanced-optimizes) explain the assumptions and limits.

## Combined scores

General, tool calling and coding each run from 0 to 100, where 100 is the best model in this list. They come from tests run by Artificial Analysis, and the averaging is done here.

| Score | Tests |
|---|---|
| General | AA Index, HLE-Diamond |
| Tool calling | AutomationBench-AA. Models without it fall back on τ³-Banking and EnterpriseOps-Gym |
| Coding | Terminal-Bench 4.1, FrontierCode-AA 2.0 |

A star marks a score with tests missing.

## Maintaining the simulator

The [review instructions](AUDIT.md#reproduce-the-review) cover adding evidence, checking upstream versions and files, testing all combinations, regenerating the CSVs and exporting an offline matrix.

| File | Contents |
|---|---|
| `data.js` | Devices, checkpoints, model scores and source keys |
| `catalog.js`, `support.js` | Weight metadata, engine revisions, platform and loader checks |
| `evidence.js`, `basalt-runs.js`, `infer-runs.js`, `omlx-runs.js`, `release-runs.js` | Speed observations and quantization studies |
| `simulator.js` | Memory, evidence matching, speed estimation and ranking |
| `tools/`, `audit/` | Reproducible tests, registry checks, exports and validation |
| `app.js`, `index.html`, `style.css` | Interface, text simulation and downloads |
| `icons.js`, `artwork/` | SVG artwork, references and optional exporter |

## Illustrations

Hardware illustrations use a 30° isometric view. Engines, provider logos and controls use flat 2D artwork. The model grid shows one logo per developer row. The model chart, result card, mobile dock and benchmark tables reuse it through `MODELS[model].by`. Each format uses the bit count of its class in `F` and `Q`. See the [color and product references](artwork/SOURCES.md).

To reuse the drawings outside the simulator, run the optional exporter with Node.js. It writes individual SVG files grouped by category, with one file per provider in `providers/`, and includes the license and source notes.

```
node artwork/export.cjs ../illustrations
```

Run `node artwork/export.cjs` without a destination to check option coverage and SVG references. To add an illustration, register it with `Art.add` under the option key in the matching file in `artwork/`. RAM capacities use `ram` followed by the number of GB.

## License

Epoch AI, [Epoch Capabilities Index](https://epoch.ai/eci), [scores and intervals](https://epoch.ai/data/eci_scores.csv), retrieved 1 January 2027. Selected and plotted here under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The simulator and its original artwork are licensed under the [Apache License, Version 2.0](LICENSE).

The Basalt data retains its [MIT notice](THIRD_PARTY.md). Benchmark contributors and their terms are listed in the [data credits](AUDIT.md#credits). Third-party icons retain their respective licenses. Product names and logos belong to their owners. See [artwork sources and license notices](artwork/SOURCES.md) for details.
