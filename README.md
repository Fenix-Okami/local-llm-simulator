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

1. Choose a device and its memory. Set the context budget, your preference for speed or quality, and whether to consider measured drafting.
2. Choose a checkpoint. Use the score versus parameter count chart or switch to the grid grouped by developer and size.
3. Inspect the suggested engine and exact file. Pick a different engine, precision or build to compare. A pinned engine stays selected while changing models.
4. Use the detail tabs to see weight and companion links, per-build quality tests, engine releases, memory estimates, setup guidance and the original speed reports. Download the current comparison or the full report list in **Speed reports**.

The simulated output uses a fixed text sample. All calculations run in the browser. The page does not load weights or send your configuration to a model server.

## Reading the chart

The default view plots the [Epoch Capabilities Index](https://epoch.ai/benchmarks/eci) against total parameters on a logarithmic axis. Hover or focus a developer icon to inspect its model, score interval, file and decode speed. Click or tap to select it. The two models without an Epoch score appear below the axis. Overlapping icons have a leader back to the measured position.

The colored bands approximate capacity at the indicated bit width. Rings use actual build sizes and engine-specific memory rules. Auto ranks all builds. Move the 1–16 bit slider to compare the closest available precision. The file label tells you the actual quantization. Return to Auto to remove the constraint. Chart and Grid use the same selections.

## Evidence and limits

The [1 January 2027 audit](AUDIT.md) covers 17 checkpoints, 16 engines, 24 hardware profiles, 786 builds and 1,713 source observations. The [compatibility matrix](audit/support.csv) records explicit engine support, loader matches and gaps. The [build list](audit/builds.csv) links to exact revisions or registry tags.

**Reports** are single-stream generation rates for a matching device, model, engine and weight build. The page distinguishes individual observations, study medians, intervals and estimates. It keeps prefill, drafting and incompatible settings separate. Older source runs may use a different release. Setup commands and loader matches are still subject to drivers, device support and runtime configuration.

**Estimates** use active weights, bandwidth, cache and placement, calibrated against related timings. On 264 held-out short-context comparisons the median absolute error was 7.8%. For the 27 GPU and RAM splits it was 19.6%. Disk streaming had only three comparable cases, with 41.5% median error. See the [validation data](audit/validation.csv) for the tails, harder holdouts and context projections.

**Balanced** compares usable generation speed and likely fidelity for one checkpoint. It discounts uncertain predictions, low headroom and slow offload, and uses same-study quantization measurements when available. **Speed** and **Quality** adjust those priorities. The [method and ranking checks](AUDIT.md#what-balanced-optimizes) explain the assumptions.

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
