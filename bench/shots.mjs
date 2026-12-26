import { open } from './browser.mjs';
import fs from 'node:fs';
const [out = 'build/shots', ...times] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(1920, 1080);
console.log(await page.evaluate(() => { const g = hell.renderer.getContext(); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); }));
for (const t of times.length ? times.map(Number) : [2, 6, 11, 17]) {
  const png = await page.evaluate(t => { hell.resize(1920, 1080); for (let i = 200; i >= 0; i--) hell.frame(t - i / 60, 1 / 60); return hell.renderer.domElement.toDataURL('image/png'); }, t);
  fs.writeFileSync(`${out}/web-${t}.png`, Buffer.from(png.split(',')[1], 'base64'));
}
await close();
