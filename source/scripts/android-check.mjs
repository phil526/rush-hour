// Checks the Android test build on a running emulator or a plugged-in phone:
//   node scripts/android-check.mjs path/to/app-debug.apk [outDir]      (default outDir: out/android-check)
// Needs adb on the PATH and Node 22 or later. It installs the app, starts it, and talks to the game inside the
// app's WebView over the WebView's own debugging socket (test builds have it switched on), so every check below
// is made on the real app, not on a browser standing in for it. Screenshots and results.json go to outDir.
// GitHub runs this after every build (.github/workflows/android.yml). An emulator draws with software, so
// nothing here says how smooth the game is on a real phone.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const apk = process.argv[2];
const out = path.resolve(process.argv[3] || 'out/android-check');
if (!apk || !fs.existsSync(apk)) { console.error('usage: node scripts/android-check.mjs path/to/app-debug.apk [outDir]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const PKG = 'io.github.phil526.rushhour.test';
const ACTIVITY = `${PKG}/io.github.phil526.rushhour.MainActivity`;
const PORT = 9333;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const adbRaw = (...args) => execFileSync('adb', args, { maxBuffer: 64 << 20 });
const tryAdb = (...args) => { try { return adb(...args); } catch (e) { return String(e.stdout || '') + String(e.stderr || e.message); } };

let passed = 0, failed = 0;
const results = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++; else failed++;
  results.push({ name, ok: !!ok, detail: String(detail) });
  console.log((ok ? '  ok   ' : '  FAIL ') + name + (detail !== '' && (!ok || detail) ? '  -> ' + detail : ''));
};
const shot = name => { try { fs.writeFileSync(path.join(out, name + '.png'), adbRaw('exec-out', 'screencap', '-p')); } catch (e) { console.log('  (no screenshot ' + name + ': ' + e.message + ')'); } };

// --- the WebView's debugging socket ---------------------------------------------------------------------------
let ws = null, nextId = 1;
const waiting = new Map();
const jsErrors = [];
async function connect(timeout = 90000) {
  if (ws) { try { ws.close(); } catch { /* already gone */ } ws = null; }
  const until = Date.now() + timeout;
  let last = '';
  while (Date.now() < until) {
    try {
      const pid = adb('shell', 'pidof', PKG).split(/\s+/)[0];
      if (pid) {
        tryAdb('forward', '--remove', `tcp:${PORT}`);
        adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
        const pages = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
        const page = pages.find(p => p.type === 'page' && /^https?:\/\/localhost/.test(p.url));
        if (page) {
          ws = new WebSocket(page.webSocketDebuggerUrl);
          await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('socket refused')); });
          ws.onmessage = ev => {
            const m = JSON.parse(ev.data);
            if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
            else if (m.method === 'Runtime.exceptionThrown') jsErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
            else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') jsErrors.push('console.error: ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
          };
          await cdp('Runtime.enable');
          return page.url;
        }
        last = 'no page yet: ' + JSON.stringify(pages.map(p => p.url));
      } else last = 'app not running';
    } catch (e) { last = e.message; }
    await sleep(1500);
  }
  throw new Error('could not reach the WebView: ' + last);
}
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = nextId++;
  waiting.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params }));
  setTimeout(() => { if (waiting.has(id)) { waiting.delete(id); rej(new Error(method + ' timed out')); } }, 60000);
});
/** Run a function in the page and return its (JSON) result. */
async function G(fn, arg) {
  const r = await cdp('Runtime.evaluate', { expression: `(${fn})(${JSON.stringify(arg ?? null)})`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function waitFor(fn, timeout, arg) {
  const until = Date.now() + timeout;
  let v;
  let n = 0;
  while (Date.now() < until) {
    try { v = await G(fn, arg); if (v) return v; } catch { /* page is between loads */ }
    if (++n % 10 === 0 && !alive()) throw new Error('the emulator or phone stopped answering');
    await sleep(1000);
  }
  return v || false;
}
/** A real finger tap on the middle of an element. `pageTop` is where the page starts on the screen, in screen pixels. */
let pageTop = 0;
async function tap(selector) {
  const p = await G(sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2) * devicePixelRatio, y: (r.top + r.height / 2) * devicePixelRatio }; }, selector);
  if (!p) return false;
  adb('shell', 'input', 'tap', String(Math.round(p.x)), String(Math.round(p.y + pageTop)));
  return true;
}
const alive = () => /^device/.test(tryAdb('get-state'));
const focus = () => (tryAdb('shell', 'dumpsys', 'window').match(/mCurrentFocus=[^\n]*/) || [''])[0].trim();
/** Start the app. With a query (test builds only, see MainActivity.java) the game page opens as https://localhost/?<query>. */
const start = query => adb('shell', 'am', 'start', '-n', ACTIVITY, ...(query ? ['--es', 'rushHourQuery', `'${query}'`] : []));
const front = () => /rushhour/.test(tryAdb('shell', 'dumpsys', 'activity', 'activities').split('\n').filter(l => /topResumedActivity|mResumedActivity|ResumedActivity:/.test(l)).join('\n'));

// --- the checks -----------------------------------------------------------------------------------------------
const device = tryAdb('shell', 'getprop', 'ro.product.model'), android = tryAdb('shell', 'getprop', 'ro.build.version.release');
console.log('Android test build on ' + device + ', Android ' + android);
// a fresh emulator puts its own notices over a full-screen app ("Viewing full screen", "... isn't responding"):
// they would swallow the taps below, so switch them off. A phone that has been used shows neither.
tryAdb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
tryAdb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1');
const webview = (tryAdb('shell', 'dumpsys', 'webviewupdate').match(/Current WebView package[^\n]*/) || [''])[0].trim();
console.log(webview);

console.log('Install and first start');
const installed = tryAdb('install', '-r', apk);
check('the app installs', /Success/.test(installed), installed.slice(-200));
const info = tryAdb('shell', 'dumpsys', 'package', PKG);
const versionName = (info.match(/versionName=(\S+)/) || [])[1] || '';
const want = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
check(`it carries the game's version (${want}-test)`, versionName === want + '-test', versionName);
tryAdb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
tryAdb('shell', 'wm', 'dismiss-keyguard');
const t0 = Date.now();
// CHECK_FIRST_QUERY=quality=low makes even the first start use the game's switches (for trying out emulator set-ups)
start(process.env.CHECK_FIRST_QUERY || '');
let url = '';
try { url = await connect(120000); } catch (e) { check('the game page opens inside the app', false, e.message); }
if (url) try {
  check('the game page opens inside the app, from the app itself (no network)', /^https:\/\/localhost\//.test(url), url);
  const home = await waitFor(() => !!document.querySelector('[data-a="play"]')?.offsetParent, 300000);
  const bootSeconds = Math.round((Date.now() - t0) / 1000);
  const pageText = home ? '' : await G(() => document.body.innerText.slice(0, 300)).catch(() => '');
  check('it reaches the home screen with PLAY on it', home, home ? `${bootSeconds} s on this emulator` : pageText);
  // the loading screen stays up until the models are in, then fades: wait for it before the picture
  await waitFor(() => { const b = document.querySelector('.boot'); return !b || getComputedStyle(b).opacity === '0'; }, 120000).catch(() => false);
  await sleep(1500);
  shot('1-home');
  const gl = await G(() => { const c = document.querySelector('canvas'); const g = c && (c.getContext('webgl2') || c.getContext('webgl')); return g ? { version: g.getParameter(g.VERSION), lost: g.isContextLost(), w: c.width, h: c.height } : null; });
  check('the 3D picture has a working WebGL context', gl && !gl.lost && gl.w > 0, JSON.stringify(gl));
  const size = (tryAdb('shell', 'wm', 'size').match(/(\d+)x(\d+)/) || []).slice(1).map(Number);
  const view = await G(() => ({ w: Math.round(innerWidth * devicePixelRatio), h: Math.round(innerHeight * devicePixelRatio), dpr: devicePixelRatio, top: getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top').trim() }));
  const long = Math.max(...size), short = Math.min(...size);
  // Android's own word on its bars. A WebView older than 140 cannot tell a page where the camera cut-out is, so
  // there the shell keeps the page clear of it: the page may be shorter than the screen by that strip and no more.
  const win = tryAdb('shell', 'dumpsys', 'window');
  const bar = type => { const all = [...win.matchAll(new RegExp('[tT]ype=' + type + '[^\\n]*?[vV]isible=(true|false)', 'g'))].map(m => m[1] === 'true'); return all.length ? all.every(Boolean) : null; };
  const status = bar('statusBars'), nav = bar('navigationBars');
  const strip = long - Math.max(view.w, view.h);
  if (strip > 4) pageTop = strip;      // the strip kept clear for the cut-out is at the top of an upright phone
  check('the game fills the screen, with the status and navigation bars hidden',
    Math.abs(Math.min(view.w, view.h) - short) <= 4 && strip >= -4 && strip <= 0.07 * long && status !== true && nav !== true,
    `screen ${size.join('x')}, page ${view.w}x${view.h}${strip > 4 ? `, ${strip} px kept clear for the camera cut-out` : ''}, status bar ${status === null ? 'not reported' : status ? 'showing' : 'hidden'}, navigation bar ${nav === null ? 'not reported' : nav ? 'showing' : 'hidden'}`);
  check('the shell tells the page its safe area', view.top !== '', `--safe-area-inset-top: "${view.top}"`);

  console.log('Playing (the app started again with the game\'s test handle, on the lowest graphics level)');
  adb('shell', 'am', 'force-stop', PKG);
  await sleep(2000);
  start('test&seed=5&quality=low');
  const testUrl = await connect(120000);
  const ready = await waitFor(() => window.__ldn && window.__ldn.state === 'menu', 300000);
  check('the app starts a second time and reaches the home screen', ready, ready ? testUrl : testUrl + ' | ' + await G(() => document.body.innerText.slice(0, 200)).catch(e => e.message));
  if (ready) {
    await sleep(1500);
    const tapped = await tap('[data-a="play"]');
    const playing = tapped && await waitFor(() => window.__ldn.state === 'playing', 30000);
    check('a finger tap on PLAY starts a run', playing, playing ? '' : focus());
    const audio = await waitFor(() => window.__ldn.audio.ctx && window.__ldn.audio.ctx.state === 'running', 15000);
    check('and the sound is switched on by that tap', audio, await G(() => String(window.__ldn.audio.ctx && window.__ldn.audio.ctx.state)));
    const s0 = await G(() => window.__ldn.world.player.s);
    await sleep(6000);
    const run = await G(() => ({ s: window.__ldn.world.player.s, state: window.__ldn.state, frames: window.__ldn.renderer.renderer ? window.__ldn.renderer.renderer.info.render.frame : -1 }));
    check('the rider moves down the street and frames are drawn', run.state === 'playing' && run.s > s0 + 5, JSON.stringify({ from: Math.round(s0), ...run, s: Math.round(run.s) }));
    shot('2-riding');

    console.log('The Back button');
    await G(() => { if (window.__ldn.state !== 'playing') window.__ldn.startRun(); });
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    check('Back during a run pauses it', await waitFor(() => window.__ldn.state === 'paused', 15000), await G(() => window.__ldn.state));
    check('and the app is still in front', front());
    await sleep(2500);    // the picture is a few frames behind the game on an emulator
    shot('3-paused');
    await sleep(800);
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    check('Back on the pause screen carries on with the run', await waitFor(() => window.__ldn.state === 'playing', 15000), await G(() => window.__ldn.state));
    await G(() => { window.__ldn.toMenu(); });
    await waitFor(() => window.__ldn.state === 'menu', 15000);
    await sleep(800);
    await G(() => { document.querySelector('[data-a="board"]').click(); });
    check('the leaderboard opens from the home screen', await waitFor(() => window.__ldn.ui.panelOpen, 10000));
    shot('4-leaderboard');
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    check('Back closes an open panel', await waitFor(() => !window.__ldn.ui.panelOpen, 15000));
    check('and the app is still in front', front());
    await G(() => { window.__androidCheckMark = 1; localStorage.setItem('rush-android-check', 'kept'); });
    await sleep(800);
    adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
    await sleep(3000);
    check('Back on the home screen sends the app to the background', !front());
    start();
    await sleep(3000);
    let mark = 0;
    try { await connect(60000); mark = await G(() => window.__androidCheckMark || 0); } catch (e) { mark = e.message; }
    check('and opening it again carries on where it was, without reloading', mark === 1 && front(), String(mark));

    console.log('Saving');
    adb('shell', 'am', 'force-stop', PKG);
    await sleep(1500);
    start();
    let kept = '';
    try { await connect(120000); kept = await waitFor(() => localStorage.getItem('rush-android-check'), 60000); } catch (e) { kept = e.message; }
    check('what the game saves is still there after the app is closed and opened again', kept === 'kept', String(kept));
    await G(() => localStorage.removeItem('rush-android-check')).catch(() => {});
  }
  // the shell's own complaint on a WebView too old for it to pass on the safe area is not the game's
  const ours = jsErrors.filter(e => !/Error injecting safe area CSS/.test(e));
  check('no errors from the game while all that happened', ours.length === 0, ours.slice(0, 5).join(' | ') + (ours.length < jsErrors.length ? `(${jsErrors.length - ours.length} notes from the app shell about the safe area on this old WebView left out)` : ''));
} catch (e) {
  check('the check ran to the end', false, e.message + (alive() ? '' : ' (adb no longer sees the device)'));
  shot('stopped');
}

console.log(`\n${passed} passed, ${failed} failed`);
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ passed, failed, device, android, webview, results }, null, 2));
try { ws && ws.close(); } catch { /* done */ }
process.exit(failed ? 1 : 0);
