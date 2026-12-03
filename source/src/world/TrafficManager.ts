// Moving traffic. Phase 1: oncoming vehicles in the right-hand lane (the UK
// oncoming side from the rider's point of view) inside "traffic zones".
//
// Fairness rule: inside a zone the obstacle manager never puts anything in the
// oncoming lane and always leaves a safe route in the other two lanes, so an
// oncoming vehicle can never create an unavoidable collision.
//
// Phase 2 adds same-direction traffic, side-road emergence, junction turns and
// stopping at crossings (see ROADMAP.md).

import { CFG, LANE_X } from '../core/config';
import type { EventBus } from '../core/events';
import { Rng } from '../core/rng';
import type { DifficultyManager } from './DifficultyManager';
import { clearSpans, type DistrictId } from './districts';

export type VehicleKind = 'bus' | 'taxi' | 'van' | 'car';

export const VEHICLE_SIZE: Record<VehicleKind, { length: number; width: number; height: number }> = {
  bus: { length: 10.5, width: 2.5, height: 4.4 },
  taxi: { length: 4.6, width: 1.85, height: 1.8 },
  van: { length: 5.4, width: 2.05, height: 2.3 },
  car: { length: 4.1, width: 1.8, height: 1.5 },
};

export interface Vehicle {
  id: number; kind: VehicleKind; variant: number;
  s: number; x: number; lane: number;
  velocity: number;          // m/s along the road; negative = towards the rider
  length: number; width: number; height: number;
  passed: boolean; hit: boolean;
  shouted: boolean;          // the driver has already had a go at the rider
  bumped: boolean;           // shoved aside by a rush; slides off towards the kerb
  /** Title screen only: one of the furious pack following the rider. `back` is how far behind it sits. */
  chaser?: boolean; back?: number; wide?: number;
}

export interface TrafficZone { a: number; b: number; }

export class TrafficManager {
  readonly vehicles: Vehicle[] = [];
  readonly zones: TrafficZone[] = [];
  private rng = new Rng(1);
  private nextZoneAt = 0;
  private timer = 0;
  private nextId = 1;
  enabled = true;

  constructor(private events: EventBus, private difficulty: DifficultyManager) {}

  /** The district the ride starts in, or null for a street with no districts (the title screen's). */
  private start: DistrictId | null = 'camden';
  /** How much of the oncoming traffic is buses: more in Soho, where the night buses run. Set by the world. */
  buses = 0.24;

  reset(seed: number, start: DistrictId | null = 'camden'): void {
    this.start = start;
    this.buses = 0.24;
    this.rng = new Rng(seed ^ 0x7a11c);
    this.vehicles.length = 0;
    this.zones.length = 0;
    this.nextZoneAt = CFG.traffic.firstZone;
    this.timer = 0.5;
    this.nextId = 1;
  }

  /** Plan traffic zones up to a track distance (called before obstacles are generated there). */
  ensureZones(untilS: number): void {
    while (this.nextZoneAt < untilS + 50) {
      const len = this.rng.range(CFG.traffic.zoneLength[0], CFG.traffic.zoneLength[1]);
      // Traffic keeps out of the tunnels and off the lifting bridge (0.15.0): a zone that would run through one
      // is cut short there and taken up again beyond it. It is met coming the other way from 250 m ahead, so it
      // needs a long clear run on the far side. Pieces too short to be worth a warning are dropped.
      let a = this.nextZoneAt;
      const b = a + len;
      if (this.start) for (const sp of clearSpans(a, b, this.start, 20, 115)) {
        if (sp.a - a >= 110) this.zones.push({ a, b: sp.a });
        a = Math.max(a, sp.b);
      }
      if (b - a >= (a === this.nextZoneAt ? 0 : 110)) this.zones.push({ a, b });
      this.nextZoneAt += len + this.rng.range(CFG.traffic.quietLength[0], CFG.traffic.quietLength[1]);
    }
  }

  /** True where the oncoming lane must be kept clear of static obstacles. */
  oncomingLaneReserved(s: number): boolean {
    for (const z of this.zones) if (s >= z.a - 14 && s <= z.b + 14) return true;
    return false;
  }

  update(dt: number, playerS: number, distance: number): void {
    if (!this.enabled) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      const spawnS = playerS + CFG.traffic.spawnDistance;
      const zone = this.zones.find(z => playerS >= z.a - 80 && spawnS <= z.b);
      const last = this.vehicles[this.vehicles.length - 1];
      if (zone && (!last || last.s < spawnS - 30)) {
        this.spawn(spawnS);
        this.timer = this.difficulty.trafficInterval(distance, this.rng.next());
      } else {
        this.timer = 0.25;
      }
    }
    const list = this.vehicles;
    for (let i = list.length - 1; i >= 0; i--) {
      const v = list[i];
      v.s += v.velocity * dt;
      if (v.bumped) v.x = Math.min(v.x + 9 * dt, CFG.road.halfWidth + 2.2);
      if (v.s < playerS - 30) list.splice(i, 1);
    }
  }

  /**
   * The title screen's traffic (design C on art sheet 19): a taxi and a van either side of the rider and a bus
   * filling the road behind, all going his way and all furious. They are ordinary vehicles, drawn by the same
   * views as the rest; `follow` keeps them in place behind him.
   */
  addChasers(playerS: number): void {
    // kind, lane, metres behind the rider, metres to the side of the lane's middle: the two beside the rider keep
    // a little wide of him, so that the people leaning out of them (0.11.0) are not hidden behind him
    const pack: [VehicleKind, number, number, number][] = [['taxi', 0, 7.2, -0.3], ['van', 2, 9.4, 0.5], ['bus', 1, 17.5, -0.35]];
    for (const [kind, lane, back, wide] of pack) {
      const size = VEHICLE_SIZE[kind];
      this.vehicles.push({
        id: this.nextId++, kind, variant: 0, s: playerS - back, x: LANE_X[lane] + wide, lane, velocity: 1,
        length: size.length, width: size.width, height: size.height,
        passed: true, hit: false, shouted: true, bumped: false, chaser: true, back, wide,
      });
    }
  }

  /** Keep the title screen's pack on the rider's tail, surging and weaving a little. */
  follow(playerS: number, time: number): void {
    for (const v of this.vehicles) {
      if (!v.chaser) continue;
      v.s = playerS - v.back! + Math.sin(time * 0.9 + v.id * 2.1) * (v.kind === 'bus' ? 0.5 : 0.9);
      v.x = LANE_X[v.lane] + v.wide! + Math.sin(time * 0.55 + v.id * 1.3) * 0.22;
    }
  }

  private spawn(s: number): void {
    const roll = this.rng.next();
    const kind: VehicleKind = roll < this.buses ? 'bus' : roll < 0.52 ? 'taxi' : roll < 0.74 ? 'van' : 'car';
    const size = VEHICLE_SIZE[kind];
    const speed = this.rng.range(CFG.traffic.speed[0], CFG.traffic.speed[1]) * (kind === 'bus' ? 0.85 : 1);
    this.vehicles.push({
      id: this.nextId++, kind, variant: this.rng.int(0, 2),
      s, x: LANE_X[2], lane: 2, velocity: -speed,
      length: size.length, width: size.width, height: size.height,
      passed: false, hit: false, shouted: false, bumped: false,
    });
    this.events.emit('vehicleSpawn', { kind });
  }

  /** Seconds until the nearest oncoming vehicle reaches the rider (Infinity if none). */
  timeToNearest(playerS: number, playerSpeed: number): number {
    let best = Infinity;
    for (const v of this.vehicles) {
      const gap = v.s - v.length / 2 - playerS;
      if (gap < 0) continue;
      const t = gap / Math.max(1, playerSpeed - v.velocity);
      if (t < best) best = t;
    }
    return best;
  }
}
