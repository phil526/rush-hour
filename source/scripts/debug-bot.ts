import { EMPTY_INPUT } from '../src/core/types';
import { botInput } from '../src/world/Bot';
import { World } from '../src/world/World';
const seeds = process.argv.slice(2).map(Number);
for (const seed of seeds.length ? seeds : [11, 22, 33, 44, 55, 66, 77, 88]) {
  const w = new World(); w.reset(seed);
  const input = { ...EMPTY_INPUT };
  const hist: string[] = [];
  let hits = 0;
  const report = (e: any) => { hits++; console.log(`seed ${seed} HIT ${e.kind} at s=${w.player.s.toFixed(1)} lane=${w.player.lane} x=${w.player.x.toFixed(2)} y=${w.player.y.toFixed(2)} v=${w.player.speed.toFixed(1)} grounded=${w.player.grounded}`);
    for (const r of w.obstacles.rows.filter(r => Math.abs(r.s - w.player.s) < 60)) console.log('   row', r.s.toFixed(1), r.end.toFixed(1), r.cells.map(c => c ? c.def.id : '-').join(','), r.safe.join(','));
    console.log('   near obstacles', w.obstacles.active.filter(o => Math.abs(o.s - w.player.s) < 12).map(o => `${o.def.id}@${o.sStart.toFixed(1)}-${o.sEnd.toFixed(1)} L${o.lane}`).join(' | '));
    console.log('   hist', hist.slice(-40).join(' ')); };
  w.events.on('hit', report); w.events.on('crash', report);
  let guard = 0;
  while (w.player.s < 6000 && w.player.alive && guard++ < 60 * 600) { botInput(w, input); hist.push(`${w.player.s.toFixed(0)}:${input.left ? 'L' : ''}${input.right ? 'R' : ''}${input.jump ? 'J' : ''}${input.crouch ? 'C' : ''}${input.trick ? 'T' : ''}${w.player.grounded ? '' : '^'}`); w.step(1 / 60, input); }
  console.log(`seed ${seed}: ${hits} hits, s=${w.player.s.toFixed(0)} coins=${w.score.coins} tricks=${w.score.tricks} score=${Math.floor(w.score.score)} t=${w.time.toFixed(0)}s`);
}
