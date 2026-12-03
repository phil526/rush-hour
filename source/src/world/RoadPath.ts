// The road is a chain of fixed-length segments ("chunks"), each either straight
// or a constant-radius bend. Gameplay runs in *track space*:
//   s = metres along the centre line, x = metres right of the centre line, y = height.
// RoadPath converts track space to world space, so lanes, traffic, coins and the
// camera all follow bends without any system knowing about curvature.

import { CFG } from '../core/config';
import type { Pose } from '../core/types';
import type { DistrictId, ThemeId } from './districts';

export type { ThemeId } from './districts';
export type ChunkKind = 'straight' | 'left' | 'right';
/**
 * bridge: something over the road (Camden's railway bridge, a glass walkway in the City, a rail bridge on the
 * South Bank, the gate in Chinatown). zebra: a crossing with people on it. bascule: the lifting bridge on the
 * South Bank, which the rider jumps. lion: the lion dance crossing the street in Chinatown.
 */
export type ChunkFeature = 'none' | 'bridge' | 'zebra' | 'bascule' | 'lion';

export interface Chunk {
  index: number;       // 0, 1, 2 ... along the route
  s0: number;          // track distance at the start of the chunk
  kind: ChunkKind;
  k: number;           // curvature (1/m), positive bends right
  x0: number; z0: number; h0: number;   // world pose at the start
  theme: ThemeId;
  variant: number;
  feature: ChunkFeature;
  /** Which part of London this is (0.15.0). */
  district: DistrictId;
  /** 0, 1, 2 along the tunnel between two districts; -1 on the street. */
  tunnel: number;
  /** How many districts into the ride this is (0 = the first; always 0 on the title screen's endless street). */
  lap: number;
}

export function curvatureOf(kind: ChunkKind): number {
  return kind === 'straight' ? 0 : (kind === 'right' ? 1 : -1) / CFG.road.bendRadius;
}

/** Point in a chunk's own frame (origin at chunk start, facing -Z). */
export function localPoint(k: number, s: number, x: number, out: { x: number; z: number; heading: number }): void {
  if (Math.abs(k) < 1e-9) {
    out.x = x; out.z = -s; out.heading = 0;
    return;
  }
  const th = k * s;
  const cx = (1 - Math.cos(th)) / k;
  const cz = -Math.sin(th) / k;
  out.x = cx + Math.cos(th) * x;
  out.z = cz + Math.sin(th) * x;
  out.heading = th;
}

const tmp = { x: 0, z: 0, heading: 0 };

export class RoadPath {
  readonly chunks: Chunk[] = [];
  private nextIndex = 0;
  private endX = 0; private endZ = 0; private endH = 0;

  reset(): void {
    this.chunks.length = 0;
    this.nextIndex = 0;
    this.endX = 0; this.endZ = 0; this.endH = 0;
  }

  get endS(): number { return this.nextIndex * CFG.road.chunkLength; }
  get endHeading(): number { return this.endH; }
  get count(): number { return this.nextIndex; }

  append(kind: ChunkKind, theme: ThemeId, variant: number, feature: ChunkFeature, district: DistrictId = 'camden', tunnel = -1, lap = 0): Chunk {
    const L = CFG.road.chunkLength;
    const k = curvatureOf(kind);
    const chunk: Chunk = {
      index: this.nextIndex, s0: this.nextIndex * L, kind, k,
      x0: this.endX, z0: this.endZ, h0: this.endH, theme, variant, feature, district, tunnel, lap,
    };
    this.chunks.push(chunk);
    this.nextIndex++;
    // advance the end pose
    localPoint(k, L, 0, tmp);
    const c = Math.cos(chunk.h0), s = Math.sin(chunk.h0);
    // rotate the local offset by the chunk heading (local -Z is "forward")
    this.endX = chunk.x0 + tmp.x * c - tmp.z * s;
    this.endZ = chunk.z0 + tmp.x * s + tmp.z * c;
    this.endH = chunk.h0 + tmp.heading;
    return chunk;
  }

  /** Drop chunks that end before the given track distance. Returns the removed ones. */
  trim(beforeS: number): Chunk[] {
    const L = CFG.road.chunkLength;
    const removed: Chunk[] = [];
    while (this.chunks.length && this.chunks[0].s0 + L < beforeS) removed.push(this.chunks.shift()!);
    return removed;
  }

  chunkAt(s: number): Chunk {
    const first = this.chunks[0];
    let i = Math.floor(s / CFG.road.chunkLength) - first.index;
    if (i < 0) i = 0;
    if (i >= this.chunks.length) i = this.chunks.length - 1;
    return this.chunks[i];
  }

  /** Track space to world space. */
  pose(s: number, x: number, y: number, out: Pose): Pose {
    const ch = this.chunkAt(s);
    localPoint(ch.k, s - ch.s0, x, tmp);
    const c = Math.cos(ch.h0), sn = Math.sin(ch.h0);
    out.x = ch.x0 + tmp.x * c - tmp.z * sn;
    out.z = ch.z0 + tmp.x * sn + tmp.z * c;
    out.y = y;
    out.heading = ch.h0 + tmp.heading;
    return out;
  }
}
