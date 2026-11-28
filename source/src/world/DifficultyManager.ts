// Difficulty is a pure function of distance travelled, so it is deterministic
// and easy to tune or to swap per district later.

import { CFG } from '../core/config';
import { clamp, lerp } from '../core/rng';

export class DifficultyManager {
  /** Cruising speed (m/s) the bike settles at after travelling `distance` metres. */
  cruiseSpeed(distance: number): number {
    const f = 1 - Math.exp(-Math.max(0, distance) / CFG.speed.rampDistance);
    return lerp(CFG.speed.start, CFG.speed.max, f);
  }

  /** Seconds of riding between two obstacle rows. */
  gapTime(distance: number): number {
    return lerp(CFG.spawn.gapTimeEasy, CFG.spawn.gapTimeHard, clamp(distance / CFG.spawn.hardDistance, 0, 1));
  }

  /** 0..3: which families of obstacle patterns are allowed. */
  tier(distance: number): number {
    return distance < 260 ? 0 : distance < 750 ? 1 : distance < 1600 ? 2 : 3;
  }

  /** Seconds between oncoming vehicles inside a traffic zone. */
  trafficInterval(distance: number, roll: number): number {
    const [lo, hi] = CFG.traffic.interval;
    const ease = clamp(distance / 3000, 0, 1);
    return lerp(lo + 0.9, lo, ease) + roll * (hi - lo) * (1 - ease * 0.5);
  }
}
