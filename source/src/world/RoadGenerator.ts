// Procedural road generator. Decides the sequence of road segments (straights
// and bends), which Camden street "theme" dresses each one, and where landmark
// features (railway bridge, zebra crossing) appear.
//
// Phase 1 uses straights and gentle bends. Junction, sharp-corner and underpass
// segment kinds slot in here in Phase 2 (see TECHNICAL_ARCHITECTURE.md).

import { CFG } from '../core/config';
import { Rng } from '../core/rng';
import { RoadPath, type ChunkFeature, type ChunkKind, type ThemeId } from './RoadPath';
import { CYCLE_CHUNKS, DISTRICTS, DISTRICT_CHUNKS, placeOf, setPiece, type DistrictId } from './districts';

export class RoadGenerator {
  private rng = new Rng(1);
  private runKind: ChunkKind = 'straight';
  private runLeft = 0;
  private theme: ThemeId = 'highstreet';
  private themeLeft = 0;
  private sinceFeature = 0;
  private lastFeature: ChunkFeature = 'none';
  /** The district the ride starts in (0.15.0). */
  start: DistrictId = 'camden';
  /** The title screen's street: it never leaves its district, and has no set pieces. */
  single = false;

  constructor(private path: RoadPath) {}

  reset(seed: number, start: DistrictId = 'camden', single = false): void {
    this.rng = new Rng(seed ^ 0x51ed27);
    this.path.reset();
    this.start = start;
    this.single = single;
    this.runKind = 'straight';
    this.runLeft = 3;                 // always start on a straight
    this.theme = DISTRICTS[start].first;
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
    // Where this segment is. The first district of a ride is generated exactly as the whole road was before
    // 0.15.0 (no extra random numbers are drawn), so every street of that kilometre is as it was.
    const index = this.path.count;
    const place = this.single ? { district: this.start, lap: 0, tunnel: -1 } : placeOf(index, this.start);
    const def = DISTRICTS[place.district];
    const within = index % CYCLE_CHUNKS;
    if (place.tunnel >= 0) {
      // the tunnel to the next district: straight, bare, and the street beyond starts afresh
      this.path.append('straight', this.theme, 0, 'none', place.district, place.tunnel, place.lap);
      this.runKind = 'straight'; this.runLeft = 2;
      this.themeLeft = 0; this.sinceFeature = 0; this.lastFeature = 'none';
      return;
    }
    if (within === 0 && place.lap > 0) { this.theme = def.first; this.themeLeft = 3; }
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
      const THEMES = def.themes;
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
      // Soho's only "bridge" is the gate at each end of Chinatown, which has its own place
      if (place.district === 'soho' && feature === 'bridge') feature = 'none';
      this.lastFeature = feature;
      this.sinceFeature = 0;
    }

    // nothing spans the road right at a tunnel mouth
    if (!this.single && (within >= DISTRICT_CHUNKS - 1 || (within === 0 && place.lap > 0))) feature = 'none';
    const variant = rng.int(0, 1);
    // a district's set piece: its own street, dead straight, whatever the dice said (the bends resume after it)
    const piece = this.single ? null : setPiece(place.district, within);
    if (piece) {
      this.path.append('straight', piece.theme, variant, piece.feature, place.district, -1, place.lap);
      this.runKind = 'straight'; this.runLeft = Math.max(this.runLeft, 1);
      this.lastFeature = piece.feature === 'none' ? this.lastFeature : piece.feature; this.sinceFeature = 0;
      return;
    }
    // the segment before a set piece is straight as well, so the rider sees it coming
    if (!this.single && setPiece(place.district, within + 1) && this.runKind !== 'straight') { this.runKind = 'straight'; this.runLeft = 0; }
    this.path.append(this.runKind, this.theme, variant, feature, place.district, -1, place.lap);
  }
}
