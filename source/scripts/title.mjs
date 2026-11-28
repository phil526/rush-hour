// Title screen pictures: node scripts/title.mjs [width] [height]
// Saves shots/title-<w>x<h>.png (the finished title screen) and shots/logo-<n>.png, the logo's entrance frozen
// at six moments (a storyboard to hold against art sheet 20). Serves dist/, so run `npm run build` first.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const [W = '390', H = '844'] = process.argv.slice(2);
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.resolve('dist/index.html')).pipe(res);
}).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: +W < 700, isMobile: +W < 700 });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
await page.goto(`http://localhost:${server.address().port}/?test&seed=${process.env.SEED || 7}`);
await page.waitForFunction(() => window.__ldn && window.__ldn.state === 'menu' && window.__ldn.cyclist.modelShown, null, { timeout: 40000 });
await page.waitForTimeout(+(process.env.SETTLE || 6000));
fs.mkdirSync('shots', { recursive: true });
/** Freeze every animation of the logo at `t` milliseconds after the entrance began. */
await page.evaluate(() => { const f = document.querySelector('.fps'); if (f) f.style.display = 'none'; });
const at = t => page.evaluate(ms => { for (const a of document.querySelector('.logo-svg').getAnimations({ subtree: true })) { a.pause(); a.currentTime = ms; } }, t);
await at(4000);
await page.screenshot({ path: `shots/title-${W}x${H}.png` });
if (!process.env.NOLOGO) {
  const times = [120, 420, 640, 960, 1080, 1500];
  for (let i = 0; i < times.length; i++) {
    await at(times[i]);
    const box = await page.locator('.logo').boundingBox();
    await page.screenshot({ path: `shots/logo-${i + 1}.png`, clip: { x: 0, y: Math.max(0, box.y - 30), width: +W, height: Math.min(+H, box.height + 80) } });
  }
}
const info = await page.evaluate(() => { const g = window.__ldn; return { err: g.lastError, calls: g.perf.drawCalls, tris: g.perf.triangles, slide: +g.world.bike.slide.toFixed(2), chasers: g.world.traffic.vehicles.filter(v => v.chaser).length }; });
console.log('title', JSON.stringify(info), errors.length ? '\nERRORS:\n' + errors.join('\n') : '');
await browser.close(); server.close();
