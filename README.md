![A cave of jagged rock, glowing cracks and rivers of lava](docs/hell.jpg)

# 🩸 bloody hell

Everyone is rewriting everything in [Blood](https://github.com/anomalyco/blood).

So we rewrote Hell.

Then we wrote it again in three.js, because you can't sell your soul without checking the exchange rate.

## 🔥 The benchmark

| | three.js | Blood | Blood is |
|---|---:|---:|---:|
| Hell, 1080p | 2,311 fps | 2,515 fps | 1.09x faster |
| Hell, 4K | 535 fps | 645 fps | 1.21x faster |
| Hell, the size of a postage stamp (160x90) | 2,817 fps | 6,729 fps | 2.39x faster |
| Creating Hell from nothing | 878 ms | 403 ms | 2.18x faster |
| Moving 200,000 embers | 18.2 ms | 8.9 ms | 2.04x faster |
| Lines of code, without shaders | 256 | 734 | 2.9x more typing |

**God took six days. Blood took 403 milliseconds. JavaScript took 878, and it brought a browser.**

At 1080p, you give up the entire web for 9% more frames. Your monitor shows 144 of them.

## 🧪 Then we did the real test

That table compares a native app with a browser, which is a bit like racing a motorbike against a bus and
crediting the paint. So we took only the math, rewrote it in Rust as well (sorry), and ran every combination.
All five build the same Hell, checksum and all.

| | Create Hell, first try | Create Hell, warmed up | Move 200,000 embers | vs JavaScript |
|---|---:|---:|---:|---|
| JavaScript, in Chromium | 735 ms | 719 ms | 19.2 ms | |
| Blood WebAssembly, in Chromium | 876 ms | 617 ms | 9.4 ms | 1.2x and 2.0x |
| Rust WebAssembly, in Chromium | 725 ms | 471 ms | 8.8 ms | 1.5x and 2.2x |
| Blood, native | 425 ms | 399 ms | 9.0 ms | 1.8x and 2.1x |
| Rust, native | 438 ms | 430 ms | 6.8 ms | 1.7x and 2.8x |

**What we learned:**

1. **It isn't the Blood. It's the compiling.** Native Rust and native Blood split the two tests, one win each.
2. **You can have most of it without leaving the browser.** Moving embers got 2x faster in WebAssembly, close to
   native Blood.
3. **WebAssembly isn't free speed.** Creating Hell only sped up 1.2x to 1.5x once warm. On the first try, which is
   the one your visitors get, Rust tied with JavaScript and Blood lost to it.
4. **JavaScript is annoyingly good.** Our first version took about 1,000 ms. Ten minutes of tidying the hot loops
   took it to about 700, before anyone rewrote anything.

## 🧭 So what should you do?

This is what we decided for our own three.js engine. Your Hell may vary.

| If your problem is... | Do this |
|---|---|
| Low fps, and the GPU is busy | Fix shaders, overdraw and resolution. No language will save you. |
| A slow loop you haven't profiled | Profile it. Then tidy the JavaScript. It's the cheapest win here. |
| Thousands of things moving every frame (particles, crowds, physics) | Move that one loop to WebAssembly. This is where we saw 2x. |
| Slow loading or world building | Save the result or move it to a worker first. WebAssembly helped less than we hoped. |
| You need every last drop, and no browser | Go native, in whichever language your team can debug at 3 a.m. |
| You want to rewrite it all because of a post you saw | Lie down until it passes. |

**Our verdict:** we're staying on three.js. At 1080p, Blood saved us 0.04 ms per frame, and a 60 fps game has 16.7
to spend. If one loop ever hurts, we'll move that loop to WebAssembly, and we'd pick Rust for it today: it was as
fast or faster there, and it's not pre-alpha. Blood is fun and quick to compile, so we'll look again when it
settles down.

## 😈 What's in Hell

- Lava, which is hot
- Rock, which is pointy
- Embers, 3,000 of them, each with a short and meaningless life
- Bloom, because it's the law
- No sky. You don't get a sky.
- Music: 20 seconds of lava, drums and a choir of the damned, [also made of code](music/lava.py)

No models and no textures either. The cave grows from noise, then 40 rays leave every vertex looking for lava to
be lit by. Both versions load the same shaders and generate the same mesh, bit for bit. There is only one Hell.
We checked its checksum: `dd6d89a2`.

## 🚪 Abandon all hope, ye who `npm install`

You need Linux, Node, Clang, SDL2, OpenGL ES 3 and Blood 0.0.24. It's pre-alpha, so by the time you read this,
Hell may no longer compile.

```sh
npm install && ./build.sh
build/hell       # Hell, in Blood. Mouse to look, F for fullscreen, Esc to repent
npm start        # Hell, in a browser: http://localhost:6660
npm run bench    # settle the argument yourself

./build.sh langs && npm run bench:langs    # the real test; also needs Rust and wasm-ld
```

## 🤓 Fine print, from the lawyers (they live here)

- Tested on a Radeon AI PRO R9700 with Blood 0.0.24 and three.js r188 in Chromium. Both drew offscreen on the
  same card. Numbers are medians of three interleaved rounds, and [every raw run is here](bench/results.json).
- The fps rows compare a native program with a browser, not just two languages. We only drew Hell in Blood and
  three.js, so we can't say how fast Rust would draw it.
- We don't know why 4K is 21% faster. Same shaders, same card. We suspect the browser's graphics layer, tried to
  prove it, and failed.
- In the first table, JavaScript's math ran in Node. In the second it ran in Chromium, which was quicker.
- The real test is one thread each, medians of five interleaved rounds, on a machine that was busy with other
  things. Treat small gaps as ties. [Raw runs](bench/langs.json).
- Rust and Blood both target x86-64-v3 with full optimisation. Blood keeps its overflow checks on, and Rust's
  release build doesn't.
- It's one workload: noise, voxels and rays. Yours is different, so measure yours.
- Blood's line count includes its OpenGL bindings and its screenshot, film and benchmark modes.
- We like Blood. It type-checks this in about 0.1 seconds. We just think it's funny.

## FAQ

**Should I rewrite my project in Blood?**
Is your project Hell? Then yes.

**Is it production ready?**
Hell has had excellent uptime.

**Why?**
The name was right there.

MIT licensed. Go to Hell, free of charge.
