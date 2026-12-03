import { describe, expect, it } from 'vitest';
import { CFG, LANE_X } from '../src/core/config';
import { EMPTY_INPUT, type InputFrame, type Pose } from '../src/core/types';
import { botInput } from '../src/world/Bot';
import { BASCULE, CYCLE_CHUNKS, DISTRICT_CHUNKS, DISTRICT_ORDER, basculeAt, inTunnel, tunnelSpan, type DistrictId } from '../src/world/districts';
import { World } from '../src/world/World';

const DT = 1 / 60;
const frame = (over: Partial<InputFrame> = {}): InputFrame => ({ ...EMPTY_INPUT, ...over });

function run(world: World, seconds: number, input: (w: World) => InputFrame = () => EMPTY_INPUT): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) world.step(DT, input(world));
}

describe('road path', () => {
  it('joins segments without gaps and keeps the heading bounded', () => {
    const w = new World();
    w.reset(7);
    w.road.ensure(6000);
    const a: Pose = { x: 0, y: 0, z: 0, heading: 0 }, b: Pose = { x: 0, y: 0, z: 0, heading: 0 };
    let kinds = new Set<string>();
    for (const ch of w.path.chunks) {
      kinds.add(ch.kind);
      expect(Math.abs(ch.h0)).toBeLessThanOrEqual(CFG.road.maxHeading + 1e-6);
      // the end of one chunk is the start of the next
      w.path.pose(ch.s0 + CFG.road.chunkLength - 1e-6, 0, 0, a);
      w.path.pose(ch.s0 + CFG.road.chunkLength + 1e-6, 0, 0, b);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-3);
      expect(Math.abs(a.heading - b.heading)).toBeLessThan(1e-3);
    }
    expect(kinds.has('left') && kinds.has('right') && kinds.has('straight')).toBe(true);
  });

  it('measures true distance along a bend', () => {
    const w = new World();
    w.reset(3);
    w.road.ensure(3000);
    const bend = w.path.chunks.find(c => c.kind !== 'straight')!;
    const a: Pose = { x: 0, y: 0, z: 0, heading: 0 }, b: Pose = { x: 0, y: 0, z: 0, heading: 0 };
    let len = 0;
    for (let s = 0; s < 40; s += 0.5) {
      w.path.pose(bend.s0 + s, 0, 0, a); w.path.pose(bend.s0 + s + 0.5, 0, 0, b);
      len += Math.hypot(a.x - b.x, a.z - b.z);
    }
    expect(len).toBeGreaterThan(39.9);
    expect(len).toBeLessThan(40.1);
  });
});

describe('rider', () => {
  it('rides forward on its own and speeds up with distance', () => {
    const w = new World();
    w.reset(1);
    w.traffic.enabled = false;
    w.obstacles.active.length = 0;
    run(w, 2);
    const early = w.player.speed;
    expect(w.player.s).toBeGreaterThan(15);
    expect(w.difficulty.cruiseSpeed(3000)).toBeGreaterThan(w.difficulty.cruiseSpeed(0) + 10);
    expect(early).toBeGreaterThan(10);
  });

  it('changes lane quickly and stays inside the three lanes', () => {
    const w = new World();
    w.reset(1);
    w.obstacles.active.length = 0;
    w.step(DT, frame({ left: true }));
    run(w, 0.3);
    expect(w.player.lane).toBe(0);
    expect(Math.abs(w.player.x - LANE_X[0])).toBeLessThan(0.1);
    w.step(DT, frame({ left: true }));
    expect(w.player.lane).toBe(0);
    w.step(DT, frame({ right: true }));
    w.step(DT, frame({ right: true }));
    w.step(DT, frame({ right: true }));
    run(w, 0.4);
    expect(w.player.lane).toBe(2);
    expect(Math.abs(w.player.x - LANE_X[2])).toBeLessThan(0.1);
  });

  it('bunny hops and lands', () => {
    const w = new World();
    w.reset(1);
    w.obstacles.active.length = 0;
    w.step(DT, frame({ jump: true }));
    expect(w.player.grounded).toBe(false);
    let peak = 0, t = 0;
    while (!w.player.grounded && t < 3) { w.step(DT, EMPTY_INPUT); peak = Math.max(peak, w.player.y); t += DT; }
    expect(peak).toBeGreaterThan(1.2);
    expect(t).toBeGreaterThan(0.6);
    expect(t).toBeLessThan(0.85);
  });

  it('crouches for a moment and brakes while held', () => {
    const w = new World();
    w.reset(1);
    w.obstacles.active.length = 0;
    run(w, 1.5);
    w.step(DT, frame({ crouch: true }));
    expect(w.player.crouching).toBe(true);
    expect(w.player.boxHeight).toBeLessThan(1.1);
    run(w, 1);
    expect(w.player.crouching).toBe(false);
    const cruising = w.player.speed;
    run(w, 1, () => frame({ brake: true }));
    expect(w.player.speed).toBeLessThan(cruising * 0.65);
    run(w, 2);
    expect(w.player.speed).toBeGreaterThan(cruising * 0.95);
  });

  it('lands an air trick for points and a combo', () => {
    const w = new World();
    w.reset(1);
    w.obstacles.active.length = 0;
    let tricks = 0;
    w.events.on('trick', () => tricks++);
    w.step(DT, frame({ jump: true }));
    run(w, 0.08);
    w.step(DT, frame({ trick: true }));
    expect(w.player.trick).not.toBeNull();
    run(w, 1);
    expect(tricks).toBe(1);
    expect(w.score.tricks).toBe(1);
    expect(w.score.combo).toBeGreaterThan(0);
  });
});

describe('obstacles, coins and knocks', () => {
  function clearStreet(w: World) { w.obstacles.active.length = 0; w.obstacles.rows.length = 0; w.coins.reset(); w.traffic.enabled = false; w.powerups.pickups.length = 0; w.powerups.enabled = false; }

  it('a barrier costs a heart unless it is hopped', () => {
    const w = new World();
    w.reset(1); clearStreet(w);
    (w.obstacles as any).place('barrier', w.player.s + 12, 1);
    run(w, 2);
    expect(w.player.hearts).toBe(CFG.player.hearts - 1);

    w.reset(1); clearStreet(w);
    (w.obstacles as any).place('barrier', w.player.s + 12, 1);
    let jumped = false;
    run(w, 2, world => { const go = !jumped && world.player.s > 12 - 4.5; if (go) jumped = true; return frame({ jump: go }); });
    expect(w.player.hearts).toBe(CFG.player.hearts);
  });

  it('low scaffolding must be ducked', () => {
    const w = new World();
    w.reset(1); clearStreet(w);
    (w.obstacles as any).place('scaffold', w.player.s + 14, 1);
    run(w, 2);
    expect(w.player.hearts).toBe(CFG.player.hearts - 1);
    w.reset(1); clearStreet(w);
    (w.obstacles as any).place('scaffold', w.player.s + 14, 1);
    run(w, 2, () => frame({ crouchHeld: true }));
    expect(w.player.hearts).toBe(CFG.player.hearts);
  });

  it('a skip is avoided by changing lane, and a ramp clears it', () => {
    const w = new World();
    w.reset(1); clearStreet(w);
    (w.obstacles as any).place('skip', w.player.s + 20, 1);
    w.step(DT, frame({ right: true }));
    run(w, 3);
    expect(w.player.hearts).toBe(CFG.player.hearts);

    w.reset(1); clearStreet(w);
    const ramp = (w.obstacles as any).place('ramp', w.player.s + 20, 1);
    (w.obstacles as any).place('skip', ramp.sEnd + 3.2, 1);
    let jumps = 0, top = 0;
    w.events.on('jump', e => { if (e.ramp) jumps++; });
    for (let i = 0; i < 240; i++) { w.step(DT, EMPTY_INPUT); top = Math.max(top, w.player.y); }
    expect(jumps).toBe(1);
    expect(top).toBeGreaterThan(2.5);
    expect(w.player.hearts).toBe(CFG.player.hearts);
  });

  it('collects coins and three knocks end the run', () => {
    const w = new World();
    w.reset(1); clearStreet(w);
    for (let i = 0; i < 5; i++) w.coins.add(w.player.s + 6 + i * 2, 0, CFG.spawn.coinHeight);
    run(w, 2);
    expect(w.score.coins).toBe(5);

    let ended = 0;
    w.events.on('runEnd', () => ended++);
    for (let i = 0; i < 3; i++) (w.obstacles as any).place('skip', w.player.s + 30 + i * 60, 1);
    run(w, 14);
    expect(w.player.hearts).toBe(0);
    expect(w.player.alive).toBe(false);
    expect(ended).toBe(1);
    expect(w.mode).toBe('over');
  });

  it('an oncoming vehicle in the right-hand lane knocks a rider who stays in it', () => {
    const w = new World();
    w.reset(1); clearStreet(w);
    w.traffic.enabled = true;
    w.traffic.zones.length = 0;
    w.traffic.zones.push({ a: 0, b: 2000 });
    w.step(DT, frame({ right: true }));
    run(w, 14);
    expect(w.traffic.vehicles.length + (CFG.player.hearts - w.player.hearts)).toBeGreaterThan(0);
    expect(w.player.hearts).toBeLessThan(CFG.player.hearts);
  });
});

describe('power-ups and angry drivers', () => {
  function emptyStreet(w: World) {
    w.obstacles.active.length = 0; w.obstacles.rows.length = 0; w.coins.reset(); w.traffic.enabled = false;
    w.powerups.pickups.length = 0; w.powerups.enabled = false;
  }
  const place = (w: World, id: string, s: number, lane: number) => (w.obstacles as any).place(id, s, lane);

  it('the first pickup is a rush: it is faster and knocks things aside for points', () => {
    const w = new World();
    w.reset(1);
    expect(w.powerups.pickups.length).toBeGreaterThan(0);
    expect(w.powerups.pickups[0].kind).toBe('rush');
    emptyStreet(w);
    run(w, 2);
    const cruising = w.player.speed;
    w.powerups.pickups.push({ id: 99, kind: 'rush', s: w.player.s + 8, x: 0, y: 1 });
    let smashes = 0, started = 0, ended = 0;
    w.events.on('smash', () => smashes++);
    w.events.on('powerup', () => started++);
    w.events.on('powerupEnd', () => ended++);
    place(w, 'skip', w.player.s + 40, 1);
    place(w, 'barrier', w.player.s + 55, 1);
    run(w, 3.4);
    expect(started).toBe(1);
    expect(w.powerups.has('rush')).toBe(true);
    expect(w.player.speed).toBeGreaterThan(cruising * 1.25);
    expect(smashes).toBe(2);
    expect(w.score.smashes).toBe(2);
    expect(w.player.hearts).toBe(CFG.player.hearts);
    run(w, 3);
    expect(ended).toBe(1);
    expect(w.powerups.has('rush')).toBe(false);
    expect(w.player.speed).toBeLessThan(cruising * 1.3);
  });

  it('a rush that runs out inside a bus still lets the rider out the other side', () => {
    const w = new World();
    w.reset(1); emptyStreet(w);
    run(w, 1);
    w.powerups.activate('rush');
    w.powerups.time.rush = 0.5;
    place(w, 'bus', w.player.s + w.player.speed * 0.5, 1);
    run(w, 3);
    expect(w.player.hearts).toBe(CFG.player.hearts);
  });

  it('a shield takes one knock instead of a heart', () => {
    const w = new World();
    w.reset(1); emptyStreet(w);
    w.powerups.activate('shield');
    let broke = 0;
    w.events.on('shieldBreak', () => broke++);
    place(w, 'skip', w.player.s + 30, 1);
    run(w, 4);
    expect(broke).toBe(1);
    expect(w.powerups.has('shield')).toBe(false);
    expect(w.player.hearts).toBe(CFG.player.hearts);
    place(w, 'skip', w.player.s + 40, 1);
    run(w, 4);
    expect(w.player.hearts).toBe(CFG.player.hearts - 1);
  });

  it('the magnet pulls in coins from the other lanes', () => {
    const w = new World();
    w.reset(1); emptyStreet(w);
    for (let i = 0; i < 6; i++) w.coins.add(w.player.s + 20 + i * 3, LANE_X[i % 2 ? 0 : 2], CFG.spawn.coinHeight);
    run(w, 3);
    expect(w.score.coins).toBe(0);
    w.powerups.activate('magnet');
    for (let i = 0; i < 6; i++) w.coins.add(w.player.s + 30 + i * 3, LANE_X[i % 2 ? 0 : 2], CFG.spawn.coinHeight);
    run(w, 4);
    expect(w.score.coins).toBe(6);
  });

  it('double score doubles what a coin is worth', () => {
    const w = new World();
    w.reset(1); emptyStreet(w);
    w.powerups.activate('double');
    w.step(DT, EMPTY_INPUT);
    const before = w.score.score;
    w.score.addCoin();
    expect(w.score.score - before).toBe(CFG.score.coin * 2);
  });

  it('pickups sit in a clear stretch of a lane that is safe to ride', () => {
    for (const seed of [1, 2, 3]) {
      const w = new World();
      w.reset(seed);
      w.road.ensure(9000);
      w.traffic.ensureZones(8600);
      w.obstacles.generate(8500);
      expect(w.powerups.pickups.length).toBeGreaterThan(12);
      for (const k of w.powerups.pickups) {
        if (w.traffic.oncomingLaneReserved(k.s)) expect(k.x).toBeLessThan(LANE_X[2]);
        for (const ob of w.obstacles.active) {
          if (ob.def.response === 'none' || ob.def.response === 'ramp') continue;
          if (Math.abs(ob.x - k.x) > 0.1) continue;
          expect(k.s < ob.sStart - 3 || k.s > ob.sEnd + 3, `seed ${seed} pickup ${k.s} vs ${ob.def.id} ${ob.sStart}`).toBe(true);
        }
      }
    }
  });

  it('each oncoming driver has one go at the rider as they close in', () => {
    const w = new World();
    w.reset(1); emptyStreet(w);
    w.traffic.enabled = true;
    w.traffic.zones.length = 0;
    w.traffic.zones.push({ a: 0, b: 3000 });
    let angry = 0, whoosh = 0;
    w.events.on('angry', () => angry++);
    w.events.on('whoosh', () => whoosh++);
    run(w, 20);
    expect(angry).toBeGreaterThan(2);
    expect(whoosh).toBeGreaterThan(1);
    expect(angry).toBeLessThanOrEqual(w.traffic.vehicles.length + whoosh + 1);
  });
});

describe('pedestrians on zebra crossings', () => {
  function quietStreet(w: World) { w.obstacles.active.length = 0; w.obstacles.rows.length = 0; w.coins.reset(); w.traffic.enabled = false; w.powerups.pickups.length = 0; w.powerups.enabled = false; w.pedestrians.pedestrians.length = 0; w.pedestrians.crossings.length = 0; }

  it('people gather at every zebra crossing and nowhere else', () => {
    const w = new World();
    w.reset(11);
    run(w, 0.1);
    const zebras = w.path.chunks.filter(c => c.feature === 'zebra').map(c => c.s0 + CFG.road.chunkLength / 2);
    expect(zebras.length).toBeGreaterThan(0);
    expect(w.pedestrians.crossings.map(c => c.s)).toEqual(zebras);
    for (const q of w.pedestrians.pedestrians) {
      expect(zebras).toContain(q.crossing);
      expect(Math.abs(q.s - q.crossing)).toBeLessThan(1.7);             // on the stripes
      expect(Math.abs(q.x)).toBeGreaterThan(CFG.road.halfWidth);        // waiting on a pavement
      expect(q.state).toBe('wait');
    }
    // nobody stands about on the quiet ride behind the menu
    w.reset(11, 'attract');
    run(w, 1);
    expect(w.pedestrians.pedestrians.length).toBe(0);
  });

  it('they step out, someone ends up in the rider\'s lane, and everybody leaps clear and shouts', () => {
    const w = new World();
    w.reset(4); quietStreet(w);
    const at = w.player.s + 90;
    w.pedestrians.addCrossing(at, 4);
    const group = w.pedestrians.pedestrians.filter(q => q.crossing === at);
    let shouts = 0, crossed = 0, inLane = false, leapt = false, closest = 9;
    w.events.on('pedShout', e => { if (e.s === at) shouts++; });
    w.events.on('crossing', e => { if (e.s === at) crossed++; });
    run(w, 9, world => {
      const p = world.player;
      for (const q of world.pedestrians.pedestrians) {
        if (q.crossing !== at) continue;
        const gap = q.s - p.s;
        if (gap > 14 && gap < 30 && Math.abs(q.x - p.x) < 0.6) inLane = true;
        if (q.state === 'dodge') leapt = true;
        if (Math.abs(gap) < 0.9) closest = Math.min(closest, Math.abs(q.x - p.x));
        if (q.shouting) expect(q.state === 'wait' || q.state === 'done').toBe(false);
      }
      return EMPTY_INPUT;
    });
    expect(inLane).toBe(true);
    expect(leapt).toBe(true);
    expect(closest).toBeGreaterThan(0.9);            // nobody is ever ridden into
    expect(shouts).toBe(1);                          // one burst of shouting per crossing
    expect(crossed).toBe(1);
    expect(w.player.hearts).toBe(CFG.player.hearts); // and a crossing can never cost a heart
    expect(group.length).toBe(4);
    expect(new Set(group.map(q => q.shout % 10)).size).toBe(4);
  });

  it('braking for the crossing earns a bonus and nobody shouts', () => {
    const w = new World();
    w.reset(4); quietStreet(w);
    const at = w.player.s + 90;
    w.pedestrians.addCrossing(at, 3);
    let shouts = 0;
    const popups: string[] = [];
    w.events.on('pedShout', e => { if (e.s === at) shouts++; });
    w.events.on('popup', e => popups.push(e.text));
    run(w, 14, () => frame({ brake: true }));
    expect(w.player.s).toBeGreaterThan(95);
    expect(shouts).toBe(0);
    expect(popups.some(t => t.startsWith('Gave way'))).toBe(true);
  });

  it('they keep out from under oncoming traffic too', () => {
    const w = new World();
    w.reset(4); quietStreet(w);
    w.traffic.enabled = true;
    w.traffic.zones.length = 0; w.traffic.zones.push({ a: 0, b: 4000 });
    w.pedestrians.addCrossing(w.player.s + 150, 4);
    let under = 0;
    run(w, 14, world => {
      for (const q of world.pedestrians.pedestrians) for (const v of world.traffic.vehicles) {
        if (Math.abs(v.s - q.s) < v.length / 2 && Math.abs(v.x - q.x) < v.width / 2 - 0.1) under++;
      }
      return frame({ left: world.player.lane > 0 });
    });
    expect(w.traffic.vehicles.length + w.score.nearMisses).toBeGreaterThan(0);
    expect(under).toBe(0);
  });
});

describe('fair streets', () => {
  it('every row leaves a safe lane, and never the oncoming lane inside a traffic zone', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = new World();
      w.reset(seed);
      w.road.ensure(9000);
      w.traffic.ensureZones(8600);
      w.obstacles.generate(8500);
      expect(w.obstacles.rows.length).toBeGreaterThan(200);
      for (const row of w.obstacles.rows) {
        expect(row.safe.some(Boolean)).toBe(true);
        if (w.traffic.oncomingLaneReserved(row.s)) {
          expect(row.safe[0] || row.safe[1]).toBe(true);
          expect(row.cells[2]).toBeNull();
        }
      }
      // rows are spaced by at least the time needed to react at the local speed
      for (let i = 1; i < w.obstacles.rows.length; i++) {
        const gap = w.obstacles.rows[i].s - w.obstacles.rows[i - 1].end;
        expect(gap).toBeGreaterThanOrEqual(14.9);
      }
    }
  });

  it('a scripted rider gets through 6 km of street on several seeds without a knock', () => {
    for (const seed of [11, 22, 33, 44, 55, 66, 77, 88]) {
      const w = new World();
      w.reset(seed);
      const input = frame();
      const hits: string[] = [];
      w.events.on('hit', e => hits.push(`${e.kind}@${Math.round(w.player.s)}`));
      w.events.on('crash', e => hits.push(`${e.kind}@${Math.round(w.player.s)}`));
      let guard = 0;
      while (w.player.s < 6000 && w.player.alive && guard++ < 60 * 600) w.step(DT, botInput(w, input));
      expect(hits, `seed ${seed}`).toEqual([]);
      expect(w.player.s).toBeGreaterThanOrEqual(6000);
      expect(w.score.coins).toBeGreaterThan(100);
      expect(w.score.tricks).toBeGreaterThan(3);
    }
  });
});

describe('skids and ramp tricks (0.7.0)', () => {
  const ramp = (w: World) => {
    w.obstacles.active.length = 0;
    (w.obstacles as unknown as { place(id: string, s: number, lane: number): unknown }).place('ramp', w.player.s + 12, w.player.lane);
  };

  it('does a flip or a trick by itself off every ramp, a different one each time, and lands it', () => {
    const w = new World();
    w.reset(1);
    w.pedestrians.enabled = false;
    const done: string[] = [], failed: number[] = [];
    w.events.on('trick', e => done.push(e.id));
    w.events.on('trickFail', () => failed.push(1));
    for (let i = 0; i < 3; i++) {
      ramp(w);
      let seen: string | null = null, guard = 0;
      // ride up it with no button pressed
      while (guard++ < 600 && !(w.player.grounded && seen && w.player.y === 0)) {
        w.step(DT, EMPTY_INPUT);
        w.obstacles.active.length = Math.min(w.obstacles.active.length, 1);
        if (w.player.trick) seen = w.player.trick;
        if (seen === 'backflip') expect(Math.abs(w.bike.flip)).toBeLessThanOrEqual(Math.PI * 2 + 1e-6);
      }
      expect(seen, `ramp ${i}`).toBe(CFG.tricks.ramp[i].id);
    }
    expect(done).toEqual(['backflip', 'superman', 'frontflip']);
    expect(failed).toEqual([]);
    expect(w.score.tricks).toBe(3);
    expect(w.player.hearts).toBe(CFG.player.hearts);
  });

  it('a flip still lands clean when the rider ducks to drop fast', () => {
    const w = new World();
    w.reset(1);
    w.pedestrians.enabled = false;
    ramp(w);
    let failed = 0, done = 0;
    w.events.on('trickFail', () => failed++);
    w.events.on('trick', () => done++);
    let guard = 0;
    while (guard++ < 600 && !w.player.trick) { w.step(DT, EMPTY_INPUT); w.obstacles.active.length = Math.min(w.obstacles.active.length, 1); }
    expect(w.player.trick).toBe('backflip');
    run(w, 0.3);
    w.step(DT, frame({ crouch: true }));
    w.obstacles.active.length = 0;
    run(w, 1.5);
    expect(w.player.grounded).toBe(true);
    expect(done).toBe(1);
    expect(failed).toBe(0);
  });

  it('skids on the brakes with a foot down, and straightens up when the brake is let go', () => {
    const w = new World();
    w.reset(1);
    w.obstacles.active.length = 0; w.pedestrians.enabled = false;
    run(w, 1);
    expect(Math.abs(w.bike.slide)).toBeLessThan(0.01);
    expect(w.bike.skid).toBeLessThan(0.01);
    const turning = w.bike.rearAngle;
    run(w, 0.4, () => { w.obstacles.active.length = 0; return frame({ brake: true }); });
    expect(Math.abs(w.bike.slide)).toBeGreaterThan(0.4);
    expect(w.bike.skid).toBeGreaterThan(0.7);
    expect(w.bike.footDown).toBeGreaterThan(0.9);
    const locked = w.bike.rearAngle;
    expect(locked).toBe(turning);                                // the back wheel locked the moment the brake went on
    run(w, 0.2, () => frame({ brake: true }));
    expect(w.bike.rearAngle).toBe(locked);
    expect(w.bike.wheelAngle).not.toBe(turning);                 // the front one keeps turning
    const first = Math.sign(w.bike.slide);
    run(w, 1, () => { w.obstacles.active.length = 0; return EMPTY_INPUT; });
    expect(Math.abs(w.bike.slide)).toBeLessThan(0.02);
    expect(w.bike.skid).toBeLessThan(0.02);
    expect(w.bike.footDown).toBeLessThan(0.02);
    run(w, 0.4, () => frame({ brake: true }));
    expect(Math.sign(w.bike.slide)).toBe(-first);                // the next skid goes the other way
  });

  it('the back end steps out for a moment after a landing', () => {
    const w = new World();
    w.reset(1);
    w.obstacles.active.length = 0; w.pedestrians.enabled = false;
    run(w, 0.5);
    w.step(DT, frame({ jump: true }));
    let peak = 0, guard = 0;
    while (guard++ < 300 && !w.player.grounded) { w.obstacles.active.length = 0; w.step(DT, EMPTY_INPUT); }
    expect(w.player.grounded).toBe(true);
    for (let i = 0; i < 30; i++) { w.obstacles.active.length = 0; w.step(DT, EMPTY_INPUT); peak = Math.max(peak, Math.abs(w.bike.slide)); }
    expect(peak).toBeGreaterThan(0.15);
    run(w, 1, () => { w.obstacles.active.length = 0; return EMPTY_INPUT; });
    expect(Math.abs(w.bike.slide)).toBeLessThan(0.02);
  });

  it('losing the last life is a long broadside skid to a stop', () => {
    const w = new World();
    w.reset(1);
    w.obstacles.active.length = 0; w.pedestrians.enabled = false;
    run(w, 1);
    w.player.hearts = 1;
    expect(w.player.hurt('test')).toBe(true);
    const from = w.player.s;
    run(w, 0.4);
    expect(Math.abs(w.bike.slide)).toBeGreaterThan(1.0);
    expect(w.bike.skid).toBeGreaterThan(0.8);
    run(w, 3);
    expect(w.player.speed).toBe(0);
    expect(w.player.s - from).toBeGreaterThan(3);
    expect(w.bike.skid).toBeLessThan(0.02);                      // no smoke once it has stopped
  });
});

describe('pedalling faster (0.8.0)', () => {
  const quiet = (w: World) => { w.obstacles.active.length = 0; };

  it('holding the pedal button rides faster than the street, and letting go eases back', () => {
    const w = new World();
    w.reset(1);
    w.pedestrians.enabled = false;
    run(w, 1.5, () => { quiet(w); return EMPTY_INPUT; });
    const cruise = w.player.speed;
    run(w, 2.5, () => { quiet(w); return frame({ pedal: true }); });
    expect(w.player.sprinting).toBe(true);
    expect(w.player.speed).toBeGreaterThan(cruise * 1.2);
    expect(w.player.speed).toBeLessThan(cruise * (CFG.speed.pedalFactor + 0.1));
    expect(w.bike.sprint).toBeGreaterThan(0.9);                  // out of the saddle
    const fast = w.player.speed;
    run(w, 0.2, () => { quiet(w); return EMPTY_INPUT; });
    expect(w.player.sprinting).toBe(false);
    expect(w.player.speed).toBeLessThan(fast);
    expect(w.player.speed).toBeGreaterThan(fast - 3);            // eased back, not braked
    run(w, 2, () => { quiet(w); return EMPTY_INPUT; });
    expect(w.player.speed).toBeLessThan(w.difficulty.cruiseSpeed(w.score.distance) + 0.3);
    expect(w.bike.sprint).toBeLessThan(0.02);
  });

  it('pays more points for the distance, and the brake wins over the pedals', () => {
    const a = new World(), b = new World();
    a.reset(1); b.reset(1);
    a.pedestrians.enabled = false; b.pedestrians.enabled = false;
    run(a, 3, () => { quiet(a); return EMPTY_INPUT; });
    run(b, 3, () => { quiet(b); return frame({ pedal: true }); });
    expect(b.score.distance).toBeGreaterThan(a.score.distance * 1.1);
    // points for each metre, taken over single steps (the lowest one has no coin in it)
    const rate = (w: World, input: InputFrame) => {
      let low = Infinity;
      for (let i = 0; i < 20; i++) {
        const s0 = w.score.score, d0 = w.score.distance;
        quiet(w); w.step(DT, input);
        low = Math.min(low, (w.score.score - s0) / (w.score.distance - d0) / w.score.multiplier);
      }
      return low;
    };
    expect(rate(a, EMPTY_INPUT)).toBeCloseTo(CFG.score.perMetre, 3);
    expect(rate(b, frame({ pedal: true }))).toBeCloseTo(CFG.score.perMetre * CFG.score.pedalBonus, 3);
    run(b, 1, () => { quiet(b); return frame({ pedal: true, brake: true }); });
    expect(b.player.sprinting).toBe(false);
    expect(b.player.braking).toBe(true);
    expect(b.player.speed).toBeLessThan(a.player.speed);
  });

  it('adds nothing on top of a rush', () => {
    const w = new World();
    w.reset(1);
    w.pedestrians.enabled = false;
    run(w, 1, () => { quiet(w); return EMPTY_INPUT; });
    w.powerups.activate('rush');
    run(w, 2, () => { quiet(w); return frame({ pedal: true }); });
    expect(w.player.sprinting).toBe(false);
    expect(w.player.speed).toBeLessThan(w.difficulty.cruiseSpeed(w.score.distance) * CFG.powerups.rushSpeed + 0.5);
  });
});

describe('bus stops and their puddles (0.9.0)', () => {
  it('streets have bus stops: a queue on the left-hand pavement and a long puddle in the gutter beside it', () => {
    for (const seed of [1, 5, 9]) {
      const w = new World();
      w.reset(seed);
      const seen = new Map<number, number>();
      let people = 0;
      run(w, 60, () => {
        for (const st of w.pedestrians.stops) {
          if (seen.has(st.id)) continue;
          seen.set(st.id, st.s);
          const queue = w.pedestrians.pedestrians.filter(q => q.stop === st.id);
          people += queue.length;
          expect(queue.length).toBeGreaterThanOrEqual(CFG.busStops.queue[0]);
          // a City queue for coffee has one more banker in it than a bus queue has people
          expect(queue.length).toBeLessThanOrEqual(CFG.busStops.queue[1] + (st.kind === 'bankers' ? 1 : 0));
          for (const q of queue) {
            expect(q.state).toBe('queue');
            expect(q.x).toBeLessThan(-CFG.road.halfWidth);              // on the left-hand pavement
            expect(q.s).toBeGreaterThan(st.s);                         // beside the far half of the puddle
            expect(q.s - st.s).toBeLessThan(CFG.busStops.ahead + 2.2);
          }
          const puddle = w.obstacles.active.find(o => o.def.id === 'gutter' && Math.abs(o.s - st.s) < 0.01);
          expect(puddle).toBeTruthy();
          expect(puddle!.lane).toBe(0);
          expect(w.path.chunkAt(st.s).feature).not.toBe('zebra');
        }
        return botInput(w, frame());
      });
      const at = [...seen.values()].sort((a, b) => a - b);
      expect(at.length).toBeGreaterThanOrEqual(2);
      expect(at[0]).toBeGreaterThan(CFG.busStops.first);
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThan(CFG.busStops.minGap);
      expect(people).toBeGreaterThan(0);
    }
  });

  /** A quiet street with one bus stop 40 m ahead; the rider is put in `lane`. */
  const stopAhead = (lane: number) => {
    const w = new World();
    w.reset(3);
    w.obstacles.active.length = 0; w.pedestrians.pedestrians.length = 0; w.pedestrians.stops.length = 0;
    run(w, 0.5, () => { w.obstacles.active.length = 0; return EMPTY_INPUT; });
    const s = w.player.s + 40;
    const stop = w.pedestrians.addBusStop(s, 3)!;
    w.obstacles.place('gutter', s - CFG.busStops.puddle / 2, 0);
    w.player.lane = lane;
    const events = { soak: 0, people: 0, popup: '' };
    w.events.on('soak', e => { events.soak++; events.people += e.count; });
    w.events.on('popup', e => { if (e.text.startsWith('Soaked')) events.popup = e.text; });
    const keep = () => { for (let i = w.obstacles.active.length - 1; i >= 0; i--) if (w.obstacles.active[i].def.id !== 'gutter') w.obstacles.active.splice(i, 1); };
    return { w, stop, events, keep };
  };

  it('riding through the puddle soaks the whole queue once, for points', () => {
    const { w, stop, events, keep } = stopAhead(0);
    const before = w.score.score;
    let rode = 0;
    run(w, 4, () => { keep(); rode = w.score.distance; return EMPTY_INPUT; });
    expect(stop.soaked).toBe(true);
    expect(events.soak).toBe(1);
    expect(events.people).toBe(3);
    expect(events.popup).toContain('Soaked 3!');
    expect(w.score.soaked).toBe(3);
    expect(w.score.score - before).toBeGreaterThanOrEqual(CFG.busStops.soak * 3);
    expect(rode).toBeGreaterThan(40);
    expect(w.player.hearts).toBe(CFG.player.hearts);                    // a puddle never costs a heart
  });

  it('the queue jumps, turns to shouting, and stays where it is', () => {
    const { w, stop, keep } = stopAhead(0);
    const queue = w.pedestrians.pedestrians.filter(q => q.stop === stop.id);
    const where = queue.map(q => q.x);
    let peak = 0;
    for (let i = 0; i < 400 && !stop.soaked; i++) { keep(); w.step(DT, EMPTY_INPUT); }
    expect(stop.soaked).toBe(true);
    for (let i = 0; i < 30; i++) { keep(); w.step(DT, EMPTY_INPUT); peak = Math.max(peak, queue[0].y); }
    expect(peak).toBeGreaterThan(CFG.road.kerbHeight + 0.3);            // a startled jump
    for (const q of queue) { expect(q.state).toBe('soaked'); expect(q.shouting).toBe(true); }
    expect(queue.map(q => q.x)).toEqual(where);
    run(w, 3, () => { keep(); return EMPTY_INPUT; });
    expect(w.pedestrians.pedestrians.filter(q => q.stop === stop.id).length).toBe(0);   // left behind and tidied away
  });

  it('riding past in another lane, or hopping the puddle, leaves them dry', () => {
    const a = stopAhead(1);
    run(a.w, 4, () => { a.keep(); return EMPTY_INPUT; });
    expect(a.stop.soaked).toBe(false);
    expect(a.events.soak).toBe(0);
    const b = stopAhead(0);
    let hopped = false;
    run(b.w, 4, () => {
      b.keep();
      const gap = b.stop.s - b.w.player.s;
      if (!hopped && gap < CFG.busStops.puddle / 2 + 1.0) { hopped = true; return frame({ jump: true }); }   // a well-timed hop from the near edge just clears it
      return EMPTY_INPUT;
    });
    expect(hopped).toBe(true);
    expect(b.stop.soaked).toBe(false);
  });

  it('the title screen has the rider pedalling straight down the road with three vehicles on his tail', () => {
    const w = new World();
    w.reset(7, 'attract');
    const x0 = w.player.x, s0 = w.player.s;
    let slide = 0, foot = 0, lean = 0;
    run(w, 2, () => { slide = Math.max(slide, Math.abs(w.bike.slide)); foot = Math.max(foot, w.bike.footDown); lean = Math.max(lean, Math.abs(w.bike.lean)); return EMPTY_INPUT; });
    expect(slide).toBeLessThan(0.02);                                    // never turned across the road
    expect(foot).toBeLessThan(0.02);                                     // both feet on the pedals
    expect(lean).toBeLessThan(0.02);
    expect(w.bike.pedalling).toBe(true);
    expect(w.player.x).toBeCloseTo(x0, 5);                               // holding his line
    expect(w.player.s - s0).toBeGreaterThan(15);
    const pack = w.traffic.vehicles.filter(v => v.chaser);
    expect(pack.map(v => v.kind).sort()).toEqual(['bus', 'taxi', 'van']);
    for (const v of pack) { expect(v.s).toBeLessThan(w.player.s - 3); expect(v.s).toBeGreaterThan(w.player.s - 30); }
    expect(w.pedestrians.stops.length).toBe(0);
    w.reset(7);
    run(w, 1);
    expect(w.traffic.vehicles.filter(v => v.chaser).length).toBe(0);    // a run starts without them
    expect(Math.abs(w.bike.slide)).toBeLessThan(0.05);
  });
});


describe('districts (0.15.0)', () => {
  const L = CFG.road.chunkLength;
  const HW = CFG.road.halfWidth;
  function quietStreet(w: World) { w.obstacles.active.length = 0; w.obstacles.rows.length = 0; w.coins.reset(); w.traffic.enabled = false; w.powerups.pickups.length = 0; w.powerups.enabled = false; w.pedestrians.pedestrians.length = 0; w.pedestrians.crossings.length = 0; w.life.couriers.length = 0; w.life.flocks.length = 0; }
  /** Ride with the scripted rider until `until` metres, noting every knock. */
  function ride(w: World, until: number, each: (w: World) => void = () => {}): string[] {
    const input = frame(), hits: string[] = [];
    w.events.on('hit', e => hits.push(`${e.kind}@${Math.round(w.player.s)}`));
    w.events.on('crash', e => hits.push(`${e.kind}@${Math.round(w.player.s)}`));
    let guard = 0;
    while (w.player.s < until && w.player.alive && guard++ < 60 * 600) { w.step(DT, botInput(w, input)); each(w); }
    return hits;
  }

  it('the road passes from district to district in a fixed order, with a bare straight tunnel between each', () => {
    for (const start of DISTRICT_ORDER) {
      const w = new World();
      w.reset(3, 'run', start);
      w.road.ensure(5 * CYCLE_CHUNKS * L);
      const first = DISTRICT_ORDER.indexOf(start);
      for (const ch of w.path.chunks) {
        const lap = Math.floor(ch.index / CYCLE_CHUNKS), within = ch.index % CYCLE_CHUNKS;
        expect(ch.lap).toBe(lap);
        expect(ch.district).toBe(DISTRICT_ORDER[(first + lap) % DISTRICT_ORDER.length]);
        expect(ch.tunnel).toBe(within >= DISTRICT_CHUNKS ? within - DISTRICT_CHUNKS : -1);
        if (ch.tunnel >= 0) { expect(ch.kind).toBe('straight'); expect(ch.feature).toBe('none'); }
        // nothing spans the road at a tunnel mouth
        if (within === DISTRICT_CHUNKS - 1 || (within === 0 && lap > 0)) expect(ch.feature).toBe('none');
      }
      // a tunnel is where the sums say it is
      const t = tunnelSpan(0);
      expect(w.path.chunkAt(t.a + 1).tunnel).toBe(0);
      expect(w.path.chunkAt(t.b - 1).tunnel).toBe(2);
      expect(w.path.chunkAt(t.b + 1).tunnel).toBe(-1);
      expect(inTunnel(t.a + 60)).toBe(true);
      expect(inTunnel(t.a - 1)).toBe(false);
    }
  });

  it('the first kilometre of a ride from Camden is the street it always was', () => {
    // the title screen's street is generated the old way (one district, no tunnels): the two must agree
    for (const seed of [1, 7, 42]) {
      const a = new World(), b = new World();
      a.reset(seed); b.reset(seed, 'attract');
      a.road.ensure(DISTRICT_CHUNKS * L); b.road.ensure(DISTRICT_CHUNKS * L);
      const shape = (w: World) => w.path.chunks.slice(0, DISTRICT_CHUNKS - 1).map(c => `${c.kind}/${c.theme}/${c.variant}/${c.feature}`);
      expect(shape(a)).toEqual(shape(b));
    }
  });

  it('the title screen stays in its district: no tunnel, and no set piece', () => {
    for (const start of DISTRICT_ORDER) {
      const w = new World();
      w.reset(9, 'attract', start);
      w.road.ensure(3 * CYCLE_CHUNKS * L);
      for (const ch of w.path.chunks) {
        expect(ch.district).toBe(start);
        expect(ch.tunnel).toBe(-1);
        expect(ch.theme === 'crossing' || ch.theme === 'chinatown').toBe(false);
        expect(ch.feature === 'bascule' || ch.feature === 'lion').toBe(false);
      }
      run(w, 2);
      expect(w.pedestrians.pedestrians.length).toBe(0);
      expect(w.life.couriers.length + w.life.flocks.length).toBe(0);
    }
  });

  it('each set piece is always at the same place: the lifting bridge on the South Bank, Chinatown and its lion in Soho', () => {
    for (const seed of [2, 8]) {
      const w = new World();
      w.reset(seed);
      w.road.ensure(4 * CYCLE_CHUNKS * L);
      const at = (lap: number, within: number) => w.path.chunks[lap * CYCLE_CHUNKS + within];
      // South Bank is the third district of a ride from Camden
      for (const k of [11, 12, 13]) { expect(at(2, k).theme).toBe('crossing'); expect(at(2, k).kind).toBe('straight'); }
      expect(at(2, 12).feature).toBe('bascule');
      expect(at(2, 11).feature).toBe('none');
      expect(at(2, 10).kind).toBe('straight');                // the rider sees it coming
      expect(basculeAt(2)).toBe((2 * CYCLE_CHUNKS + BASCULE.segment) * L + BASCULE.start);
      expect(basculeAt(1)).toBe(-1);
      // Soho is the fourth
      for (const k of [7, 8, 9, 10, 11]) { expect(at(3, k).theme).toBe('chinatown'); expect(at(3, k).kind).toBe('straight'); }
      expect([7, 8, 9, 10, 11].map(k => at(3, k).feature)).toEqual(['bridge', 'none', 'lion', 'none', 'bridge']);
      // and no other street of Soho has anything across it but a zebra crossing
      for (let k = 0; k < DISTRICT_CHUNKS; k++) if (k < 7 || k > 11) expect(at(3, k).feature).not.toBe('bridge');
      // Camden and the City have neither
      for (const lap of [0, 1]) for (let k = 0; k < DISTRICT_CHUNKS; k++) {
        expect(at(lap, k).theme === 'crossing' || at(lap, k).theme === 'chinatown').toBe(false);
      }
    }
  });

  it('nothing is put on the road in a tunnel, and only the two leaves on the lifting bridge', () => {
    for (const seed of [1, 4, 6]) {
      const w = new World();
      w.reset(seed);
      w.road.ensure(9000);
      w.traffic.ensureZones(8600);
      w.obstacles.generate(8500);
      let leaves = 0;
      for (const ob of w.obstacles.active) {
        if (ob.def.id === 'leaf' || ob.def.id === 'leafDown') {
          leaves++;
          const bs = basculeAt(w.path.chunkAt(ob.s).lap);
          expect(bs).toBeGreaterThan(0);
          expect(ob.sStart).toBeCloseTo(ob.def.id === 'leaf' ? bs : bs + BASCULE.leaf + BASCULE.gap, 3);
          continue;
        }
        if (ob.def.response === 'none') continue;             // a puddle or the like: nothing to hit
        expect(w.path.chunkAt(ob.sStart).tunnel, `${ob.def.id} at ${Math.round(ob.s)}`).toBe(-1);
        expect(w.path.chunkAt(ob.sEnd).tunnel, `${ob.def.id} at ${Math.round(ob.s)}`).toBe(-1);
        const lap = w.path.chunkAt(ob.s).lap, bs = basculeAt(lap);
        if (bs >= 0) expect(ob.sEnd < bs - 20 || ob.sStart > bs + BASCULE.leaf * 2 + BASCULE.gap + 10, `${ob.def.id} at ${Math.round(ob.s)}`).toBe(true);
      }
      expect(leaves).toBe(6 * 2);                              // two South Banks in 8.5 km, three lanes, two leaves
      // moving traffic is kept out of both as well
      for (const z of w.traffic.zones) {
        for (let lap = 0; lap < 9; lap++) {
          const t = tunnelSpan(lap);
          expect(z.b < t.a || z.a > t.b, `zone ${Math.round(z.a)}-${Math.round(z.b)}`).toBe(true);
          const bs = basculeAt(lap);
          if (bs >= 0) expect(z.b < bs || z.a > bs + BASCULE.leaf * 2 + BASCULE.gap).toBe(true);
        }
      }
    }
  });

  it('no vehicle is ever met inside a tunnel', () => {
    const w = new World();
    w.reset(21);
    let inside = 0;
    const hits = ride(w, 2300, world => {
      for (const v of world.traffic.vehicles) if (!v.bumped && inTunnel(v.s) && Math.abs(v.s - world.player.s) < 120) inside++;
    });
    expect(hits).toEqual([]);
    expect(inside).toBe(0);
  });

  it('coming out of each tunnel says so once, in order, with a bonus', () => {
    const w = new World();
    w.reset(31);
    const seen: { id: string; lap: number; points: number; at: number }[] = [];
    w.events.on('district', e => seen.push({ ...e, at: w.player.s }));
    expect(w.district).toBe('camden');
    const hits = ride(w, 4 * CYCLE_CHUNKS * L + 40);
    expect(hits).toEqual([]);
    expect(seen.map(e => e.id)).toEqual(['city', 'southbank', 'soho', 'camden']);
    expect(seen.map(e => e.lap)).toEqual([1, 2, 3, 4]);
    for (const [i, e] of seen.entries()) {
      expect(e.points).toBeGreaterThanOrEqual(CFG.districts.bonus);
      // said in the last of the tunnel, as the light at its end clears
      expect(e.at).toBeGreaterThan(tunnelSpan(i).b - 26);
      expect(e.at).toBeLessThan(tunnelSpan(i).b);
    }
    expect(w.lap).toBe(4);
    expect(w.district).toBe('camden');
  });

  it('a ride can start in any district, and goes on round from there', () => {
    const w = new World();
    w.reset(5, 'run', 'soho');
    expect(w.district).toBe('soho');
    expect(w.path.chunks[0].district).toBe('soho');
    expect(w.path.chunks[0].theme).toBe('neon');
    const seen: string[] = [];
    w.events.on('district', e => seen.push(e.id));
    const hits = ride(w, CYCLE_CHUNKS * L + 30);
    expect(hits).toEqual([]);
    expect(seen).toEqual(['camden']);
    expect(w.path.chunkAt(w.player.s).district).toBe('camden');
  });

  it('riding straight off the lifting bridge clears the gap: a bonus, and no heart lost', () => {
    for (const seed of [3, 12, 40]) {
      const w = new World();
      w.reset(seed, 'run', 'southbank');
      const bs = basculeAt(0, 'southbank');
      expect(bs).toBeGreaterThan(0);
      let jumps = 0, points = 0, lowest = 9;
      w.events.on('bridgeJump', e => { jumps++; points = e.points; });
      const before = () => w.score.score;
      let scoreBefore = 0;
      const hits = ride(w, bs + 80, world => {
        const p = world.player;
        if (p.s < bs) scoreBefore = before();
        if (p.s > bs + BASCULE.leaf && p.s < bs + BASCULE.leaf + BASCULE.gap) lowest = Math.min(lowest, p.y);
      });
      expect(hits, `seed ${seed}`).toEqual([]);
      expect(jumps).toBe(1);
      expect(points).toBeGreaterThanOrEqual(CFG.districts.bridgeJump);
      expect(lowest).toBeGreaterThan(0.6);                    // well clear of the water all the way over
      expect(w.player.hearts).toBe(CFG.player.hearts);
      expect(w.score.score).toBeGreaterThan(scoreBefore + CFG.districts.bridgeJump - 1);
    }
  });

  it('coming down in the gap is a soaking and a heart, and the river throws the rider out onto the far leaf', () => {
    const w = new World();
    w.reset(3, 'run', 'southbank'); quietStreet(w);
    const bs = basculeAt(0, 'southbank'), p = w.player;
    const kinds: string[] = [];
    let splashes = 0;
    w.events.on('hit', e => kinds.push(e.kind));
    w.events.on('splash', () => splashes++);
    w.road.ensure(bs + 400);
    p.s = bs + BASCULE.leaf + 1.5; p.y = 0; p.vy = 0; p.grounded = true;
    w.step(DT, EMPTY_INPUT);
    expect(kinds).toEqual(['river']);
    expect(splashes).toBe(1);
    expect(p.hearts).toBe(CFG.player.hearts - 1);
    expect(p.grounded).toBe(false);
    expect(p.vy).toBeGreaterThan(5);
    // and they come down beyond the gap, alive, having lost only the one heart
    let guard = 0;
    while (!p.grounded && guard++ < 600) w.step(DT, EMPTY_INPUT);
    expect(p.s).toBeGreaterThan(bs + BASCULE.leaf + BASCULE.gap);
    run(w, 2);
    expect(p.alive).toBe(true);
    expect(p.hearts).toBe(CFG.player.hearts - 1);
  });

  it('the lion dance crosses in front of the rider and gets out of the way: nobody is touched', () => {
    for (const seed of [2, 9, 17]) {
      const w = new World();
      w.reset(seed, 'run', 'soho');
      const at = 9 * L + L / 2;
      let lion = false, drummers = 0, onRoad = false, closest = 9, lionAtPass = 0;
      const hits = ride(w, at + 60, world => {
        const p = world.player;
        for (const q of world.pedestrians.pedestrians) {
          if (q.crossing !== at) continue;
          if (q.type === 'lion') {
            lion = true;
            if (Math.abs(q.x) < HW - 0.5 && q.s - p.s > 0) onRoad = true;
            if (Math.abs(q.s - p.s) < 1.2) { closest = Math.min(closest, Math.abs(q.x - p.x)); lionAtPass = Math.abs(q.x); }
          } else if (q.type === 'drummer') {
            if (q.s - p.s > 30) drummers = Math.max(drummers, world.pedestrians.pedestrians.filter(d => d.type === 'drummer' && d.crossing === at).length);
            expect(Math.abs(q.x)).toBeGreaterThan(HW);        // the drummers keep to the pavements
          }
        }
      });
      expect(hits, `seed ${seed}`).toEqual([]);
      expect(lion).toBe(true);
      expect(drummers).toBe(2);
      expect(onRoad).toBe(true);
      expect(closest).toBeGreaterThan(0.9);
      expect(lionAtPass).toBeGreaterThan(HW - 0.4);           // it only ever leaps to a pavement
      expect(w.player.hearts).toBe(CFG.player.hearts);
    }
  });

  it('the City has its own people: a queue of bankers for coffee, office workers sprinting across, a courier in the gutter', () => {
    let bankers = 0, sprinters = 0, couriers = 0;
    for (const seed of [1, 5, 9]) {
      const w = new World();
      w.reset(seed, 'run', 'city');
      const stops = new Set<number>(), dashers = new Set<number>(), riders = new Set<number>();
      const hits = ride(w, DISTRICT_CHUNKS * L - 20, world => {
        for (const st of world.pedestrians.stops) {
          // (the stops seen beyond the tunnel are the South Bank's, and those are bus stops)
          const city = world.path.chunkAt(st.s).district === 'city';
          expect(st.kind).toBe(city ? 'bankers' : 'bus');
          if (city) stops.add(st.id);
        }
        for (const q of world.pedestrians.pedestrians) {
          if (q.stop !== undefined) { if (world.path.chunkAt(q.s).district === 'city') expect(q.type).toBe('banker'); }
          else if (q.type === 'banker') dashers.add(q.id);
        }
        for (const c of world.life.couriers) {
          riders.add(c.id);
          expect(c.x).toBeLessThan(LANE_X[0] - 1.2);          // outside every lane: nobody can run into them
          expect(c.x).toBeGreaterThan(-HW);
        }
      });
      expect(hits, `seed ${seed}`).toEqual([]);
      bankers += stops.size; sprinters += dashers.size; couriers += riders.size;
    }
    expect(bankers).toBeGreaterThan(0);
    expect(sprinters).toBeGreaterThan(0);
    expect(couriers).toBeGreaterThan(0);
  });

  it('a courier races the rider who draws level, and is worth points once left behind', () => {
    const w = new World();
    w.reset(6, 'run', 'city'); quietStreet(w);
    w.road.ensure(1200);
    const c = w.life.addCourier(w.player.s + 30);
    let raced = false, beaten = 0;
    w.events.on('courier', e => { beaten++; expect(e.points).toBe(CFG.districts.courier); });
    const score = w.score.score;
    run(w, 12, () => { w.obstacles.active.length = 0; w.obstacles.rows.length = 0; if (c.state === 'race') raced = true; return frame({ pedal: true }); });
    expect(raced).toBe(true);
    expect(beaten).toBe(1);
    expect(c.state).toBe('beaten');
    expect(w.score.score).toBeGreaterThan(score + CFG.districts.courier - 1);
    expect(w.player.hearts).toBe(CFG.player.hearts);
  });

  it('a courier keeps ahead of a rider who does not pedal hard, and nobody gets points for that', () => {
    const w = new World();
    w.reset(6, 'run', 'city'); quietStreet(w);
    w.road.ensure(1200);
    const c = w.life.addCourier(w.player.s + 30);
    let raced = false, beaten = 0, behind = false;
    w.events.on('courier', () => beaten++);
    run(w, 9, () => { w.obstacles.active.length = 0; w.obstacles.rows.length = 0; if (c.state === 'race') { raced = true; if (c.s < w.player.s - 1) behind = true; } return EMPTY_INPUT; });
    expect(raced).toBe(true);
    expect(behind).toBe(false);
    expect(beaten).toBe(0);
    expect(c.x).toBeLessThan(LANE_X[0] - 1.2);
  });

  it('pigeons on the road go up in the rider\'s face and hurt nobody', () => {
    const w = new World();
    w.reset(6, 'run', 'southbank'); quietStreet(w);
    const f = w.life.addFlock(w.player.s + 60, 1);
    let ups = 0, gapWhenUp = -1;
    w.events.on('flock', e => { if (e.s === f.s) { ups++; gapWhenUp = f.s - w.player.s; } });
    expect(f.up).toBe(-1);
    run(w, 8);
    expect(ups).toBe(1);
    expect(gapWhenUp).toBeGreaterThan(4);                     // before the rider is on top of them
    expect(f.up).toBeGreaterThan(0);
    expect(w.player.hearts).toBe(CFG.player.hearts);
    expect(w.player.s).toBeGreaterThan(f.s);
  });

  it('a living statue on the South Bank steps out and leaps clear like anybody else', () => {
    let statues = 0;
    for (const seed of [2, 7, 13]) {
      const w = new World();
      w.reset(seed, 'run', 'southbank');
      const ids = new Set<number>();
      let closest = 9;
      const hits = ride(w, 10 * L, world => {
        const p = world.player;
        for (const q of world.pedestrians.pedestrians) {
          if (q.type !== 'statue') continue;
          ids.add(q.id);
          if (Math.abs(q.s - p.s) < 0.9) closest = Math.min(closest, Math.abs(q.x - p.x));
        }
      });
      expect(hits, `seed ${seed}`).toEqual([]);
      expect(closest).toBeGreaterThan(0.9);
      statues += ids.size;
    }
    expect(statues).toBeGreaterThan(0);
  });

  it('a scripted rider gets through 3 km from each of the new districts without a knock', () => {
    for (const start of ['city', 'southbank', 'soho'] as DistrictId[]) {
      for (const seed of [14, 27]) {
        const w = new World();
        w.reset(seed, 'run', start);
        const hits = ride(w, 3000);
        expect(hits, `${start} seed ${seed}`).toEqual([]);
        expect(w.player.s).toBeGreaterThanOrEqual(3000);
        expect(w.lap).toBe(3);                                // 3 km is just out of the third tunnel
      }
    }
  });
});
