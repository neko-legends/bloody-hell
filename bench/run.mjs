// Interleaved three.js / Blood benchmark on one GPU. Prints a table, writes bench/results.json.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { open } from './browser.mjs';
const SIZES = [[160, 90, 3000], [1920, 1080, 1500], [3840, 2160, 500]], ROUNDS = 3;
const env = { ...process.env, SDL_VIDEODRIVER: 'offscreen' };
const median = a => a.sort((x, y) => x - y)[a.length >> 1];
// Which card is a process tree really using? Reads GPU time from its DRM file handles.
const cards = pids => { const c = {}; for (const pid of pids) try { for (const fd of fs.readdirSync(`/proc/${pid}/fdinfo`)) {
  const t = fs.readFileSync(`/proc/${pid}/fdinfo/${fd}`, 'utf8'), d = t.match(/drm-pdev:\s*(\S+)/), g = t.match(/drm-engine-gfx:\s*(\d+)/);
  if (d && g) c[d[1]] = Math.max(c[d[1]] || 0, +g[1] / 1e6);
} } catch {} return c; };

const web = async ([w, h, n]) => {
  const { page, close } = await open(w, h);
  const r = await page.evaluate(async ([w, h, n]) => {
    const gl = hell.renderer.getContext(), px = new Uint8Array(4), step = 1 / 60, now = () => performance.now();
    const done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    hell.resize(w, h);
    for (let i = 0; i < 200; i++) hell.frame(i * step, step);
    done();
    const a = now(); for (let i = 0; i < n; i++) hell.frame(i * step, step);
    const issued = now() - a; done();
    const raw = now() - a, b = now();
    await new Promise(end => { let i = 0; const go = () => { if (i === n) return end(); hell.frame(i++ * step, step); requestAnimationFrame(go); }; requestAnimationFrame(go); });
    done();
    return { w, h, raw: n * 1000 / raw, loop: n * 1000 / (now() - b), cpuMs: issued / n, glError: gl.getError(), gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) };
  }, [w, h, n]);
  const all = fs.readdirSync('/proc').filter(p => /^\d+$/.test(p) && (() => { try { return fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').includes('playwright_chromium'); } catch { return false; } })());
  const kids = fs.readdirSync('/proc').filter(p => /^\d+$/.test(p) && (() => { try { return all.includes(fs.readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' ')[1]); } catch { return false; } })());
  r.cards = cards([...all, ...kids]);
  await close(); return r;
};
const blood = ([w, h, n]) => new Promise((ok, no) => {
  const p = spawn('build/hell', ['bench', w, h, n].map(String), { env }); let out = '', seen = {};
  const poll = setInterval(() => { const c = cards([p.pid]); if (Object.keys(c).length) seen = c; }, 100);
  p.stdout.on('data', d => out += d); p.stderr.pipe(process.stderr);
  p.on('close', c => { clearInterval(poll); try { ok({ ...JSON.parse(out), cards: seen }); } catch { no(new Error(`blood exited ${c}: ${out}`)); } });
});

const runs = [];
for (let r = 0; r < ROUNDS; r++) for (const size of SIZES)
  for (const lang of r % 2 ? ['blood', 'js'] : ['js', 'blood']) { const x = { round: r, ...(lang === 'js' ? await web(size) : await blood(size)), lang }; runs.push(x); console.error(lang, size.join('x'), Math.round(x.raw), Math.round(x.loop), JSON.stringify(x.cards)); }
const cpu = { js: [], blood: [] };
for (let r = 0; r < ROUNDS; r++) {
  cpu.js.push(JSON.parse(execFileSync('node', ['bench/cpu.mjs'])));
  const b = JSON.parse(execFileSync('build/cpu')); b.mesh = b.mesh.toString(16).padStart(8, '0'); b.emberSum = b.emberSum.toString(16).padStart(8, '0'); cpu.blood.push(b);
}
const same = cpu.js[0].mesh === cpu.blood[0].mesh && cpu.js[0].emberSum === cpu.blood[0].emberSum;
const table = {}, row = (name, js, bl, more) => table[name] = { 'three.js': +js.toFixed(2), Blood: +bl.toFixed(2), 'Blood is': `${(more ? bl / js : js / bl).toFixed(2)}x` };
for (const [w, h] of SIZES) for (const [key, name, more] of [['raw', 'fps, renderer only', 1], ['loop', 'fps, real frame loop', 1], ['cpuMs', 'CPU ms per frame', 0]]) {
  if (key === 'cpuMs' && w > 160) continue;
  const m = l => median(runs.filter(x => x.lang === l && x.w === w).map(x => x[key])); row(`${w}x${h} ${name}`, m('js'), m('blood'), more);
}
row('build the world, ms', median(cpu.js.flatMap(x => x.world)), median(cpu.blood.flatMap(x => x.world)));
row('200k embers, ms per step', median(cpu.js.map(x => x.embers200k)), median(cpu.blood.map(x => x.embers200k)));
row('shipped size, KB', (fs.statSync('dist/hell.min.js').size + fs.statSync('dist/index.html').size) / 1024, fs.statSync('build/hell').size / 1024);
console.table(table); console.log('identical output:', same, cpu.js[0].mesh, cpu.js[0].emberSum);
fs.writeFileSync('bench/results.json', JSON.stringify({ date: new Date().toISOString(), cpu: os.cpus()[0].model, node: process.version, chromium: execFileSync(process.env.CHROMIUM || '/usr/bin/chromium', ['--version']).toString().trim(), table, identical: same, runs, cpuRuns: cpu }, null, 1));
