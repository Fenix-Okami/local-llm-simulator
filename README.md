# local-llm-simulator

Pick your hardware, an open model and an inference engine, and watch it write at the speed people have reported.

It is a static page with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

To host it on GitHub Pages, go to Settings, Pages, and deploy from the `main` branch, root folder.

## What it shows

1. Hardware: SSD, RAM and CPU only, AI boxes, Mac, NVIDIA GPUs
2. The exact device, and how much system RAM it has
3. Open models in a grid: one row for each developer, one column for each size tier, newest on top. Each button says whether the model fits, needs RAM offloading or will not fit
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

It starts from the simple choice: llama.cpp on a PC, MLX on a Mac and InferSSD on a bare SSD. Another engine replaces it when it keeps more of the model in fast memory, or when it is clearly faster: 1.2 times for a published run and 1.3 to 1.5 times for an estimate. It also needs a published speed for that model, unless a mixture model has to spill out of fast memory. The rule is `bestEngine` in `data.js`.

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

Add the page you took the number from to `SRC` first. Runs on plain RAM or a bare SSD go in the `COLD` list.

## Files

| File | What is in it |
|---|---|
| `data.js` | Hardware, models, engines, formats, runs, scores, sources and the estimate |
| `app.js` | The picker, simulator and tabs |
| `icons.js` | Icons and hardware drawings |
| `index.html`, `style.css` | Page and styles |

Company logos belong to their owners. They come from the [lobehub](https://github.com/lobehub/lobe-icons) and [simple-icons](https://github.com/simple-icons/simple-icons) sets.
