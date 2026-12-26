import { build, embers, digest } from '../web/hell.js';
const ms = f => { const t = performance.now(); f(); return performance.now() - t; };
let world; const g = []; for (let i = 0; i < 5; i++) g.push(ms(() => world = build()));
const e = new Float32Array(200000 * 4), s = [];
for (let i = 0; i < 60; i++) s.push(ms(() => embers(e, 1 / 60, i / 60, i / 10, i)));
s.sort((a, b) => a - b);
console.log(JSON.stringify({ lang: 'js', world: g.map(Math.round), embers200k: +s[30].toFixed(2), verts: world.verts.length / 7, tris: world.index.length / 3, mesh: digest(world.verts, world.index), emberSum: digest(e) }));
