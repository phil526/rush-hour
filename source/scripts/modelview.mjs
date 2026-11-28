// Photograph a GLB from several sides, to check a generated or Blender model
// before it goes into the game.
//
//   node scripts/modelview.mjs <file.glb> [out.png] [size] [texture.jpg]
//
// Writes one contact sheet: front, three-quarter, side, back, and a close-up
// of the top quarter (the head, for a character). Also prints the bone names
// and the bounding box.

import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const file = path.resolve(process.argv[2]);
const out = process.argv[3] || 'shots/modelview.png';
const S = +(process.argv[4] || 512);
const TEX = process.argv[5] ? path.resolve(process.argv[5]) : null;   // optional separate texture (as the game loads it)
const root = path.resolve('.');
const TYPES = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png' };

const PAGE = `<!doctype html><html><body style="margin:0;background:#dfe3ea">
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const S = ${S}, VIEWS = [0, 0.7, 1.5708, 3.1416, 0, 0.6];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(S * VIEWS.length, S); renderer.setScissorTest(true);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe3ea);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); scene.add(sun);
const gltf = await new GLTFLoader().loadAsync('/__model.glb');
if (${TEX ? 'true' : 'false'}) {
  const tex = await new THREE.TextureLoader().loadAsync('/__texture');
  tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace;
  gltf.scene.traverse(o => { if (o.isMesh) o.material = new THREE.MeshLambertMaterial({ map: tex }); });
}
scene.add(gltf.scene); gltf.scene.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(gltf.scene), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
const bones = []; let tris = 0; const meshes = [];
gltf.scene.traverse(o => { if (o.isBone) bones.push(o.name); if (o.isMesh) { tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; meshes.push(o.name + (o.isSkinnedMesh ? ' (skinned)' : '')); } });
const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
VIEWS.forEach((a, i) => {
  const close = i >= 4;
  const h = close ? size.y * 0.3 : size.y * 1.1, cy = close ? box.max.y - size.y * 0.13 : mid.y;
  const dist = h / 2 / Math.tan((30 * Math.PI) / 360);
  cam.position.set(mid.x + Math.sin(a) * dist, cy, mid.z + Math.cos(a) * dist); cam.lookAt(mid.x, cy, mid.z);
  renderer.setViewport(i * S, 0, S, S); renderer.setScissor(i * S, 0, S, S); renderer.render(scene, cam);
});
window.__info = { bones, tris, meshes, min: box.min.toArray(), max: box.max.toArray(), animations: gltf.animations.map(a => a.name + ' ' + a.duration.toFixed(2)) };
window.__done = true;
</script></body></html>`;

const server = http.createServer((q, r) => {
  const url = q.url.split('?')[0];
  if (url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(PAGE); return; }
  const p = url === '/__model.glb' ? file : url === '/__texture' ? TEX : path.join(root, url);
  if (!p || (!p.startsWith(root) && p !== file && p !== TEX)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); } });
}).listen(0);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: S * 6, height: S } });
page.on('pageerror', e => console.log('page error:', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction(() => window.__done, null, { timeout: 120000 });
console.log(JSON.stringify(await page.evaluate(() => window.__info), null, 1));
await page.locator('canvas').screenshot({ path: out });
console.log(out);
await browser.close(); server.close();
