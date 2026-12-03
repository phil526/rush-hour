// Districts (0.15.0). The ride is one endless road that passes from one part of London to the next about every
// kilometre, through a short tunnel. Each district has its own streets ("themes"), its own light, and its own
// things to dodge and to laugh at. This file is the simulation's side of it: which district a stretch of road is
// in, and where the tunnels are. How a district looks is in src/render/districtLooks.ts.
//
// The order is fixed, and it starts in Camden unless the player chooses another district they have reached.

import { CFG } from '../core/config';

export type DistrictId = 'camden' | 'city' | 'southbank' | 'soho';

export type ThemeId =
  // Camden
  | 'highstreet' | 'lock' | 'terrace' | 'canal' | 'market'
  // The City, 8:59 AM
  | 'towers' | 'lanes' | 'exchange'
  // South Bank to Tower Bridge, sunset ('crossing' is the bridge over the river itself)
  | 'riverside' | 'undercroft' | 'wharf' | 'crossing'
  // Soho and Chinatown, night in the rain
  | 'neon' | 'theatre' | 'chinatown';

export interface DistrictDef {
  id: DistrictId;
  /** The name on the banner as the rider comes out of the tunnel. */
  name: string;
  /** The line under it. */
  tagline: string;
  /** The streets it is made of, chosen at random along it (a set piece has its own, see `setPiece`). */
  themes: ThemeId[];
  /** The theme the district opens with. */
  first: ThemeId;
}

export const DISTRICTS: Record<DistrictId, DistrictDef> = {
  camden: { id: 'camden', name: 'Camden', tagline: 'Afternoon, after the rain', themes: ['highstreet', 'lock', 'terrace', 'canal', 'market'], first: 'highstreet' },
  city: { id: 'city', name: 'The City', tagline: '8:59 AM. Everyone is late', themes: ['towers', 'lanes', 'exchange'], first: 'towers' },
  southbank: { id: 'southbank', name: 'South Bank', tagline: 'Sunset by the river', themes: ['riverside', 'undercroft', 'wharf'], first: 'riverside' },
  soho: { id: 'soho', name: 'Soho', tagline: 'Midnight, in the rain', themes: ['neon', 'theatre'], first: 'neon' },
};

/** The order the ride passes through them; after the last it comes round to the first again. */
export const DISTRICT_ORDER: DistrictId[] = ['camden', 'city', 'southbank', 'soho'];

/** Road segments of street in each district, and of tunnel between two districts (a segment is 40 m). */
export const DISTRICT_CHUNKS = 22;
export const TUNNEL_CHUNKS = 3;
export const CYCLE_CHUNKS = DISTRICT_CHUNKS + TUNNEL_CHUNKS;

/** Metres from the start of one district to the start of the next: 1,000. */
export const DISTRICT_LENGTH = CYCLE_CHUNKS * CFG.road.chunkLength;

/**
 * Each district after Camden has one set piece, always at the same place along it (so the traffic and the
 * obstacles can be kept clear of it without looking ahead):
 *   South Bank  segments 11 to 13 are the bridge over the river, and on 12 it is lifting: the rider jumps the gap.
 *   Soho        segments 7 to 11 are Chinatown, with a gate at each end, and on 9 the lion dance crosses the street.
 */
export interface SetPiece { theme: ThemeId; feature: 'none' | 'bridge' | 'bascule' | 'lion'; }
export function setPiece(district: DistrictId, within: number): SetPiece | null {
  if (district === 'southbank' && within >= 11 && within <= 13) return { theme: 'crossing', feature: within === 12 ? 'bascule' : 'none' };
  if (district === 'soho' && within >= 7 && within <= 11) return { theme: 'chinatown', feature: within === 7 || within === 11 ? 'bridge' : within === 9 ? 'lion' : 'none' };
  return null;
}
/** The lifting bridge: how far into its road segment the first leaf starts, how long a leaf is, and the gap between the two. */
export const BASCULE = { start: 9, leaf: 9, gap: 5, rise: 1.3, segment: 12 };

/** Track distance where the first leaf of the lifting bridge starts in the `lap`-th district of a ride, or -1 if that district has none. */
export function basculeAt(lap: number, start: DistrictId = 'camden'): number {
  const first = Math.max(0, DISTRICT_ORDER.indexOf(start));
  if (DISTRICT_ORDER[(first + lap) % DISTRICT_ORDER.length] !== 'southbank') return -1;
  return (lap * CYCLE_CHUNKS + BASCULE.segment) * CFG.road.chunkLength + BASCULE.start;
}

export interface Place {
  district: DistrictId;
  /** How many districts into the ride this is (0 = the first one). */
  lap: number;
  /** 0, 1, 2 for the three segments of the tunnel that ends this district; -1 on the street. */
  tunnel: number;
}

/** Where a road segment is: its district, and whether it is part of the tunnel at that district's far end. */
export function placeOf(chunkIndex: number, start: DistrictId = 'camden'): Place {
  const lap = Math.floor(chunkIndex / CYCLE_CHUNKS);
  const within = chunkIndex - lap * CYCLE_CHUNKS;
  const first = Math.max(0, DISTRICT_ORDER.indexOf(start));
  const district = DISTRICT_ORDER[(first + lap) % DISTRICT_ORDER.length];
  return { district, lap, tunnel: within >= DISTRICT_CHUNKS ? within - DISTRICT_CHUNKS : -1 };
}

/** The district that follows this one. */
export function nextDistrict(id: DistrictId): DistrictId {
  return DISTRICT_ORDER[(DISTRICT_ORDER.indexOf(id) + 1) % DISTRICT_ORDER.length];
}

/** Track distance at which the tunnel out of the `lap`-th district begins, and where it ends. */
export function tunnelSpan(lap: number): { a: number; b: number } {
  const a = (lap * CYCLE_CHUNKS + DISTRICT_CHUNKS) * CFG.road.chunkLength;
  return { a, b: a + TUNNEL_CHUNKS * CFG.road.chunkLength };
}

/**
 * A stretch that moving traffic must not drive through: a tunnel, or the lifting bridge. Returns its ends
 * (with `margin` metres added at each) if `s` is inside one, else null.
 */
export function keepClear(s: number, start: DistrictId = 'camden', margin = 0): { a: number; b: number } | null {
  const cycle = CYCLE_CHUNKS * CFG.road.chunkLength;
  const lap = Math.floor(Math.max(0, s) / cycle);
  for (const k of [lap - 1, lap, lap + 1]) {
    if (k < 0) continue;
    const t = tunnelSpan(k);
    if (s >= t.a - margin && s <= t.b + margin) return { a: t.a - margin, b: t.b + margin };
    const bs = basculeAt(k, start);
    if (bs >= 0 && s >= bs - margin && s <= bs + BASCULE.leaf * 2 + BASCULE.gap + margin) return { a: bs - margin, b: bs + BASCULE.leaf * 2 + BASCULE.gap + margin };
  }
  return null;
}

/** True inside a tunnel, with `margin` metres added at each end. Nothing is put on the road there. */
export function inTunnel(s: number, margin = 0): boolean {
  const L = CFG.road.chunkLength, cycle = CYCLE_CHUNKS * L;
  const lap = Math.floor(Math.max(0, s) / cycle);
  for (const k of [lap - 1, lap]) {
    if (k < 0) continue;
    const t = tunnelSpan(k);
    if (s >= t.a - margin && s <= t.b + margin) return true;
  }
  return false;
}

/**
 * Every stretch between `from` and `to` that moving traffic must keep out of: the tunnels, and the lifting
 * bridge. `before` and `after` metres are added to each (traffic is met coming the other way, so it needs more
 * room on the far side).
 */
export function clearSpans(from: number, to: number, start: DistrictId, before = 0, after = 0): { a: number; b: number }[] {
  const cycle = CYCLE_CHUNKS * CFG.road.chunkLength, out: { a: number; b: number }[] = [];
  for (let k = Math.max(0, Math.floor(from / cycle) - 1); k * cycle <= to + before; k++) {
    const bs = basculeAt(k, start);
    if (bs >= 0) out.push({ a: bs - before, b: bs + BASCULE.leaf * 2 + BASCULE.gap + after });
    const t = tunnelSpan(k);
    out.push({ a: t.a - before, b: t.b + after });
  }
  return out.filter(sp => sp.b > from && sp.a < to);
}
