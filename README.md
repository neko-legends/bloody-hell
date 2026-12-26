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
```

## 🤓 Fine print, from the lawyers (they live here)

- Tested on a Radeon AI PRO R9700 with Blood 0.0.24 and three.js r188 in Chromium. Both drew offscreen on the
  same card. Numbers are medians of three interleaved rounds, and [every raw run is here](bench/results.json).
- The fps rows compare a native program with a browser, not just two languages. Any native language gets to skip
  the browser. We didn't test C or Rust. Please don't rewrite Hell in Rust to prove a point.
- Creating Hell and moving embers are the closest thing to a pure language test: same math, same output, one
  thread each.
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
