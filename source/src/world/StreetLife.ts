// Street life of the districts after Camden (0.15.0) that is neither an obstacle nor somebody crossing the road:
//
//   couriers (the City)       a bike courier in the left-hand gutter who will not be overtaken without a race.
//                             Nobody can run into them: they keep to the gutter, outside every lane.
//   pigeons (the South Bank)  a flock on the road that goes up in the rider's face.
//
// Nothing here can cost a heart. The random numbers are this file's own, so no street is changed by it.

import { CFG, LANE_X } from '../core/config';
import type { EventBus } from '../core/events';
import { Rng } from '../core/rng';
import type { PlayerController } from './PlayerController';
import type { RoadPath } from './RoadPath';

export interface Courier {
  id: number;
  s: number; x: number;
  speed: number;
  /** cruise = pottering along; race = the rider has drawn level and they are having none of it; beaten = given up. */
  state: 'cruise' | 'race' | 'beaten';
  timer: number;
  /** How far their legs have turned, for the view. */
  pedal: number;
  /** A lean from side to side as they sprint. */
  sway: number;
  variant: number;
}

export interface Flock {
  id: number;
  s: number; x: number;
  count: number;
  /** Seconds since they went up, or -1 while they are still pecking about on the road. */
  up: number;
  seed: number;
}

/** The gutter a courier rides in: between the kerb and the left-hand lane, clear of anything parked in that lane. */
const GUTTER = -(CFG.road.halfWidth - 0.3);

export class StreetLife {
  readonly couriers: Courier[] = [];
  readonly flocks: Flock[] = [];
  enabled = true;
  private rng = new Rng(1);
  private nextId = 1;
  private lastChunk = -1;

  constructor(private events: EventBus) {}

  reset(seed = 1): void {
    this.rng = new Rng(seed ^ 0x57ee71);
    this.couriers.length = 0;
    this.flocks.length = 0;
    this.nextId = 1;
    this.lastChunk = -1;
  }

  /** Put a courier on the road (also used by tests and the scene script). */
  addCourier(s: number): Courier {
    const c: Courier = { id: this.nextId++, s, x: GUTTER, speed: 9, state: 'cruise', timer: 0, pedal: 0, sway: 0, variant: this.rng.int(0, 2) };
    this.couriers.push(c);
    return c;
  }

  /** Put a flock of pigeons on the road (also used by tests and the scene script). */
  addFlock(s: number, lane: number, count = this.rng.int(6, 9)): Flock {
    const f: Flock = { id: this.nextId++, s, x: LANE_X[lane], count, up: -1, seed: this.rng.int(0, 9999) };
    this.flocks.push(f);
    return f;
  }

  /**
   * `street` is the speed the street is ridden at just now (without pedalling hard or a rush), and `clearAt`
   * says whether the road is free of obstacles round a spot. Returns points earned (a courier beaten).
   */
  update(dt: number, p: PlayerController, path: RoadPath, street: number, clearAt: (s: number) => boolean): number {
    if (!this.enabled) return 0;
    const rng = this.rng, L = CFG.road.chunkLength;
    for (const ch of path.chunks) {
      if (ch.index <= this.lastChunk) continue;
      if (ch.s0 + L > p.s + CFG.spawn.ahead - 10) break;
      this.lastChunk = ch.index;
      if (ch.tunnel >= 0 || ch.theme === 'crossing' || ch.theme === 'chinatown') continue;
      if (ch.district === 'city') {
        if (!this.couriers.length && rng.chance(0.4)) this.addCourier(ch.s0 + rng.range(4, L - 4));
      } else if (ch.district === 'southbank') {
        if (rng.chance(0.5)) {
          const s = ch.s0 + rng.range(6, L - 6);
          if (clearAt(s)) this.addFlock(s, rng.int(0, 2));
        }
      }
    }

    let points = 0;
    const cs = this.couriers;
    for (let i = cs.length - 1; i >= 0; i--) {
      const c = cs[i];
      const gap = c.s - p.s;
      if (gap < -30 || gap > 320) { cs.splice(i, 1); continue; }
      let target = Math.max(8, street * 0.68);
      if (c.state === 'cruise') {
        if (c.timer > 0) c.timer -= dt;                       // getting their breath back after a race
        else if (p.alive && gap < 7 && gap > -2) { c.state = 'race'; c.timer = 3.6; }
      }
      if (c.state === 'race') {
        // level with the rider and a touch quicker than the street: only pedalling hard (or a rush) gets past
        c.timer -= dt;
        target = street * (gap < 1.5 ? 1.1 : 0.98);
        if (gap < -5) c.state = 'beaten';
        else if (c.timer <= 0 || !p.alive) { c.state = gap < -1 ? 'beaten' : 'cruise'; c.timer = 3; }
        if (c.state === 'beaten' && p.alive) { points += CFG.districts.courier; this.events.emit('courier', { points: CFG.districts.courier }); }
      } else if (c.state === 'beaten') target = Math.max(6, street * 0.55);
      c.speed += Math.max(-14 * dt, Math.min(16 * dt, target - c.speed));
      c.s += c.speed * dt;
      c.pedal += c.speed * dt * 0.9;
      c.sway = c.state === 'race' ? Math.sin(c.pedal * 1.1) * 0.16 : Math.sin(c.pedal * 0.5) * 0.04;
    }

    const fs = this.flocks;
    for (let i = fs.length - 1; i >= 0; i--) {
      const f = fs[i];
      const gap = f.s - p.s;
      if (gap < -30) { fs.splice(i, 1); continue; }
      if (f.up >= 0) f.up += dt;
      else if (p.alive && gap < Math.max(9, p.speed * 0.55)) { f.up = 0; this.events.emit('flock', { s: f.s, x: f.x }); }
    }
    return points;
  }
}
