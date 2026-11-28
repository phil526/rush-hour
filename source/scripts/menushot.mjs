// A picture of the start screen as a phone shows it: node scripts/menushot.mjs [out.png]
// Run `npm run build` first. Waits for the 3D rider to load and for him to be looking at the camera.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const out = process.argv[2] || 'shots/menu.png';
const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); fs.createReadStream(path.resolve('dist/index.html')).pipe(r); }).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
page.on('pageerror', e => console.log('page error:', e.message));
await page.goto(`http://localhost:${server.address().port}/?test&seed=5`);
await page.waitForFunction(() => window.__ldn && window.__ldn.state === 'menu' && window.__ldn.cyclist.look > 0.9, null, { timeout: 60000 });
if (process.env.MODELS === '0') await page.evaluate(() => { window.__ldn.cyclist.useModel = false; });
else await page.waitForFunction(() => window.__ldn.cyclist.modelShown, null, { timeout: 30000 }).catch(() => console.log('the 3D rider did not load'));
await page.evaluate(() => { const f = document.querySelector('.fps'); if (f) f.style.display = 'none'; });
await page.waitForTimeout(1500);
await page.screenshot({ path: out });
console.log(out);
await browser.close(); server.close();
