// Close-up pictures of the rider for checking the model: node scripts/rider.mjs [size]
// Environment: DSF=2 (sharper), SEED, MODELS=0 (the code-made placeholder), POSE=crouch|stand|tuck|crash.
// Opens the start screen, hides the menu, and photographs him from five sides into shots/rider-<view>.png
// (and shots/rider-sheet.png when Python with Pillow is available). Run `npm run build` first.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const S = +(process.argv[2] || 520);
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.resolve('dist/index.html')).pipe(res);
}).listen(0);

// camera and target in the rider's own space (front is -Z), then field of view; `menu` keeps the start-screen head turn
const VIEWS = {
  face: [[0.0, 1.54, -1.25], [0, 1.54, -0.05], 30, false],
  quarter: [[0.75, 1.6, -1.05], [0, 1.54, -0.05], 30, false],
  profile: [[1.3, 1.52, -0.05], [0, 1.5, -0.03], 30, false],
  behind: [[0.35, 1.75, 1.25], [0, 1.45, 0], 30, false],
  front: [[1.3, 1.35, -2.7], [0, 0.85, -0.05], 36, true],
  side: [[2.9, 1.1, -0.1], [0, 0.85, -0.05], 36, false],
  back: [[0.7, 2.0, 2.7], [0, 0.95, 0], 36, false],
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: S, height: S }, deviceScaleFactor: +(process.env.DSF || 1) });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
await page.goto(`http://localhost:${server.address().port}/?test&seed=${process.env.SEED || 5}`);
await page.waitForFunction(() => window.__ldn && window.__ldn.frames > 5, null, { timeout: 30000 });
// the 3D rider takes a moment to load; MODELS=0 photographs the code-made placeholder instead
if (process.env.MODELS === '0') await page.evaluate(() => { window.__ldn.cyclist.useModel = false; });
else await page.waitForFunction(() => window.__ldn.cyclist.modelShown, null, { timeout: 30000 }).catch(() => console.log('the 3D rider did not load: photographing the placeholder'));
await page.evaluate(() => {
  for (const el of document.body.children) if (el.tagName !== 'CANVAS' && !el.querySelector('canvas')) el.style.display = 'none';
  for (const el of document.querySelectorAll('.ui, .hud, .menu, .screen, .fps')) el.style.display = 'none';
  const g = window.__ldn, ctl = g.camera, cam = g.renderer.camera;
  window.__view = null;
  ctl.update = () => {
    const v = window.__view; if (!v) return;
    const root = g.cyclist.root, a = root.rotation.y, c = Math.cos(a), s = Math.sin(a);
    const w = p => [root.position.x + p[0] * c + p[2] * s, root.position.y + p[1], root.position.z - p[0] * s + p[2] * c];
    const e = w(v[0]), t = w(v[1]);
    cam.position.set(e[0], e[1], e[2]); cam.lookAt(t[0], t[1], t[2]);
    cam.fov = v[2]; cam.updateProjectionMatrix();
    ctl.menuMode = v[3];
  };
});
// POSE=crouch|stand|tuck|crash holds one of the animation poses, to check it on the model
if (process.env.POSE) await page.evaluate(pose => {
  const c = window.__ldn.cyclist, update = c.update.bind(c);
  c.update = (p, bike, anim, ...rest) => {
    const a = Object.create(anim);
    Object.defineProperties(a, { crouch: { value: pose === 'crouch' ? 1 : 0 }, stand: { value: pose === 'stand' || pose === 'tuck' ? 1 : 0 }, tuck: { value: pose === 'tuck' ? 1 : 0 }, crash: { value: pose === 'crash' ? 1 : 0 } });
    update(p, bike, a, ...rest);
  };
}, process.env.POSE);
fs.mkdirSync('shots', { recursive: true });
const files = [];
for (const [name, v] of Object.entries(VIEWS)) {
  await page.evaluate(view => { window.__view = view; }, v);
  await page.waitForTimeout(name === 'face' || name === 'side' ? 1600 : 900);
  const f = `shots/rider-${name}.png`;
  await page.screenshot({ path: f });
  files.push(f);
}
try {
  execFileSync('python3', ['-c', `
from PIL import Image
import sys
ims=[Image.open(f) for f in sys.argv[1:]]
w=sum(i.width for i in ims); h=max(i.height for i in ims)
sheet=Image.new('RGB',(w,h)); x=0
for i in ims: sheet.paste(i,(x,0)); x+=i.width
sheet.save('shots/rider-sheet.png')`, ...files]);
  console.log('shots/rider-sheet.png');
} catch { console.log(files.join(' ')); }
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
await browser.close(); server.close();
