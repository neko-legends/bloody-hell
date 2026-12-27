// The language test: the same generator as JS, WebAssembly (Blood, Rust) and native (Blood, Rust).
// JS and WebAssembly run in Chromium. Rounds are interleaved and every run must hit the same checksums.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import esbuild from 'esbuild';
import { chromium } from 'playwright-core';
const ROUNDS = 5, MESH = 0xdd6d89a2, EMBERS = 0x3a751d9a, run = promisify(execFile);
const js = (await esbuild.build({ entryPoints: ['web/hell.js'], bundle: true, minify: true, format: 'iife', globalName: 'H', write: false })).outputFiles[0].text;
const wasm = { 'Blood wasm': 'build/blood.wasm', 'Rust wasm': 'build/rust.wasm' };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
// A fresh page per round. First run = what a visitor feels. Best of the next four = fully warmed up.
const inPage = async (name, file) => {
  const page = await browser.newPage(); await page.addScriptTag({ content: js });
  const r = await page.evaluate(async b64 => {
    let world, embers;
    if (b64) {
      const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const { instance: { exports: x } } = await WebAssembly.instantiate(bytes, {}); x.__wasm_call_ctors?.();
      world = () => x.hell_world() >>> 0; embers = () => x.hell_embers(200000, 60) >>> 0;
    } else {
      world = () => { const w = H.build(); return parseInt(H.digest(w.verts, w.index), 16); };
      embers = () => { const e = new Float32Array(800000); for (let i = 0; i < 60; i++) H.embers(e, 1 / 60, i / 60, i / 10, i); return parseInt(H.digest(e), 16); };
    }
    const time = f => { const t = performance.now(), sum = f(); return [performance.now() - t, sum]; };
    return { world: Array.from({ length: 5 }, () => time(world)), embers: Array.from({ length: 3 }, () => time(embers)) };
  }, file ? fs.readFileSync(file).toString('base64') : '');
  await page.close();
  return { world: r.world.map(x => x[0]), embers: r.embers.map(x => x[0] / 60), sums: [r.world.map(x => x[1]), r.embers.map(x => x[1])] };
};
const native = async (name, file) => {
  const rows = (await run(file)).stdout.trim().split('\n').map(JSON.parse);
  return { world: rows.map(x => x.world), embers: rows.map(x => x.embers), sums: [rows.map(x => x.mesh), rows.map(x => x.emberSum)] };
};
const lanes = [['JavaScript', inPage, ''], ['Blood wasm', inPage, wasm['Blood wasm']], ['Rust wasm', inPage, wasm['Rust wasm']], ['Blood native', native, 'build/blood-cpu'], ['Rust native', native, 'build/rust-cpu']];
const runs = [];
for (let r = 0; r < ROUNDS; r++) for (const [name, go, file] of lanes.slice(r % 5).concat(lanes.slice(0, r % 5))) {
  const x = await go(name, file);
  if (!x.sums[0].every(s => s === MESH) || !x.sums[1].every(s => s === EMBERS)) throw new Error(`${name} built a different Hell: ${JSON.stringify(x.sums)}`);
  runs.push({ round: r, name, load: os.loadavg()[0], world: x.world, embers: x.embers });
}
await browser.close();
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1], pick = (n, f) => median(runs.filter(x => x.name === n).map(f));
const first = x => x.world[0], warm = x => Math.min(...x.world.slice(1)), step = x => Math.min(...x.embers);
const table = Object.fromEntries(lanes.map(([n, , f]) => [n, {
  'world, first run ms': +pick(n, first).toFixed(0), 'world, warm ms': +pick(n, warm).toFixed(0), 'embers ms': +pick(n, step).toFixed(1),
  'vs JS (warm)': `${(pick('JavaScript', warm) / pick(n, warm)).toFixed(2)}x`, 'vs JS (embers)': `${(pick('JavaScript', step) / pick(n, step)).toFixed(2)}x`,
  'KB': +((f.endsWith('.wasm') ? fs.statSync(f).size : n === 'JavaScript' ? js.length : 0) / 1024).toFixed(1) || '' }]));
console.table(table); console.log('load', runs.map(r => r.load.toFixed(1)).join(' '));
fs.writeFileSync('bench/langs.json', JSON.stringify({ date: new Date().toISOString(), cpu: os.cpus()[0].model, table, runs }, null, 1));
