// Opens dist/ in GPU Chromium. Shared by the screenshots and the benchmark.
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
export async function open(width, height, hash = 'bench', extra = []) {
  const dist = new URL('../dist/', import.meta.url);
  const server = http.createServer((q, r) => {
    const name = q.url === '/' ? 'index.html' : q.url.slice(1).replace(/[^\w.]/g, '');
    fs.readFile(new URL(name, dist), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': name.endsWith('js') ? 'text/javascript' : 'text/html' }); r.end(b); });
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium', headless: false, ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
    args: ['--headless=new', '--no-sandbox', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl-egl', '--use-cmd-decoder=passthrough', '--disable-gpu-vsync', '--disable-frame-rate-limit', ...extra] });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', m => console.error('page:', m.text().slice(0, 1500))); page.on('pageerror', e => console.error('page error:', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/#${hash}`);
  await page.waitForFunction(() => window.hell, null, { timeout: 30000 });
  return { page, browser, close: async () => { await browser.close(); server.close(); } };
}
