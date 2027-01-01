# local-llm-simulator

Compare local models on your hardware. Choose a context length and see which engines and quantizations fit, how quickly they might generate text and where the numbers came from.

[Open the simulator on GitHub Pages](https://fenix-okami.github.io/local-llm-simulator/)

## Run locally

The simulator is a static page with no build step. Open `index.html` in a browser or serve the folder with Python.

```
python3 -m http.server 8000
```

## Publish an update

GitHub Pages serves the root of the `gh-pages` branch. The `.nojekyll` file tells Pages to publish the static files directly. To publish the latest version of `main` from GitHub, run these commands after your changes land on `main`.

```sh
git fetch origin main
git push origin refs/remotes/origin/main:refs/heads/gh-pages
```

## Compare builds

1. Choose a device and its memory. Pick a context budget from Short to 256K, your preference for speed or quality, and whether to consider measured drafting. **More** reveals seven additional lengths.
2. Choose a checkpoint. Use the score versus parameter count chart or switch to the grid grouped by developer and size.
3. Inspect the suggested engine and exact file. Pick a different engine, precision or build to compare. A pinned engine stays selected while changing models.
4. Use the detail tabs to see weight and companion links, per-build quality tests, engine releases, memory estimates, setup guidance and the original speed reports. Expand **All GGUF shards** in Setup for a multipart build or download the [complete parts list](audit/shards.csv). Download the current comparison or the full report list in **Speed reports**.
5. Choose **Copy setup link** in the result to reopen the same selection. The link stores the configuration in the URL fragment. It includes the active tab, engine, file, context, precision and drafting preference. When the clipboard is unavailable, select and copy the displayed address.

Try the [RTX 5090 cache comparison at 256K](https://fenix-okami.github.io/local-llm-simulator/#device=rtx5090&ram=64&model=qwen27&engine=llama&build=uq4km&context=262144&tab=src), [a projection from 32K to 128K on the RTX 3090](https://fenix-okami.github.io/local-llm-simulator/#device=rtx3090&ram=64&model=flash&engine=llama&build=gsstd3xxs&context=131072&tab=src) or [a reported prefill failure](https://fenix-okami.github.io/local-llm-simulator/#device=rtx4090&ram=128&model=ds41&engine=maya&build=mayaxsiq1s&context=262144&tab=src). Scroll to **Speed reports** for individual runs and conditions.

The simulated output uses a fixed text sample. All calculations run in the browser. The page does not load weights or send your configuration to a model server.

## Reading the chart

The default view plots the [Epoch Capabilities Index](https://epoch.ai/benchmarks/eci) against the model’s rounded parameter count on a logarithmic axis. Hover or focus an icon to see the score interval, file and decode speed. Select a model by clicking, tapping or pressing Enter. Where points overlap, a line connects the icon to its coordinates.

The [chart data](audit/epoch.csv) contains 15 published scores. Gemma 4 12B and Qwen3.8 Flash-Next appear below the axis because Epoch did not publish matching scores. Qwen4 and Flash-Next use parameter counts excluding their 20B and 51B lookup tables. The download and memory calculations account for the tables separately. Scores describe checkpoints. Individual weight files can perform differently.

Colored bands approximate capacity at the indicated bit width. Rings use actual build sizes and engine-specific memory rules. Auto ranks all builds with a four-bit background guide. Move the 1–16 bit slider to compare the closest available precision. The file label gives the actual recipe. Select Auto to clear the constraint. Chart and Grid share the same selections.

## Evidence and limits

The [1 January 2027 audit](AUDIT.md) covers 17 checkpoints, 16 engines, 24 hardware profiles, 789 builds and 1,787 source observations. The test enumerates **12,724,992 combinations**, including unsupported paths and memory failures. The [compatibility matrix](audit/support.csv) distinguishes engine support, loader matches and gaps. The [build list](audit/builds.csv) links to exact revisions or registry tags.

**Reports** describe single-stream generation on a matching device, model, engine and weight build. The page distinguishes individual observations, study medians, intervals and estimates. [Field notes](audit/field.csv) cover failed requests and other hardware separately. It separates prefill, drafting and incompatible cache settings. See [all observations](audit/reports.csv) for tested versions, prompts and sources. A timing from an older release is historical evidence. The specific runtime, operating system, drivers and available memory still affect what runs today.

**Estimates** use active weights, bandwidth, cache and placement, calibrated against related timings. A longer prompt can use a shorter run from the same build and memory placement, with the source identified. Across 275 held-out short-context comparisons, median absolute percentage error was **7.9%** and the 90th percentile was **35.1%**. Median error was 7.5% for 241 resident cases, 23.9% for 28 splits between GPU and RAM and 17.3% for just six disk cases. These retrospective tests leave considerable uncertainty for offload. See the [prediction checks](audit/validation.csv), [long prompts](audit/context.csv) and [peak VRAM comparisons](audit/memory.csv).

**Balanced** compares usable generation speed and likely fidelity for the selected checkpoint. It discounts uncertain predictions, tight fits and slow offload, and uses same-study quantization measurements where available. **Speed** and **Quality** change those priorities. The [method and ranking checks](AUDIT.md#what-balanced-optimizes) explain the assumptions and limits.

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
| `evidence.js` | Speed observations and quantization studies |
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

Benchmark contributors and their terms are listed in the [data credits](AUDIT.md#credits). Third-party icons retain their respective licenses. Product names and logos belong to their owners. See [artwork sources and license notices](artwork/SOURCES.md) for details.
