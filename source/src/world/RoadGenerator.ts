// Procedural road generator. Decides the sequence of road segments (straights
// and bends), which Camden street "theme" dresses each one, and where landmark
// features (railway bridge, zebra crossing) appear.
//
// Phase 1 uses straights and gentle bends. Junction, sharp-corner and underpass
// segment kinds slot in here in Phase 2 (see TECHNICAL_ARCHITECTURE.md).

import { CFG } from '../core/config';
import { Rng } from '../core/rng';
import { RoadPath, type ChunkFeature, type ChunkKind, type ThemeId } from './RoadPath';

const THEMES: ThemeId[] = ['highstreet', 'lock', 'terrace', 'canal', 'market'];

export class RoadGenerator {
  private rng = new Rng(1);
  private runKind: ChunkKind = 'straight';
  private runLeft = 0;
  private theme: ThemeId = 'highstreet';
  private themeLeft = 0;
  private sinceFeature = 0;
  private lastFeature: ChunkFeature = 'none';

  constructor(private path: RoadPath) {}

  reset(seed: number): void {
    this.rng = new Rng(seed ^ 0x51ed27);
    this.path.reset();
    this.runKind = 'straight';
    this.runLeft = 3;                 // always start on a straight
    this.theme = 'highstreet';
    this.themeLeft = 4;
    this.sinceFeature = 0;
    this.lastFeature = 'none';
  }

  /** Make sure the road exists up to the given track distance. */
  ensure(untilS: number): void {
    while (this.path.endS < untilS) this.addChunk();
  }

  private addChunk(): void {
    const rng = this.rng;
    if (this.runLeft <= 0) {
      const h = this.path.endHeading;
      const wasBend = this.runKind !== 'straight';
      if (wasBend || rng.chance(0.35)) {
        this.runKind = 'straight';
        this.runLeft = rng.int(1, 4);
      } else {
        // steer back towards the overall heading when the road has wandered
        const bias = h / CFG.road.maxHeading;           // -1..1
        this.runKind = rng.next() < 0.5 + bias * 0.6 ? 'left' : 'right';
        this.runLeft = rng.int(1, 3);
      }
    }
    // never let a bend push the heading past the limit
    const turn = (CFG.road.chunkLength / CFG.road.bendRadius) * (this.runKind === 'right' ? 1 : this.runKind === 'left' ? -1 : 0);
    if (Math.abs(this.path.endHeading + turn) > CFG.road.maxHeading) {
      this.runKind = 'straight';
      this.runLeft = 1;
    }
    this.runLeft--;

    if (this.themeLeft <= 0) {
      let next = rng.pick(THEMES);
      if (next === this.theme) next = rng.pick(THEMES);
      this.theme = next;
      this.themeLeft = rng.int(3, 6);
    }
    this.themeLeft--;

    let feature: ChunkFeature = 'none';
    this.sinceFeature++;
    if (this.path.count >= 3 && this.sinceFeature >= 4 && rng.chance(0.4)) {
      // zebra crossings sit on straights; bridges can go anywhere
      const wantZebra = this.lastFeature !== 'zebra';
      if (wantZebra && this.runKind === 'straight') feature = 'zebra';
      else feature = 'bridge';
      this.lastFeature = feature;
      this.sinceFeature = 0;
    }

    this.path.append(this.runKind, this.theme, rng.int(0, 1), feature);
  }
}
