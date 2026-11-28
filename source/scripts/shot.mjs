// Screenshot helper: node scripts/shot.mjs <name> [query] [width] [height] [waitMs] [--keys=ArrowUp,..]
// Serves dist/ itself, so run `npm run build` first.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const [name = 'shot', query = '', W = '390', H = '844', wait = '2500'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const dist = path.resolve('dist');
const server = http.createServer((req, res) => {
  const file = path.join(dist, 'index.html');
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
await page.goto(`http://localhost:${port}/?test&${query}`);
await page.waitForTimeout(+wait);
const info = await page.evaluate(() => { const g = window.__ldn; return g ? { state: g.state, frames: g.frames, err: g.lastError, fps: g.perf.fps, calls: g.perf.drawCalls, tris: g.perf.triangles, s: g.world.player.s, hearts: g.world.player.hearts, models: [...g.assets.status.entries()], assetErrors: g.assets.errors } : null; });
await page.screenshot({ path: `shots/${name}.png` });
console.log(JSON.stringify(info), errors.length ? '\nERRORS:\n' + errors.join('\n') : '');
await browser.close(); server.close();
