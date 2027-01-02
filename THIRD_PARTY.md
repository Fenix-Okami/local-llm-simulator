# Third-party notices

[NInfer-all](https://github.com/iamwavecut/ninfer-all/tree/30c8c028e1118f7eb787194aa976e7099753b6a1) uses the [Apache 2.0 license](https://github.com/iamwavecut/ninfer-all/blob/30c8c028e1118f7eb787194aa976e7099753b6a1/LICENSE). This project reformats results from its benchmark and community tables, links them to specific files and flags exclusions in [the timing log](audit/ninfer.csv). The [engine illustration](artwork/SOURCES.md) adapts the blue and teal strokes of its logo. Model weights have their own licenses and are not distributed here.

[AGmind Systems Lab](https://agmind.ai) published the [RTX 5070 Ti Laptop measurements](https://github.com/botAGI/qwen4-35b-a3b-basalt-rtx5070ti-laptop/blob/92c5e6cdabd0be8877748887b5c32a427d8e21b3/README.md) under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). This project extracts, checks, groups and rounds numeric measurements in `evidence.js`, the [test ledger](audit/geforce.csv), derived exports and charts. The [original data terms](https://github.com/botAGI/qwen4-35b-a3b-basalt-rtx5070ti-laptop/blob/92c5e6cdabd0be8877748887b5c32a427d8e21b3/DATA-LICENSE.md) apply to those measurements. Generated answers and third-party reference files are excluded.

[realmistaking’s Muse Glimmer measurements](https://huggingface.co/realmistaking/Muse-Glimmer-1.5-30B-DFlash2-CompactVRAM-309MiB-563MiB-GGUF/tree/aaef5f1dd18c71f35e3f353b34b5c2c0d7ae862a/evidence) are published under the [Apache License 2.0](LICENSE). We selected stock llama.cpp tests on the RTX 4080 SUPER, removed overlapping trials and recomputed warm generation speeds. See the [result table](audit/glimmer.csv) and [replay script](tools/import-glimmer.py).

[Basalt community benchmarks](https://github.com/jesdga95/basalt/tree/2cd19871225bbeaa416c42502ca150a4138a685c/docs/community/runs) are reproduced in part and reformatted in `basalt-runs.js` and the audit exports. The [full submission table](https://fenix-okami.github.io/local-llm-simulator/#reports&source=basalt) credits each contributor and links to their original run. The subset matched to single-device setups is also included in [reports.csv](audit/reports.csv).

[WITCHEER’s RTX 5090 benchmark dataset](https://huggingface.co/datasets/witcheer/rtx-5090-benchmarks/tree/6123f5b46e81a5a0429e488c631b4f85c2d0459f) is also published under the MIT license below. WITCHEER’s measurements are selected and reformatted in `evidence.js`, [reports.csv](audit/reports.csv) and [tasks.csv](audit/tasks.csv). The copyright notice below applies to the Basalt project.

MIT License

Copyright (c) 2026 Jesús Gulfo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

The [pack comparisons](AUDIT.md#basalt-pack-comparisons) include numeric observations from individual Hugging Face cards and the raw trials published by PaulShroom. Each report links to the original author's pinned file. The file index lists sizes and identifiers from the registry and the Basalt headers. Model weights remain with the publishers under their own terms.

See [the audit credits](AUDIT.md#credits) for additional data sources, changes and licenses.
