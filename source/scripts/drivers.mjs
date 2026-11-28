// Close-up pictures of the angry drivers for checking their models: node scripts/drivers.mjs [size]
// Opens the home screen, where a taxi, a van and a bus chase the rider with their drivers leaning out the whole
// time, hides the menu, and photographs each driver from three sides into shots/driver-<kind>-<view>.png and one
// contact sheet, shots/drivers-sheet.png. Environment: DSF=2 (sharper), MODELS=0 (the code-made drivers),
// KINDS=taxi,van (only some of them). Run `npm run build` first.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const S = +(process.argv[2] || 480);
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.resolve('dist/index.html')).pipe(res);
}).listen(0);

// camera and target measured from the driver's window sill, in the vehicle's own space (front is -Z, +X is out of the window)
const VIEWS = {
  quarter: [[2.3, 0.75, -3.0], [0.25, 0.35, 0], 30],
  side: [[4.2, 0.45, -0.2], [0.2, 0.35, 0], 30],
  front: [[0.5, 0.6, -4.6], [0.2, 0.35, 0], 30],
  back: [[2.0, 1.0, 3.4], [0.2, 0.3, 0], 30],
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: S, height: S }, deviceScaleFactor: +(process.env.DSF || 1) });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
await page.goto(`http://localhost:${server.address().port}/?test&seed=${process.env.SEED || 5}${process.env.MODELS === '0' ? '&models=0' : ''}`);
await page.waitForFunction(() => window.__ldn && window.__ldn.frames > 5, null, { timeout: 30000 });
if (process.env.MODELS === '0') await page.evaluate(() => { const g = window.__ldn; if (g.assets.useModels) { g.assets.useModels = false; g.entities.rebuild(); } });
await page.waitForFunction(() => [...window.__ldn.entities.vehicleViews.values()].some(v => v.obj.userData.rig && v.obj.userData.rig.out > 0.9), null, { timeout: 30000 });
const kinds = await page.evaluate(() => {
  for (const el of document.body.children) if (el.tagName !== 'CANVAS' && !el.querySelector('canvas')) el.style.display = 'none';
  for (const el of document.querySelectorAll('.ui, .hud, .menu, .screen, .fps')) el.style.display = 'none';
  const g = window.__ldn, ctl = g.camera, cam = g.renderer.camera;
  window.__view = null;
  const viewOf = kind => { for (const veh of g.world.traffic.vehicles) if (veh.kind === kind) return g.entities.vehicleViews.get(veh.id); };
  ctl.update = () => {
    const v = window.__view; if (!v) return;
    const view = viewOf(v.kind); if (!view) return;
    const rig = view.obj.userData.rig;
    rig.bubble.visible = false;
    view.obj.updateMatrixWorld(true);
    const out = Math.sign(rig.root.position.x) || 1;   // the passenger's window is on the other side
    const at = p => rig.root.position.clone().add({ x: p[0] * out, y: p[1], z: p[2] }).applyMatrix4(view.obj.matrixWorld);
    const e = at(v.eye), t = at(v.target);
    cam.position.copy(e); cam.lookAt(t);
    cam.fov = v.fov; cam.updateProjectionMatrix();
  };
  return g.world.traffic.vehicles.map(v => v.kind);
});
console.log('chasing:', kinds.join(', '));
fs.mkdirSync('shots', { recursive: true });
const rows = [];
const want = process.env.KINDS ? process.env.KINDS.split(',') : ['taxi', 'van', 'bus', 'car'];
for (const kind of want) {
  if (!kinds.includes(kind)) continue;
  const files = [];
  for (const [name, v] of Object.entries(VIEWS)) {
    await page.evaluate(view => { window.__view = view; }, { kind, eye: v[0], target: v[1], fov: v[2] });
    await page.waitForTimeout(900);
    const f = `shots/driver-${kind}-${name}.png`;
    await page.screenshot({ path: f });
    files.push(f);
  }
  rows.push(files);
  const info = await page.evaluate(kind => {
    const g = window.__ldn;
    for (const veh of g.world.traffic.vehicles) if (veh.kind === kind) { const rig = g.entities.vehicleViews.get(veh.id).obj.userData.rig; return { who: rig.who, model: !!rig.model, triangles: rig.model ? rig.model.triangles : 0 }; }
  }, kind);
  console.log(kind, JSON.stringify(info));
}
try {
  execFileSync('python3', ['-c', `
from PIL import Image
import sys, json
rows=json.loads(sys.argv[2])
ims=[[Image.open(f) for f in r] for r in rows]
w=max(sum(i.width for i in r) for r in ims); h=sum(max(i.height for i in r) for r in ims)
sheet=Image.new('RGB',(w,h)); y=0
for r in ims:
    x=0
    for i in r: sheet.paste(i,(x,y)); x+=i.width
    y+=max(i.height for i in r)
sheet.save(sys.argv[1])`, 'shots/drivers-sheet.png', JSON.stringify(rows)]);
  console.log('shots/drivers-sheet.png');
} catch (e) { console.log(String(e).slice(0, 300)); }
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
await browser.close(); server.close();
