// Obstacle manager: lays obstacles out in "rows" across the three lanes ahead
// of the rider, and places coin trails that hint at the safe line.
//
// Fairness guarantees (checked by tests/sim.test.ts with a scripted rider):
//   1. every row leaves at least one lane that can be passed (clear, hop or duck),
//   2. rows are far enough apart, at the speed the rider will be doing there,
//      to change lanes and land a hop before the next one,
//   3. inside a traffic zone the safe lane is never the oncoming lane.

import type { PowerUpManager } from './PowerUpManager';
import { CFG, LANE_X } from '../core/config';
import { Rng } from '../core/rng';
import type { CollectableManager } from './CollectableManager';
import type { DifficultyManager } from './DifficultyManager';
import type { RoadPath } from './RoadPath';
import type { TrafficManager } from './TrafficManager';
import { AFTER_RAMP_IDS, DISTRICT_POOLS, GROUND_IDS, OBSTACLES, type ObstacleDef } from './obstacleDefs';
import { BASCULE, DISTRICT_LENGTH, basculeAt, tunnelSpan, type DistrictId } from './districts';

export interface Obstacle {
  id: number; def: ObstacleDef;
  s: number;            // centre along the road
  sStart: number; sEnd: number;
  lane: number; x: number;
  hit: boolean; passed: boolean;
  smashed: boolean;     // knocked aside during a rush: no longer solid, no longer drawn
  angry: boolean;       // a stopped vehicle whose driver shakes a fist as the rider squeezes past
  shouted: boolean;
  variant: number;
}

const VEHICLE_IDS = new Set(['car', 'taxi', 'van', 'bus']);

export interface Row {
  s: number; end: number;
  cells: (Obstacle | null)[];   // one per lane (the main obstacle in that lane)
  safe: boolean[];              // lanes a rider can get through
}

// Pattern symbols per lane: . clear, L low (hop), G ground hazard (hop), H high (duck),
// F full block (steer round), R ramp.
const PATTERNS: string[][] = [
  ['L..', '.L.', '..L', 'G..', '.G.', '..G', 'F..', '..F', '.F.'],
  ['FF.', '.FF', 'F.F', 'LF.', '.FL', 'FL.', 'H..', '.H.', '..H', 'LL.', '.LL', 'R..', '..R', '.R.', 'GF.', '.FG'],
  ['LLL', 'HHH', 'FLF', 'FHF', 'LFL', 'HFH', 'FFL', 'LFF', 'FFH', 'HFF', 'GGG', 'R.F', 'F.R', 'GLG'],
  ['LHF', 'FHL', 'HLF', 'FLH', 'LFH', 'HFL', 'GHG', 'HGH', 'LHL', 'HLH', 'FGF', 'RF.', '.FR', 'FF.', '.FF'],
];

export class ObstacleManager {
  readonly active: Obstacle[] = [];
  readonly rows: Row[] = [];
  private rng = new Rng(1);
  private cursor = 0;
  private nextId = 1;
  private lastCoinLane = 1;
  private lastPattern = '';
  private prevEnd = 0;

  constructor(
    private path: RoadPath,
    private difficulty: DifficultyManager,
    private traffic: TrafficManager,
    private coins: CollectableManager,
    private powerups: PowerUpManager | null = null,
  ) {}

  /** Where bus stops belong: the world collects these and puts the stop and its queue there. */
  private newStops: number[] = [];
  private lastStop = -Infinity;

  /** Bus stops planned since the last call. */
  takeStops(): number[] { const out = this.newStops; this.newStops = []; return out; }

  /** The district the ride starts in, or null for a street with no districts (the title screen's). */
  private start: DistrictId | null = 'camden';
  /** Tunnels and lifting bridges already dealt with, by how many districts into the ride. */
  private tunnelsDone = -1;
  private bridgesDone = -1;

  reset(seed: number, start: DistrictId | null = 'camden'): void {
    this.start = start;
    this.tunnelsDone = -1; this.bridgesDone = -1;
    this.rng = new Rng(seed ^ 0x0b57ac1e);
    this.newStops = []; this.lastStop = -Infinity;
    this.active.length = 0;
    this.rows.length = 0;
    this.cursor = CFG.spawn.firstRow;
    this.nextId = 1;
    this.lastCoinLane = 1;
    this.lastPattern = '';
    this.prevEnd = 0;
    // a welcoming trail of coins straight off the line
    for (let s = 14; s < CFG.spawn.firstRow - 16; s += CFG.spawn.coinSpacing) this.coins.add(s, 0, CFG.spawn.coinHeight);
  }

  /** Populate the street up to `untilS`. */
  generate(untilS: number): void {
    while (this.cursor < untilS) this.buildRow();
  }

  /** Remove everything the rider has left behind. */
  trim(behindS: number): void {
    const list = this.active;
    for (let i = list.length - 1; i >= 0; i--) if (list[i].sEnd < behindS) list.splice(i, 1);
    while (this.rows.length && this.rows[0].end < behindS) this.rows.shift();
  }

  private pickPattern(tier: number): string {
    const rng = this.rng;
    for (let tries = 0; tries < 8; tries++) {
      // favour the newest tier, but keep earlier patterns in the mix
      let t = tier;
      const roll = rng.next();
      if (tier > 0 && roll < 0.3) t = rng.int(0, tier - 1);
      const p = rng.pick(PATTERNS[t]);
      if (p !== this.lastPattern) { this.lastPattern = p; return p; }
    }
    return rng.pick(PATTERNS[0]);
  }

  private buildRow(): void {
    const rng = this.rng;
    let s = this.cursor;
    const speedHere = this.difficulty.cruiseSpeed(s);
    const tier = this.difficulty.tier(s);

    // ---- the places between and inside districts where no row may go (0.15.0)
    const lap = Math.floor(s / DISTRICT_LENGTH);
    if (this.start) {
      // a tunnel: nothing on the road in it or just outside, only a line of coins to follow through the dark
      const t = tunnelSpan(lap);
      if (s > t.a - 22 && this.tunnelsDone < lap) {
        this.tunnelsDone = lap;
        const lanes = [1, 0, 1, 2, 1], sp = CFG.spawn.coinSpacing;
        for (let i = 0; i < lanes.length; i++) for (let cs = t.a + 6 + i * 22; cs < t.a + 6 + i * 22 + 16; cs += sp) this.coins.add(cs, LANE_X[lanes[i]], CFG.spawn.coinHeight);
        this.prevEnd = t.b;
        this.cursor = t.b + 46;
        return;
      }
      // the lifting bridge: a leaf in every lane going up, the gap, and a leaf in every lane coming down
      const bs = basculeAt(lap, this.start);
      if (bs >= 0 && s > bs - 60 && this.bridgesDone < lap) {
        this.bridgesDone = lap;
        for (let lane = 0; lane < 3; lane++) { this.place('leaf', bs, lane); this.place('leafDown', bs + BASCULE.leaf + BASCULE.gap, lane); }
        // coins up the leaf and over the gap, along the flight of a rider who simply rides off the end
        const g = CFG.player.gravity, vy = CFG.player.rampLaunch, v = Math.max(speedHere, CFG.player.rampMinSpeed);
        for (let cs = bs - 12; cs < bs + BASCULE.leaf - 1; cs += CFG.spawn.coinSpacing) this.coins.add(cs, 0, CFG.spawn.coinHeight + Math.max(0, (cs - bs) / BASCULE.leaf) * BASCULE.rise);
        for (let tt = 0.1; tt < 0.9; tt += 0.11) this.coins.add(bs + BASCULE.leaf + v * tt, 0, BASCULE.rise + vy * tt - 0.5 * g * tt * tt + 0.9);
        // room to come down and look about: the flight is long at speed, and longer still in a rush
        const air = (vy + Math.sqrt(vy * vy + 2 * g * BASCULE.rise)) / g;
        const end = bs + BASCULE.leaf + Math.max(speedHere, CFG.player.rampMinSpeed) * CFG.speed.pedalFactor * air;
        this.prevEnd = end;
        this.cursor = end + Math.max(15, speedHere * this.difficulty.gapTime(s)) * 0.75;
        return;
      }
    }

    // keep zebra crossings (and Chinatown's lion dance) clear of clutter
    const chunk = this.path.chunkAt(s);
    if (chunk.feature === 'zebra' || chunk.feature === 'lion') {
      const zs = chunk.s0 + CFG.road.chunkLength / 2;
      if (s > zs - 18 && s < zs + 7) s = zs + 7;
    }
    const pool = DISTRICT_POOLS[this.start ? chunk.district : 'camden'];
    // no ramp may throw the rider into a tunnel mouth or onto the lifting bridge
    const noRamp = !!this.start && (s > tunnelSpan(lap).a - 70 || (basculeAt(lap, this.start) >= 0 && s > basculeAt(lap, this.start) - 75 && s < basculeAt(lap, this.start)));

    const reserved = this.traffic.oncomingLaneReserved(s) || this.traffic.oncomingLaneReserved(s + 14);
    let pattern = this.pickPattern(tier).split('');
    if (noRamp) pattern = pattern.map(c => (c === 'R' ? '.' : c));
    // the South Bank is the trick stage: a ramp wherever a lane would otherwise be empty, most of the time
    else if (this.start && chunk.district === 'southbank' && !pattern.includes('R') && pattern.filter(c => c === '.').length >= 2 && rng.chance(0.55)) {
      const free = [0, 1, 2].filter(i => pattern[i] === '.' && !(reserved && i === 2));
      if (free.length >= 2) pattern[rng.pick(free)] = 'R';
    }
    if (reserved) {
      pattern[2] = '.';
      const ok = (c: string) => c !== 'F';
      if (!ok(pattern[0]) && !ok(pattern[1])) pattern[rng.int(0, 1)] = rng.chance(0.5) ? 'L' : '.';
    }
    // a ramp row always keeps a plain clear lane as well
    if (pattern.includes('R') && !pattern.some((c, i) => c === '.' && !(reserved && i === 2))) {
      for (let i = 0; i < 3; i++) {
        if (pattern[i] !== 'R' && !(reserved && i === 2)) { pattern[i] = '.'; break; }
      }
    }

    const row: Row = { s, end: s, cells: [null, null, null], safe: [true, true, true] };
    for (let lane = 0; lane < 3; lane++) {
      const sym = pattern[lane];
      if (sym === '.') continue;
      let id: string;
      if (sym === 'L') id = rng.pick(pool.low);
      else if (sym === 'G') id = rng.pick(GROUND_IDS);
      else if (sym === 'H') id = pool.high;
      else if (sym === 'R') id = 'ramp';
      else id = lane === 1 ? rng.pick(pool.centre) : rng.pick(pool.kerb);
      const ob = this.place(id, s, lane);
      row.cells[lane] = ob;
      row.end = Math.max(row.end, ob.sEnd);
      if (sym === 'F') row.safe[lane] = false;
      if (sym === 'R' && rng.chance(0.65)) {
        // something to clear with the ramp jump
        const behind = this.place(rng.pick(AFTER_RAMP_IDS), ob.sEnd + 3.2, lane);
        row.end = Math.max(row.end, behind.sEnd);
      }
    }
    if (reserved) row.safe[2] = false;
    this.rows.push(row);

    this.placeCoins(row, pattern, speedHere, this.prevEnd);
    this.prevEnd = row.end;

    // occasional harmless puddle between rows
    const gap = Math.max(15, speedHere * this.difficulty.gapTime(s));
    if (rng.chance(0.3) && gap > 20) {
      const lane = rng.int(0, reserved ? 1 : 2);
      const at = row.end + gap * 0.5, B = CFG.busStops;
      // every so often the puddle is the long one in the left-hand gutter beside a bus stop (no extra random
      // numbers are drawn for this, so every street is otherwise exactly as it was)
      if (this.start && at > tunnelSpan(lap).a - 14 && at < tunnelSpan(lap).b + 10) { /* no puddles in a tunnel */ }
      else if (at > B.first && at - this.lastStop > B.minGap && gap > 24) { this.lastStop = at; this.newStops.push(this.place('gutter', at, 0).s); }
      else this.place('puddle', at, lane);
    }
    this.cursor = row.end + gap;
    // a power-up now and then, in the middle of the clear stretch
    if (this.powerups && gap > 16) this.powerups.offer(row.end + gap * 0.55, reserved ? rng.int(0, 1) : rng.int(0, 2));
    // a ramp jump carries the rider a long way: leave room to land and react
    const ramp = row.cells.find(c => c && c.def.response === 'ramp');
    if (ramp) {
      const g = CFG.player.gravity, vy = CFG.player.rampLaunch;
      const air = (vy + Math.sqrt(vy * vy + 2 * g * ramp.def.yMax)) / g;
      const v = Math.max(speedHere, CFG.player.rampMinSpeed);
      this.cursor = Math.max(this.cursor, ramp.sEnd + v * air + gap * 0.75);
    }
  }

  /** Put one obstacle on the street; `sStart` is its near end. Public so tests and tools can build a street by hand. */
  place(id: string, sStart: number, lane: number): Obstacle {
    const def = OBSTACLES[id];
    const ob: Obstacle = {
      id: this.nextId++, def,
      s: sStart + def.length / 2, sStart, sEnd: sStart + def.length,
      lane, x: LANE_X[lane], hit: false, passed: false, smashed: false,
      angry: VEHICLE_IDS.has(id) && this.nextId % 4 !== 0, shouted: false, variant: this.rng.int(0, 2),
    };
    this.active.push(ob);
    return ob;
  }

  private placeCoins(row: Row, pattern: string[], speed: number, prevEnd: number): void {
    const rng = this.rng;
    if (!rng.chance(0.82)) return;
    const candidates: number[] = [];
    for (let lane = 0; lane < 3; lane++) if (row.safe[lane]) candidates.push(lane);
    if (!candidates.length) return;
    // prefer a lane next to the last trail so trails read as a continuous line
    let lane = rng.pick(candidates);
    if (rng.chance(0.5)) {
      const near = candidates.filter(l => Math.abs(l - this.lastCoinLane) <= 1);
      if (near.length) lane = rng.pick(near);
    }
    this.lastCoinLane = lane;
    const x = LANE_X[lane];
    const sym = pattern[lane];
    const sp = CFG.spawn.coinSpacing;
    const h = CFG.spawn.coinHeight;
    const cell = row.cells[lane];

    // lead-in trail on the ground
    const lead = rng.int(3, 6);
    for (let i = lead; i >= 1; i--) {
      const cs = row.s - 3 - i * sp;
      if (cs > prevEnd + 2.5) this.coins.add(cs, x, h);
    }

    if (!cell) {
      const n = Math.min(6, Math.floor((row.end - row.s) / sp) + 3);
      for (let i = 0; i < n; i++) this.coins.add(row.s - 3 + i * sp, x, h);
    } else if (sym === 'L' || sym === 'G') {
      // arc over the hazard, following a bunny hop
      const air = (2 * CFG.player.jumpVelocity) / CFG.player.gravity;
      const half = (speed * air) / 2;
      const apex = (CFG.player.jumpVelocity * CFG.player.jumpVelocity) / (2 * CFG.player.gravity);
      for (let i = -2; i <= 2; i++) {
        const u = i / 2.4;
        this.coins.add(cell.s + u * half, x, h + apex * (1 - u * u) * 0.9);
      }
    } else if (sym === 'H') {
      for (let i = 0; i < 4; i++) this.coins.add(row.s - 2 + i * sp, x, 0.6);
    } else if (sym === 'R') {
      // follow the ramp jump through the air
      const g = CFG.player.gravity, vy = CFG.player.rampLaunch;
      const v = Math.max(speed, CFG.player.rampMinSpeed);
      for (let t = 0.12; t < 0.95; t += 0.14) {
        this.coins.add(cell.sEnd + v * t, x, cell.def.yMax + vy * t - 0.5 * g * t * t + 0.9);
      }
    }
  }

  /** Height of a ramp surface under a point, or 0. Also reports the ramp. */
  rampAt(s: number, x: number): Obstacle | null {
    for (const ob of this.active) {
      if (ob.def.response !== 'ramp') continue;
      if (s >= ob.sStart && s <= ob.sEnd && Math.abs(x - ob.x) < ob.def.width / 2 + 0.25) return ob;
    }
    return null;
  }

  static rampHeight(ob: Obstacle, s: number): number {
    const t = Math.max(0, Math.min(1, (s - ob.sStart) / ob.def.length));
    return (ob.def.down ? 1 - t : t) * ob.def.yMax;
  }
}
