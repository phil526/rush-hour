// Entry point. URL switches (for testing and screenshots):
//   ?test        expose window.__ldn and switch off automatic resolution changes
//   ?autostart   start a run straight away
//   ?seed=123    always generate the same street
//   ?bot         let the scripted rider play
//   ?quality=low|medium|high   force a graphics level
//   ?nomodels    use placeholders even where a Blender model exists
//   ?fps         show the frame-rate readout

import { GameStateManager } from './core/GameStateManager';
import type { Quality } from './core/types';

const params = new URLSearchParams(location.search);
const host = document.getElementById('app')!;
const q = params.get('quality');
const seed = params.get('seed');

function fail(message: string): void {
  host.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;background:#12203f;color:#fff;font:600 16px/1.5 system-ui,sans-serif">${message}</div>`;
}

try {
  const game = new GameStateManager(host, {
    test: params.has('test'),
    bot: params.has('bot'),
    seed: seed ? parseInt(seed, 10) || 1 : null,
    autostart: params.has('autostart'),
    quality: q === 'low' || q === 'medium' || q === 'high' ? (q as Quality) : null,
    models: params.has('nomodels') ? false : null,
    fps: params.has('fps') || params.has('test'),
  });
  if (params.has('test')) (window as any).__ldn = game;
  void game.boot();
} catch (err) {
  console.error(err);
  fail('Rush Hour could not start 3D graphics on this device or browser.<br>Try another browser, or switch on hardware acceleration.');
}
