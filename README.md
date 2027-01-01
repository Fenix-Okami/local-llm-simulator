# local-llm-simulator

Pick your hardware, an open model and an inference engine, and watch it write at the speed people have reported.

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

## What it shows

1. Hardware: SSD, RAM and CPU only, AI mini PCs, Mac, NVIDIA GPUs
2. The exact device, and how much system RAM it has
3. Open models on a chart: Epoch AI score up, total parameters across (log scale). Each model is its developer's icon, and the ring around it says whether the model fits, needs RAM offloading or will not fit. Hover to see the name and speed, click to pick it. Colored bands show what fits on the card, what needs RAM offloading and what is too big, and a 1 to 16 bit slider moves them. Speeds use the files closest to that width. A switch shows the same models as a grid of developers by size tier, newest on top
4. Engines, each with its speed for that model, such as llama.cpp, Ollama, vLLM, MLX, Pulsar, ExLlamaV3, Strata, Basalt, Basalt-Ada, Magnitude and Colibri
5. Formats that engine can load: GGUF files such as Q4_K_M for llama.cpp, NVFP4 or FP8 for vLLM, oQ4e for MLX, and so on

The result card shows the speed, streams text at that speed, and then explains the hardware, the engine and the model.

One engine is marked as recommended for the chosen hardware and model. Tabs below the picker cover quantization, benchmarks, setup commands and sources.

## Combined scores

General, tool calling and coding each run from 0 to 100, where 100 is the best model in this list. They come from tests run by Artificial Analysis, and the averaging is done here.

| Score | Tests |
|---|---|
| General | AA Index, HLE-Diamond |
| Tool calling | AutomationBench-AA. Models without it fall back on τ³-Banking and EnterpriseOps-Gym |
| Coding | Terminal-Bench 4.1, FrontierCode-AA 2.0 |

A star marks a score with tests missing.

## How the recommended engine is chosen

It starts from the simple choice: llama.cpp on a PC, MLX on a Mac and InferSSD on a bare SSD. All engines are compared at the bit width on the slider. Another engine replaces it when it keeps more of the model in fast memory, or when it is clearly faster: 1.2 times for a published run and 1.3 to 1.5 times for an estimate. It also needs a published speed for that model, unless a mixture model has to spill out of fast memory. The rule is `bestEngine` in `data.js`.

## How far to trust the numbers

- A number without `~` comes from a published run, and the page links to it.
- A number with `~` is an estimate. It is scaled from a run on the same machine, or worked out from memory bandwidth.
- Offloading, SSD and CPU-only estimates are rough and can be off by half or more.
- Strata, Basalt and similar engines draft several tokens ahead by default, so they are not like for like with llama.cpp.
- The setup commands come from project pages and have not been tested on every machine.
- Runs were collected on 1 January 2027. This field moves fast, so check the sources.

## Adding a run

Runs live in `data.js`, in the `RUNS` list:

```js
[hardware, model, bitClass, formatAsReported, engine, tokensPerSecond, promptTokensPerSecond, source, flags, note]
```

- `hardware`, `model`, `engine` and `source` are keys from `HW`, `MODELS`, `ENG` and `SRC` in the same file. `bitClass` is one of `q2` to `q8` or `bf16`. The reported format is matched to a named one in `F`. Use `''` for an engine that was not stated, and `0` for an unknown prompt speed.
- `flags`: `s` for speculative decoding added on top, `d` for engines that draft by default, `r` for runs that spill into system RAM or SSD.

New models also need a line in `INFO` with the release date, size in billions and a short description. That decides where they sit in the grid.

The chart reads `ECI`: the score, then the low and high end of its interval, from the [Epoch Capabilities Index](https://epoch.ai/benchmarks/eci). Models without a line there are listed below the axis.

Add the page you took the number from to `SRC` first. Runs on plain RAM or a bare SSD go in the `COLD` list.

## Files

| File | What is in it |
|---|---|
| `data.js` | Hardware, models, engines, formats, runs, scores, sources and the estimate |
| `app.js` | The picker, simulator and tabs |
| `icons.js` | Company marks and small interface icons |
| `artwork/` | SVG illustrations, shared drawing helpers, color references and optional exporter |
| `index.html`, `style.css` | Page and styles |

## Illustrations

Hardware illustrations use a 30° isometric view. Engines, provider logos and controls use flat 2D artwork. The model grid shows one logo per developer row. The model chart, result card, mobile dock and benchmark tables reuse it through `MODELS[model].by`. Each format uses the bit count of its class in `F` and `Q`. See the [color and product references](artwork/SOURCES.md).

To reuse the drawings outside the simulator, run the optional exporter with Node.js. It writes individual SVG files grouped by category, with one file per provider in `providers/`, and includes the license and source notes.

```
node artwork/export.cjs ../illustrations
```

Run `node artwork/export.cjs` without a destination to check option coverage and SVG references. To add an illustration, register it with `Art.add` under the option key in the matching file in `artwork/`. RAM capacities use `ram` followed by the number of GB.

## License

Epoch scores are from Epoch AI, read on 1 January 2027.

The simulator and its original artwork are licensed under the [Apache License, Version 2.0](LICENSE).

Third-party icons retain their respective licenses. Product names and logos belong to their owners. See [artwork sources and license notices](artwork/SOURCES.md) for details.
