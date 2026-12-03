// Scene screenshots for checking a particular moment: node scripts/scene.mjs <scene> [width] [height]
// Freezes the simulation when the moment arrives (the views keep animating) and saves shots/scene-<scene>.png.
// Serves dist/ itself, so run `npm run build` first. DSF=2 gives a sharper picture (and a much slower run).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const [scene = 'rush', W = '390', H = '844'] = process.argv.slice(2);
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(path.resolve('dist/index.html')).pipe(res);
}).listen(0);

// each scene: set-up run once, then a test run every simulation step; when it returns true the world freezes
const SCENES = {
  rush: { setup: w => {}, when: w => { if (w.player.s > 330 && !w.__r) { w.__r = 1; w.powerups.activate('rush'); } return w.__r && w.powerups.time.rush < 3.2; } },
  fast: { setup: w => { w.score.distance = 4000; }, when: w => w.player.s > 260 && w.player.speed > 30 },
  pickup: { setup: w => {}, when: w => w.powerups.pickups.some(k => k.s - w.player.s < 16 && k.s - w.player.s > 10) },
  oncoming: { setup: w => { w.traffic.zones.unshift({ a: 0, b: 6000 }); }, when: w => w.traffic.vehicles.some(v => v.s - w.player.s < 24 && v.s - w.player.s > 15) },
  oncomingFar: { setup: w => { w.traffic.zones.unshift({ a: 0, b: 6000 }); }, when: w => w.traffic.vehicles.some(v => v.s - w.player.s < 50 && v.s - w.player.s > 38) },
  stopped: { setup: w => {}, when: w => w.obstacles.active.some(o => o.angry && o.s - w.player.s < 13 && o.s - w.player.s > 8) },
  all: { setup: w => {}, when: w => { if (w.player.s > 200 && !w.__r) { w.__r = 1; for (const k of ['magnet', 'shield', 'double']) w.powerups.activate(k); } return w.__r && w.player.s > 260; } },
  crossing: { setup: w => {}, when: w => w.pedestrians.pedestrians.some(q => q.state === 'dodge' && q.hop > 0.35) },
  crossingFar: { setup: w => {}, when: w => w.pedestrians.pedestrians.some(q => q.shouting && q.s - w.player.s < 30 && q.s - w.player.s > 22) },
  // 0.7.0: skids, ramp tricks and angry people. `hold` patches the rider's input (brake held, no lane changes).
  brakeSkid: { setup: w => { const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => st(dt, w.__b ? { ...i, brake: true, left: false, right: false, jump: false } : i, c); }, when: w => { if (w.player.s > 150 && w.player.grounded) w.__b = 1; return w.__b && Math.abs(w.bike.slide) > 0.44 && w.bike.footDown > 0.9; } },
  flip: { setup: w => { const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => st(dt, w.__r ? { ...i, left: false, right: false, jump: false, crouch: false } : i, c); }, when: w => { if (w.player.s > 150 && !w.__r && w.player.grounded) { w.__r = 1; w.obstacles.place('ramp', w.player.s + 22, w.player.lane); } return w.player.trick === 'backflip' && w.player.trickProgress > 0.36; } },
  superman: { setup: w => { w.player.rampCycle = 1; const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => st(dt, w.__r ? { ...i, left: false, right: false, jump: false, crouch: false } : i, c); }, when: w => { if (w.player.s > 150 && !w.__r && w.player.grounded) { w.__r = 1; w.obstacles.place('ramp', w.player.s + 22, w.player.lane); } return w.player.trick === 'superman' && w.player.trickProgress > 0.5; } },
  landSkid: { setup: w => { const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => st(dt, w.__r ? { ...i, left: false, right: false, jump: false, crouch: false } : i, c); }, when: w => { if (w.player.s > 150 && !w.__r && w.player.grounded) { w.__r = 1; w.obstacles.place('ramp', w.player.s + 22, w.player.lane); } if (w.__r && !w.player.grounded && w.player.fromRamp) w.__air = 1; return w.__air && w.player.grounded && Math.abs(w.bike.slide) > 0.3; } },
  crashSkid: { setup: w => {}, when: w => { if (w.player.s > 150 && !w.__r && w.player.grounded) { w.__r = 1; w.player.hearts = 1; w.player.invulnerable = 0; w.player.hurt('test'); } return w.__r && w.player.crashTime > 0.5; } },
  pedal: { setup: w => { const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => st(dt, w.__b ? { ...i, pedal: true, brake: false } : i, c); }, when: w => { if (w.player.s > 150 && w.player.grounded) w.__b = 1; return w.__b && w.bike.sprint > 0.95 && w.player.grounded && Math.abs(Math.sin(w.bike.crankAngle)) > 0.9 && w.player.s > 200; } },
  busStop: { setup: w => {}, when: w => w.pedestrians.stops.some(st => st.s - w.player.s < 15 && st.s - w.player.s > 11) },
  // the bus stop soaking: `soak0` is the moment the wave lands (use SETTLE=250 so the water and the points are still on screen), `soak` and `soak2` are the queue's jump
  soak0: { setup: w => { const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => { const near = w.pedestrians.stops.some(b => b.s - w.player.s < 60 && b.s - w.player.s > -6); if (near) { w.player.lane = 0; i = { ...i, left: false, right: false, jump: false, crouch: false, brake: false }; const a = w.obstacles.active; for (let k = a.length - 1; k >= 0; k--) if (a[k].lane === 0 && a[k].def.id !== 'gutter' && a[k].s - w.player.s < 70) a.splice(k, 1); } st(dt, i, c); }; }, when: w => w.pedestrians.stops.some(b => b.soaked) },
  soak: { setup: w => { const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => { const near = w.pedestrians.stops.some(b => b.s - w.player.s < 60 && b.s - w.player.s > -6); if (near) { w.player.lane = 0; i = { ...i, left: false, right: false, jump: false, crouch: false, brake: false }; const a = w.obstacles.active; for (let k = a.length - 1; k >= 0; k--) if (a[k].lane === 0 && a[k].def.id !== 'gutter' && a[k].s - w.player.s < 70) a.splice(k, 1); } st(dt, i, c); }; }, when: w => w.pedestrians.pedestrians.some(q => q.state === 'soaked' && q.hop > 0.2 && q.hop < 0.9) },
  soak2: { setup: w => { const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => { const near = w.pedestrians.stops.some(b => b.s - w.player.s < 60 && b.s - w.player.s > -6); if (near) { w.player.lane = 0; i = { ...i, left: false, right: false, jump: false, crouch: false, brake: false }; const a = w.obstacles.active; for (let k = a.length - 1; k >= 0; k--) if (a[k].lane === 0 && a[k].def.id !== 'gutter' && a[k].s - w.player.s < 70) a.splice(k, 1); } st(dt, i, c); }; }, when: w => w.pedestrians.pedestrians.some(q => q.state === 'soaked' && q.hop > 0.45 && q.hop < 0.9) },
  angry: { setup: w => {}, when: w => w.pedestrians.pedestrians.some(q => q.shouting && q.state === 'stand' && q.s - w.player.s < 7.5 && q.s - w.player.s > 4) },
  // 0.11.0: a line of coins close to the camera, to look at their polished finish
  coins: { setup: w => {}, when: w => w.player.s > 60 && w.coins.active.filter(c => c.s - w.player.s > 3 && c.s - w.player.s < 14).length >= 3 },
  // 0.13.0: the things in the road that cost a heart (pothole, missing manhole cover, open drain) beside a harmless puddle, to compare how they read
  hazards: { setup: w => {}, when: w => { if (w.player.s > 150 && !w.__r && w.player.grounded) { w.__r = w.player.s; w.collisions.test = () => null; w.obstacles.place('pothole', w.__r + 24, 0); w.obstacles.place('puddle', w.__r + 24, 1); w.obstacles.place('manhole', w.__r + 24, 2); w.obstacles.place('drain', w.__r + 33, 1); } return w.__r && w.player.s > w.__r + 12; } },
  hazardsFar: { setup: w => {}, when: w => { if (w.player.s > 150 && !w.__r && w.player.grounded) { w.__r = w.player.s; w.collisions.test = () => null; w.obstacles.place('pothole', w.__r + 44, 0); w.obstacles.place('puddle', w.__r + 44, 1); w.obstacles.place('manhole', w.__r + 44, 2); w.obstacles.place('drain', w.__r + 56, 1); } return w.__r && w.player.s > w.__r + 12; } },
  smash: { setup: w => {}, when: w => { if (w.player.s > 200 && !w.__r) { w.__r = 1; w.powerups.activate('rush'); w.obstacles.place('skip', w.player.s + 20, w.player.lane); w.__n = w.score.smashes; } return w.__r && w.score.smashes > w.__n; } },
  // one for each kind of street (and the railway bridge), for looking over the street art
  ...Object.fromEntries(['highstreet', 'lock', 'terrace', 'canal', 'market'].map(t => ['street-' + t, {
    setup: new Function('w', `const step = w.step.bind(w); w.step = (dt, i) => { w.road.theme = '${t}'; w.road.themeLeft = 9; step(dt, i); if (w.path.chunkAt(w.player.s + 4).theme !== '${t}') { step(dt, i); step(dt, i); step(dt, i); } };`),
    when: new Function('w', `const c = w.path.chunkAt(w.player.s + 4), d = w.path.chunkAt(w.player.s + 60); return w.player.s > 40 && c.theme === '${t}' && d.theme === '${t}' && w.player.s - c.s0 > 6;`) }])),
  // 0.15.0: the districts. `at` freezes at AT metres (nothing can hurt the rider on the way); use QUERY=district=city to start elsewhere.
  at: { setup: w => { w.collisions.test = () => null; }, when: new Function('w', `return w.player.s > ${+(process.env.AT || 120)};`) },
  // the same, pedalling flat out all the way (much quicker to reach a far place)
  atFast: { setup: w => { w.collisions.test = () => null; w.difficulty.cruiseSpeed = () => 34; }, when: new Function('w', `return w.player.s > ${+(process.env.AT || 120)};`) },
  bridgeJump: { setup: w => { w.collisions.test = () => null; w.difficulty.cruiseSpeed = () => 30; const st = w.player.step.bind(w.player); w.player.step = (dt, i, c) => st(dt, { ...i, jump: false, crouch: false, brake: false }, c); }, when: w => !w.player.grounded && w.player.fromRamp && w.player.y > 2.6 && w.path.chunkAt(w.player.s).theme === 'crossing' },
  lion: { setup: w => { w.collisions.test = () => null; w.difficulty.cruiseSpeed = () => 30; }, when: w => w.pedestrians.pedestrians.some(q => q.type === 'lion' && q.s - w.player.s < 24 && q.s - w.player.s > 14) },
  courier: { setup: w => { w.collisions.test = () => null; }, when: w => w.life.couriers.some(c => c.state === 'race' && c.timer < 2.6) },
  pigeons: { setup: w => { w.collisions.test = () => null; }, when: w => w.life.flocks.some(f => f.up > 0.35 && f.up < 0.6) },
  bankers: { setup: w => { w.collisions.test = () => null; }, when: w => w.pedestrians.stops.some(st => st.kind === 'bankers' && st.s - w.player.s < 15 && st.s - w.player.s > 11) },
  dasher: { setup: w => { w.collisions.test = () => null; }, when: w => w.pedestrians.pedestrians.some(q => q.type === 'banker' && q.state !== 'queue' && q.state !== 'wait' && q.s - w.player.s < 16 && q.s - w.player.s > 9) },
  statue: { setup: w => { w.collisions.test = () => null; }, when: w => w.pedestrians.pedestrians.some(q => q.type === 'statue' && q.s - w.player.s < 13 && q.s - w.player.s > 8) },
  load: { setup: w => { w.collisions.test = () => null; }, when: w => w.obstacles.active.some(o => o.def.id === 'load' && o.s - w.player.s < 17 && o.s - w.player.s > 11) },
  // passing under a crane's load in its own lane (the rider is put there): just under it, and as the camera reaches it
  loadUnder: { setup: w => { w.collisions.test = () => null; }, when: w => { const p = w.player, o = w.obstacles.active.find(o => o.def.id === 'load' && o.s - p.s < 25 && p.s - o.s < 8); if (o) { p.lane = o.lane; p.x = o.x; } return !!o && p.s - o.s > 0.2; } },
  loadPast: { setup: w => { w.collisions.test = () => null; }, when: w => { const p = w.player, o = w.obstacles.active.find(o => o.def.id === 'load' && o.s - p.s < 25 && p.s - o.s < 8); if (o) { p.lane = o.lane; p.x = o.x; } return !!o && p.s - o.s > 4.0; } },
  pedicab: { setup: w => { w.collisions.test = () => null; }, when: w => w.obstacles.active.some(o => o.def.id === 'pedicab' && o.s - w.player.s < 13 && o.s - w.player.s > 8) },
  'street-bridge': { setup: w => {}, when: w => { const c = w.path.chunkAt(w.player.s + 26); return c.feature === 'bridge' && w.player.s + 26 - c.s0 > 18; } },
};
const sc = SCENES[scene];
if (!sc) { console.error('scenes: ' + Object.keys(SCENES).join(', ')); process.exit(1); }

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +(process.env.DSF || 1) });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
await page.goto(`http://localhost:${server.address().port}/?test&autostart&bot&seed=${process.env.SEED || 5}${process.env.QUERY ? '&' + process.env.QUERY : ''}`);
await page.waitForFunction(() => window.__ldn && window.__ldn.state === 'playing', null, { timeout: 30000 });
// HOLD=n: after the moment is reached, draw n more frames and then stop the picture dead (the page's animations too),
// so short-lived things such as water, sparks and the points pop-up are still there when the screenshot is taken.
await page.evaluate(([setup, when, hold]) => {
  const g = window.__ldn, w = g.world;
  (0, eval)('(' + setup + ')')(w);
  const test = (0, eval)('(' + when + ')');
  const step = w.step.bind(w);
  const stopPicture = () => {
    let n = hold; const tick = g.tick.bind(g);
    g.tick = now => { if (n > 0) { n--; tick(now); if (n === 0) document.getAnimations().forEach(a => a.pause()); } };
  };
  w.step = (dt, input) => { if (w.__frozen) return; step(dt, input); if (test(w)) { w.__frozen = true; if (hold) stopPicture(); } };
}, [sc.setup.toString(), sc.when.toString(), +(process.env.HOLD || 0)]);
let ok = true;
try { await page.waitForFunction(() => window.__ldn.world.__frozen, null, { timeout: +(process.env.WAIT || 90000) }); } catch { ok = false; }
await page.waitForTimeout(+(process.env.SETTLE || 900));
await page.evaluate(() => { const f = document.querySelector('.fps'); if (f) f.style.display = 'none'; });
fs.mkdirSync('shots', { recursive: true });
await page.screenshot({ path: `shots/scene-${process.env.NAME || scene}.png` });
const info = await page.evaluate(() => { const g = window.__ldn; return { s: Math.round(g.world.player.s), speed: g.world.player.speed.toFixed(1), hearts: g.world.player.hearts, district: g.world.district, lap: g.world.lap, painted: g.renderer.district, err: g.lastError, calls: g.perf.drawCalls, tris: g.perf.triangles }; });
console.log(scene, ok ? 'reached' : 'TIMED OUT', JSON.stringify(info), errors.length ? '\nERRORS:\n' + errors.join('\n') : '');
await browser.close(); server.close();
