// Browser checks for the built game (run `npm run build` first, then `npm run e2e`).
// Drives the real page with keyboard, mouse and touch and reads game state
// through the ?test hook. Screenshots go to shots/. Uses software rendering,
// so frame rates here say nothing about real devices.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const file = path.resolve(process.argv[2] || 'dist/index.html');
const server = http.createServer((req, res) => {
  // E2E_CSP=1 serves the page under a strict policy like the one a Claude artifact runs in
  const headers = { 'content-type': 'text/html; charset=utf-8' };
  if (process.env.E2E_CSP) headers['content-security-policy'] = "default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self'";
  res.writeHead(200, headers);
  fs.createReadStream(file).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
fs.mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let passed = 0, failed = 0;
const errors = [];
const check = (name, ok, detail = '') => { if (ok) { passed++; console.log('  ok   ' + name); } else { failed++; console.log('  FAIL ' + name + (detail ? '  -> ' + detail : '')); } };
// ONLY=text runs just the sections whose title contains that text (for re-running what failed)
const section = title => { const on = !process.env.ONLY || title.toLowerCase().includes(process.env.ONLY.toLowerCase()); if (on) console.log(title); return on; };
const G = (page, fn, arg) => page.evaluate(fn, arg);
const state = page => G(page, () => window.__ldn.state);
const P = page => G(page, () => { const p = window.__ldn.world.player; return { lane: p.lane, y: p.y, grounded: p.grounded, crouching: p.crouching, braking: p.braking, hearts: p.hearts, trick: p.trick, s: p.s, alive: p.alive }; });
const until = async (page, fn, ms = 6000, arg) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
const noCollide = page => G(page, () => { window.__ldn.world.collisions.test = () => null; });
async function open(ctx, query = '') {
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  await page.goto(base + '?test&' + query);
  await until(page, () => window.__ldn && window.__ldn.state !== 'boot' && window.__ldn.frames > 2, 20000);
  return page;
}

// ------------------------------------------------------------ desktop
if (section('Desktop (1280x720, keyboard and mouse)')) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await open(ctx, 'seed=11');
  check('boots to the main menu', await state(page) === 'menu');
  check('menu shows logo and Play', await page.locator('.logo').isVisible() && await page.locator('[data-a=play]').isVisible());
  const assets = await G(page, async () => { const g = window.__ldn; await g.assets.preload(); return { status: [...g.assets.status.entries()], errors: g.assets.errors }; });
  const want = ['LDN_Vehicle_Bus_DoubleDecker', 'LDN_Vehicle_Taxi_Black', 'LDN_Vehicle_Van_Delivery', 'LDN_Vehicle_Car_Hatchback', 'LDN_Vehicle_BMX', 'LDN_Kit_Street', 'LDN_Kit_Obstacles', 'LDN_Kit_Pickups',
    ...['Commuter', 'Shopper', 'Tourist', 'Jogger', 'Granny', 'Builder', 'Student', 'Chef'].map(n => 'LDN_Pedestrian_' + n)];
  check('all 16 Blender GLB files loaded', want.every(w => assets.status.some(([id, st]) => id === w && st === 'production')) && assets.errors.length === 0, JSON.stringify(assets));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/desktop-menu.png' });

  await page.click('[data-a=how]');
  check('How to play opens', await page.getByText('Bunny hop, trick in the air').isVisible());
  await page.screenshot({ path: 'shots/desktop-how.png' });
  await page.click('.screen:not(.hidden) [data-a=back]');
  check('Back returns to the menu', await state(page) === 'menu' && await page.locator('[data-a=play]').isVisible());

  await page.click('[data-a=play]');
  check('Play starts a run', await state(page) === 'playing');
  await noCollide(page);
  check('HUD visible with 3 hearts', await page.locator('.hud').isVisible() && (await P(page)).hearts === 3);
  check('key reminder strip shown on desktop', await page.locator('.keys').isVisible() && !(await page.locator('.touch').isVisible()));

  await page.keyboard.press('ArrowLeft');
  check('Left arrow moves to the left lane', await until(page, () => window.__ldn.world.player.lane === 0));
  await page.keyboard.press('KeyD');
  check('D moves right', await until(page, () => window.__ldn.world.player.lane === 1));
  await page.keyboard.press('ArrowRight');
  check('Right arrow moves to the right lane', await until(page, () => window.__ldn.world.player.lane === 2));
  await page.keyboard.press('KeyA');
  await until(page, () => window.__ldn.world.player.lane === 1);
  await page.keyboard.press('Space');
  check('Space hops', await until(page, () => !window.__ldn.world.player.grounded && window.__ldn.world.player.y > 0.2));
  await page.keyboard.press('KeyW');
  check('W in the air starts a trick', await until(page, () => window.__ldn.world.player.trick !== null || window.__ldn.world.score.tricks > 0, 3000));
  await page.screenshot({ path: 'shots/desktop-air.png' });
  await until(page, () => window.__ldn.world.player.grounded);
  await page.keyboard.down('KeyS');
  check('S ducks', await until(page, () => window.__ldn.world.player.crouching));
  await page.keyboard.up('KeyS');
  await page.keyboard.down('ShiftLeft');
  check('Shift brakes while held', await until(page, () => window.__ldn.world.player.braking));
  await page.keyboard.up('ShiftLeft');
  check('brake releases', await until(page, () => !window.__ldn.world.player.braking));
  await page.keyboard.down('KeyF');
  check('F pedals faster while held', await until(page, () => { const w = window.__ldn.world; return w.player.sprinting && w.player.speed > w.difficulty.cruiseSpeed(w.score.distance) * 1.15; }, 6000));
  await page.keyboard.up('KeyF');
  check('pedalling stops when F is let go', await until(page, () => !window.__ldn.world.player.sprinting));
  check('key strip names the pedal key', (await page.locator('.keys').textContent()).includes('Pedal'));

  await page.keyboard.press('Escape');
  check('Esc pauses', await until(page, () => window.__ldn.state === 'paused') && await page.getByText('Paused').isVisible());
  const s0 = (await P(page)).s; await page.waitForTimeout(500);
  check('the world stands still while paused', (await P(page)).s === s0);
  await page.screenshot({ path: 'shots/desktop-pause.png' });
  await page.keyboard.press('Escape');
  check('Esc resumes', await until(page, () => window.__ldn.state === 'playing'));
  await page.click('.pause-btn');
  check('pause button pauses', await until(page, () => window.__ldn.state === 'paused'));

  // settings: sound, graphics, rebinding
  await page.click('.screen:not(.hidden) [data-a=settings]');
  await page.click('[data-set=sound][data-v="0"]');
  check('sound can be switched off', await G(page, () => window.__ldn.save.data.settings.sound === false && window.__ldn.audio.enabled === false));
  await page.click('[data-set=quality][data-v=low]');
  await page.click('[data-set=music][data-v="0"]');
  check('music can be switched off', await G(page, () => window.__ldn.save.data.settings.music === false && window.__ldn.audio.musicOn === false));
  await page.click('[data-set=music][data-v="1"]');
  await page.click('[data-set=speedfx][data-v="0"]');
  check('speed effects can be switched off', await G(page, () => { const g = window.__ldn; return g.save.data.settings.speedFx === false && g.effects.streaksOn === false && g.camera.tremble === false && document.querySelector('.hud').classList.contains('calm'); }));
  await page.click('[data-set=speedfx][data-v="1"]');
  check('graphics level changes', await G(page, () => window.__ldn.renderer.quality === 'low'));
  await page.click('[data-set=quality][data-v=high]');
  await page.click('[data-bind=left]');
  check('rebinding waits for a key', await page.getByText('Press a key…').isVisible());
  await page.keyboard.press('KeyJ');
  check('left is rebound to J', await G(page, () => JSON.stringify(window.__ldn.save.data.settings.bindings.left) === '["KeyJ"]'));
  await page.screenshot({ path: 'shots/desktop-settings.png' });
  await page.click('.screen:not(.hidden) [data-a=back]');
  check('Back returns to the pause menu', await state(page) === 'paused' && await page.locator('[data-a=resume]').isVisible());
  await page.click('[data-a=resume]');
  await until(page, () => window.__ldn.state === 'playing');
  await G(page, () => { window.__ldn.world.player.lane = 1; });
  await page.keyboard.press('KeyJ');
  check('the new key steers', await until(page, () => window.__ldn.world.player.lane === 0));
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await page.click('.screen:not(.hidden) [data-a=settings]');
  await page.click('[data-a=defaults]');
  check('controls reset to default', await G(page, () => window.__ldn.save.data.settings.bindings.left.includes('ArrowLeft')));
  await page.click('[data-set=sound][data-v="1"]');
  await page.click('.screen:not(.hidden) [data-a=back]');
  await page.click('[data-a=resume]');

  // auto pause when the window loses focus
  await G(page, () => window.dispatchEvent(new Event('blur')));
  check('losing focus pauses the game', await state(page) === 'paused');
  await page.click('[data-a=resume]');

  // three knocks end the run
  await G(page, () => { const w = window.__ldn.world; w.score.coins = 12; w.player.hurt('test'); w.player.invulnerable = 0; w.player.hurt('test'); });
  check('knocks remove hearts', (await P(page)).hearts === 1 && await page.locator('.hearts svg.lost').count() === 2);
  await G(page, () => { window.__ldn.world.score.score = 420; window.__ldn.world.player.invulnerable = 0; window.__ldn.world.player.hurt('test'); });
  check('third knock ends the run', await until(page, () => window.__ldn.state === 'gameover', 15000));
  check('game over shows score and Ride again', await page.getByText('Wiped out!').isVisible() && await page.getByText('RIDE AGAIN').isVisible());
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'shots/desktop-gameover.png' });
  const saved = await G(page, () => JSON.parse(localStorage.getItem('ldnrush.save.v1') || 'null'));
  check('run is saved (runs, coins, best)', !!saved && saved.totals.runs === 1 && saved.wallet >= 12 && saved.wallet === saved.totals.coins && saved.best.distance > 0, JSON.stringify(saved && saved.totals));
  await page.keyboard.press('Enter');
  check('Enter restarts with full hearts and zero score', await until(page, () => window.__ldn.state === 'playing') && (await P(page)).hearts === 3 && await G(page, () => window.__ldn.world.score.coins === 0));
  await page.keyboard.press('Escape');
  await page.click('.screen:not(.hidden) [data-a=menu]');
  check('Main menu returns to the menu and shows the best score', await state(page) === 'menu' && await page.locator('.best').getByText('Best').isVisible());
  await page.reload();
  await until(page, () => window.__ldn && window.__ldn.state === 'menu');
  check('best score survives a reload', await G(page, () => window.__ldn.save.data.best.distance > 0));
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

// ------------------------------------------------------------ phone
if (section('Phone (390x844 portrait, touch)')) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await open(ctx, 'seed=11');
  const cdp = await ctx.newCDPSession(page);
  const swipe = async (x0, y0, x1, y1) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 4; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 4, y: y0 + (y1 - y0) * i / 4 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'shots/phone-menu.png' });
  await page.tap('[data-a=play]');
  check('tapping Play starts a run', await until(page, () => window.__ldn.state === 'playing'));
  await noCollide(page);
  await G(page, () => { const e = window.__ev = { jump: 0, crouch: 0, lane: 0, trick: 0 }; const b = window.__ldn.events; b.on('jump', () => e.jump++); b.on('crouch', () => e.crouch++); b.on('laneChange', () => e.lane++); b.on('trick', () => e.trick++); });
  check('touch buttons shown, key strip hidden', await page.locator('.tbtn.brake').isVisible() && await page.locator('.tbtn.act').isVisible() && !(await page.locator('.keys').isVisible()));
  check('first-run swipe hint appears', await until(page, () => !!document.querySelector('.hint.lr.on'), 8000));
  await page.screenshot({ path: 'shots/phone-hint.png' });
  await swipe(200, 500, 90, 505);
  check('swipe left changes lane', await until(page, () => window.__ldn.world.player.lane === 0));
  await page.waitForTimeout(400);
  check('a long swipe moves one lane only', (await P(page)).lane === 0);
  await G(page, () => { window.__ldn.world.player.lane = 1; });
  await swipe(250, 500, 60, 508);
  await page.waitForTimeout(500);
  check('a very long swipe from the middle still moves one lane', (await P(page)).lane === 0);
  await swipe(150, 500, 260, 495);
  await page.waitForTimeout(400);
  check('swipe right changes lane', (await P(page)).lane === 1);
  const ev = () => G(page, () => ({ ...window.__ev }));
  let e0 = await ev();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 500 }] });
  for (const [x, y] of [[170, 500], [140, 500], [140, 470], [140, 430]]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(700);
  let e1 = await ev();
  check('an L-shaped swipe chains lane change and hop', e1.lane === e0.lane + 1 && e1.jump === e0.jump + 1, JSON.stringify([e0, e1]));
  check('hint moves on after each move is tried', await until(page, () => !!document.querySelector('.hint.down.on'), 3000));
  await until(page, () => window.__ldn.world.player.grounded);
  await G(page, () => { window.__ldn.world.player.lane = 1; });
  await swipe(200, 560, 205, 450);
  await page.waitForTimeout(300);
  check('swipe up hops', (await ev()).jump === e1.jump + 1);
  await until(page, () => window.__ldn.world.player.grounded);
  // a long float so the slow test renderer has time to press the button in the air
  await G(page, () => { const p = window.__ldn.world.player; p.grounded = false; p.y = 3; p.vy = 18; p.tricksThisAir = 0; });
  check('action button reads TRICK in the air', await until(page, () => document.querySelector('.tbtn.act.air') && document.querySelector('.tbtn.act .l').textContent === 'TRICK', 2000));
  e0 = await ev();
  // pressed through a synthetic pointer event: a real tap takes over a second in this slow renderer
  await G(page, () => document.querySelector('.tbtn.act').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch' })));
  check('TRICK button does a trick', await until(page, n => window.__ev.trick === n + 1, 3000, e0.trick));
  await until(page, () => window.__ldn.world.player.grounded);
  check('action button reads HOP on the ground', await until(page, () => document.querySelector('.tbtn.act .l').textContent === 'HOP', 2000));
  e0 = await ev();
  await swipe(200, 450, 204, 560);
  await page.waitForTimeout(300);
  check('swipe down ducks', (await ev()).crouch === e0.crouch + 1);
  await until(page, () => !window.__ldn.world.player.crouching);
  e0 = await ev();
  await page.tap('.tbtn.act');
  await page.waitForTimeout(300);
  check('HOP button hops from the ground', (await ev()).jump === e0.jump + 1);
  await until(page, () => window.__ldn.world.player.grounded);
  const box = await page.locator('.tbtn.brake').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
  check('holding BRAKE slows the bike', await until(page, () => window.__ldn.world.player.braking));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check('releasing BRAKE lets go', await until(page, () => !window.__ldn.world.player.braking));
  // the pedal button: hold it to ride faster than the street
  check('PEDAL button shown above BRAKE', await G(page, () => { const a = document.querySelector('.tbtn.pedal').getBoundingClientRect(), b = document.querySelector('.tbtn.brake').getBoundingClientRect(); return a.width > 60 && a.bottom <= b.top + 4 && Math.abs((a.left + a.right) - (b.left + b.right)) < 4 && a.left >= 0; }));
  await until(page, () => window.__ldn.world.player.grounded && !window.__ldn.world.player.braking);
  await page.waitForTimeout(600);
  const before = await G(page, () => { const w = window.__ldn.world; return { speed: w.player.speed, cruise: w.difficulty.cruiseSpeed(w.score.distance) }; });
  const pbox = await page.locator('.tbtn.pedal').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pbox.x + pbox.width / 2, y: pbox.y + pbox.height / 2 }] });
  check('holding PEDAL starts a sprint', await until(page, () => window.__ldn.world.player.sprinting && document.querySelector('.tbtn.pedal.down')));
  check('the bike goes faster than the street', await until(page, () => { const w = window.__ldn.world; return w.player.speed > w.difficulty.cruiseSpeed(w.score.distance) * 1.2; }, 6000), JSON.stringify(before));
  check('rider is out of the saddle', await until(page, () => window.__ldn.world.bike.sprint > 0.9, 3000));
  await page.screenshot({ path: 'shots/phone-pedal.png' });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check('releasing PEDAL lets go', await until(page, () => !window.__ldn.world.player.sprinting && !document.querySelector('.tbtn.pedal.down')));
  check('speed eases back to the street', await until(page, () => { const w = window.__ldn.world; return w.player.speed < w.difficulty.cruiseSpeed(w.score.distance) + 0.5; }, 8000));
  await page.tap('.pause-btn');
  check('pause button works by touch', await until(page, () => window.__ldn.state === 'paused'));
  await page.screenshot({ path: 'shots/phone-pause.png' });
  await page.tap('.screen:not(.hidden) [data-a=settings]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/phone-settings.png' });
  await page.tap('.screen:not(.hidden) [data-a=back]');
  await page.tap('[data-a=resume]');
  check('resume by touch', await until(page, () => window.__ldn.state === 'playing'));
  check('no page scroll or zoom', await G(page, () => document.documentElement.scrollTop === 0 && window.innerWidth === 390));
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

// ------------------------------------------------------------ scripted rider in the real build
if (section('Scripted rider in the browser (phone and landscape)')) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await open(ctx, 'seed=22&bot&autostart');
  for (const [i, wait] of [[1, 9000], [2, 9000], [3, 12000], [4, 12000]]) { await page.waitForTimeout(wait); await page.screenshot({ path: `shots/phone-run-${i}.png` }); }
  const r = await G(page, () => { const g = window.__ldn; return { s: g.world.player.s, hearts: g.world.player.hearts, coins: g.world.score.coins, err: g.lastError, calls: g.perf.drawCalls, tris: g.perf.triangles, state: g.state }; });
  check(`rider covers ground with no knocks (${Math.round(r.s)} m, ${r.coins} coins)`, r.s > 150 && r.hearts === 3 && r.state === 'playing', JSON.stringify(r));
  check('no frame errors', r.err === '', r.err);
  console.log(`  info draw calls ${r.calls}, triangles ${r.tris}`);
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page2 = await open(ctx2, 'seed=33&bot&autostart');
  await page2.waitForTimeout(14000);
  await page2.screenshot({ path: 'shots/desktop-run.png' });
  const r2 = await G(page2, () => { const g = window.__ldn; return { s: g.world.player.s, hearts: g.world.player.hearts, err: g.lastError }; });
  check(`landscape run is healthy (${Math.round(r2.s)} m)`, r2.s > 30 && r2.hearts === 3 && r2.err === '', JSON.stringify(r2));
  await ctx2.close();
}

// ------------------------------------------------------------ rush, power-ups and angry drivers
if (section('Rush, power-ups and angry drivers (phone, scripted rider)')) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await open(ctx, 'seed=5&bot&autostart');
  await until(page, () => window.__ldn.state === 'playing');
  check('the page is called Rush Hour', (await page.title()) === 'Rush Hour', await page.title());
  await G(page, () => {
    window.__ev = {};
    for (const k of ['powerup', 'powerupEnd', 'smash', 'shieldBreak', 'angry', 'whoosh']) { window.__ev[k] = 0; window.__ldn.events.on(k, () => window.__ev[k]++); }
  });
  const wall = dist => G(page, d => { const w = window.__ldn.world; for (const lane of [0, 1, 2]) w.obstacles.place('skip', w.player.s + d, lane); }, dist);
  check('speedometer reads in mph', await until(page, () => /^[1-9]\d* mph$/.test(document.querySelector('.hud-score .mph').textContent)));
  check('a pickup waits up the road, and the first one is a rush', await G(page, () => { const k = window.__ldn.world.powerups.pickups; return k.length > 0 && k[0].kind === 'rush'; }));
  check('the pickup is drawn in the street', await until(page, () => window.__ldn.entities.pickupViews.size > 0, 20000));

  const v0 = await G(page, () => window.__ldn.world.player.speed);
  await G(page, () => window.__ldn.world.powerups.activate('rush'));
  check('rush shows its timer chip and the screen glow', await until(page, () => !!document.querySelector('.pup.rush.on') && !!document.querySelector('.rushfx.on')));
  check('rush is clearly faster', await until(page, v => window.__ldn.world.player.speed > v * 1.25, 8000, v0));
  check('speed lines are showing', await G(page, () => window.__ldn.effects.streaks.visible));
  await G(page, () => { window.__ldn.world.powerups.time.rush = 4.5; });
  await wall(22);
  check('rush smashes through a wall of skips', await until(page, () => window.__ev.smash >= 1, 8000) && (await P(page)).hearts === 3, JSON.stringify(await G(page, () => window.__ev)));
  await page.screenshot({ path: 'shots/phone-rush.png' });
  await G(page, () => { window.__ldn.world.powerups.time.rush = 0.3; });
  check('rush runs out and its chip goes', await until(page, () => !window.__ldn.world.powerups.has('rush') && !document.querySelector('.pup.rush.on') && !document.querySelector('.rushfx.on'), 8000));
  await page.waitForTimeout(1500);

  await G(page, () => window.__ldn.world.powerups.activate('shield'));
  check('shield shows a chip and a bubble round the rider', await until(page, () => !!document.querySelector('.pup.shield.on') && window.__ldn.entities.shield.visible));
  await wall(18);
  check('the shield takes a knock instead of a heart', await until(page, () => window.__ev.shieldBreak >= 1, 8000) && (await P(page)).hearts === 3);
  check('the shield is then gone', await until(page, () => !document.querySelector('.pup.shield.on')));

  await G(page, () => { const u = window.__ldn.world.powerups; u.activate('magnet'); u.activate('double'); });
  check('magnet and double score show chips', await until(page, () => !!document.querySelector('.pup.magnet.on') && !!document.querySelector('.pup.double.on')));
  check('double score doubles the scoring', await until(page, () => window.__ldn.world.score.bonus === 2));
  await page.screenshot({ path: 'shots/phone-powerups.png' });

  await G(page, () => { window.__ldn.world.traffic.zones.unshift({ a: 0, b: 1e6 }); });
  check('an oncoming driver loses their temper', await until(page, () => window.__ev.angry >= 1, 40000));
  check('the driver leans out of the window with a shout bubble', await until(page, () => {
    for (const [, view] of window.__ldn.entities.vehicleViews) { const rig = view.obj.userData.rig; if (rig && rig.root.visible && rig.bubble.visible) return true; }
    for (const [, view] of window.__ldn.entities.obstacleViews) { const rig = view.obj.userData.rig; if (rig && rig.root.visible && rig.bubble.visible) return true; }
    return false;
  }, 20000));
  await page.screenshot({ path: 'shots/phone-angry.png' });
  if (await G(page, () => window.__ldn.assets.expects('LDN_Character_Driver_Taxi'))) check('in a run the driver at the window is a character model', await until(page, () => {
    for (const [, view] of window.__ldn.entities.vehicleViews) { const rig = view.obj.userData.rig; if (rig && rig.root.visible && rig.model && rig.model.joint('head').x * rig.outSign > 0.12) return true; }
    return false;
  }, 20000));
  check('traffic whooshes past', await until(page, () => window.__ev.whoosh >= 1, 20000));
  check('still riding, no frame errors', await G(page, () => window.__ldn.lastError === '' && window.__ldn.state === 'playing'), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

// ------------------------------------------------------------ the rider's face and the zebra crossings
if (section('Rider on the start screen, pedestrians on the crossings (phone)')) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const menu = await open(ctx, 'seed=11');
  check('on the start screen the rider turns his head to the camera', await until(menu, () => window.__ldn.state === 'menu' && window.__ldn.cyclist.look > 0.8 && window.__ldn.cyclist.head.rotation.y < -0.15, 15000));
  // the 3D rider (generated from the character sheet) replaces the code-made placeholder once it has loaded
  check('the 3D rider model loads and is shown', await until(menu, () => window.__ldn.cyclist.modelShown && window.__ldn.cyclist.model.group.visible && !window.__ldn.cyclist.body.visible, 30000), await G(menu, () => window.__ldn.assets.errors.join('; ')));
  check('its texture loaded', await G(menu, () => { let ok = false; window.__ldn.cyclist.model.group.traverse(o => { if (o.isMesh && o.material.map && o.material.map.image && o.material.map.image.width >= 1024) ok = true; }); return ok; }));
  check('his hands are on the grips and his feet on the pedals', await until(menu, () => {
    const c = window.__ldn.cyclist, m = c.model, P = c.pose;
    return ['lHand', 'rHand'].every((k, i) => m.joint(k).distanceTo(P.grips[i]) < 0.02) && ['lFoot', 'rFoot'].every((k, i) => m.joint(k).distanceTo(P.ankles[i]) < 0.02);
  }, 8000), JSON.stringify(await G(menu, () => { const c = window.__ldn.cyclist, m = c.model, P = c.pose; return ['lHand', 'rHand'].map((k, i) => +m.joint(k).distanceTo(P.grips[i]).toFixed(3)).concat(['lFoot', 'rFoot'].map((k, i) => +m.joint(k).distanceTo(P.ankles[i]).toFixed(3))); })));
  check('the model turns its head to the camera too', await G(menu, () => window.__ldn.cyclist.pose.headYaw < -0.15));
  await menu.screenshot({ path: 'shots/phone-menu.png' });
  // Settings can switch back to the placeholder, which still works (and blinks)
  await G(menu, () => { window.__ldn.cyclist.useModel = false; });
  check('with models off the placeholder rider is shown instead', await until(menu, () => window.__ldn.cyclist.body.visible && !window.__ldn.cyclist.model.group.visible, 5000));
  check('the placeholder blinks', await until(menu, () => window.__ldn.cyclist.lids.visible, 12000));
  if (await G(menu, () => window.__ldn.assets.expects('LDN_Character_Passenger'))) check('and with models off nobody rides on the back', await until(menu, () => !!window.__ldn.cyclist.passenger && !window.__ldn.cyclist.passengerShown, 8000));
  if (await G(menu, () => window.__ldn.assets.expects('LDN_Character_Driver_Taxi'))) {
    // the drivers follow Settings > 3D models (the whole set of models), not the rider's own switch
    await G(menu, () => { const g = window.__ldn; g.assets.useModels = false; g.entities.rebuild(); });
    check('and with 3D models off the code-made drivers are back at the windows', await until(menu, () => { const g = window.__ldn, rigs = g.world.traffic.vehicles.filter(v => v.chaser).map(v => g.entities.vehicleViews.get(v.id)?.obj.userData.rig); return rigs.length === 3 && rigs.every(r => r && !r.model && r.root.visible && r.root.children.some(c => c.isMesh)); }, 8000));
  }
  await menu.close();

  const page = await open(ctx, 'seed=11&bot&autostart');
  await until(page, () => window.__ldn.state === 'playing');
  check('once riding he faces the road again', await until(page, () => window.__ldn.cyclist.look < 0.2, 15000));
  await G(page, () => {
    window.__ev = { pedShout: 0, crossing: 0, leaps: 0, closest: 9 };
    for (const k of ['pedShout', 'crossing']) window.__ldn.events.on(k, () => window.__ev[k]++);
    const w = window.__ldn.world, step = w.step.bind(w);
    w.step = (dt, input) => {
      step(dt, input);
      for (const q of w.pedestrians.pedestrians) {
        if (q.state === 'dodge') window.__ev.leaps++;
        if (Math.abs(q.s - w.player.s) < 0.9) window.__ev.closest = Math.min(window.__ev.closest, Math.abs(q.x - w.player.x));
      }
    };
  });
  check('people are waiting at a zebra crossing up the road', await G(page, () => window.__ldn.world.pedestrians.pedestrians.length >= 2));
  check('they are drawn in the street', await until(page, () => window.__ldn.entities.pedViews.size >= 2, 20000));
  check('they shout as the bike comes through', await until(page, () => window.__ev.pedShout >= 1, 40000));
  check('with a speech bubble over their heads', await until(page, () => {
    for (const [, view] of window.__ldn.entities.pedViews) { const rig = view.obj.userData.rig; if (rig && rig.bubble.visible && rig.pop > 0.5) return true; }
    return false;
  }, 10000));
  await page.screenshot({ path: 'shots/phone-crossing.png' });
  check('somebody leaps out of the way', await until(page, () => window.__ev.leaps >= 1, 10000));
  check('the rider gets through and nobody was ridden into', await until(page, () => window.__ev.crossing >= 1, 15000) && await G(page, () => window.__ev.closest > 0.9), JSON.stringify(await G(page, () => window.__ev)));
  check('still riding, no frame errors', await G(page, () => window.__ldn.lastError === '' && window.__ldn.state === 'playing'), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

// ------------------------------------------------------------ the Blender models
if (section('Blender models in the game (phone, scripted rider)')) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await open(ctx, 'seed=11&bot&autostart');
  await until(page, () => window.__ldn.state === 'playing');
  await noCollide(page);
  const made = (map) => G(page, (name) => { let n = 0, all = 0; for (const v of window.__ldn.entities[name].values()) { all++; let p = false; v.obj.traverse(o => { if (o.userData.production) p = true; }); if (p) n++; } return { n, all }; }, map);
  check('the Blender BMX is under the rider', await until(page, () => window.__ldn.cyclist.bikeModelShown, 20000));
  check('the coins are the Blender coin', await G(page, () => window.__ldn.entities.coinModel && window.__ldn.entities.coins.geometry.attributes.color !== undefined));
  // 0.11.0: the coin is rebuilt (rounded rim, bicycle in raised relief) with a polished-gold finish (a matcap rendered in Blender)
  const coin = await G(page, () => { const e = window.__ldn.entities, m = e.coins.material, g = e.coins.geometry; return { type: m.type, matcap: !!(m.matcap && m.matcap.image && m.matcap.image.width === 256), colours: !!m.vertexColors, tris: g.getIndex().count / 3, kit: window.__ldn.assets.triangles('LDN_Kit_Pickups', 'LDN_Pickup_Coin') }; });
  check('the coin has its polished gold finish', coin.type === 'MeshMatcapMaterial' && coin.matcap && coin.colours, JSON.stringify(coin));
  check('and is the new coin: a rounded rim and a bicycle in relief on each face', coin.tris === coin.kit && coin.tris > 600 && coin.tris < 1200, JSON.stringify(coin));
  check('every model part the game asks for exists', await G(page, () => {
    const a = window.__ldn.assets, miss = [];
    const need = (id, part) => { const b = a.baked(id, part); if (!b || !b.geometry.attributes.color || b.geometry.attributes.position.count < 12) miss.push(part ?? id); };
    for (const id of ['LDN_Vehicle_Bus_DoubleDecker', 'LDN_Vehicle_Taxi_Black', 'LDN_Vehicle_Van_Delivery', 'LDN_Vehicle_Car_Hatchback']) need(id);
    for (const n of ['Commuter', 'Shopper', 'Tourist', 'Jogger', 'Granny', 'Builder', 'Student', 'Chef']) for (const part of ['body', 'leg_l', 'leg_r', 'arm_l', 'arm_r']) need('LDN_Pedestrian_' + n, 'LDN_Pedestrian_' + n + '_' + part);
    for (const n of ['Tree_Plane', 'Tree_Round', 'Tree_Young', 'Lamp', 'PhoneBox', 'PillarBox', 'Bollard', 'Bin', 'Bench', 'BusStop', 'BikeRack', 'TrafficLight', 'Belisha', 'Planter']) need('LDN_Kit_Street', 'LDN_Prop_' + n);
    for (const n of ['Cone', 'Barrier', 'Branch', 'Crates', 'Drain', 'Manhole', 'Pothole', 'Scaffold', 'Skip', 'Roadworks', 'Stall', 'Ramp']) need('LDN_Kit_Obstacles', 'LDN_Obstacle_' + n);
    for (const n of ['Coin', 'Rush', 'Magnet', 'Shield', 'Double']) need('LDN_Kit_Pickups', 'LDN_Pickup_' + n);
    for (const n of ['frame', 'steer', 'crank', 'wheel']) need('LDN_Vehicle_BMX', 'LDN_Vehicle_BMX_' + n);
    return miss.length === 0 ? true : (window.__miss = miss.join(', '), false);
  }), await G(page, () => window.__miss));
  check('vehicles on the road are Blender models', await until(page, () => { for (const v of window.__ldn.entities.vehicleViews.values()) { let p = false; v.obj.traverse(o => { if (o.userData.production) p = true; }); if (p) return true; } return false; }, 30000));
  check('obstacles on the road are Blender models', await until(page, () => { for (const v of window.__ldn.entities.obstacleViews.values()) { let p = false; v.obj.traverse(o => { if (o.userData.production) p = true; }); if (p) return true; } return false; }, 30000));
  check('pedestrians on the crossings are Blender models', await until(page, () => { for (const v of window.__ldn.entities.pedViews.values()) { let p = false; v.obj.traverse(o => { if (o.userData.production) p = true; }); if (p) return true; } return false; }, 60000));
  check('power-ups are Blender tokens', await until(page, () => { for (const v of window.__ldn.entities.pickupViews.values()) if (v.obj.userData.token) return true; return false; }, 60000));
  await page.screenshot({ path: 'shots/phone-models.png' });
  check('no errors with the models on', await G(page, () => window.__ldn.lastError === '' && window.__ldn.assets.errors.length === 0), await G(page, () => window.__ldn.lastError + ' ' + window.__ldn.assets.errors.join('; ')));

  // Settings > 3D models Off: everything falls back to the code-made placeholders and the run carries on
  await G(page, () => { const g = window.__ldn; g.save.data.settings.models = false; g.applySettings(); });
  check('with 3D models off the code-made bike and coins come back', await until(page, () => !window.__ldn.cyclist.bikeModelShown && !window.__ldn.entities.coinModel && window.__ldn.assets.baked('LDN_Kit_Street', 'LDN_Prop_Lamp') === null, 5000));
  const f0 = await G(page, () => window.__ldn.frames);
  await until(page, () => window.__ldn.world.traffic.vehicles.length > 0, 30000);
  await page.waitForTimeout(2500);
  check('and no model is left on the road', (await made('vehicleViews')).n === 0 && (await made('obstacleViews')).n === 0 && (await made('pedViews')).n === 0, JSON.stringify([await made('vehicleViews'), await made('obstacleViews')]));
  check('the run carries on without errors', await G(page, (f) => window.__ldn.frames > f + 5 && window.__ldn.lastError === '' && window.__ldn.state === 'playing', f0), await G(page, () => window.__ldn.lastError));
  await page.screenshot({ path: 'shots/phone-models-off.png' });
  await G(page, () => { const g = window.__ldn; g.save.data.settings.models = true; g.applySettings(); });
  check('switching them back on restores the Blender bike and coins', await until(page, () => window.__ldn.cyclist.bikeModelShown && window.__ldn.entities.coinModel, 5000));
  check('and the coin is polished again', await G(page, () => window.__ldn.entities.coins.material.type === 'MeshMatcapMaterial'));
  await page.waitForTimeout(1500);
  check('still no errors', await G(page, () => window.__ldn.lastError === '' && window.__ldn.state === 'playing'), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

// ------------------------------------------------------------ skids, ramp tricks, angry people (0.7.0)
if (section('Skids, ramp tricks and angry people (phone)')) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await open(ctx, 'seed=11&autostart');
  await until(page, () => window.__ldn.state === 'playing');
  await noCollide(page);
  // keep the road clear and record what the bike does, step by step
  await G(page, () => {
    const g = window.__ldn, w = g.world;
    window.__sk = { slide: 0, flip: 0, sup: 0, land: 0, tricks: [], fails: 0, wasAir: false, t: 0 };
    g.events.on('trick', e => window.__sk.tricks.push(e.id));
    g.events.on('trickFail', () => window.__sk.fails++);
    const step = w.step.bind(w);
    w.step = (dt, input) => {
      if (!w.__keep) w.obstacles.active.length = 0;
      step(dt, w.__brake ? { ...input, brake: true } : input);
      const k = window.__sk, b = w.bike;
      k.flip = Math.max(k.flip, Math.abs(g.cyclist.lean.rotation.x));
      k.sup = Math.max(k.sup, b.superman);
      if (!w.player.grounded) { k.wasAir = true; k.t = 0; }
      else if (k.wasAir) { k.t += dt; if (k.t < 0.5) k.land = Math.max(k.land, Math.abs(b.slide)); }
    };
  });
  await page.waitForTimeout(1200);
  check('riding straight: no skid', await G(page, () => Math.abs(window.__ldn.world.bike.slide) < 0.02 && window.__ldn.audio.skidLevel === 0));
  await G(page, () => { window.__ldn.world.__brake = true; });
  check('braking skids the bike sideways with a foot down', await until(page, () => { const b = window.__ldn.world.bike; return Math.abs(b.slide) > 0.4 && b.footDown > 0.9 && b.skid > 0.7; }, 6000));
  check('the bike on screen is turned and tipped into the skid', await until(page, () => { const r = window.__ldn.cyclist.lean.rotation; return Math.abs(r.y) > 0.38 && Math.abs(r.z) > 0.12; }, 4000));
  check('the skid squeals and leaves tyre marks', await until(page, () => window.__ldn.audio.skidLevel > 0.5 && window.__ldn.effects.mNext > 2, 6000), await G(page, () => window.__ldn.audio.skidLevel + ' ' + window.__ldn.effects.mNext));
  await page.screenshot({ path: 'shots/phone-skid.png' });
  await G(page, () => { window.__ldn.world.__brake = false; });
  check('letting go straightens the bike and stops the squeal', await until(page, () => Math.abs(window.__ldn.world.bike.slide) < 0.03 && window.__ldn.audio.skidLevel < 0.05, 6000));

  // three ramps in a row: a backflip, a superman and a front flip, with no button pressed
  for (const [i, id] of ['backflip', 'superman', 'frontflip'].entries()) {
    await until(page, () => window.__ldn.world.player.grounded && window.__ldn.world.player.y === 0, 8000);
    await G(page, () => { const w = window.__ldn.world; w.__keep = true; w.obstacles.active.length = 0; w.obstacles.place('ramp', w.player.s + 14, w.player.lane); window.__sk.wasAir = false; window.__sk.land = 0; });
    check(`ramp ${i + 1}: a ${id} starts by itself`, await until(page, n => window.__ldn.world.player.trick === n, 10000, id), await G(page, () => String(window.__ldn.world.player.trick)));
    if (id === 'backflip') await page.screenshot({ path: 'shots/phone-flip.png' });
    check(`ramp ${i + 1}: it is landed for points`, await until(page, n => window.__sk.tricks.length === n + 1 && window.__ldn.world.player.grounded, 10000, i), await G(page, () => JSON.stringify(window.__sk)));
    await G(page, () => { const w = window.__ldn.world; w.__keep = false; });
    check(`ramp ${i + 1}: the back wheel skids out on landing`, await until(page, () => window.__sk.land > 0.25, 4000), await G(page, () => String(window.__sk.land)));
  }
  const sk = await G(page, () => window.__sk);
  check('the bike went right over in the flips and the legs went out in the superman', sk.flip > 2.6 && sk.sup > 0.9 && sk.fails === 0 && sk.tricks.join() === 'backflip,superman,frontflip', JSON.stringify(sk));

  // the last life: a broadside skid to a stop, then game over
  await until(page, () => window.__ldn.world.player.grounded, 5000);
  await G(page, () => { const p = window.__ldn.world.player; p.hearts = 1; p.invulnerable = 0; p.hurt('test'); });
  check('losing the last life throws the bike broadside into a long skid', await until(page, () => { const b = window.__ldn.world.bike; return Math.abs(b.slide) > 1.0 && b.skid > 0.5 && window.__ldn.audio.skidLevel > 0.4; }, 5000));
  await page.screenshot({ path: 'shots/phone-crash-skid.png' });
  check('it slides to a stop, the squeal ends and the run is over', await until(page, () => window.__ldn.state === 'gameover' && window.__ldn.world.player.speed === 0 && window.__ldn.audio.skidLevel < 0.05, 15000));
  check('no errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await page.close();

  // people on a crossing: smaller than before, and furious
  const street = await open(ctx, 'seed=11&bot&autostart');
  await until(street, () => window.__ldn.state === 'playing');
  await noCollide(street);
  const rigs = () => { const out = []; for (const v of window.__ldn.entities.pedViews.values()) out.push(v.obj.userData.rig); return out; };
  check('people appear at a crossing', await until(street, () => window.__ldn.entities.pedViews.size >= 2, 60000));
  const sizes = await G(street, () => [...window.__ldn.entities.pedViews.values()].map(v => v.obj.userData.rig.size));
  check('they are a fifth smaller than in 0.6.0 (no taller than 1.24 times the model)', sizes.length > 0 && sizes.every(z => z <= 1.24 && z >= 1.0), JSON.stringify(sizes));
  check('they lose their temper: both arms up, a temper mark and a bubble', await until(street, () => { for (const v of window.__ldn.entities.pedViews.values()) { const r = v.obj.userData.rig; if (r.fury > 0.8 && r.anger.visible && r.bubble.visible && r.arms[0].rotation.x > 1 && r.arms[1].rotation.x > 1.8) return true; } return false; }, 60000));
  await street.screenshot({ path: 'shots/phone-angry-people.png' });
  check('and they turn to face the bike wherever it is', await G(street, () => {
    const g = window.__ldn, p = g.world.player;
    for (const q of g.world.pedestrians.pedestrians) {
      const v = g.entities.pedViews.get(q.id); if (!v || !q.shouting) continue;
      const r = v.obj.userData.rig, want = Math.atan2(-(p.x - q.x), p.s - q.s);
      let d = want - r.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) < 0.5) return true;
    }
    return false;
  }));
  check('still riding, no errors', await G(street, () => window.__ldn.lastError === '' && window.__ldn.state === 'playing'), await G(street, () => window.__ldn.lastError));
  await ctx.close();
}

// ------------------------------------------------------------ the music
if (section('Music (the recorded track)')) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page = await open(ctx, 'seed=11&quality=low');
  const A = () => G(page, () => { const a = window.__ldn.audio; return { state: a.trackState, playing: a.trackPlaying, level: a.trackLevel, start: a.loopStart, end: a.loopEnd, starts: a.trackStarts, beat: a.music ? a.music.gain.value : -1 }; });
  check('the track is bundled and waits for the first touch', await until(page, () => window.__ldn.audio.trackState === 'waiting', 10000), JSON.stringify(await A()));
  await page.click('[data-a=play]');
  await until(page, () => window.__ldn.state === 'playing');
  await noCollide(page);
  check('it decodes after the first touch', await until(page, () => window.__ldn.audio.trackState === 'ready', 30000), JSON.stringify(await A()));
  let a = await A();
  check('it loops after 64 bars, from just before the first beat', Math.abs((a.end - a.start) - 64 * 4 * 60 / 140) < 0.001 && a.start >= 0 && a.start < 0.15, JSON.stringify(a));
  check('it plays at full level in a run', await until(page, () => window.__ldn.audio.trackPlaying && window.__ldn.audio.trackLevel > 0.28, 15000), JSON.stringify(await A()));
  check('the placeholder beat is silent while it plays', await until(page, () => window.__ldn.audio.music.gain.value < 0.02, 5000), JSON.stringify(await A()));
  // Settings: Quiet, Off, On
  await page.keyboard.press('Escape');
  await page.click('.screen:not(.hidden) [data-a=settings]');
  await page.click('[data-set=music][data-v=q]');
  check('Music has a Quiet setting', await G(page, () => { const g = window.__ldn; return g.save.data.settings.music === true && g.save.data.settings.musicQuiet === true && g.audio.musicQuiet === true; }));
  await page.click('.screen:not(.hidden) [data-a=back]');
  await page.click('[data-a=resume]');
  check('Quiet plays it at under half level', await until(page, () => { const l = window.__ldn.audio.trackLevel; return l > 0.1 && l < 0.17; }, 15000), JSON.stringify(await A()));
  await page.keyboard.press('Escape');
  await page.click('.screen:not(.hidden) [data-a=settings]');
  await page.click('[data-set=music][data-v="0"]');
  await page.click('.screen:not(.hidden) [data-a=back]');
  await page.click('[data-a=resume]');
  check('Music Off fades it out and stops it', await until(page, () => !window.__ldn.audio.trackPlaying && window.__ldn.audio.trackLevel < 0.02, 15000), JSON.stringify(await A()));
  await page.keyboard.press('Escape');
  await page.click('.screen:not(.hidden) [data-a=settings]');
  await page.click('[data-set=music][data-v="1"]');
  await page.click('.screen:not(.hidden) [data-a=back]');
  await page.click('.screen:not(.hidden) [data-a=menu]');
  check('back on, it plays quietly on the menu', await until(page, () => { const au = window.__ldn.audio, l = au.trackLevel; return window.__ldn.state === 'menu' && au.trackPlaying && au.trackStarts === 2 && l > 0.13 && l < 0.21; }, 15000), JSON.stringify(await A()));
  check('no frame errors with the music on', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

// ------------------------------------------------------------ 0.9.0: title screen, arcade buttons, bus stop splash
if (section('Title screen, arcade buttons and the bus stop splash (phone)')) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await open(ctx, 'seed=11');
  check('the logo is the drawn one: Rush Hour with a wheel for the O, and its entrance plays', await G(page, () => {
    const svg = document.querySelector('.logo svg.logo-svg');
    return !!svg && svg.classList.contains('play') && svg.getAttribute('aria-label') === 'Rush Hour, London' && !!svg.querySelector('.lg-wheel circle') && !!svg.querySelector('.lg-rush path') && !!svg.querySelector('.lg-hour path') && !!svg.querySelector('.lg-london path') && svg.querySelectorAll('.lg-skid path').length === 2;
  }));
  check('the logo sits in the top part of the screen, above the buttons', await G(page, () => { const l = document.querySelector('.logo').getBoundingClientRect(), b = document.querySelector('[data-a=play]').getBoundingClientRect(); return l.width > 250 && l.top >= 0 && l.bottom < innerHeight * 0.45 && l.bottom < b.top && l.left >= 0 && l.right <= innerWidth; }), JSON.stringify(await G(page, () => { const l = document.querySelector('.logo').getBoundingClientRect(); return [l.top, l.bottom, l.left, l.right]; })));
  check('the entrance animation runs and finishes', await until(page, () => { const a = document.querySelector('.logo-svg').getAnimations({ subtree: true }); return a.length >= 6; }, 4000) && await until(page, () => getComputedStyle(document.querySelector('.lg-london')).opacity === '1' && getComputedStyle(document.querySelector('.lg-hour')).opacity === '1', 8000));
  check('behind it the rider pedals in a straight line, both feet on the pedals', await until(page, () => { const w = window.__ldn.world, b = w.bike; return w.mode === 'attract' && b.pedalling && Math.abs(b.slide) < 0.02 && b.footDown < 0.02 && Math.abs(b.lean) < 0.02 && Math.abs(w.player.x) < 0.01 && w.player.speed > 8; }, 8000));
  check('the camera is almost dead ahead of him, so he is seen coming straight on', await until(page, () => { const g = window.__ldn, cam = g.renderer.camera, r = g.cyclist.root; const dx = cam.position.x - r.position.x, dz = cam.position.z - r.position.z, a = r.rotation.y; const side = dx * Math.cos(a) - dz * Math.sin(a), ahead = -(dx * Math.sin(a) + dz * Math.cos(a)); return Math.abs(ahead) > 4 && Math.abs(side) < 0.75; }, 8000), JSON.stringify(await G(page, () => { const g = window.__ldn, cam = g.renderer.camera, r = g.cyclist.root; const dx = cam.position.x - r.position.x, dz = cam.position.z - r.position.z, a = r.rotation.y; return [dx * Math.cos(a) - dz * Math.sin(a), -(dx * Math.sin(a) + dz * Math.cos(a))]; })));
  check('a taxi, a van and a bus are on his tail', await G(page, () => { const w = window.__ldn.world, pack = w.traffic.vehicles.filter(v => v.chaser); return pack.map(v => v.kind).sort().join() === 'bus,taxi,van' && pack.every(v => v.s < w.player.s - 3 && v.s > w.player.s - 30); }));
  check('all three are drawn', await until(page, () => { const g = window.__ldn, ids = g.world.traffic.vehicles.filter(v => v.chaser).map(v => v.id); return ids.length === 3 && ids.every(id => g.entities.vehicleViews.has(id)); }, 5000));
  // the passenger on the back pegs: the rider's little sister, home screen only. A build without her model file has nobody on the back.
  // 0.11.0: the angry drivers are character models (taxi driver, van driver, bus driver), when the build carries them
  const driverKinds = await G(page, () => ['Taxi', 'Van', 'Bus'].filter(k => window.__ldn.assets.expects('LDN_Character_Driver_' + k)).map(k => k.toLowerCase()));
  if (driverKinds.length) {
    const drivers = () => { const g = window.__ldn, out = {}; for (const v of g.world.traffic.vehicles) if (v.chaser) out[v.kind] = g.entities.vehicleViews.get(v.id).obj.userData.rig; return out; };
    await until(page, () => { const g = window.__ldn; return g.world.traffic.vehicles.filter(v => v.chaser).every(v => { const r = g.entities.vehicleViews.get(v.id)?.obj.userData.rig; return r && r.out > 0.95; }); }, 8000);
    check(`the ${driverKinds.join(', ')} driver${driverKinds.length > 1 ? 's are their own characters' : ' is his own character'}`, await G(page, `(() => { const d = (${drivers})(); return ${JSON.stringify(driverKinds)}.every(k => d[k] && d[k].model && d[k].model.ok && d[k].who === k && d[k].root.visible); })()`), JSON.stringify(await G(page, `(() => { const d = (${drivers})(); return Object.fromEntries(Object.entries(d).map(([k, r]) => [k, r.who + ':' + !!r.model])); })()`)));
    const lean = await G(page, `(() => { const d = (${drivers})(), out = {}; for (const k of ${JSON.stringify(driverKinds)}) { const r = d[k], m = r.model, s = r.outSign, j = n => m.joint(n).toArray(); const head = j('head'), hips = j('hips'), lt = j('lThigh'), lf = j('lFoot'), inner = j(s > 0 ? 'lHand' : 'rHand'); out[k] = { headOut: head[0] * s, headUp: head[1], hipsOut: hips[0] * s, hipsUp: hips[1], leg: Math.hypot(lt[0] - lf[0], lt[1] - lf[1], lt[2] - lf[2]), inner: Math.hypot(inner[0] - s * 0.05, inner[1] - 0.05, inner[2] + 0.2), tris: m.triangles }; } return out; })()`);
    check('they lean out of the window: head outside and above the sill, hips inside and below it', driverKinds.every(k => lean[k].headOut > 0.12 && lean[k].headUp > 0.3 && lean[k].hipsOut < 0 && lean[k].hipsUp < 0), JSON.stringify(lean));
    check('the van is in the far lane, so it is the mate at the near window who leans out', await G(page, () => { const g = window.__ldn, x = {}; for (const v of g.world.traffic.vehicles) if (v.chaser) x[v.kind] = g.entities.vehicleViews.get(v.id).obj.userData.rig.root.position.x; return x.van < 0 && x.taxi > 0 && x.bus > 0; }));
    check('the legs are tucked away so nothing pokes through the door', driverKinds.every(k => lean[k].leg < 0.01));
    check('the inside hand holds the top of the door', driverKinds.every(k => lean[k].inner < 0.12));
    // the fist: sample it for four seconds (a second and a half caught too few frames of a slow test browser once the
    // street carried the painted sheets, 0.14.0); it must pump up above the head and come down again
    const fist = await page.evaluate(async ([fn, kinds]) => { const drivers = (0, eval)('(' + fn + ')'), lo = {}, hi = {}, head = {}; const t0 = performance.now(); while (performance.now() - t0 < 4000) { const d = drivers(); for (const k of kinds) { const r = d[k], y = r.model.joint(r.outSign > 0 ? 'rHand' : 'lHand').y; lo[k] = Math.min(lo[k] ?? 9, y); hi[k] = Math.max(hi[k] ?? -9, y); head[k] = r.model.joint('head').y; } await new Promise(r => requestAnimationFrame(r)); } return { lo, hi, head }; }, [String(drivers), driverKinds]);
    check('the outside fist shakes in the air, up past the head and down again', driverKinds.every(k => fist.hi[k] > fist.head[k] + 0.05 && fist.hi[k] - fist.lo[k] > 0.12), JSON.stringify(fist));
    check('each driver has a skeleton of their own', await G(page, `(() => { const d = Object.values((${drivers})()).filter(r => r.model), bones = new Set(); for (const r of d) r.model.group.traverse(o => { if (o.isSkinnedMesh) bones.add(o.skeleton); }); return bones.size === d.length; })()`));
    check('car drivers borrow one of them', await G(page, () => { const a = window.__ldn.assets, kinds = new Set([0, 1, 2, 3, 4, 5].map(n => a.driver('car', n)?.kind)); return kinds.size >= 1 && !kinds.has(undefined); }));
    check('the character models stay light enough for a phone', driverKinds.every(k => lean[k].tris > 3000 && lean[k].tris < 16000), JSON.stringify(Object.fromEntries(driverKinds.map(k => [k, lean[k].tris]))));
  } else console.log('  (this build has no driver models: the code-made drivers lean out, driver model checks not run)');
  const expectsPassenger = await G(page, () => window.__ldn.assets.expects('LDN_Character_Passenger'));
  if (expectsPassenger) {
    check('his little sister rides on the back of the bike', await until(page, () => window.__ldn.cyclist.passengerShown, 30000), await G(page, () => window.__ldn.assets.errors.join('; ')));
    check('her picture loaded (she is not a grey shape)', await G(page, () => { let ok = false; window.__ldn.cyclist.passenger.group.traverse(o => { if (o.isMesh && o.material.map && o.material.map.image && o.material.map.image.width >= 1024) ok = true; }); return ok; }));
    check('her feet are on the back wheel pegs', await until(page, () => { const c = window.__ldn.cyclist, m = c.passenger, P = c.passengerPose; return ['lFoot', 'rFoot'].every((k, i) => { const j = m.joint(k); return j.distanceTo(P.ankles[i]) < 0.03 && Math.abs(Math.abs(j.x) - 0.15) < 0.03 && Math.abs(j.z - 0.515) < 0.04 && j.y > 0.3 && j.y < 0.5; }); }, 8000),
      JSON.stringify(await G(page, () => { const m = window.__ldn.cyclist.passenger; return ['lFoot', 'rFoot'].map(k => m.joint(k).toArray().map(n => +n.toFixed(3))); })));
    check('she stands up behind the rider', await G(page, () => { const c = window.__ldn.cyclist; const m = c.passenger, leg = m.joint('lThigh').distanceTo(m.joint('lFoot')); return leg > (m.thigh + m.shin) * 0.9 && m.joint('hips').z > c.model.joint('hips').z + 0.2 && m.joint('head').y > m.joint('hips').y + 0.2; }));
    check('she is smaller than he is', await G(page, () => { const c = window.__ldn.cyclist; return c.passenger.thigh + c.passenger.shin < (c.model.thigh + c.model.shin) * 0.85; }));
    check('her left hand holds on just behind his shoulder', await until(page, () => { const c = window.__ldn.cyclist; return c.passenger.joint('lHand').distanceTo(c.passengerPose.grips[0]) < 0.04 && c.passenger.joint('lHand').distanceTo(c.model.joint('lUpper')) < 0.25; }, 8000), JSON.stringify(await G(page, () => { const c = window.__ldn.cyclist; return [+c.passenger.joint('lHand').distanceTo(c.passengerPose.grips[0]).toFixed(3), +c.passenger.joint('lHand').distanceTo(c.model.joint('lUpper')).toFixed(3)]; })));
    check('so does her right hand, when she is not waving', await until(page, () => { const c = window.__ldn.cyclist; return c.passengerPose.wave[1] === 0 && c.passenger.joint('rHand').distanceTo(c.passengerPose.grips[1]) < 0.04 && c.passenger.joint('rHand').distanceTo(c.model.joint('rUpper')) < 0.25; }, 12000));
    check('she leans out to one side, so her face is not hidden behind him', await G(page, () => { const c = window.__ldn.cyclist; return c.passenger.joint('head').x - c.model.joint('head').x > 0.18; }), JSON.stringify(await G(page, () => { const c = window.__ldn.cyclist; return +(c.passenger.joint('head').x - c.model.joint('head').x).toFixed(3); })));
    check('now and then she waves, hand up by her head', await until(page, () => { const c = window.__ldn.cyclist; return c.passengerPose.wave[1] > 0.9 && c.passenger.joint('rHand').y > c.passenger.joint('rUpper').y + 0.12; }, 30000), JSON.stringify(await G(page, () => { const c = window.__ldn.cyclist; return [c.passengerPose.wave[1], +(c.passenger.joint('rHand').y - c.passenger.joint('rUpper').y).toFixed(3)]; })));
    check('the rider still has both hands on the grips and both feet on the pedals', await G(page, () => { const c = window.__ldn.cyclist, m = c.model, P = c.pose; return ['lHand', 'rHand'].every((k, i) => m.joint(k).distanceTo(P.grips[i]) < 0.02) && ['lFoot', 'rFoot'].every((k, i) => m.joint(k).distanceTo(P.ankles[i]) < 0.02); }));
  } else console.log('  (this build has no passenger model: nobody rides on the back, passenger checks not run)');
  check('PLAY is a big slanted yellow arcade button', await G(page, () => {
    const b = document.querySelector('[data-a=play]'), cs = getComputedStyle(b), r = b.getBoundingClientRect();
    // since 0.14.0 the plate is a Blender picture that leans by itself, and only the lettering on it is skewed
    const m = new DOMMatrix(getComputedStyle(b.firstElementChild).transform);
    return b.classList.contains('primary') && cs.borderImageSource.includes('data:image/webp') && Math.abs(m.c) > 0.1 && r.height >= 66 && parseFloat(cs.fontSize) >= 30 && !!b.querySelector('svg') && b.textContent.trim() === 'PLAY';
  }), JSON.stringify(await G(page, () => { const b = document.querySelector('[data-a=play]'), cs = getComputedStyle(b); return [cs.transform, cs.fontSize, b.getBoundingClientRect().height]; })));
  check('How to play and Settings are arcade buttons with icons, on screen', await G(page, () => ['how', 'settings'].every(a => { const b = document.querySelector(`.screen.menu [data-a=${a}]`); if (!b) return false; const r = b.getBoundingClientRect(); return b.classList.contains('btn') && !!b.querySelector('svg') && r.width > 120 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && getComputedStyle(b).borderImageSource.includes('data:image/webp'); })));
  check('the coin wallet is shown', await G(page, () => { const n = document.querySelector('.menu-top .wallet .n'); return !!n && /^\d[\d,]*$/.test(n.textContent.trim()) && n.getBoundingClientRect().width > 0; }));
  await page.screenshot({ path: 'shots/phone-title.png' });

  await page.tap('[data-a=play]');
  check('Play starts a run', await until(page, () => window.__ldn.state === 'playing'));
  await noCollide(page);
  if (expectsPassenger) check('she has hopped off: the rider is alone in a run', await G(page, () => !window.__ldn.cyclist.passengerShown));
  check('the chasing traffic is gone and the bike rides straight', await until(page, () => { const w = window.__ldn.world; return w.mode === 'run' && !w.traffic.vehicles.some(v => v.chaser) && Math.abs(w.bike.slide) < 0.2 && w.bike.footDown < 0.3; }, 8000));
  check('PEDAL, BRAKE and HOP are round yellow buttons with icons', await G(page, () => ['.tbtn.pedal', '.tbtn.brake', '.tbtn.act'].every(q => { const b = document.querySelector(q); if (!b) return false; const r = b.getBoundingClientRect(), cs = getComputedStyle(b); return !!b.querySelector('svg') && Math.abs(r.width - r.height) < 3 && r.width >= 70 && parseFloat(cs.borderTopLeftRadius) >= r.width / 2 - 1 && getComputedStyle(b, '::before').backgroundImage.includes('data:image/webp'); })), JSON.stringify(await G(page, () => ['.tbtn.pedal', '.tbtn.brake', '.tbtn.act'].map(q => { const b = document.querySelector(q); if (!b) return null; const r = b.getBoundingClientRect(), cs = getComputedStyle(b); return [r.width, r.height, cs.borderTopLeftRadius, !!b.querySelector('svg')]; }))));
  check('the pause button is yellow too', await G(page, () => getComputedStyle(document.querySelector('.pause-btn'), '::after').backgroundImage.includes('ldn_ui_btn_round_yellow') || getComputedStyle(document.querySelector('.pause-btn'), '::after').backgroundImage.includes('data:image/webp')));

  // a bus stop, built by hand 45 m up the road: a long puddle in the left-hand gutter and three people waiting
  await G(page, () => {
    const w = window.__ldn.world, B = 9;
    window.__ev = { soak: 0, people: 0, popup: '', slow: 0, drops: false, peak: 0, angry: 0, speedAt: 0, minSpeed: 99, steps: 0 };
    w.events.on('soak', e => { window.__ev.soak++; window.__ev.people += e.count; window.__ev.speedAt = w.player.speed; });
    w.events.on('popup', e => { if (e.text.startsWith('Soaked')) window.__ev.popup = e.text; });
    const s = w.player.s + 45;
    w.obstacles.place('gutter', s - B / 2, 0);
    window.__stop = w.pedestrians.addBusStop(s, 3);
    window.__before = w.score.score;
    const step = w.player.step.bind(w.player);
    w.player.step = (dt, i, c) => { if (!window.__stop.soaked) { w.player.lane = 0; i = { ...i, jump: false, left: false, right: false }; } step(dt, i, c); };
    const st = w.step.bind(w);
    w.step = (dt, i) => { st(dt, i); if (window.__stop.soaked) { window.__ev.slow = Math.max(window.__ev.slow, window.__ldn.slow); if (window.__ev.steps++ < 90) window.__ev.minSpeed = Math.min(window.__ev.minSpeed, w.player.speed); if (window.__ldn.effects.drops.visible) window.__ev.drops = true; const q = w.pedestrians.pedestrians.filter(p => p.stop === window.__stop.id); for (const p of q) window.__ev.peak = Math.max(window.__ev.peak, p.y); window.__ev.angry = Math.max(window.__ev.angry, q.filter(p => p.state === 'soaked' && p.shouting).length); } };
  });
  check('a bus shelter and its queue are drawn on the left-hand pavement', await until(page, () => { const g = window.__ldn, v = g.entities.stopViews.get(window.__stop.id); const q = g.world.pedestrians.pedestrians.filter(p => p.stop === window.__stop.id); return !!v && v.obj.visible && !!v.obj.parent && q.length === 3 && q.every(p => p.state === 'queue' && p.x < -4.5); }, 6000));
  check('riding through the puddle soaks all three', await until(page, () => window.__stop.soaked && window.__ev.soak === 1 && window.__ev.people === 3, 20000), JSON.stringify(await G(page, () => window.__ev)));
  check('it scores 60 points each and says so', await until(page, () => { const w = window.__ldn.world; return w.score.soaked === 3 && w.score.score - window.__before >= 180 && window.__ev.popup.startsWith('Soaked 3!'); }, 3000), JSON.stringify(await G(page, () => window.__ev)));
  check('the queue jumps and shouts at the rider', await until(page, () => window.__ev.angry === 3 && window.__ev.peak > 0.5, 6000), JSON.stringify(await G(page, () => window.__ev)));
  await page.screenshot({ path: 'shots/phone-soak.png' });
  check('a sheet of water flies', await until(page, () => window.__ev.drops, 3000), JSON.stringify(await G(page, () => window.__ev)));
  // 0.13.0, Philip: soaking the queue must not slow the rider down (it used to drop into slow motion for 0.6 s)
  check('and nothing slows down: no slow motion, and the rider keeps his speed', await until(page, () => window.__ev.steps >= 90, 20000) && await G(page, () => window.__ev.slow === 0 && window.__ldn.slow <= 0 && window.__ev.minSpeed >= window.__ev.speedAt - 0.01), JSON.stringify(await G(page, () => window.__ev)));
  check('all three hearts are still there', await G(page, () => window.__ldn.world.player.hearts === 3 && window.__ldn.state === 'playing'));
  check('only once: the same queue is not soaked again', await G(page, () => window.__ev.soak === 1));
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));

  // back to the title screen: the logo plays again and the traffic is back on his tail
  await page.tap('.pause-btn');
  await until(page, () => window.__ldn.state === 'paused');
  check('the pause menu uses the arcade buttons', await G(page, () => { const b = document.querySelector('[data-a=resume]'); return b.classList.contains('btn') && !!b.querySelector('svg') && getComputedStyle(b).borderImageSource.includes('data:image/webp'); }));
  await page.screenshot({ path: 'shots/phone-pause.png' });
  await page.tap('.screen:not(.hidden) [data-a=menu]');
  check('back on the title screen the pack is chasing again', await until(page, () => { const w = window.__ldn.world; return window.__ldn.state === 'menu' && w.traffic.vehicles.filter(v => v.chaser).length === 3 && w.mode === 'attract' && Math.abs(w.bike.slide) < 0.05; }, 8000));
  if (expectsPassenger) check('and his sister is back on the pegs', await until(page, () => window.__ldn.cyclist.passengerShown, 6000));
  await ctx.close();
}

if (section('Title screen (desktop 1280x720)')) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await open(ctx, 'seed=11');
  check('logo, PLAY, Leaderboard, How to play and Settings all fit without overlapping', await G(page, () => {
    const r = q => document.querySelector(q).getBoundingClientRect();
    const l = r('.logo'), a = r('.screen.menu [data-a=play]'), d = r('.screen.menu [data-a=board]'), b = r('.screen.menu [data-a=how]'), c = r('.screen.menu [data-a=settings]');
    return l.top >= 0 && l.bottom <= a.top + 2 && a.bottom <= d.top + 2 && d.bottom <= Math.min(b.top, c.top) + 2 && b.right <= c.left + 2 && Math.max(b.bottom, c.bottom) <= innerHeight;
  }));
  await page.screenshot({ path: 'shots/desktop-title.png' });
  await page.click('.screen.menu [data-a=how]');
  check('How to play explains the bus stop puddle', await page.getByText('means a bus stop').isVisible());
  await ctx.close();
}

// ------------------------------------------------------------ controller and television (0.12.0)
if (section('Holes in the road are marked (phone)')) {
  // 0.13.0, Philip: the things in the road that cost a heart looked like the street's ordinary puddles
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await open(ctx, 'seed=5&autostart');
  await until(page, () => window.__ldn.state === 'playing');
  await noCollide(page);
  await G(page, () => {
    const g = window.__ldn, w = g.world, s = w.player.s + 40;
    window.__hz = { pothole: w.obstacles.place('pothole', s, 0).id, puddle: w.obstacles.place('puddle', s, 1).id, manhole: w.obstacles.place('manhole', s, 2).id, drain: w.obstacles.place('drain', s + 14, 1).id };
    window.__seen = {};
    // remember the sign's strength far off and as the rider reaches each hole
    const st = w.step.bind(w);
    w.step = (dt, i) => {
      st(dt, i);
      for (const [name, id] of Object.entries(window.__hz)) {
        const ob = w.obstacles.active.find(o => o.id === id), v = g.entities.obstacleViews.get(id);
        if (!ob || !v) continue;
        const d = ob.s - w.player.s, sign = v.obj.userData.sign, rec = window.__seen[name] ||= { far: -1, near: -1, frame: false, sign: !!sign };
        rec.frame = !!v.obj.userData.frame && v.obj.userData.frame.visible;
        if (sign && d > 15 && d < 35) rec.far = Math.max(rec.far, sign.visible ? sign.material.opacity : 0);
        if (sign && d > 0 && d < 2) rec.near = Math.max(rec.near, sign.visible ? sign.material.opacity : 0);
      }
    };
  });
  check('they are drawn', await until(page, () => Object.keys(window.__seen).length === 4, 8000), JSON.stringify(await G(page, () => window.__seen)));
  await page.screenshot({ path: 'shots/phone-hazards.png' });
  check('a pothole, a missing manhole cover and an open drain each have warning stripes round them and a warning sign above', await G(page, () => ['pothole', 'manhole', 'drain'].every(k => window.__seen[k].sign && window.__seen[k].frame)), JSON.stringify(await G(page, () => window.__seen)));
  check('a harmless puddle has neither', await G(page, () => !window.__seen.puddle.sign && !window.__seen.puddle.frame));
  check('the sign is fully shown well before the hole', await until(page, () => ['pothole', 'manhole', 'drain'].every(k => window.__seen[k].far > 0.95), 15000), JSON.stringify(await G(page, () => window.__seen)));
  // (the picture is a frame or two behind the simulation in the test browser, hence "nearly")
  check('and has all but faded away by the time the rider reaches it', await until(page, () => window.__ldn.world.player.s > window.__ldn.world.obstacles.active.find(o => o.id === window.__hz.drain)?.s + 2 || !window.__ldn.world.obstacles.active.some(o => o.id === window.__hz.drain), 20000) && await G(page, () => ['pothole', 'manhole', 'drain'].every(k => window.__seen[k].near < 0.25)), JSON.stringify(await G(page, () => window.__seen)));
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

if (section('Leaderboard (desktop keys, phone touch, controller)')) {
  const KEY = 'ldnrush.save.v1';
  // end a run on a chosen score, without riding it
  const finish = async (page, score, distance) => {
    // (nothing can knock him off afterwards: the street carries on behind the game over screen, and a real crash there would end the run a second time)
    await G(page, ([s, d]) => { const g = window.__ldn; if (g.state !== 'playing') g.startRun(); g.world.collisions.test = () => null; g.world.score.score = s; g.world.score.distance = d; g.endRun(); }, [score, distance]);
    await until(page, () => !window.__ldn.ui.over.classList.contains('locked'), 8000);      // the game over screen ignores presses for its first half second
    await page.waitForTimeout(100);
  };
  const rows = page => G(page, () => [...document.querySelectorAll('.screen:not(.hidden) .board .row')].map(r => ({ rank: r.querySelector('i').textContent, name: r.querySelector('b').textContent, score: r.querySelector('span').textContent, me: r.classList.contains('me'), house: r.classList.contains('house') })));
  const letters = page => G(page, () => [...document.querySelectorAll('.initials .slot b')].map(b => b.textContent).join(''));
  const slot = page => G(page, () => { const on = document.querySelector('.initials .slot.on'); return on ? Number(on.dataset.slot) : document.querySelector('.btn.entry-on') ? 3 : -1; });
  const saved = page => G(page, k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);

  // ---- desktop, keyboard
  let ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  let page = await open(ctx, 'seed=5');
  await page.click('.screen.menu [data-a=board]');
  let t = await rows(page);
  check('the home screen opens the leaderboard: ten house scores, the bus driver on top', await page.getByRole('heading', { name: 'Leaderboard' }).isVisible() && t.length === 10 && t.every(r => r.house) && t[0].name === 'BUS' && t[0].score === '50,000' && t[9].rank === '10', JSON.stringify(t[0]));
  await page.click('.screen:not(.hidden) [data-a=back]');
  check('Back returns to the home screen', await state(page) === 'menu' && await page.locator('.screen.menu [data-a=play]').isVisible());

  await finish(page, 13370, 842);
  check('a top ten run asks for initials', await state(page) === 'gameover' && await page.getByText('Top ten!').isVisible() && await page.getByText('No. 5 on the leaderboard').isVisible() && await letters(page) === 'AAA' && await slot(page) === 0 && await G(page, () => window.__ldn.ui.entering));
  check('the run is already on the saved table, in case the page is closed now', (await saved(page)).board.length === 1 && (await saved(page)).board[0].score === 13370);
  await page.screenshot({ path: 'shots/board-initials.png' });
  await page.keyboard.type('wad');
  check('typing fills in the initials, steering keys included, and moves on to OK', await letters(page) === 'WAD' && await slot(page) === 3, await letters(page) + ' ' + await slot(page));
  check('typing them does not start a run or pause', await state(page) === 'gameover');
  await page.keyboard.type('phl');
  check('typing again starts them afresh', await letters(page) === 'PHL' && await slot(page) === 3, await letters(page) + ' ' + await slot(page));
  await page.keyboard.press('Enter');
  t = await rows(page);
  check('Enter keeps them: the table shows the run fifth and picked out', await state(page) === 'gameover' && !(await G(page, () => window.__ldn.ui.entering)) && t.length === 10 && t[4].name === 'PHL' && t[4].score === '13,370' && t[4].me && !t[4].house && t.filter(r => r.me).length === 1, JSON.stringify(t[4]));
  check('and does not start the next run by the same press', await page.getByText('RIDE AGAIN').isVisible());
  const s1 = await saved(page);
  check('the initials are saved with the run and remembered', s1.board[0].name === 'PHL' && s1.settings.name === 'PHL', JSON.stringify(s1.board));
  check('the table sits beside the run on a wide screen, inside the page', await G(page, () => { const a = document.querySelector('.over-main').getBoundingClientRect(), b = document.querySelector('.over-board').getBoundingClientRect(), p = document.querySelector('.screen:not(.hidden) .panel').getBoundingClientRect(); return b.left >= a.right && p.top >= 0 && p.bottom <= innerHeight; }));
  await page.screenshot({ path: 'shots/board-over.png' });
  await page.keyboard.press('Enter');
  check('Enter then rides again', await until(page, () => window.__ldn.state === 'playing'));

  await finish(page, 20000, 1100);
  check('next time the initials are filled in and OK is already chosen', await letters(page) === 'PHL' && await slot(page) === 3 && await page.getByText('No. 4 on the leaderboard').isVisible());
  await page.keyboard.press('Enter');
  t = await rows(page);
  check('one press keeps them', t[3].name === 'PHL' && t[3].me && t[5].name === 'PHL' && !t[5].me, JSON.stringify(t.map(r => r.name)));

  await finish(page, 420, 61);
  check('a run short of the table says what it takes', !(await G(page, () => window.__ldn.ui.entering)) && await page.getByText('Wiped out!').isVisible() && await page.getByText('3,500 gets you on the table').isVisible() && (await rows(page)).every(r => !r.me));

  await finish(page, 9000, 500);
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  check('the arrow keys move along the letters', await slot(page) === 0);
  await page.keyboard.press('ArrowUp');
  const up = await letters(page);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  check('and change one: up for the next letter, down for the one before', up === 'QHL' && await letters(page) === 'OHL', up + ' ' + await letters(page));
  await page.keyboard.press('Enter');
  check('the changed initials go on this run only', (await saved(page)).board.map(e => e.name).join() === 'PHL,PHL,OHL' && (await saved(page)).settings.name === 'OHL', JSON.stringify((await saved(page)).board.map(e => e.name)));

  await page.reload();
  await until(page, () => window.__ldn && window.__ldn.state === 'menu' && window.__ldn.frames > 2, 20000);
  await page.click('.screen.menu [data-a=board]');
  t = await rows(page);
  check('the table survives a reload', t[3].name === 'PHL' && t[3].score === '20,000' && t.filter(r => !r.house).length === 3 && t.every(r => !r.me), JSON.stringify(t.map(r => r.name)));
  await page.click('.screen:not(.hidden) [data-a=back]');
  await page.click('.screen.menu [data-a=settings]');
  await page.click('.screen:not(.hidden) [data-a=reset]'); await page.click('.screen:not(.hidden) [data-a=reset]');
  await page.click('.screen:not(.hidden) [data-a=back]');
  await page.click('.screen.menu [data-a=board]');
  check('Reset progress clears the player\'s lines', (await rows(page)).every(r => r.house) && (await saved(page)).board.length === 0);
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();

  // a save from before the leaderboard: its best run goes on the table
  ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(k => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ version: 1, best: { score: 7777, distance: 400, coins: 3, multiplier: 2 }, totals: { runs: 4, coins: 30, distance: 900, tricks: 2 }, wallet: 30 })); }, KEY);
  page = await open(ctx, 'seed=5');
  await page.click('.screen.menu [data-a=board]');
  t = await rows(page);
  check('an older save puts its best score on the table', t[6].name === 'YOU' && t[6].score === '7,777' && !t[6].house, JSON.stringify(t[6]));
  await ctx.close();

  // ---- phone, touch
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  page = await open(ctx, 'seed=5');
  check('the home screen buttons fit a phone: Leaderboard under PLAY, the other two side by side', await G(page, () => {
    const r = q => document.querySelector(q).getBoundingClientRect();
    const a = r('.screen.menu [data-a=play]'), d = r('.screen.menu [data-a=board]'), b = r('.screen.menu [data-a=how]'), c = r('.screen.menu [data-a=settings]');
    const fits = el => el.scrollWidth <= el.clientWidth + 1;
    return a.bottom <= d.top && d.bottom <= b.top && Math.abs(b.top - c.top) < 2 && b.right <= c.left && c.right <= innerWidth && c.bottom <= innerHeight && fits(document.querySelector('.screen.menu [data-a=how]')) && fits(document.querySelector('.screen.menu [data-a=settings]'));
  }));
  await finish(page, 6000, 480);
  check('on a phone the initials have arrows to tap', await page.getByText('Tap the arrows').isVisible() && await page.locator('.initials .slot button').count() === 6);
  await page.tap('.initials .slot[data-slot="0"] [data-step="1"]'); await page.tap('.initials .slot[data-slot="0"] [data-step="1"]');
  await page.tap('.initials .slot[data-slot="2"] [data-step="-1"]');
  check('tapping the arrows changes the letters', await letters(page) === 'CA9' && await slot(page) === 2, await letters(page));
  await page.tap('.initials .slot[data-slot="1"] b');
  check('tapping a letter chooses it', await slot(page) === 1);
  await page.screenshot({ path: 'shots/board-phone-initials.png' });
  await page.tap('.screen:not(.hidden) [data-a=ok]');
  t = await rows(page);
  check('OK keeps them and shows the table', t[6].name === 'CA9' && t[6].me && (await saved(page)).board[0].name === 'CA9', JSON.stringify(t[6]));
  check('the table fits the width of a phone', await G(page, () => { const p = document.querySelector('.screen:not(.hidden) .panel').getBoundingClientRect(); return p.left >= 0 && p.right <= innerWidth && [...document.querySelectorAll('.screen:not(.hidden) .board .row')].every(r => r.scrollWidth <= r.clientWidth + 1); }));
  await page.screenshot({ path: 'shots/board-phone-over.png' });
  await page.tap('.screen:not(.hidden) [data-a=restart]');
  check('RIDE AGAIN starts the next run', await until(page, () => window.__ldn.state === 'playing'));
  await ctx.close();

  // ---- controller, on a television
  const XBOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0';
  ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, userAgent: XBOX });
  await ctx.addInitScript(() => {
    const pad = { id: 'Test controller', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    window.__pad = pad;
    navigator.getGamepads = () => [pad, null, null, null];
  });
  page = await open(ctx, 'seed=5&quality=low');
  const frames = async n => { const f0 = await G(page, () => window.__ldn.frames); await until(page, f => window.__ldn.frames >= f, 8000, f0 + n); };
  const set = (i, on) => G(page, ([i, on]) => { const b = window.__pad.buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async i => { await set(i, true); await frames(1); await set(i, false); await frames(1); };
  const focus = () => G(page, () => { const b = document.querySelector('.padfocus'); return b ? (b.dataset.a || '?') : ''; });
  const B = { a: 0, b: 1, up: 12, down: 13, left: 14, right: 15 };
  await press(B.down); await press(B.down);
  check('the controller reaches Leaderboard under PLAY', await focus() === 'board', await focus());
  await press(B.a);
  check('A opens it, with Back highlighted', await page.getByRole('heading', { name: 'Leaderboard' }).isVisible() && await focus() === 'back' && (await rows(page)).length === 10);
  check('the table is clear of the edges of the television', await G(page, () => { const p = document.querySelector('.screen:not(.hidden) .panel').getBoundingClientRect(); return p.top >= 1080 * 0.025 && p.bottom <= 1080 * 0.975; }));
  await page.screenshot({ path: 'shots/board-tv-table.png' });
  await press(B.b);
  check('B goes back', await state(page) === 'menu' && !(await G(page, () => window.__ldn.ui.panelOpen)));
  await finish(page, 6000, 480);
  check('with a controller the initials say which buttons to use', await page.getByText('Up and down change a letter').isVisible() && await slot(page) === 0 && await focus() === '');
  await press(B.b);
  check('B on the first letter does not leave the screen', await state(page) === 'gameover' && await slot(page) === 0);
  await press(B.up);
  check('up changes the letter', await letters(page) === 'BAA', await letters(page));
  await press(B.a);
  check('A moves to the next letter', await slot(page) === 1);
  await press(B.down);
  await press(B.right);
  check('down goes back through the digits, right moves on', await letters(page) === 'B9A' && await slot(page) === 2, await letters(page));
  await press(B.a);
  check('A on the last letter moves to OK', await slot(page) === 3 && await G(page, () => window.__ldn.ui.entering));
  await page.screenshot({ path: 'shots/board-tv-initials.png' });
  await press(B.a);
  t = await rows(page);
  check('A on OK keeps them', !(await G(page, () => window.__ldn.ui.entering)) && t[6].name === 'B9A' && t[6].me && (await saved(page)).settings.name === 'B9A', JSON.stringify(t[6]));
  check('and RIDE AGAIN is highlighted, without the run having restarted', await focus() === 'restart' && await state(page) === 'gameover', await focus());
  check('the game over panel is clear of the edges of the television', await G(page, () => { const p = document.querySelector('.screen:not(.hidden) .panel').getBoundingClientRect(); return p.top >= 1080 * 0.025 && p.bottom <= 1080 * 0.975 && p.left >= 1920 * 0.03 && p.right <= 1920 * 0.97; }));
  await page.screenshot({ path: 'shots/board-tv-over.png' });
  await press(B.a);
  check('A rides again', await until(page, () => window.__ldn.state === 'playing', 5000));
  check('no frame errors on the television', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

if (section("The phone's Back button, for the Android app (phone)")) {
  // 0.13.1: the Android app shell passes the phone's Back button to window.rushHourBack()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await open(ctx, 'seed=5');
  await until(page, () => window.__ldn.state === 'menu');
  check('the page offers the app a Back handler', await G(page, () => typeof window.rushHourBack === 'function'));
  check('on the home screen with nothing open it answers no, so the app can step aside', await G(page, () => window.rushHourBack() === false && window.__ldn.state === 'menu'));
  await page.click('[data-a="board"]');
  await until(page, () => window.__ldn.ui.panelOpen);
  check('with the leaderboard open it closes it', await G(page, () => window.rushHourBack() === true && !window.__ldn.ui.panelOpen && window.__ldn.state === 'menu'));
  await G(page, () => { window.__ldn.startRun(); window.__ldn.world.collisions.test = () => null; });
  await until(page, () => window.__ldn.state === 'playing');
  check('during a run it pauses', await G(page, () => window.rushHourBack() === true && window.__ldn.state === 'paused'));
  check('on the pause screen it carries on', await G(page, () => window.rushHourBack() === true && window.__ldn.state === 'playing'));
  await G(page, () => { const g = window.__ldn; g.world.score.score = 120; g.endRun(); });
  await until(page, () => window.__ldn.state === 'gameover' && !window.__ldn.ui.over.classList.contains('locked'));
  check('after a run it goes back to the home screen', await G(page, () => window.rushHourBack() === true && window.__ldn.state === 'menu'));
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();
}

if (section('Painted street and Blender interface art (phone and desktop)')) {
  // 0.14.0, Philip: "Replace the art still marked as temporary"
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await open(ctx, 'seed=5');
  await until(page, () => window.__ldn.state === 'menu');
  const r = await G(page, () => { const g = window.__ldn, a = g.renderer.textures.atlas; return { art: a.art, arches: a.names.includes('arches'), backdrop: g.renderer.backdrop, sky: !!g.renderer.scene.environment }; });
  check('the painted sheets are on the street: shopfronts, arches, road, sky and skyline', r.art === true && r.arches && r.backdrop === true && r.sky, JSON.stringify(r));
  const btn = await G(page, () => { const c = getComputedStyle(document.querySelector('[data-a="play"]')); return { src: c.borderImageSource.slice(0, 28), slice: c.borderImageSlice, bg: c.backgroundImage }; });
  check('the menu buttons are the Blender plate, stretched from its middle', /^url\("data:image\/webp/.test(btn.src) && /fill/.test(btn.slice) && btn.bg === 'none', JSON.stringify(btn));
  const plate = await G(page, () => new Promise(res => { const c = getComputedStyle(document.querySelector('[data-a="play"]')); const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res(null); im.src = c.borderImageSource.slice(5, -2); }));
  check('and the plate picture reads as a picture (512 x 200)', plate && plate.w === 512 && plate.h === 200, JSON.stringify(plate));
  await G(page, () => { window.__ldn.startRun(); window.__ldn.world.collisions.test = () => null; });
  await until(page, () => window.__ldn.state === 'playing');
  const round = await G(page, () => { const q = (sel, ps) => getComputedStyle(document.querySelector(sel), ps).backgroundImage.slice(0, 28); return { hop: q('.tbtn.act', '::before'), pedal: q('.tbtn.pedal', '::before'), pause: q('.pause-btn', '::after'), own: getComputedStyle(document.querySelector('.tbtn.act')).backgroundImage }; });
  check('the touch buttons and the pause button are the Blender round button', [round.hop, round.pedal, round.pause].every(u => /^url\("data:image\/webp/.test(u)) && round.own === 'none', JSON.stringify(round));
  // 0.14.1 (Philip: the buttons "don't fit the letters"): every word must sit inside the yellow face of its button with room to spare.
  // The face is a circle 0.40 of the button's width across its radius, centred 44% of the way down the button's box.
  const fit = await G(page, () => { const out = {}; const l = document.querySelector('.tbtn.act .l'); const was = l.textContent;
    const measure = (sel, name) => { const b = document.querySelector(sel).getBoundingClientRect(), t = document.querySelector(sel + ' span').getBoundingClientRect();
      const cx = b.left + b.width / 2, cy = b.top + b.height * 0.443, R = b.width * 0.40;
      out[name] = { size: Math.round(b.width), reach: +Math.max(...[[t.left, t.top], [t.right, t.top], [t.left, t.bottom], [t.right, t.bottom]].map(([x, y]) => Math.hypot(x - cx, y - cy) / R)).toFixed(2) }; };
    measure('.tbtn.pedal', 'PEDAL'); measure('.tbtn.brake', 'BRAKE'); l.textContent = 'HOP'; measure('.tbtn.act', 'HOP'); l.textContent = 'TRICK'; measure('.tbtn.act', 'TRICK'); l.textContent = was; return out; });
  check('PEDAL, BRAKE, HOP and TRICK sit well inside the face of their buttons', Object.values(fit).every(f => f.reach <= 0.85), JSON.stringify(fit));
  await G(page, () => document.querySelector('.tbtn.pedal').classList.add('down'));
  check('a pressed touch button changes to the red one', await G(page, () => { const up = getComputedStyle(document.querySelector('.tbtn.brake'), '::before').backgroundImage, down = getComputedStyle(document.querySelector('.tbtn.pedal'), '::before').backgroundImage; return down !== up && /^url\("data:image\/webp/.test(down); }));
  await G(page, () => document.querySelector('.tbtn.pedal').classList.remove('down'));
  const icons = await G(page, () => Promise.all([...document.querySelectorAll('.pup img')].map(im => im.decode().then(() => ({ webp: im.src.startsWith('data:image/webp'), w: im.naturalWidth })).catch(() => null))));
  check('the four power-up pictures on the HUD are the Blender tokens', icons.length === 4 && icons.every(i => i && i.webp && i.w === 128), JSON.stringify(icons));
  await G(page, () => { const w = window.__ldn.world; window.__hole = w.obstacles.place('pothole', w.player.s + 40, 1).id; });
  check('the warning sign over a hole is the Blender sign', await until(page, () => { const v = window.__ldn.entities.obstacleViews.get(window.__hole), sign = v && v.obj.userData.sign; return !!sign && sign.material.map.userData.art === true && sign.material.map.image.naturalWidth === 256; }, 15000));
  await page.screenshot({ path: 'shots/phone-art.png' });
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();

  // a shout bubble must not fill the screen as its vehicle passes between the rider and the camera
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page2 = await open(ctx2, 'seed=5&autostart');
  await until(page2, () => window.__ldn.state === 'playing');
  await noCollide(page2);
  await G(page2, () => {
    const g = window.__ldn, w = g.world;
    w.traffic.zones.unshift({ a: 0, b: 6000 });
    window.__bub = { far: 0, close: 0, seen: 0 };
    const tick = g.tick.bind(g);
    g.tick = now => {
      tick(now);
      for (const [id, v] of g.entities.vehicleViews) {
        const veh = w.traffic.vehicles.find(x => x.id === id), rig = v.obj.userData.rig;
        if (!veh || !rig || !rig.bubble) continue;
        const gap = veh.s - w.player.s, size = rig.bubble.visible && rig.root.visible ? rig.bubble.scale.x * rig.root.scale.x : 0;
        window.__bub.seen++;
        if (gap > 20 && gap < 60) window.__bub.far = Math.max(window.__bub.far, size);
        if (gap < 2 && gap > -9) window.__bub.close = Math.max(window.__bub.close, size);
      }
    };
  });
  const bub = await until(page2, () => window.__bub.far > 2 && window.__ldn.world.player.s > 260, 60000) && await G(page2, () => window.__bub);
  check('a driver\'s shout bubble is full size up the road and gone by the time the vehicle is beside the camera', bub && bub.far > 2 && bub.close < 0.2, JSON.stringify(await G(page2, () => window.__bub)));
  await ctx2.close();

  // the street without the sheets (?noart, and what a failed picture falls back to) still works
  const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page3 = await open(ctx3, 'seed=5&noart&autostart');
  await until(page3, () => window.__ldn.state === 'playing');
  await page3.waitForTimeout(1500);
  check('without the painted sheets the code-drawn street still runs', await G(page3, () => { const g = window.__ldn; return g.renderer.textures.atlas.art === false && g.renderer.backdrop === false && g.lastError === '' && g.world.player.s > 5; }), await G(page3, () => window.__ldn.lastError));
  await ctx3.close();
}

// ------------------------------------------------------------ districts (0.15.0)
if (section('Districts: the tunnel, the new streets and the Start in button (phone)')) {
  // Philip, 3 Dec: "id like to build out 3 more stages" / "yeah go ahead with your recommendation": The City, South Bank and Soho,
  // joined into one ride by a tunnel about every kilometre, each unlocked the first time it is reached.
  const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
  const fast = (page, speed = 34) => G(page, v => { const w = window.__ldn.world; w.collisions.test = () => null; w.difficulty.cruiseSpeed = () => v; }, speed);
  const ctx = await browser.newContext(phone);
  const page = await open(ctx, 'seed=22');
  await until(page, () => window.__ldn.state === 'menu');
  const home = await G(page, () => { const g = window.__ldn, b = document.querySelector('.btn.district'); return { hidden: b.classList.contains('hidden'), start: g.startDistrict, picture: g.renderer.district, title: g.world.road.single, unlocked: g.save.data.unlocked.districts.join() }; });
  check('a new player starts in Camden, with no "Start in" button yet', home.hidden && home.start === 'camden' && home.picture === 'camden' && home.title === true && home.unlocked === 'camden', JSON.stringify(home));
  await G(page, () => {
    const g = window.__ldn;
    window.__d = { events: [], longest: 0, inTunnel: 0, banner: '' };
    g.events.on('district', e => window.__d.events.push(e.id + ':' + e.lap));
    g.startRun();
  });
  await until(page, () => window.__ldn.state === 'playing');
  await G(page, () => { window.__ldn.opts.bot = true; });
  await fast(page);
  await G(page, () => {
    const g = window.__ldn, w = g.world, tick = g.tick.bind(g);
    g.tick = now => {
      const t0 = performance.now();
      tick(now);
      const d = window.__d, s = w.player.s;
      if (s > 880 && s < 1000) {
        d.longest = Math.max(d.longest, performance.now() - t0);
        for (const veh of w.traffic.vehicles) if (veh.s > 880 && veh.s < 1000 && !veh.bumped) d.inTunnel++;
      }
      const b = document.querySelector('.district-banner');
      if (b && b.classList.contains('on') && !d.banner) d.banner = b.textContent;
    };
  });
  check('the street is Camden to begin with', await G(page, () => { const g = window.__ldn; return g.world.district === 'camden' && g.director.district === 'camden' && g.director.repaints === 0 && g.world.road.single === false; }));
  check('the rider reaches the tunnel (880 m)', await until(page, () => window.__ldn.world.player.s > 884, 150000), JSON.stringify(await P(page)));
  await until(page, () => window.__ldn.world.player.s > 905, 20000);
  await page.screenshot({ path: 'shots/phone-district-tunnel.png' });
  check('in the tunnel the pictures are repainted for the next district, once', await until(page, () => window.__ldn.director.lap === 1 && window.__ldn.director.repaints === 1, 60000), JSON.stringify(await G(page, () => ({ lap: window.__ldn.director.lap, repaints: window.__ldn.director.repaints, s: window.__ldn.world.player.s }))));
  check('and the ride says so as it comes out into The City', await until(page, () => window.__d.events.length === 1 && window.__ldn.world.district === 'city', 60000), JSON.stringify(await G(page, () => window.__d)));
  await until(page, () => window.__ldn.world.player.s > 1035, 30000);
  await page.screenshot({ path: 'shots/phone-district-city.png' });
  const city = await G(page, () => { const g = window.__ldn, d = window.__d; return { events: d.events.join(), banner: d.banner, picture: g.renderer.district, unlocked: g.save.data.unlocked.districts.join(), inTunnel: d.inTunnel, longest: Math.round(d.longest), hearts: g.world.player.hearts, err: g.lastError, chunk: g.world.path.chunkAt(g.world.player.s).district }; });
  check('the banner names it and says it is unlocked', /The City/i.test(city.banner) && /8:59/.test(city.banner) && /New district unlocked/i.test(city.banner), city.banner);
  check('the picture, the road and the save all agree it is The City', city.events === 'city:1' && city.picture === 'city' && city.chunk === 'city' && city.unlocked === 'camden,city', JSON.stringify(city));
  check('no vehicle was in the tunnel, and no frame errors', city.inTunnel === 0 && city.err === '', JSON.stringify(city));
  console.log(`  info longest frame in the tunnel ${city.longest} ms (software rendering here: not a measure of a phone)`);
  const cityLife = await until(page, () => { const g = window.__ldn, w = g.world; window.__seen = window.__seen || {}; const s = window.__seen;
    if (w.pedestrians.stops.some(st => st.kind === 'bankers')) s.queue = true;
    if (w.pedestrians.pedestrians.some(q => q.type === 'banker' && q.stop === undefined)) s.sprinter = true;
    if (g.entities.courierViews.size > 0) s.courier = true;
    return (s.queue && s.sprinter && s.courier) || w.player.s > 1840; }, 120000);
  const seenCity = await G(page, () => window.__seen);
  check('The City has its queue of bankers, its sprinting office workers and a courier', cityLife && seenCity.queue && seenCity.sprinter && seenCity.courier, JSON.stringify(seenCity));

  // back on the home screen there is now a choice of where to start
  await G(page, () => window.__ldn.toMenu());
  await until(page, () => window.__ldn.state === 'menu');
  const btn = await G(page, () => { const b = document.querySelector('.btn.district'), r = b.getBoundingClientRect(); return { hidden: b.classList.contains('hidden'), text: b.textContent, w: Math.round(r.width), h: Math.round(r.height), left: r.left, right: r.right }; });
  check('the home screen now has a "Start in Camden" button that fits the screen', !btn.hidden && /Start in\s*Camden/.test(btn.text) && btn.h >= 40 && btn.left >= 0 && btn.right <= 390, JSON.stringify(btn));
  await page.tap('.btn.district');
  check('pressing it steps on to The City, and the title street moves there', await until(page, () => { const g = window.__ldn; return /The City/.test(document.querySelector('.btn.district').textContent) && g.startDistrict === 'city' && g.renderer.district === 'city' && g.world.road.start === 'city' && g.world.road.single; }, 20000), JSON.stringify(await G(page, () => ({ text: document.querySelector('.btn.district').textContent, start: window.__ldn.startDistrict, picture: window.__ldn.renderer.district }))));
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'shots/phone-menu-city.png' });
  await G(page, () => window.__ldn.startRun());
  await until(page, () => window.__ldn.state === 'playing');
  check('a ride then starts in The City', await G(page, () => { const w = window.__ldn.world; return w.start === 'city' && w.district === 'city' && w.path.chunks[0].district === 'city' && w.path.chunks[0].theme === 'towers'; }));
  await page.reload();
  await until(page, () => window.__ldn && window.__ldn.state === 'menu' && window.__ldn.frames > 2, 20000);
  check('and the choice is remembered', await G(page, () => window.__ldn.startDistrict === 'city' && window.__ldn.renderer.district === 'city' && /The City/.test(document.querySelector('.btn.district').textContent)));
  await page.tap('.btn.district');
  check('pressing it again comes round to Camden', await until(page, () => window.__ldn.startDistrict === 'camden' && window.__ldn.renderer.district === 'camden', 20000));
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();

  // South Bank: the lifting bridge, the pigeons and a living statue
  const ctx2 = await browser.newContext(phone);
  const sb = await open(ctx2, 'seed=3&district=southbank&bot&autostart');
  await until(sb, () => window.__ldn.state === 'playing');
  await fast(sb, 30);
  await G(sb, () => { const g = window.__ldn; window.__sb = { jumps: 0, flocks: 0, splash: 0, statue: false, birds: false, high: 0 };
    g.events.on('bridgeJump', () => window.__sb.jumps++); g.events.on('flock', () => window.__sb.flocks++); g.events.on('hit', () => window.__sb.splash++);
    const tick = g.tick.bind(g);
    g.tick = now => { tick(now); const w = g.world, d = window.__sb;
      if (w.pedestrians.pedestrians.some(q => q.type === 'statue')) d.statue = true;
      if (g.entities.flockViews.size > 0) d.birds = true;
      if (w.path.chunkAt(w.player.s).theme === 'crossing') d.high = Math.max(d.high, w.player.y); }; });
  check('a ride from the South Bank is painted for it from the start', await G(sb, () => { const g = window.__ldn; return g.renderer.district === 'southbank' && g.world.district === 'southbank' && g.director.repaints >= 1; }));
  check('the rider reaches the bridge over the river', await until(sb, () => window.__ldn.world.path.chunkAt(window.__ldn.world.player.s).theme === 'crossing', 150000), JSON.stringify(await P(sb)));
  await until(sb, () => window.__ldn.world.player.s > 470, 30000);
  await sb.screenshot({ path: 'shots/phone-district-bridge.png' });
  check('and jumps the gap where it is lifting', await until(sb, () => window.__sb.jumps === 1 && window.__ldn.world.player.s > 520, 60000), JSON.stringify(await G(sb, () => window.__sb)));
  const south = await G(sb, () => ({ ...window.__sb, hearts: window.__ldn.world.player.hearts, err: window.__ldn.lastError }));
  check('with no heart lost, pigeons going up and a living statue on the way', south.hearts === 3 && south.splash === 0 && south.high > 1.3 && south.flocks > 0 && south.birds && south.statue && south.err === '', JSON.stringify(south));
  await ctx2.close();

  // Soho: night, Chinatown and the lion dance
  const ctx3 = await browser.newContext(phone);
  const so = await open(ctx3, 'seed=2&district=soho&bot&autostart');
  await until(so, () => window.__ldn.state === 'playing');
  await fast(so, 26);
  await G(so, () => { const g = window.__ldn; window.__so = { lion: false, drummers: 0, gate: false, hits: 0 };
    g.events.on('hit', () => window.__so.hits++);
    const tick = g.tick.bind(g);
    g.tick = now => { tick(now); const w = g.world, d = window.__so;
      if (w.pedestrians.pedestrians.some(q => q.type === 'lion')) d.lion = true;
      d.drummers = Math.max(d.drummers, w.pedestrians.pedestrians.filter(q => q.type === 'drummer').length);
      const c = w.path.chunkAt(w.player.s + 30); if (c.theme === 'chinatown' && c.feature === 'bridge') d.gate = true; }; });
  check('a ride from Soho is at night', await G(so, () => { const g = window.__ldn; return g.renderer.district === 'soho' && g.world.district === 'soho'; }));
  await until(so, () => window.__ldn.world.player.s > 120, 60000);
  await so.screenshot({ path: 'shots/phone-district-soho.png' });
  check('the rider reaches Chinatown and the lion dance', await until(so, () => window.__so.lion && window.__ldn.world.player.s > 350, 150000), JSON.stringify(await G(so, () => window.__so)));
  await so.screenshot({ path: 'shots/phone-district-lion.png' });
  await until(so, () => window.__ldn.world.player.s > 460, 60000);
  const soho = await G(so, () => ({ ...window.__so, hearts: window.__ldn.world.player.hearts, err: window.__ldn.lastError }));
  check('through the gate, past the lion and its two drummers, with nobody touched', soho.gate && soho.lion && soho.drummers === 2 && soho.hits === 0 && soho.hearts === 3 && soho.err === '', JSON.stringify(soho));
  await ctx3.close();

  // an unknown district in the address is ignored
  const ctx4 = await browser.newContext(phone);
  const odd = await open(ctx4, 'seed=5&district=atlantis');
  check('an unknown ?district= starts in Camden', await G(odd, () => window.__ldn.startDistrict === 'camden' && window.__ldn.renderer.district === 'camden' && window.__ldn.lastError === ''));
  await ctx4.close();
}

if (section('Controller and television layout (1920x1080, as Edge on an Xbox)')) {
  // the page itself: the loading message must come before the game's script, or the page is blank while it downloads
  const html = fs.readFileSync(file, 'utf8');
  const at = t => html.indexOf(t);
  check('the loading message comes before the game script in the page', at('id="preboot"') > 0 && at('id="preboot"') < at('<script type="module"'), `${at('id="preboot"')} ${at('<script type="module"')}`);
  check('a browser too old for the game is told so', /<script nomodule>[^<]*NEWER BROWSER/.test(html));

  const XBOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0';
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, userAgent: XBOX });
  // a stand-in controller: the page reads it through the same call as a real one
  await ctx.addInitScript(() => {
    const pad = { id: 'Test controller', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    window.__pad = pad;
    navigator.getGamepads = () => [pad, null, null, null];
  });
  const page = await open(ctx, 'seed=5');
  const frames = async n => { const f0 = await G(page, () => window.__ldn.frames); await until(page, f => window.__ldn.frames >= f, 8000, f0 + n); };
  const set = (i, on) => G(page, ([i, on]) => { const b = window.__pad.buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  // one frame down, one frame up: the test browser draws a few frames a second, and a longer hold would auto-repeat
  const press = async i => { await set(i, true); await frames(1); await set(i, false); await frames(1); };
  const stick = async (x, y) => { await G(page, ([x, y]) => { window.__pad.axes[0] = x; window.__pad.axes[1] = y; }, [x, y]); await frames(1); };
  const focus = () => G(page, () => { const b = document.querySelector('.padfocus'); return b ? (b.dataset.a || b.dataset.set + '=' + b.dataset.v || b.dataset.bind || '?') : ''; });
  const B = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, menu: 9, up: 12, down: 13, left: 14, right: 15 };

  check('the game knows it is on a television', await G(page, () => window.__ldn.tv === true && document.querySelector('.ui').classList.contains('tv')));
  check('the loading message has gone', await G(page, () => !document.getElementById('preboot')));
  check('the interface is drawn one and a half times larger at 1080 lines', await G(page, () => { const z = getComputedStyle(document.querySelector('.ui')).zoom; return Math.abs(parseFloat(z) - 1.5) < 0.01; }), await G(page, () => getComputedStyle(document.querySelector('.ui')).zoom));
  check('graphics start on High on a Series console', await G(page, () => window.__ldn.renderer.quality === 'high'));
  check('the home screen says how to hand the controller to the game', await page.getByText('Use game controls').first().isVisible());
  const inside = sel => G(page, sel => { const r = document.querySelector(sel).getBoundingClientRect(); return r.left >= 1920 * 0.03 && r.right <= 1920 * 0.97 && r.top >= 1080 * 0.025 && r.bottom <= 1080 * 0.975; }, sel);
  check('the home screen buttons are clear of the edges of the screen', await inside('.screen.menu [data-a=play]') && await inside('.screen.menu [data-a=settings]') && await inside('.menu-top .wallet'));
  check('nothing is highlighted before the controller is touched', await focus() === '' && await G(page, () => !document.querySelector('.ui').classList.contains('pad')));

  // menus
  await press(B.down);
  check('the first push of the D-pad brings up the highlight, on PLAY', await focus() === 'play' && await G(page, () => document.querySelector('.ui').classList.contains('pad')), await focus());
  await page.screenshot({ path: 'shots/tv-menu.png' });
  await press(B.down);
  check('down moves to Leaderboard', await focus() === 'board', await focus());
  await press(B.down);
  check('down again moves to How to play', await focus() === 'how', await focus());
  await press(B.right);
  check('right moves to Settings beside it', await focus() === 'settings', await focus());
  await press(B.down);
  check('and down stops there', await focus() === 'settings', await focus());
  await press(B.up); await press(B.up);
  check('up twice goes back to PLAY', await focus() === 'play', await focus());
  await stick(0, 1); await stick(0, 0);
  check('the left stick moves the highlight too', await focus() === 'board', await focus());
  await set(B.down, true); await frames(3); await set(B.down, false); await frames(1);
  check('a press that lasts a few slow frames still moves one button', await focus() === 'how', await focus());
  await press(B.right);
  await press(B.a);
  check('A opens Settings', await G(page, () => window.__ldn.ui.panelOpen) && await page.getByText('Speed effects').isVisible());
  check('the highlight starts on the first setting', (await focus()).startsWith('sound='), await focus());
  await press(B.down); await press(B.down);
  const before = await G(page, () => window.__ldn.save.data.settings.speedFx);
  const on = await focus();
  await press(on === 'speedfx=1' ? B.right : B.left);
  const other = await focus();
  await press(B.a);
  check('A changes the highlighted setting', (await G(page, () => window.__ldn.save.data.settings.speedFx)) !== before && other.startsWith('speedfx='), `${on} -> ${other}`);
  check('and the highlight stays where it was', await focus() === other, await focus());
  await press(on === 'speedfx=1' ? B.left : B.right); await press(B.a);
  await page.screenshot({ path: 'shots/tv-settings.png' });
  await press(B.b);
  check('B goes back to the home screen', await G(page, () => !window.__ldn.ui.panelOpen && window.__ldn.state === 'menu') && await focus() === 'play', await focus());
  await press(B.down); await press(B.down); await press(B.a);
  check('How to play starts with the controller on a television', await G(page, () => { const h = [...document.querySelectorAll('.screen:not(.hidden) .panel h3')].map(e => e.textContent); return h[0] === 'Controller'; }));
  const top0 = await G(page, () => document.querySelector('.screen:not(.hidden)').scrollTop);
  await press(B.down); await press(B.down);
  check('down scrolls a long page when there is no button below', await G(page, () => document.querySelector('.screen:not(.hidden)').scrollTop) > top0);
  await G(page, () => { window.__pad.axes[3] = -1; }); await frames(4); await G(page, () => { window.__pad.axes[3] = 0; });
  check('the right stick scrolls it back up', await until(page, t => document.querySelector('.screen:not(.hidden)').scrollTop < t, 3000, (await G(page, () => document.querySelector('.screen:not(.hidden)').scrollTop)) + 1) || await G(page, () => document.querySelector('.screen:not(.hidden)').scrollTop === 0));
  await press(B.b);

  // a run
  await press(B.a);
  check('A on PLAY starts a run', await until(page, () => window.__ldn.state === 'playing', 5000));
  await noCollide(page);
  await frames(4);
  check('that press does not also make him hop', (await P(page)).grounded);
  check('the reminder strip shows controller buttons, and no touch buttons', await G(page, () => document.querySelectorAll('.keys kbd.pb').length === 7 && document.querySelector('.touch').classList.contains('hidden') && !document.querySelector('.keys').classList.contains('hidden')));
  check('the HUD is clear of the edges of the screen', await inside('.hud-tl') && await inside('.hud-tr') && await inside('.keys'));
  await page.screenshot({ path: 'shots/tv-run.png' });
  const lane0 = (await P(page)).lane;
  await press(B.right);
  check('D-pad right changes lane', await until(page, l => window.__ldn.world.player.lane === l, 3000, lane0 + 1) || lane0 === 2, `${lane0} -> ${(await P(page)).lane}`);
  const lane1 = (await P(page)).lane;
  await stick(-1, 0); await frames(6);
  check('holding the stick left moves one lane, not two', (await P(page)).lane === lane1 - 1, `${lane1} -> ${(await P(page)).lane}`);
  await stick(0, 0);
  // a browser that sends an arrow key as well as the controller press must still move one lane
  const lane2 = (await P(page)).lane;
  await G(page, () => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight' })); const b = window.__pad.buttons[15]; b.pressed = true; b.value = 1; });
  await frames(3);
  await G(page, () => { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight', key: 'ArrowRight' })); const b = window.__pad.buttons[15]; b.pressed = false; b.value = 0; });
  await frames(6);
  check('a press that arrives as a key and a button counts once', (await P(page)).lane === lane2 + 1, `${lane2} -> ${(await P(page)).lane}`);
  await set(B.a, true);
  check('A hops', await until(page, () => !window.__ldn.world.player.grounded, 3000));
  await set(B.a, false);
  await until(page, () => window.__ldn.world.player.grounded, 5000);
  await set(B.b, true);
  check('B ducks while it is held', await until(page, () => window.__ldn.world.player.crouching, 3000));
  await set(B.b, false);
  await until(page, () => !window.__ldn.world.player.crouching, 5000);
  await set(B.rt, true);
  check('the right trigger pedals faster', await until(page, () => window.__ldn.world.player.sprinting, 3000));
  await set(B.rt, false);
  check('and letting go stops', await until(page, () => !window.__ldn.world.player.sprinting, 3000));
  await set(B.lt, true);
  check('the left trigger brakes', await until(page, () => window.__ldn.world.player.braking, 3000));
  await set(B.lt, false);
  await press(B.y);
  check('Y pauses', await state(page) === 'paused');
  check('the pause menu is highlighted on RESUME', await focus() === 'resume', await focus());
  await page.screenshot({ path: 'shots/tv-pause.png' });
  await press(B.b);
  check('B resumes', await state(page) === 'playing');
  await press(B.menu);
  check('the Menu button pauses too', await state(page) === 'paused');
  await press(B.a);
  check('A on RESUME carries on', await state(page) === 'playing');
  // Edge on Xbox treats B as "back" until the player switches to game controls: the game must survive it
  const url = page.url();
  await G(page, () => history.back());
  await page.waitForTimeout(600);
  check('the browser\'s Back does not leave the game: it pauses it', page.url() === url && await state(page) === 'paused', page.url() + ' ' + await state(page));
  // moving the mouse (on a console, the browser's own pointer) hands the screen back to the pointer
  await page.mouse.move(700, 200); await page.mouse.move(960, 300, { steps: 4 });
  check('moving the pointer removes the highlight and shows the pointer again', await G(page, () => !document.querySelector('.ui').classList.contains('pad') && !document.querySelector('.padfocus')));
  await press(B.down);
  check('and the controller brings it back', await focus() === 'resume', await focus());
  // so does a click
  await page.mouse.click(960, 300);
  check('using the pointer again removes the highlight', await G(page, () => !document.querySelector('.ui').classList.contains('pad') && !document.querySelector('.padfocus')));
  check('no frame errors', await G(page, () => window.__ldn.lastError === ''), await G(page, () => window.__ldn.lastError));
  await ctx.close();

  // a 4K television: the page is 1080 lines of 2 pixels each, and the game still draws 1080
  const uhd = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, userAgent: XBOX });
  const big = await open(uhd, 'seed=5');
  check('on a 4K screen the picture is 1080 lines, not 2160', await G(big, () => { const c = document.querySelector('canvas.game'); return c.height === 1080 && c.width === 1920; }), await G(big, () => { const c = document.querySelector('canvas.game'); return c.width + 'x' + c.height; }));
  await uhd.close();
  // an Xbox One is much slower: Auto starts it on Low. And a phone is not a television.
  const old = await browser.newContext({ viewport: { width: 1280, height: 720 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0' });
  const one = await open(old, 'seed=5');
  check('an Xbox One starts on Low graphics', await G(one, () => window.__ldn.renderer.quality === 'low' && window.__ldn.tv));
  check('at 720 lines the interface is not enlarged', await G(one, () => Math.abs(parseFloat(getComputedStyle(document.querySelector('.ui')).zoom) - 1) < 0.01));
  await old.close();
  const plain = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pc = await open(plain, 'seed=5');
  check('a computer gets no television layout and no Xbox tip', await G(pc, () => !window.__ldn.tv && !document.querySelector('.ui').classList.contains('tv') && document.querySelector('.xbox-tip').classList.contains('hidden')));
  await plain.close();
}

check('no console errors', errors.length === 0, errors.slice(0, 5).join(' | '));
console.log(`\n${passed} passed, ${failed} failed`);
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
