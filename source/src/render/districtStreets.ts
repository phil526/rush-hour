// The streets of the districts after Camden (0.15.0), the tunnel between two districts, and each district's
// landmark: the glass walkway over the road in the City, the rail bridge and the lifting bridge on the South Bank,
// and the gate, the lanterns and the lion dance's street in Chinatown.
//
// Like Camden's street (RoadView.ts), each kind of road segment is built once into a few merged geometries and
// reused. The fronts of the buildings come from the shared façade atlas, which is repainted for each district
// (districtArt.ts); the shapes are made here in code and are TEMPORARY where ASSET_MANIFEST.md says so.

import * as THREE from 'three';
import { CFG } from '../core/config';
import { Rng } from '../core/rng';
import type { ThemeId } from '../world/RoadPath';
import { BASCULE, type DistrictId } from '../world/districts';
import { GeoBuilder, type UvRect, type Vec3 } from './geo';
import { Layout } from './streetLayout';
import type { FacadeAtlas } from './textures';

const L = CFG.road.chunkLength;
const HALF = CFG.road.halfWidth;
const FRONT = CFG.road.halfWidth + CFG.road.pavement;
const KERB = CFG.road.kerbHeight;

/** The bore of the tunnel between two districts: half its width, and its height. */
export const TUNNEL = { half: HALF + 1.3, height: 5.4, portal: 18 };

/** The merged geometries of a landmark. `shadow` is the length of road it darkens beneath it. */
export interface Parts { atlas?: THREE.BufferGeometry; color?: THREE.BufferGeometry; glow?: THREE.BufferGeometry; halo?: THREE.BufferGeometry; water?: THREE.BufferGeometry; shadow?: number; }

/** What a district's street borrows from Camden's: the buildings and the street furniture (RoadView has them). */
export interface StreetKit {
  building(lay: Layout, s0: number, s1: number, side: number, depth: number, height: number, cell: string, tint: number, sideCell?: string): void;
  tree(lay: Layout, s: number, x: number, baseY: number, scale: number): void;
  lamp(lay: Layout, s: number, x: number, side: number, flag: boolean): void;
  bollard(lay: Layout, s: number, x: number): void;
  bin(lay: Layout, s: number, x: number): void;
  bench(lay: Layout, s: number, x: number, side: number): void;
  planter(lay: Layout, s: number, x: number): void;
  phoneBox(lay: Layout, s: number, x: number): void;
  pillarBox(lay: Layout, s: number, x: number): void;
  parkedBikes(lay: Layout, s: number, x: number, side: number): void;
}

const WARM = 0xffe2a0, WARM_HALO = 0xffb45a;
const NEON = [0xff3fa4, 0x35e0ff, 0xffd23a, 0xff5a36, 0x9b5cf0, 0x58e08a];

/** One flat piece of wall facing the road, from the atlas. */
function face(lay: Layout, g: GeoBuilder, s0: number, s1: number, side: number, x: number, y0: number, y1: number, cell: string, tint = 0xffffff): void {
  const A = lay.P(s0, side * x, y0), B = lay.P(s1, side * x, y0), rect = lay.atlas.rect(cell);
  if (side < 0) g.quad(A, B, [B[0], y1, B[2]], [A[0], y1, A[2]], tint, rect);
  else g.quad(B, A, [A[0], y1, A[2]], [B[0], y1, B[2]], tint, rect);
}

/** Floors above a roofline: fronts from a tile of the atlas, plain dark sides and a roof. They go in `g` (the tall, shadowless mesh, or the ordinary one). */
function storeys(lay: Layout, g: GeoBuilder, s0: number, s1: number, side: number, x: number, depth: number, y0: number, floors: number, floorH: number, cell: string, tint = 0xffffff): void {
  for (let i = 0; i < floors; i++) face(lay, g, s0, s1, side, x, y0 + i * floorH, y0 + (i + 1) * floorH, cell, tint);
  const y1 = y0 + floors * floorH, dark = lay.atlas.rect('slate');
  const F0 = lay.P(s0, side * x, y0), F1 = lay.P(s1, side * x, y0), B0 = lay.P(s0, side * (x + depth), y0), B1 = lay.P(s1, side * (x + depth), y0);
  const up = (p: Vec3): Vec3 => [p[0], y1, p[2]];
  g.quad(B0, F0, up(F0), up(B0), 0xb8c4d4, dark); g.quad(F1, B1, up(B1), up(F1), 0xb8c4d4, dark);
  g.quad(up(F0), up(F1), up(B1), up(B0), 0x8a8f99, dark);
}

/** A lit street lamp: Camden's lamp post with its lantern glowing. */
function litLamp(kit: StreetKit, lay: Layout, s: number, x: number, side: number, halo = 3.4): void {
  kit.lamp(lay, s, x, side, false);
  lay.glowBall(0.19, s, x, KERB + 5.9, WARM, 1.3);
  lay.light(s, x, KERB + 5.9, halo, WARM_HALO);
}

/** A string of lights or lanterns across or along the street, sagging in the middle. */
function string(lay: Layout, s0: number, x0: number, s1: number, x1: number, y: number, n: number, sag: number, size: number, cols: number[], halo = 0): void {
  let prev: Vec3 | null = null;
  for (let i = 0; i <= n + 1; i++) {
    const t = i / (n + 1), yy = y - Math.sin(t * Math.PI) * sag;
    const p = lay.P(s0 + (s1 - s0) * t, x0 + (x1 - x0) * t, yy);
    if (prev) lay.color.tube(prev, p, 0.018, 0x17181c, 4);
    prev = p;
    if (i === 0 || i === n + 1) continue;
    const col = cols[i % cols.length];
    if (size > 0.2) {
      // a paper lantern: a round body with a gold cap and a tassel
      lay.glowBall(size, s0 + (s1 - s0) * t, x0 + (x1 - x0) * t, yy - size - 0.08, col, 0.85);
      lay.glowBox(size * 0.9, 0.08, size * 0.9, s0 + (s1 - s0) * t, x0 + (x1 - x0) * t, yy - 0.1, 0xffd45a);
      lay.glowBox(0.05, 0.3, 0.05, s0 + (s1 - s0) * t, x0 + (x1 - x0) * t, yy - size * 2 - 0.2, 0xffd45a);
    } else lay.glowBox(size, size, size, s0 + (s1 - s0) * t, x0 + (x1 - x0) * t, yy - size * 0.6, col);
    if (halo) lay.light(s0 + (s1 - s0) * t, x0 + (x1 - x0) * t, yy - size, halo, col);
  }
}

// ------------------------------------------------------------------ the sides of the street

type Side = 'tower' | 'cityshops' | 'exchange' | 'sbshops' | 'wharf' | 'river' | 'undercroft' | 'parapet' | 'sohoshops' | 'theatre';

function dressSide(kit: StreetKit, lay: Layout, side: number, what: Side, variant: number): void {
  const rng = lay.rng;
  const four = (fn: (i: number, s0: number, s1: number) => void) => { for (let i = 0; i < 4; i++) fn(i, i * 10, i * 10 + 10); };
  const three = (fn: (i: number, s0: number, s1: number) => void) => { for (let i = 0; i < 3; i++) fn(i, (i * L) / 3, ((i + 1) * L) / 3); };

  if (what === 'tower') {
    // glass towers: a lobby at street level, floors of glass above, each tower its own height
    four((i, s0, s1) => {
      const second = (i + variant) % 2 === 1;
      kit.building(lay, s0, s1, side, 12, 9.2, second ? 'shop5' : 'shop0', 0xffffff, 'brickYellow');
      storeys(lay, lay.tall, s0 + 0.15, s1 - 0.15, side, FRONT + 0.05, 11.5, 9.2, rng.int(2, 6), 8.4, second ? 'terrace1' : 'terrace0', rng.pick([0xffffff, 0xeef4fb, 0xf6f1e8]));
    });
  } else if (what === 'cityshops' || what === 'exchange') {
    // the old City: banks, pubs and a market arcade at the foot of the towers behind them
    const cells = ['shop1', 'shop2', 'shop3', 'shop4', 'mural'];
    const start = rng.int(0, cells.length - 1);
    if (what === 'cityshops') four((i, s0, s1) => {
      kit.building(lay, s0, s1, side, 9, 9.2 + rng.next() * 0.5, cells[(start + i * 2) % cells.length], 0xffffff, 'brick');
      if ((i + variant) % 2 === 0) storeys(lay, lay.tall, s0 + 0.6, s1 - 0.6, side, FRONT + 6.5, 9, 9.2, rng.int(2, 5), 8.4, rng.chance(0.5) ? 'terrace0' : 'terrace1');
    });
    else three((i, s0, s1) => {
      kit.building(lay, s0, s1, side, 10, 9.4, 'arches', 0xffffff, 'brick');
      if (i !== 1) storeys(lay, lay.tall, s0 + 1, s1 - 1, side, FRONT + 7, 9, 9.4, rng.int(3, 6), 8.4, i ? 'terrace1' : 'terrace0');
    });
  } else if (what === 'sbshops' || what === 'wharf') {
    const cells = ['shop0', 'shop1', 'shop2', 'shop3', 'shop4', 'shop5'];
    const start = rng.int(0, 5);
    four((i, s0, s1) => {
      const h = 9.2 + rng.next() * 0.4;
      kit.building(lay, s0, s1, side, 10, h, cells[(start + i * (what === 'wharf' ? 1 : 5)) % 6], 0xffffff, 'brickYellow');
      if (what === 'wharf' && (i + variant) % 2 === 0) {
        // a warehouse loft above, with its hoist over the pavement
        storeys(lay, lay.atlasGeo, s0 + 0.2, s1 - 0.2, side, FRONT + 0.1, 9.5, h, 1, 4.6, 'brickYellow', 0xf2e6da);
        lay.box(0.22, 0.26, 2.6, s0 + 5, side * (FRONT - 1.2), h + 3.6, 0x2a2d33, Math.PI / 2);
        lay.color.tube(lay.P(s0 + 5, side * (FRONT - 2.2), h + 3.5), lay.P(s0 + 5, side * (FRONT - 2.2), h + 1.9), 0.025, 0x2a2d33, 4);
        lay.box(0.3, 0.34, 0.2, s0 + 5, side * (FRONT - 2.2), h + 1.75, 0x2a2d33);
      }
    });
  } else if (what === 'undercroft') {
    // the skate space under the concert hall: three wide bays under a heavy concrete deck
    three((i, s0, s1) => {
      kit.building(lay, s0, s1, side, 11, 9.2, 'arches', 0xffffff, 'brick');
      lay.box(2.6, 4.2, 0.9, s0 + 0.5, side * (FRONT - 1.6), KERB + 2.1, 0xa8968c);
    });
    lay.box(3.4, 0.9, L, L / 2, side * (FRONT - 1.5), KERB + 4.65, 0xb3a197);
    lay.box(0.5, 0.9, L, L / 2, side * (FRONT - 3.2), KERB + 5.4, 0x9a8a82);
    for (let s = 4; s < L; s += 8) { lay.glowBox(0.2, 0.06, 2.4, s, side * (FRONT - 1.6), KERB + 4.16, WARM); lay.light(s, side * (FRONT - 1.6), KERB + 4.0, 2.6, WARM_HALO); }
  } else if (what === 'river' || what === 'parapet') {
    river(kit, lay, side, what === 'parapet', variant);
  } else if (what === 'sohoshops') {
    const cells = ['shop0', 'shop1', 'shop2', 'shop3', 'shop4', 'shop5', 'mural'];
    const start = rng.int(0, 6);
    four((i, s0, s1) => {
      kit.building(lay, s0, s1, side, 9, 9.2, cells[(start + i * 3) % 7], 0xffffff, 'brick');
      if (rng.chance(0.6)) storeys(lay, lay.atlasGeo, s0 + 0.1, s1 - 0.1, side, FRONT + 0.05, 8.8, 9.2, rng.int(1, 2), 6.2, rng.chance(0.5) ? 'terrace0' : 'terrace1');
      // a blade sign out over the pavement, and a line of neon above the shop
      const col = NEON[(start + i) % NEON.length], col2 = NEON[(start + i + 3) % NEON.length];
      const sx = s0 + 2.5 + rng.next() * 5;
      lay.box(0.16, 2.9, 1.0, sx, side * (FRONT - 0.62), 6.4, 0x12081a, Math.PI / 2);
      lay.glowBox(0.2, 2.6, 0.12, sx, side * (FRONT - 0.2), 6.4, col, Math.PI / 2); lay.glowBox(0.2, 2.6, 0.12, sx, side * (FRONT - 1.06), 6.4, col, Math.PI / 2);
      for (let k = 0; k < 4; k++) lay.glowBox(0.2, 0.34, 0.5, sx, side * (FRONT - 0.63), 5.45 + k * 0.63, col2, Math.PI / 2);
      lay.light(sx, side * (FRONT - 0.63), 6.4, 5.5, col);
      lay.glowBox(0.08, 0.1, 8.6, s0 + 5, side * (FRONT - 0.06), 4.02, col2);
    });
  } else if (what === 'theatre') {
    // theatres: a canopy over the pavement edged with bulbs, and ropes to keep the queue in line
    three((i, s0, s1) => {
      kit.building(lay, s0, s1, side, 10, 9.6, 'arches', 0xffffff, 'brick');
      const mid = (s0 + s1) / 2, len = s1 - s0 - 1.6;
      lay.box(2.7, 0.55, len, mid, side * (FRONT - 1.35), 3.9, i % 2 ? 0x5a1626 : 0x1f2f5c);
      for (let s = mid - len / 2 + 0.2; s < mid + len / 2; s += 0.55) { lay.glowBox(0.1, 0.1, 0.1, s, side * (FRONT - 2.72), 3.72, WARM); lay.glowBox(0.1, 0.1, 0.1, s, side * (FRONT - 2.72), 4.1, WARM); }
      lay.glowBox(0.06, 0.34, len - 1, mid, side * (FRONT - 2.74), 3.9, NEON[(i + variant) % NEON.length]);
      lay.light(mid, side * (FRONT - 2.2), 3.6, 9, WARM_HALO);
      for (let s = mid - 3; s <= mid + 3; s += 2) {
        lay.cyl(0.035, 0.05, 0.95, s, side * (FRONT - 2.6), KERB + 0.47, 0xe8b93a, 6); lay.ball(0.07, s, side * (FRONT - 2.6), KERB + 0.98, 0xe8b93a, 1, 0, 0);
        if (s < mid + 3) lay.color.tube(lay.P(s, side * (FRONT - 2.6), KERB + 0.9), lay.P(s + 2, side * (FRONT - 2.6), KERB + 0.9), 0.03, 0xb3261e, 4);
      }
    });
  }
}

/** The river side of a South Bank street: a quay with railings, the water, and the far bank. `bridge` = the parapet of the bridge itself, with water close below. */
function river(kit: StreetKit, lay: Layout, side: number, bridge: boolean, variant: number): void {
  const rng = lay.rng, quay = bridge ? 0 : 4.6, edge = FRONT + quay, wy = -1.3, far = bridge ? 260 : 150;
  const y = (p: Vec3, v: number): Vec3 => [p[0], v, p[2]];
  for (let s = 0; s < L; s += 8) {
    const A = lay.P(s, side * FRONT, 0), B = lay.P(s + 8, side * FRONT, 0), E0 = lay.P(s, side * edge, 0), E1 = lay.P(s + 8, side * edge, 0), W0 = lay.P(s, side * far, 0), W1 = lay.P(s + 8, side * far, 0);
    if (quay) lay.color.quad(y(A, KERB), y(B, KERB), y(E1, KERB), y(E0, KERB), 0x8d8590, undefined, 0x9a929c);            // the quay
    lay.color.quad(y(E0, wy), y(E1, wy), y(E1, KERB), y(E0, KERB), bridge ? 0x24487a : 0x4a4250, undefined, bridge ? 0x3f6fb5 : 0x6a6070);   // its wall
    lay.water.quad(y(E0, wy), y(E1, wy), y(W1, wy), y(W0, wy), 0xffffff);
  }
  // the far bank: a low line of buildings with their lights on
  for (let s = -10; s < L + 10; s += 14) {
    const h = 7 + rng.next() * (rng.chance(0.25) ? 26 : 9), w = 10 + rng.next() * 4;
    lay.box(18, h, w, s + rng.next() * 3, side * (far + 9), wy + h / 2, rng.pick([0x5a4470, 0x4a3a66, 0x6b4a72]));
    for (let k = 0; k < 6; k++) lay.glowBox(0.3, 0.5, 0.6, s + rng.range(-w / 2 + 1, w / 2 - 1), side * (far - 0.2), wy + 1.5 + rng.next() * (h - 3), 0xffc878);
  }
  // railings (a painted iron parapet on the bridge)
  const rx = side * (edge - 0.25), rail = bridge ? 0x2f6fb5 : 0x17181c, cap = bridge ? 0xf4f1ea : 0xe8b93a;
  for (let s = 1; s < L; s += 2) { lay.cyl(0.05, 0.06, 1.15, s, rx, KERB + 0.57, rail, 6); lay.ball(0.075, s, rx, KERB + 1.2, cap, 1, 0, 0); }
  for (const yy of [KERB + 1.02, KERB + 0.55, KERB + 0.16]) for (let s = 0; s < L; s += 8) lay.color.tube(lay.P(s, rx, yy), lay.P(s + 8, rx, yy), bridge ? 0.045 : 0.03, yy > 1 ? cap : rail, 5);
  if (bridge) {
    for (let s = 6.7; s < L; s += 13.3) litLamp(kit, lay, s, side * (FRONT - 0.9), side, 4);
    return;
  }
  // lamps along the quay with a string of bulbs from one to the next
  const lamps = [5, 18.3, 31.7];
  for (const s of lamps) litLamp(kit, lay, s, side * (edge - 0.8), side);
  for (let i = 0; i < 3; i++) string(lay, lamps[i], side * (edge - 0.8), i < 2 ? lamps[i + 1] : L + 5, side * (edge - 0.8), KERB + 5.2, 9, 0.7, 0.11, [WARM, 0xff9d5c, 0xffd23a]);
  // two stalls on the quay, trees and benches looking out over the water
  const stalls: [number, string, number][] = variant ? [[9, 'terrace1', 3.8], [27, 'terrace0', 4.3]] : [[7, 'terrace0', 4.3], [26, 'terrace1', 3.8]];
  for (const [s, cell, w] of stalls) kit.building(lay, s, s + w, side, 3.1, 5.6, cell, 0xffffff, 'brick');
  for (const s of [3, 16, 22, 36]) if (rng.chance(0.8)) kit.tree(lay, s + rng.range(-1, 1), side * (FRONT + 1.6), KERB, rng.range(0.85, 1.1));
  for (const s of [14, 34]) kit.bench(lay, s, side * (edge - 1.5), -side);
}

function furniture(kit: StreetKit, lay: Layout, theme: ThemeId, variant: number, district: DistrictId): void {
  const rng = lay.rng, kerbX = HALF + 0.75;
  const lit = district !== 'city';
  // lamp posts, alternating sides (the river and the bridge have their own)
  for (let i = 0; i < 2; i++) {
    const s = 6 + i * 20, side = (i + variant) % 2 ? 1 : -1;
    if (theme === 'crossing' || (theme === 'riverside' && side === (variant ? 1 : -1))) continue;
    if (lit) litLamp(kit, lay, s, side * kerbX, side); else kit.lamp(lay, s, side * kerbX, side, false);
  }
  if (theme === 'crossing') return;
  // the pavement the furniture may stand on (not the quay side of a riverside street, which is dressed already)
  const sides = theme === 'riverside' ? [variant ? -1 : 1] : [-1, 1];
  if (district === 'city') {
    // steel bollards, a few young trees in the pavement, docks of hire bikes
    for (const side of sides) for (let s = 20; s < 34; s += 2.8) if ((side > 0) === (variant === 1)) kit.bollard(lay, s, side * (HALF + 0.4));
    for (const s of [13, 33]) for (const side of sides) if (rng.chance(0.55)) kit.tree(lay, s + rng.range(-1, 1), side * (kerbX + 0.25), KERB, rng.range(0.8, 0.95));
  } else if (district === 'southbank') {
    for (const s of [12, 32]) for (const side of sides) if (rng.chance(0.75)) kit.tree(lay, s + rng.range(-1.5, 1.5), side * (kerbX + 0.25), KERB, rng.range(0.9, 1.15));
  } else if (theme === 'chinatown') {
    // red bollards with gold tops
    for (const side of [-1, 1]) for (let s = 3; s < L; s += 5) { lay.cyl(0.09, 0.12, 0.85, s, side * (HALF + 0.4), KERB + 0.42, 0xc8202a, 8); lay.ball(0.11, s, side * (HALF + 0.4), KERB + 0.92, 0xe8b93a, 0.9, 0, 0); }
  }
  const pick = district === 'city' ? ['bench', 'bin', 'bikes', 'pillar', 'planter', 'bikes'] : district === 'southbank' ? ['bench', 'bin', 'bench', 'planter', 'bikes'] : ['bin', 'phone', 'bikes', 'bin', 'pillar'];
  for (const s of [3, 17, 31]) {
    const side = rng.pick(sides);
    if (rng.chance(0.25)) continue;
    const what = rng.pick(pick), x = side * (FRONT - 1.1);
    if (what === 'phone') kit.phoneBox(lay, s, x);
    else if (what === 'bench') { kit.bench(lay, s, x, side); kit.bin(lay, s + 2.2, x); }
    else if (what === 'bin') kit.bin(lay, s, side * (kerbX + 0.2));
    else if (what === 'pillar') kit.pillarBox(lay, s, side * (kerbX + 0.3));
    else if (what === 'planter') kit.planter(lay, s, side * (FRONT - 0.5));
    else kit.parkedBikes(lay, s, x, side);
  }
}

/** Build one street segment of a district after Camden. */
export function dressDistrict(kit: StreetKit, lay: Layout, theme: ThemeId, variant: number): void {
  const sides: Partial<Record<ThemeId, [Side, Side, DistrictId]>> = {
    towers: ['tower', 'tower', 'city'], lanes: ['cityshops', 'cityshops', 'city'], exchange: ['exchange', 'cityshops', 'city'],
    riverside: ['river', 'sbshops', 'southbank'], undercroft: ['undercroft', 'sbshops', 'southbank'], wharf: ['wharf', 'wharf', 'southbank'], crossing: ['parapet', 'parapet', 'southbank'],
    neon: ['sohoshops', 'sohoshops', 'soho'], theatre: ['theatre', 'sohoshops', 'soho'], chinatown: ['sohoshops', 'sohoshops', 'soho'],
  };
  let [left, right, district] = sides[theme]!;
  if (variant === 1 && left !== right) [left, right] = [right, left];
  dressSide(kit, lay, -1, left, variant);
  dressSide(kit, lay, 1, right, variant);
  furniture(kit, lay, theme, variant, district);
  if (theme === 'towers' && variant === 0) {
    // a tower crane over the street, its jib high above the road
    const x = -(FRONT + 15), s = 22;
    for (let yy = 0; yy < 46; yy += 4) { lay.box(1.5, 0.16, 1.5, s, x, yy + 0.1, 0xd0262c); for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) lay.box(0.16, 4, 0.16, s + dz, x + dx, yy + 2, 0xd0262c); }
    lay.box(46, 0.5, 0.9, s, x + 15, 46.4, 0xd0262c, 0); lay.box(1.8, 2.2, 1.8, s, x, 46.4, 0xf2f2ee); lay.box(6, 1.6, 1.6, s, x - 9, 46.2, 0x4a4d55);
    lay.color.tube(lay.P(s, x + 24, 46.2), lay.P(s, x + 24, 31), 0.04, 0x17181c, 4);
    lay.box(2.6, 0.5, 2.6, s, x + 24, 30.6, 0x8a6a3a); lay.box(2.2, 1.2, 2.2, s, x + 24, 31.4, 0xb9a57a);
  }
  if (theme === 'lanes') {
    // bunting of the City's own colours across a narrow lane
    for (const s of [10, 30]) string(lay, s, -(FRONT - 0.2), s, FRONT - 0.2, 8.6, 11, 0.9, 0.16, [0xd0262c, 0xf4f1ea, 0xd0262c, 0xf4f1ea]);
  }
  if (theme === 'wharf') for (const s of [10, 30]) string(lay, s, -(FRONT - 0.2), s, FRONT - 0.2, 8.4, 13, 1.1, 0.12, [WARM, 0xff9d5c, 0xffd23a], 0);
  if (theme === 'chinatown') for (const s of [5, 15, 25, 35]) string(lay, s, -(FRONT - 0.3), s, FRONT - 0.3, 8.2, 7, 1.0, 0.3, [0xff3a1e, 0xff5a24], 1.7);
  if (theme === 'neon') for (const s of [12, 32]) string(lay, s, -(FRONT - 0.2), s, FRONT - 0.2, 8.6, 15, 0.9, 0.1, NEON, 0);
}

// ------------------------------------------------------------------ the tunnel

/** One of the three segments of the tunnel between two districts. The first and the last have its mouth. */
export function buildTunnel(lay: Layout, index: number): void {
  // Inside, nothing is lit by the sun or the sky: the walls are their own colour under the lamps, whatever the
  // weather at either end (so they go in the builder for things that shine by themselves).
  const g = lay.glow, W = TUNNEL.half, H = TUNNEL.height;
  for (const side of [-1, 1]) {
    const x = side * W;
    const wall = (y0: number, y1: number, c0: number, c1: number) => {
      const a: Vec3 = [x, y0, 0], b: Vec3 = [x, y0, -L], cc: Vec3 = [x, y1, -L], d: Vec3 = [x, y1, 0];
      if (side < 0) g.quad(a, b, cc, d, c0, undefined, c1); else g.quad(b, a, d, cc, c0, undefined, c1);
    };
    wall(KERB, 1.7, 0x5d5a52, 0x8f8a7e);          // cream tiles to shoulder height, brighter towards the lamps
    wall(1.7, 1.86, 0x245a96, 0x245a96);          // a blue line
    wall(1.86, H, 0x3c3e46, 0x55524c);
    // lamps along the top of each wall
    for (let s = 4; s < L; s += 8) {
      lay.glowBox(0.16, 0.12, 5.2, s, side * (W - 0.22), H - 0.32, 0xfff1cc);
      lay.light(s, side * (W - 0.3), H - 0.4, 3.0, 0xffcf8a);
    }
  }
  g.quad([-W, H, 0], [W, H, 0], [W, H, -L], [-W, H, -L], 0x15161a);
  for (let s = 0; s < L; s += 8) lay.glowBox(W * 2, 0.34, 0.5, s, 0, H - 0.17, 0x26282e);
  if (index === 1) return;
  // the mouth: a great wall across the street with the bore through it
  const s = index === 0 ? 0 : L, out = index === 0 ? -1 : 1, P = TUNNEL.portal, far = 75, z = -s;
  // (it is built of the district's own wall, a tile at a time: whatever is in the atlas's brick cell)
  const brick = lay.atlas.rect('brick'), TW = 7.5, TH = 4.5;
  const wallQ = (x0: number, x1: number, y0: number, y1: number) => {
    for (let x = x0; x < x1 - 0.01; x += TW) for (let y = y0; y < y1 - 0.01; y += TH) {
      const xe = Math.min(x1, x + TW), ye = Math.min(y1, y + TH);
      const r: UvRect = [brick[0], brick[1], brick[0] + (brick[2] - brick[0]) * ((xe - x) / TW), brick[1] + (brick[3] - brick[1]) * ((ye - y) / TH)];
      const shade = y > 8 ? 0xd8d8d8 : 0xffffff;
      if (out < 0) lay.atlasGeo.quad([xe, y, z], [x, y, z], [x, ye, z], [xe, ye, z], shade, r);
      else lay.atlasGeo.quad([x, y, z], [xe, y, z], [xe, ye, z], [x, ye, z], shade, r);
    }
  };
  wallQ(-far, -W, 0, P); wallQ(W, far, 0, P); wallQ(-W, W, H, P);
  for (const side of [-1, 1]) lay.box(0.7, H + 0.7, 0.6, s + out * 0.15, side * (W + 0.35), (H + 0.7) / 2, 0xd9cfb9);
  lay.box(W * 2 + 1.4, 0.7, 0.6, s + out * 0.15, 0, H + 0.35, 0xd9cfb9);
  lay.box(far * 2, 0.7, 1.2, s, 0, P, 0xb9ad98);
  for (let yy = 8; yy < P; yy += 4.5) lay.box(far * 2, 0.22, 0.2, s + out * 0.05, 0, yy, 0x4a3f38);
  // warning chevrons either side of the mouth, and two lamps over it
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) lay.box(0.5, 0.28, 0.1, s + out * 0.5, side * (W + 0.35), 0.5 + k * 0.56, k % 2 ? 0x17181c : 0xf2c12e);
  for (const side of [-1, 1]) { lay.glowBall(0.22, s + out * 0.6, side * (W - 1.2), H + 0.9, WARM); lay.light(s + out * 0.65, side * (W - 1.2), H + 0.9, 3.6, WARM_HALO); }
}

// ------------------------------------------------------------------ landmarks

const some = (b: GeoBuilder) => (b.vertexCount ? b.build() : undefined);
/** A layout for building a landmark: straight, with `s` measured from the landmark's middle. */
const landmark = (atlas: FacadeAtlas) => new Layout(0, new GeoBuilder(), new GeoBuilder(), atlas, new Rng(4242));
const finish = (lay: Layout, shadow?: number): Parts => ({ atlas: some(lay.atlasGeo), color: some(lay.color), glow: some(lay.glow), halo: some(lay.halo), water: some(lay.water), shadow });

/** The lettering across the road on both faces of a span, with plain ends. `half` is half the length of the lettered part. */
function lettering(lay: Layout, span: number, y0: number, y1: number, hz: number, half: number): void {
  const a = lay.atlasGeo, girder = lay.atlas.rect('girder');
  const plain: UvRect = [girder[0], girder[1], girder[0] + (girder[2] - girder[0]) * 0.06, girder[3]];
  for (const z of [hz, -hz]) {
    const flip = z > 0 ? 1 : -1;
    const q = (x0: number, x1: number, rect: UvRect) => a.quad([x0 * flip, y0, z], [x1 * flip, y0, z], [x1 * flip, y1, z], [x0 * flip, y1, z], 0xffffff, rect);
    q(-span, -half, plain); q(-half, half, girder); q(half, span, plain);
  }
}

/** What spans the road in a district after Camden: a glass walkway (the City), a rail bridge (South Bank), the gate of Chinatown (Soho). */
export function buildSpan(district: DistrictId, atlas: FacadeAtlas): Parts {
  const lay = landmark(atlas), c = lay.color, a = lay.atlasGeo, span = FRONT + 0.6;
  // how long the lettering is for its height: the painted panels are longer than the code-drawn ones
  const half = (h: number) => (h * atlas.banner) / 2;
  if (district === 'city') {
    // a glass walkway between two office blocks, the name of the place on its steel flank
    const y0 = 5.7, y1 = 7.3, top = 9.0, hz = 2.0;
    lettering(lay, span, y0, y1, hz, Math.min(span - 1, half(y1 - y0)));
    c.box(span * 2, 0.3, hz * 2, 0, y0 - 0.05, 0, 0x59616d); c.box(span * 2, 0.3, hz * 2 + 0.4, 0, top, 0, 0x59616d);
    const glass = atlas.rect('brickYellow');
    for (const z of [hz, -hz]) for (let x = -span; x < span - 0.1; x += (span * 2) / 6) a.quad([x, y1, z], [x + (span * 2) / 6, y1, z], [x + (span * 2) / 6, top, z], [x, top, z], 0xffffff, glass);
    for (let x = -span; x <= span + 0.01; x += (span * 2) / 12) for (const z of [hz, -hz]) c.box(0.12, top - y1, 0.12, x, (y1 + top) / 2, z, 0x3a3f4b);
    lay.glowBox(0.1, 0.06, span * 2 - 2, 0, 0, y0 - 0.22, 0xfff6e0, Math.PI / 2);
    return finish(lay, 5);
  }
  if (district === 'southbank') {
    // an iron rail bridge on brick piers, a train crossing
    const y0 = 5.3, y1 = 7.1, hz = 4.5;
    lettering(lay, span, y0, y1, hz, Math.min(span - 1, half(y1 - y0)));
    c.box(span * 2, 0.5, hz * 2, 0, y0 + 0.1, 0, 0x2a1a22);
    for (let x = -span + 1; x < span; x += 2.2) c.box(0.25, 0.3, hz * 2, x, y0 - 0.1, 0, 0x4f1826);
    const brick = atlas.rect('brickYellow');
    for (const sx of [-1, 1]) {
      const x0 = sx * (HALF + 1.5), x1 = sx * (FRONT + 0.6);
      for (const z of [hz, -hz]) a.quad([x0, 0, z], [x1, 0, z], [x1, y0, z], [x0, y0, z], 0xffffff, brick);
      a.quad([x0, 0, hz], [x0, 0, -hz], [x0, y0, -hz], [x0, y0, hz], 0xd9d2c8, brick);
    }
    c.box(span * 2, 2.5, 2.7, 0, y1 + 1.45, 0, 0xf1e7c8);
    c.box(span * 2 + 0.02, 0.8, 2.74, 0, y1 + 0.6, 0, 0x20452c);
    for (const x of [-6.2, -2.1, 2.1, 6.2]) lay.glowBox(0.9, 2.8, 2.6, 0, x, y1 + 1.85, 0xffd98a, Math.PI / 2);
    c.box(span * 2, 0.12, 0.12, 0, y1 + 0.1, hz - 0.1, 0x3a3e46); c.box(span * 2, 0.12, 0.12, 0, y1 + 0.1, -hz + 0.1, 0x3a3e46);
    return finish(lay, 12);
  }
  // Chinatown's gate: red columns on the pavements, the name on the beam, a green tiled roof with turned-up eaves
  const y0 = 6.0, y1 = 7.5, hz = 0.32, cx = HALF + 0.95, RED = 0xc8202a, GOLD = 0xe8b93a, GREEN = 0x1f7a52;
  lettering(lay, cx + 0.9, y0, y1, hz, Math.min(cx - 0.4, half(y1 - y0)));
  c.box((cx + 0.9) * 2, 0.22, hz * 2 + 0.3, 0, y0 - 0.1, 0, GOLD); c.box((cx + 0.9) * 2, 0.22, hz * 2 + 0.3, 0, y1 + 0.1, 0, GOLD);
  for (const sx of [-1, 1]) {
    c.cyl(0.42, 0.46, y0, sx * cx, y0 / 2, 0, RED, 12);
    c.cyl(0.6, 0.66, 0.7, sx * cx, 0.35, 0, 0xb9b3a6, 12);
    c.cyl(0.5, 0.44, 0.3, sx * cx, y0 - 0.5, 0, GOLD, 12);
    // an outer, lower column and beam each side, over the pavement
    c.cyl(0.3, 0.33, 4.8, sx * (FRONT - 0.5), 2.4, 0, RED, 10);
    c.box(FRONT - 0.5 - cx, 0.9, 0.5, sx * (cx + FRONT - 0.5) / 2, 4.9, 0, 0x1f5f9a);
    c.box(FRONT - cx + 0.6, 0.24, 1.6, sx * (cx + FRONT - 0.3) / 2, 5.55, 0, GREEN);
    c.box(1.2, 0.2, 1.5, sx * (FRONT + 0.3), 5.75, 0, GREEN, 0, 0, sx * -0.45);
  }
  c.box((cx + 0.9) * 2, 0.9, 0.5, 0, y1 + 0.65, 0, 0x1f5f9a);
  c.box((cx + 1.8) * 2, 0.3, 2.2, 0, y1 + 1.25, 0, GREEN);
  c.box((cx + 1.2) * 2, 0.5, 1.2, 0, y1 + 1.6, 0, GREEN);
  c.box((cx + 0.6) * 2, 0.22, 0.4, 0, y1 + 1.95, 0, GOLD);
  for (const sx of [-1, 1]) c.box(1.6, 0.26, 2.1, sx * (cx + 2.3), y1 + 1.5, 0, GREEN, 0, 0, sx * -0.5);
  for (const x of [-3.3, -1.1, 1.1, 3.3]) { lay.glowBall(0.34, 0.5, x, y0 - 0.7, 0xff3a1e, 0.85); lay.glowBox(0.3, 0.08, 0.3, 0.5, x, y0 - 0.34, 0xffd45a); lay.light(0.5, x, y0 - 0.7, 2.0, 0xff5a24); }
  return finish(lay, 3);
}

/**
 * The lifting bridge on the South Bank. Its two leaves are up: the rider goes up the first, over the gap and
 * comes down beyond the second. Either side of the gap stands a tower, joined to the other by the high walkways,
 * with the chains running down to the ends of the bridge. (The simulation's side: `leaf` ramps, obstacleDefs.ts.)
 */
export function buildBascule(atlas: FacadeAtlas): Parts {
  const lay = landmark(atlas), c = lay.color;
  const mid = L / 2, z0 = mid - BASCULE.start, z1 = z0 - BASCULE.leaf, z2 = z1 - BASCULE.gap, z3 = z2 - BASCULE.leaf, R = BASCULE.rise;
  const ROAD = 0x3b3e46, BLUE = 0x2f6fb5, PALE = 0x9fc0e6, STONE = 0xcdb896, STONE_D = 0xa8926e, ROOF = 0x4a5568;
  // the two leaves, their sides and their lips
  for (const [za, zb, ya, yb] of [[z0, z1, 0.02, R], [z2, z3, R, 0.02]] as [number, number, number, number][]) {
    c.quad([-FRONT, ya, za], [FRONT, ya, za], [FRONT, yb, zb], [-FRONT, yb, zb], ROAD, undefined, ROAD);
    for (const lx of [-CFG.road.laneWidth / 2, CFG.road.laneWidth / 2]) for (let t = 0.1; t < 0.9; t += 0.45) {
      const y = (u: number) => ya + (yb - ya) * u + 0.02, z = (u: number) => za + (zb - za) * u;
      c.quad([lx - 0.08, y(t), z(t)], [lx + 0.08, y(t), z(t)], [lx + 0.08, y(t + 0.25), z(t + 0.25)], [lx - 0.08, y(t + 0.25), z(t + 0.25)], 0xe8e6df);
    }
    for (const sx of [-1, 1]) {
      // the pavement edge of the leaf, and a rail up its side
      c.quad([sx * HALF, ya + 0.14, za], [sx * FRONT, ya + 0.14, za], [sx * FRONT, yb + 0.14, zb], [sx * HALF, yb + 0.14, zb], 0x8d8590);
      c.tube([sx * (FRONT - 0.25), ya + 1.2, za], [sx * (FRONT - 0.25), yb + 1.2, zb], 0.05, 0xf4f1ea, 5);
      c.tube([sx * (FRONT - 0.25), ya + 0.6, za], [sx * (FRONT - 0.25), yb + 0.6, zb], 0.04, BLUE, 5);
      const hi = ya > yb ? za : zb;
      c.quad([sx * FRONT, 0, za], [sx * FRONT, 0, zb], [sx * FRONT, Math.max(ya, yb), hi], [sx * FRONT, 0, hi], BLUE);
    }
  }
  for (const z of [z1, z2]) {
    c.quad([-FRONT, 0, z], [FRONT, 0, z], [FRONT, R, z], [-FRONT, R, z], 0x1c2430);
    c.box(FRONT * 2, 0.14, 0.3, 0, R + 0.03, z, 0xf2c12e);
  }
  // the river in the gap
  lay.water.quad([-FRONT - 1, 0.05, z1], [FRONT + 1, 0.05, z1], [FRONT + 1, 0.05, z2], [-FRONT - 1, 0.05, z2], 0xffffff);
  // the towers: two stone piers each, an arch across the road, turrets and a roof
  const TH = 27;
  for (const zt of [z0 + 5.5, z3 - 5.5]) {
    for (const sx of [-1, 1]) {
      const x = sx * (HALF + 2.3);
      c.box(3.6, TH, 5, x, TH / 2, zt, STONE); c.box(4.0, 2.2, 5.4, x, 1.1, zt, STONE_D); c.box(3.9, 0.5, 5.3, x, TH * 0.55, zt, STONE_D);
      for (const [dx, dz] of [[-1.8, -2.5], [1.8, -2.5], [-1.8, 2.5], [1.8, 2.5]]) { c.cyl(0.42, 0.46, TH + 2.5, x + dx, (TH + 2.5) / 2, zt + dz, STONE_D, 8); c.cyl(0.02, 0.5, 2.2, x + dx, TH + 3.6, zt + dz, ROOF, 8); }
      c.cyl(0.05, 2.9, 5.5, x, TH + 2.7, zt, ROOF, 4, 0, 0, Math.PI / 4);
      for (let yy = 5; yy < TH - 2; yy += 4.4) for (const dz of [-2.52, 2.52]) lay.glow.box(0.9, 1.7, 0.06, x, yy, zt + dz, 0xffd98a);
    }
    c.box((HALF + 0.5) * 2, 3.2, 5, 0, 9.0, zt, STONE); c.box((HALF + 0.5) * 2, 0.5, 5.3, 0, 7.3, zt, STONE_D);
    c.box((HALF + 0.5) * 2, 4, 4.6, 0, TH - 4, zt, STONE);
    lay.glow.box(1.1, 0.5, 0.2, -2.6, 7.0, zt + 2.6, WARM); lay.glow.box(1.1, 0.5, 0.2, 2.6, 7.0, zt + 2.6, WARM);
    lay.halo.quad([-4.4, 5.2, zt + 2.7], [-0.8, 5.2, zt + 2.7], [-0.8, 8.8, zt + 2.7], [-4.4, 8.8, zt + 2.7], WARM_HALO, [0, 0, 1, 1]);
    lay.halo.quad([0.8, 5.2, zt + 2.7], [4.4, 5.2, zt + 2.7], [4.4, 8.8, zt + 2.7], [0.8, 8.8, zt + 2.7], WARM_HALO, [0, 0, 1, 1]);
  }
  // the high walkways from tower to tower
  const zn = z0 + 5.5, zf = z3 - 5.5;
  for (const sx of [-1, 1]) {
    c.box(1.3, 2.4, zn - zf, sx * 3.4, TH - 6.5, (zn + zf) / 2, PALE); c.box(1.5, 0.3, zn - zf, sx * 3.4, TH - 5.2, (zn + zf) / 2, BLUE);
    for (let z = zf + 3; z < zn - 2; z += 3) lay.glow.box(0.06, 0.8, 1.2, sx * 3.4 - sx * 0.68, TH - 6.5, z, 0xffd98a);
  }
  // the chains: from each tower down to the far end of the bridge, with rods down to the parapet
  for (const sx of [-1, 1]) for (const [zt, dir] of [[zn + 2.5, 1], [zf - 2.5, -1]] as [number, number][]) {
    const x = sx * (FRONT - 0.25), len = 42, top = TH * 0.72;
    let prev: Vec3 = [x, top, zt];
    for (let i = 1; i <= 9; i++) {
      const t = i / 9, y = 1.4 + (top - 1.4) * (1 - t) * (1 - t);
      const p: Vec3 = [x, y, zt + dir * len * t];
      c.tube(prev, p, 0.16, PALE, 5); c.tube([prev[0], prev[1] - 0.5, prev[2]], [p[0], p[1] - 0.5, p[2]], 0.1, BLUE, 4);
      if (i < 9) c.tube(p, [x, 1.3, p[2]], 0.035, PALE, 4);
      prev = p;
    }
  }
  return finish(lay);
}

/** The street the lion dance crosses: lanterns thick overhead, drums on the pavements, red paper underfoot. */
export function buildLion(atlas: FacadeAtlas): Parts {
  const lay = landmark(atlas), rng = lay.rng;
  for (const s of [-10, -5, 0, 5, 10]) string(lay, s, -(FRONT - 0.3), s, FRONT - 0.3, 7.6, 9, 1.2, 0.36, [0xff3a1e, 0xffc23a, 0xff5a24], 1.9);
  for (let i = 0; i < 90; i++) {
    const x = rng.range(-HALF + 0.2, HALF - 0.2), z = rng.range(-9, 9), r = 0.07 + rng.next() * 0.08, a = rng.next() * 6.3;
    const pt = (ang: number): Vec3 => [x + Math.cos(a + ang) * r, 0.016, z + Math.sin(a + ang) * r];
    lay.color.quad(pt(0), pt(1.57), pt(3.14), pt(4.71), rng.pick([0xd0262c, 0xe8b93a, 0xc8202a, 0xf4f1ea]));
  }
  for (const sx of [-1, 1]) for (const dz of [-3.5, 3.5]) {
    lay.color.cyl(0.5, 0.44, 0.75, sx * (HALF + 1.7), KERB + 0.85, dz, 0xc8202a, 12);
    lay.color.cyl(0.52, 0.52, 0.06, sx * (HALF + 1.7), KERB + 1.24, dz, 0xf1e7c8, 12);
    for (const [ax, az] of [[-0.3, -0.3], [0.3, -0.3], [0, 0.4]]) lay.color.cyl(0.03, 0.03, 0.5, sx * (HALF + 1.7) + ax, KERB + 0.25, dz + az, 0x3a2a1c, 5);
  }
  return finish(lay);
}
