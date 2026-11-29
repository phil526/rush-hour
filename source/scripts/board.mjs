// Pictures of the leaderboard (0.13.0): the home screen with its new button, the table, entering initials and the
// game over screen, at phone, desktop and television sizes. Usage: node scripts/board.mjs   (after npm run build)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const file = path.resolve(process.argv[2] || 'dist/index.html');
const server = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); fs.createReadStream(file).pipe(res); }).listen(0);
const base = `http://localhost:${server.address().port}/`;
fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const XBOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0';
const sizes = [
  ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['desktop', { viewport: { width: 1280, height: 720 } }],
  ['tv', { viewport: { width: 1920, height: 1080 }, userAgent: XBOX }],
];
const only = process.env.ONLY;
for (const [name, opts] of sizes) {
  if (only && only !== name) continue;
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto(base + '?test&seed=5&quality=low');
  await page.waitForFunction(() => window.__ldn && window.__ldn.state === 'menu' && window.__ldn.frames > 2, null, { timeout: 60000 });
  await page.waitForTimeout(3200);                    // the logo's entrance
  await page.screenshot({ path: `shots/board-${name}-menu.png` });
  await page.locator('.screen.menu [data-a=board]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `shots/board-${name}-table.png` });
  await page.locator('.screen:not(.hidden) [data-a=back]').click();
  // a run that ends on 13,370 points: fifth on the house table
  await page.evaluate(() => { const g = window.__ldn; g.startRun(); g.world.collisions.test = () => null; g.world.score.score = 13370; g.world.score.distance = 842; g.world.score.coins = 57; g.world.score.tricks = 9; g.endRun(); });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `shots/board-${name}-initials.png` });
  await page.locator('.screen:not(.hidden) [data-a=ok]').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `shots/board-${name}-over.png` });
  // and one that does not make it
  await page.evaluate(() => { const g = window.__ldn; g.startRun(); g.world.collisions.test = () => null; g.world.score.score = 420; g.world.score.distance = 61; g.endRun(); });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `shots/board-${name}-missed.png` });
  await ctx.close();
}
await browser.close(); server.close();
console.log('pictures in shots/board-*.png');
