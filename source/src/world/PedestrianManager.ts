// Pedestrians at zebra crossings.
//
// As the rider nears a crossing, people step off both pavements and start to
// walk across. They are never an obstacle: when the bike gets close, everyone
// on the road leaps to the nearest spot between the lanes (or back to the
// kerb) and tells the rider what they think of it. Hold the brake through the
// crossing and they keep their opinions to themselves, and the rider earns a
// small bonus for giving way.
//
// Nothing here can cost a heart, so the "every street has a safe route" rule
// (see ObstacleManager) is untouched. The random numbers are this manager's
// own, so adding pedestrians did not change any existing street.

import { CFG, LANE_X } from '../core/config';
import type { EventBus } from '../core/events';
import { Rng, clamp } from '../core/rng';
import type { PlayerController } from './PlayerController';
import type { RoadPath } from './RoadPath';
import type { Vehicle } from './TrafficManager';
import type { DistrictId, ThemeId } from './districts';

export const PEDESTRIAN_TYPES = ['commuter', 'shopper', 'tourist', 'jogger', 'granny', 'builder', 'student', 'chef'] as const;
/**
 * People of the districts after Camden (0.15.0): a banker late for work, a living statue, the lion of the lion
 * dance and its drummer. They are never drawn at random from the list above, so Camden's streets are as they were.
 */
export const DISTRICT_TYPES = ['banker', 'statue', 'lion', 'drummer'] as const;
export type PedestrianType = (typeof PEDESTRIAN_TYPES)[number] | (typeof DISTRICT_TYPES)[number];
/** What people are waiting for at a kerbside puddle: a bus, their morning coffee (the City), or the theatre doors (Soho). */
export type QueueKind = 'bus' | 'bankers' | 'theatre';
export type PedestrianState = 'wait' | 'walk' | 'dodge' | 'stand' | 'done' | 'queue' | 'soaked' | 'drum';

export interface Pedestrian {
  id: number; type: PedestrianType;
  crossing: number;              // track distance of their zebra crossing
  s: number; x: number; y: number;   // track-space position
  dir: number;                   // +1 crossing left to right, -1 right to left
  pace: number;                  // walking speed, m/s
  stepOut: number;               // steps off the kerb when the rider is this many seconds away
  dawdler: boolean;              // wanders into the rider's lane and stops there, until the last moment
  state: PedestrianState;
  targetX: number;               // where a leap is heading
  hop: number;                   // 0..1 through the leap (drives the jump arc)
  walked: number;                // metres covered, for the leg swing
  shouting: boolean;             // speech bubble showing
  shout: number;                 // which line they shout
  tier: number;                  // 0..2: how high their bubble sits, so a group's bubbles do not cover each other
  hit: boolean;                  // always false: nobody is ever knocked down
  stop?: number;                 // waiting at this bus stop (its id) rather than crossing the road
}

/** A bus stop on the left-hand pavement with a queue, and a long puddle in the gutter in front of it. */
export interface BusStop {
  id: number;
  s: number;          // the middle of its puddle
  queueS: number;     // where the shelter and the middle of the queue are
  x: number;          // the shelter, on the pavement
  soaked: boolean;
  kind: QueueKind;
}

interface Crossing { s: number; shouted: boolean; passed: boolean; }

/** Who is on a zebra crossing in each district after Camden. */
const CASTS: Record<DistrictId, PedestrianType[] | null> = {
  camden: null,
  city: ['banker', 'commuter', 'banker', 'builder'],
  southbank: ['tourist', 'tourist', 'jogger', 'student'],
  soho: ['shopper', 'student', 'chef', 'tourist'],
};

/** Places to stand that no lane centre runs through: both gutters, both lane lines, both kerbs. */
const half = CFG.road.laneWidth / 2;
const SAFE = [-CFG.road.halfWidth - 0.55, -CFG.road.laneWidth - half, -half, half, CFG.road.laneWidth + half, CFG.road.halfWidth + 0.55];

export class PedestrianManager {
  readonly pedestrians: Pedestrian[] = [];
  readonly crossings: Crossing[] = [];
  readonly stops: BusStop[] = [];
  private stopRng = new Rng(2);
  enabled = true;
  private rng = new Rng(1);
  private nextId = 1;
  private lastChunk = -1;
  private lastExtra = -1;
  /** False on a street with no districts (the title screen's, and tests of Camden alone). */
  districts = true;
  /** Set by the world: true where the road is free of obstacles for a few metres either side of `s`. */
  clearAt: (s: number) => boolean = () => true;

  constructor(private events: EventBus) {}

  reset(seed = 1): void {
    this.rng = new Rng(seed ^ 0x9ed57a);
    this.pedestrians.length = 0;
    this.crossings.length = 0;
    this.stops.length = 0;
    this.stopRng = new Rng(seed ^ 0x5b0570);
    this.nextId = 1;
    this.lastChunk = -1;
    this.lastExtra = -1;
  }

  /**
   * Put a group of people at a crossing (also used by tests and the scene script). `cast` is who they are in a
   * district after Camden, in order (it is applied after the usual random numbers have been drawn), and `haste`
   * multiplies their pace (the City's office workers run).
   */
  addCrossing(s: number, count = this.rng.int(CFG.pedestrians.perCrossing[0], CFG.pedestrians.perCrossing[1]), cast: PedestrianType[] | null = null, haste = 1): void {
    const rng = this.rng, P = CFG.pedestrians;
    this.crossings.push({ s, shouted: false, passed: false });
    // each person gets their own strip of the crossing so they never walk through each other
    const strips = [-1.2, -0.4, 0.4, 1.2];
    for (let i = strips.length - 1; i > 0; i--) { const j = rng.int(0, i); [strips[i], strips[j]] = [strips[j], strips[i]]; }
    let side = rng.chance(0.5) ? -1 : 1;
    let typeAt = rng.int(0, PEDESTRIAN_TYPES.length - 1);
    const typeStep = rng.chance(0.5) ? 3 : 5;
    const line = rng.int(0, 99);                       // each person in a group shouts something different          // coprime with the number of types, so nobody is repeated in a group
    for (let i = 0; i < Math.min(count, strips.length); i++) {
      side = -side;                                    // alternate pavements so both sides of the road are busy
      const drawn = PEDESTRIAN_TYPES[(typeAt += typeStep) % PEDESTRIAN_TYPES.length];
      const type = cast ? cast[i % cast.length] : drawn;
      const x = side * (CFG.road.halfWidth + rng.range(0.5, 1.0));
      this.pedestrians.push({
        id: this.nextId++, type, crossing: s,
        s: s + strips[i], x, y: CFG.road.kerbHeight,
        // the first person off each pavement heads straight for the rider's lane, early enough to be in it
        dir: -side, pace: haste * (i < 2 ? P.pace[1] * 1.15 : rng.range(P.pace[0], P.pace[1]) * (drawn === 'jogger' ? 1.5 : drawn === 'granny' ? 0.8 : 1)),
        stepOut: i < 2 ? P.stepOut[1] : rng.range(P.stepOut[0], P.stepOut[1]),
        dawdler: i < 2,
        state: 'wait', targetX: x, hop: 0, walked: 0,
        shouting: false, shout: line + i, tier: i % 3, hit: false,
      });
    }
  }

  /**
   * Put a bus stop on the left-hand pavement, with people waiting at the kerb, beside a kerbside puddle whose
   * middle is at `s` (also used by tests and the scene script). The queue is scenery until the bike's wheels
   * are in that puddle: then everyone is soaked.
   */
  addBusStop(s: number, count = this.stopRng.int(CFG.busStops.queue[0], CFG.busStops.queue[1]), district: DistrictId = 'camden', theme: ThemeId = 'highstreet'): BusStop | null {
    if (!this.enabled) return null;
    const rng = this.stopRng, HW = CFG.road.halfWidth, queueS = s + CFG.busStops.ahead;
    // the City's queue is bankers waiting for their coffee (one more of them, too), and outside a Soho theatre it is the audience
    const kind: QueueKind = !this.districts ? 'bus' : district === 'city' ? 'bankers' : district === 'soho' && theme === 'theatre' ? 'theatre' : 'bus';
    if (kind === 'bankers') count++;
    const stop: BusStop = { id: this.nextId++, s, queueS, x: -(HW + 1.75), soaked: false, kind };
    this.stops.push(stop);
    let typeAt = rng.int(0, PEDESTRIAN_TYPES.length - 1);
    const typeStep = rng.chance(0.5) ? 3 : 5;
    const line = rng.int(0, 99);
    for (let i = 0; i < count; i++) {
      const drawn = PEDESTRIAN_TYPES[(typeAt += typeStep) % PEDESTRIAN_TYPES.length];
      const type: PedestrianType = kind === 'bankers' ? 'banker' : drawn;
      const x = -(HW + rng.range(0.4, 0.7));
      this.pedestrians.push({
        id: this.nextId++, type, crossing: NaN, stop: stop.id,
        s: queueS - (count - 1) * 0.5 + i * 1.0 + rng.range(-0.12, 0.12), x, y: CFG.road.kerbHeight,
        dir: 1, pace: 0, stepOut: 0, dawdler: false,
        state: 'queue', targetX: x, hop: 0, walked: 0,
        shouting: false, shout: line + i, tier: i % 3, hit: false,
      });
    }
    return stop;
  }

  /** Everyone waiting at a stop is soaked: they jump, turn on the rider and shout. */
  private soak(stop: BusStop, from: number): void {
    stop.soaked = true;
    let n = 0;
    for (const q of this.pedestrians) {
      if (q.stop !== stop.id) continue;
      q.state = 'soaked'; q.hop = 0; q.shouting = true;
      n++;
    }
    if (n > 0) this.events.emit('soak', { s: stop.queueS, x: -(CFG.road.halfWidth + 0.55), count: n, from, kind: stop.kind });
  }

  /**
   * The lion dance in Chinatown: the lion comes across the street, weaving, with a drummer on each pavement. Like
   * everybody else it gets out of the way, but it is a big animal: only a pavement will do, and it sets off early.
   */
  addLion(s: number): void {
    const rng = this.rng, HW = CFG.road.halfWidth;
    this.crossings.push({ s, shouted: false, passed: false });
    const side = rng.chance(0.5) ? -1 : 1, line = rng.int(0, 99);
    const person = (type: PedestrianType, at: number, x: number, dir: number, state: PedestrianState, i: number): Pedestrian => ({
      id: this.nextId++, type, crossing: s, s: at, x, y: CFG.road.kerbHeight, dir, pace: 2.6, stepOut: 4.2, dawdler: type === 'lion',
      state, targetX: x, hop: 0, walked: 0, shouting: false, shout: line + i, tier: i % 3, hit: false,
    });
    this.pedestrians.push(person('lion', s, side * (HW + 1.5), -side, 'wait', 0));
    for (const k of [-1, 1]) this.pedestrians.push(person('drummer', s + k * 2.4, k * (HW + 1.1), -k, 'drum', k + 2));
  }

  /** The people of a district who are not at a zebra crossing: the City's late office workers, the South Bank's living statues. */
  private extras(ch: { s0: number; district: DistrictId; theme: ThemeId; feature: string; tunnel: number }): void {
    const rng = this.rng, L = CFG.road.chunkLength;
    if (ch.tunnel >= 0 || ch.feature !== 'none' || ch.theme === 'crossing' || ch.theme === 'chinatown') return;
    const spot = (): number => {
      for (let tries = 0; tries < 5; tries++) { const s = ch.s0 + rng.range(5, L - 5); if (this.clearAt(s)) return s; }
      return NaN;
    };
    if (ch.district === 'city' && rng.chance(0.55)) {
      // one or two people sprinting across wherever they happen to be, coffee in hand
      const s = spot();
      if (!Number.isNaN(s)) this.addCrossing(s, rng.int(1, 2), ['banker'], 1.7);
    } else if (ch.district === 'southbank' && rng.chance(0.5)) {
      // a living statue on the kerb, who is not a statue after all
      const s = spot();
      if (!Number.isNaN(s)) {
        this.addCrossing(s, 1, ['statue'], 0.8);
        const q = this.pedestrians[this.pedestrians.length - 1];
        q.stepOut = 1.5;
        q.x = Math.sign(q.x) * (CFG.road.halfWidth + 0.75);
      }
    }
  }

  update(dt: number, p: PlayerController, path: RoadPath, vehicles: readonly Vehicle[]): void {
    if (!this.enabled) return;
    const P = CFG.pedestrians, HW = CFG.road.halfWidth;

    // people gather at each new crossing as the road is generated
    for (const ch of path.chunks) {
      if (ch.index <= this.lastChunk) continue;
      this.lastChunk = ch.index;
      if (ch.feature === 'zebra') this.addCrossing(ch.s0 + CFG.road.chunkLength / 2, undefined, this.districts ? CASTS[ch.district] : null, this.districts && ch.district === 'city' ? 1.35 : 1);
      else if (ch.feature === 'lion' && this.districts) this.addLion(ch.s0 + CFG.road.chunkLength / 2);
    }
    // the rest of a district's people go in once its obstacles are down, so that nobody runs through a parked van
    if (this.districts) for (const ch of path.chunks) {
      if (ch.index <= this.lastExtra) continue;
      if (ch.s0 + CFG.road.chunkLength > p.s + CFG.spawn.ahead - 10) break;
      this.lastExtra = ch.index;
      if (ch.district !== 'camden') this.extras(ch);
    }

    const v = Math.max(p.speed, 5);
    const shoutGap = clamp(v * P.shoutTime, 26, 62);
    const dodgeGap = clamp(v * P.dodgeTime, 12, 30);

    const list = this.pedestrians;
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      const gap = q.s - p.s;
      if (gap < -25) { list.splice(i, 1); continue; }
      if (q.stop !== undefined) {
        // a bus queue: they only wait, until they are soaked; then one startled jump and a lot of shouting
        if (q.state === 'soaked') {
          q.hop = Math.min(1, q.hop + dt * 2.6);
          q.y = CFG.road.kerbHeight + Math.sin(q.hop * Math.PI) * 0.5;
          if (gap < -18) q.shouting = false;
        }
        continue;
      }
      if (q.state === 'drum') { q.walked += dt * 2.2; continue; }      // the drummers stay on their pavements
      const onRoad = Math.abs(q.x) < HW + 0.1;
      const lion = q.type === 'lion';

      if (q.state === 'wait' && gap > 0 && gap / v < q.stepOut) q.state = 'walk';

      // the bike, or a vehicle, is about to come through: get clear
      if (q.state === 'walk' || q.state === 'stand') {
        const bikeNear = p.alive && gap < dodgeGap * (lion ? 1.9 : 1) && gap > -1.5;
        let threat = bikeNear && onRoad && (q.state === 'walk' || lion || Math.abs(q.x - p.x) < 1.0);
        if (!threat && onRoad) {
          for (const veh of vehicles) {
            const along = veh.s - q.s;
            if (along < -veh.length / 2 - 1 || along > veh.length / 2 + 16) continue;
            if (Math.abs(q.x - veh.x) < veh.width / 2 + 0.45) { threat = true; break; }
          }
        }
        if (threat) {
          q.targetX = lion ? (q.x < 0 ? -1 : 1) * (HW + 1.5) : this.safeSpot(q, bikeNear ? p.x : NaN, vehicles);
          q.state = Math.abs(q.targetX - q.x) > 0.05 ? 'dodge' : 'stand';
          q.hop = 0;
        }
      }

      if (q.state === 'walk') {
        // a dawdler stops dead in the rider's lane (and sets off again if the rider changes lane ahead of them)
        const inTheWay = q.dawdler && p.alive && gap > 0 && q.dir * (q.x - p.x) >= 0 && Math.abs(q.x - p.x) < 0.5;
        if (!inTheWay) {
          q.x += q.dir * q.pace * dt;
          q.walked += q.pace * dt;
          // the lion weaves up and down the street as it comes
          if (lion) q.s = q.crossing + Math.sin(q.walked * 0.9) * 1.6;
        }
        if (q.dir * q.x > HW + 1.3) q.state = 'done';
      } else if (q.state === 'dodge') {
        const d = q.targetX - q.x, step = P.scurry * (lion ? 1.5 : 1) * dt;
        q.hop = Math.min(1, q.hop + dt * 3.6);
        q.walked += Math.min(Math.abs(d), step);
        if (Math.abs(d) <= step) { q.x = q.targetX; if (q.hop >= 1) q.state = 'stand'; }
        else q.x += Math.sign(d) * step;
      } else if (q.state === 'stand') {
        // carry on across once the bike (and any vehicle) has gone
        let clear = gap < -5 || !p.alive;
        if (clear) for (const veh of vehicles) { if (Math.abs(veh.s - q.s) < veh.length / 2 + 6) { clear = false; break; } }
        if (clear) q.state = 'walk';
      }

      const ground = Math.abs(q.x) > HW ? CFG.road.kerbHeight : 0;
      q.y = ground + (q.state === 'dodge' ? Math.sin(q.hop * Math.PI) * 0.6 : 0);

      // shouting: everyone who is, or has just been, in the road, unless the rider is braking for them
      const involved = q.state !== 'wait' && q.state !== 'done';
      if (!q.shouting && involved && p.alive && gap < shoutGap && gap > 2 && !p.braking) q.shouting = true;
      else if (q.shouting && (gap < -6 || !involved)) q.shouting = false;
    }

    // bus stops: the moment the bike's wheels are in the long puddle (in the left-hand lane, on the ground) the
    // queue gets it. Hopping the whole puddle, or passing in another lane, leaves them dry.
    const reach = CFG.busStops.puddle / 2;
    for (let i = this.stops.length - 1; i >= 0; i--) {
      const stop = this.stops[i];
      if (stop.s < p.s - 30) { this.stops.splice(i, 1); continue; }
      if (stop.soaked || !p.alive || p.y > 0.15) continue;       // a hop clears it
      if (Math.abs(p.s - stop.s) < reach && Math.abs(p.x - LANE_X[0]) < 1.25) this.soak(stop, p.s);
    }

    for (let i = this.crossings.length - 1; i >= 0; i--) {
      const c = this.crossings[i];
      if (c.s < p.s - 30) { this.crossings.splice(i, 1); continue; }
      if (!c.shouted && list.some(q => q.crossing === c.s && q.shouting)) {
        c.shouted = true;
        this.events.emit('pedShout', { s: c.s, count: list.filter(q => q.crossing === c.s && q.shouting).length });
      }
      if (!c.passed && p.s > c.s) {
        c.passed = true;
        const people = list.filter(q => q.crossing === c.s && q.state !== 'wait' && q.state !== 'done').length;
        if (p.alive && people > 0) this.events.emit('crossing', { s: c.s, people, gaveWay: p.braking && !c.shouted });
      }
    }
  }

  /** The nearest free standing spot that the bike and every nearby vehicle will miss. */
  private safeSpot(q: Pedestrian, bikeX: number, vehicles: readonly Vehicle[]): number {
    let best = q.x, bestD = Infinity;
    for (const spot of SAFE) {
      if (!Number.isNaN(bikeX)) {
        // clear of the bike where it is now, and of the lane it is heading for
        if (Math.abs(spot - bikeX) < 1.0) continue;
        let lane = false;
        for (const lx of LANE_X) if (Math.abs(lx - bikeX) < half && Math.abs(spot - lx) < 1.0) lane = true;
        if (lane) continue;
      }
      let blocked = false;
      for (const veh of vehicles) {
        if (Math.abs(veh.s - q.s) > veh.length / 2 + 40) continue;
        if (Math.abs(spot - veh.x) < veh.width / 2 + 0.4) { blocked = true; break; }
      }
      // somebody else from the same group is already there, or on their way
      for (const o of this.pedestrians) {
        if (o === q || o.crossing !== q.crossing || o.state === 'wait' || o.state === 'done') continue;
        if (Math.abs((o.state === 'dodge' ? o.targetX : o.x) - spot) < 0.7) { blocked = true; break; }
      }
      if (blocked) continue;
      const d = Math.abs(spot - q.x) - q.dir * (spot - q.x) * 0.05;     // when it is a toss-up, keep going the way they were walking
      if (d < bestD) { bestD = d; best = spot; }
    }
    return best;
  }
}
