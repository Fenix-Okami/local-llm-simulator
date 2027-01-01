# local-llm-simulator

Pick your hardware, an inference engine and an open model, and watch it write at the speed people have reported.

It is a static page with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

To host it on GitHub Pages, go to Settings, Pages, and deploy from the `main` branch, root folder.

## What it shows

1. Hardware: SSD, RAM and CPU only, AI boxes, Mac, NVIDIA GPUs
2. The exact device
3. Engines that run on it, such as llama.cpp, Ollama, vLLM, MLX, ExLlamaV3, Strata, Basalt, Basalt-Ada, Magnitude and Colibri
4. Open models, grouped into fits fully, needs RAM offloading and will not fit

System RAM and bits per weight can be changed, and the models move between groups. Tabs below the picker cover quantization, benchmarks, setup commands and sources.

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
[hardware, model, quantClass, quantAsReported, engine, tokensPerSecond, promptTokensPerSecond, source, flags, note]
```

- `hardware`, `model`, `engine` and `source` are keys from `HW`, `MODELS`, `ENG` and `SRC` in the same file. Use `''` for an engine that was not stated, and `0` for an unknown prompt speed.
- `flags`: `s` for speculative decoding added on top, `d` for engines that draft by default, `r` for runs that spill into system RAM or SSD.

Add the page you took the number from to `SRC` first. Runs on plain RAM or a bare SSD go in the `COLD` list.

## Files

| File | What is in it |
|---|---|
| `data.js` | Hardware, models, engines, runs, sources and the estimate |
| `app.js` | The picker, simulator and tabs |
| `icons.js` | Icons and hardware drawings |
| `index.html`, `style.css` | Page and styles |

Company logos belong to their owners. They come from the [lobehub](https://github.com/lobehub/lobe-icons) and [simple-icons](https://github.com/simple-icons/simple-icons) sets.
