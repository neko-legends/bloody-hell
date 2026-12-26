# bloody hell

Everyone is rewriting everything in [Blood](https://github.com/anomalyco/blood). So we built hell in it.

Then we built it again in three.js, to see what the blood sacrifice buys you.

![Lava, jagged rock, no sky](docs/hell.jpg)

No models, no textures, no sky. A cave is grown from noise, 40 rays per vertex carry the lava's light into
the rock, and six bloom passes do the rest. Both versions load the same `shaders/` and generate **the same
mesh, bit for bit** (`dd6d89a2`).

## Run it

```sh
npm install && ./build.sh   # needs Blood 0.0.24, Clang, SDL2, GLES
build/hell                  # Blood. F fullscreen, Esc quit, mouse to look
npm start                   # three.js, http://localhost:6660
npm run bench
```

## Benchmark

Radeon AI PRO R9700, Blood 0.0.24, three.js r188 in Chromium, both drawing offscreen through Mesa on the same
card. Medians of three interleaved rounds. Raw runs: [bench/results.json](bench/results.json).

| | three.js | Blood | Blood is |
|---|---:|---:|---:|
| 1080p, real frame loop | 2,311 fps | 2,515 fps | 1.09x |
| 4K, real frame loop | 535 fps | 645 fps | 1.21x |
| 160x90, real frame loop (CPU-bound) | 2,817 fps | 6,729 fps | 2.39x |
| Build and light the world | 878 ms | 403 ms | 2.18x |
| Move 200,000 embers | 18.2 ms | 8.9 ms | 2.04x |
| Lines of code, without shaders | 256 | 734 | 2.9x more |

**What it means.** On pure number crunching Blood is about twice as fast as JavaScript. On screen, at a
resolution anyone uses, it's 9% to 21%, because the GPU does the work and the GPU doesn't care what language
asked.

**What it doesn't mean.** The fps rows compare a native program with a browser, not just two languages. Any
native language skips the browser too. We didn't test C or Rust. The Blood line count includes its GL bindings
and the screenshot, film and benchmark modes; three.js is not counted in the other column.

MIT
