// Draws the street: road surface, pavements, buildings and street furniture
// for each road segment, plus landmark features (railway bridge, zebra crossing).
//
// Each (segment kind, theme, variant) is built once into a "template" of three
// merged geometries (road, textured façades, vertex-coloured props) and then
// reused for every segment of that type, with pooled meshes. Since 0.14.0 the
// façades, the road, the bridge lettering, the sky and the skyline carry the painted
// art sheets (src/render/sheetArt.ts); the shapes they sit on are built here in code.

import * as THREE from 'three';
import { CFG } from '../core/config';
import { Rng } from '../core/rng';
import type { Pose } from '../core/types';
import { localPoint, type Chunk, type ChunkKind, type ThemeId, curvatureOf } from '../world/RoadPath';
import { DISTRICTS, type DistrictId } from '../world/districts';
import type { World } from '../world/World';
import { GeoBuilder, type UvRect, type Vec3 } from './geo';
import type { FacadeAtlas } from './textures';
import { TUNNEL, buildBascule, buildLion, buildSpan, buildTunnel, dressDistrict, type Parts } from './districtStreets';
import { Layout, type KitLookup } from './streetLayout';

export { Layout, type KitLookup };
const kitMatrix = new THREE.Matrix4();

const L = CFG.road.chunkLength;
const HALF = CFG.road.halfWidth;
const FRONT = CFG.road.halfWidth + CFG.road.pavement;   // building line
const KERB = CFG.road.kerbHeight;

const AUTUMN = [0xf2c12e, 0xe8a020, 0xd9701e, 0xb8c43a, 0xe2552a, 0xf0d34a];
const LEAF = [0xf2a51e, 0xe8862a, 0xd9541e, 0xf2c12e];
const BLACK = 0x17181c, GOLD = 0xe8b93a, RED = 0xd0262c, WHITE = 0xf4f1ea;

export interface StreetMaterials {
  road: THREE.Material;
  atlas: THREE.Material;
  color: THREE.Material;
  shadow: THREE.Material;
  beacon: THREE.MeshBasicMaterial;
  /** Things that shine by themselves, drawn in their own colours: tunnel lamps, neon, lanterns (0.15.0). */
  glow: THREE.Material;
  /** Soft discs of light round them. */
  halo: THREE.Material;
  /** The road inside a tunnel. */
  tunnelRoad: THREE.Material;
  /** The light at the end of a tunnel. */
  veil: THREE.MeshBasicMaterial;
  /** The river. */
  water: THREE.Material;
}

/** The merged geometries of one kind of road segment. The last four are only there when the segment has any (0.15.0). */
interface Template { atlas: THREE.BufferGeometry; color: THREE.BufferGeometry; tall?: THREE.BufferGeometry; glow?: THREE.BufferGeometry; halo?: THREE.BufferGeometry; water?: THREE.BufferGeometry; tunnel?: boolean; }
interface ChunkView { key: string; group: THREE.Group; feature: THREE.Object3D | null; featureKind: string; }

const CAMDEN_THEMES = new Set<ThemeId>(DISTRICTS.camden.themes);

const lp = { x: 0, z: 0, heading: 0 };
const pose: Pose = { x: 0, y: 0, z: 0, heading: 0 };

export class RoadView {
  readonly group = new THREE.Group();
  private templates = new Map<string, Template>();
  private roadGeo = new Map<ChunkKind, THREE.BufferGeometry>();
  private pool = new Map<string, THREE.Group[]>();
  private views = new Map<number, ChunkView>();
  /** Spare landmark features (bridges, crossings, set pieces), by kind. */
  private featurePool = new Map<string, THREE.Object3D[]>();
  private bridgeGeo: Template | null = null;
  private zebraGeo: THREE.BufferGeometry | null = null;
  private spans = new Map<string, Parts>();
  private generation = -1;
  /**
   * How many districts into the ride the street is drawn for (0.15.0). Segments of a later district are not shown
   * until the pictures have been repainted for it, in the tunnel: the game sets this then.
   */
  showLap = 0;
  /** Templates waiting to be built a few at a time, so that arriving in a district does not hitch. */
  private queue: [ChunkKind, ThemeId, number][] = [];
  /** The light at each end of a tunnel: the way in (seen looking back) and the way out. */
  readonly veilIn: THREE.Mesh;
  readonly veilOut: THREE.Mesh;
  shadows = false;
  /** Set by the game once the Blender street kit has loaded. */
  kit: KitLookup | null = null;

  constructor(private mats: StreetMaterials, private atlas: FacadeAtlas) {
    const plane = new THREE.PlaneGeometry(TUNNEL.half * 2, TUNNEL.height);
    plane.translate(0, TUNNEL.height / 2, 0);
    this.veilIn = new THREE.Mesh(plane, mats.veil.clone());
    this.veilOut = new THREE.Mesh(plane, mats.veil.clone());
    for (const v of [this.veilIn, this.veilOut]) { v.matrixAutoUpdate = false; v.renderOrder = 4; v.visible = false; this.group.add(v); }
  }

  /** Match the visible segments to the simulation's road. */
  sync(world: World): void {
    if (world.generation !== this.generation) {
      this.generation = world.generation;
      for (const [index] of this.views) this.release(index);
    }
    const chunks = world.path.chunks;
    const maxIndex = Math.floor((world.player.s + CFG.road.chunksAhead * L) / L);
    const live = new Set<number>();
    for (const ch of chunks) {
      if (ch.index > maxIndex) break;
      if (ch.lap > this.showLap) break;       // the next district: not until its pictures are painted
      live.add(ch.index);
      if (!this.views.has(ch.index)) this.acquire(ch, world);
    }
    for (const [index] of this.views) if (!live.has(index)) this.release(index);
  }

  /** Throw away everything built so far, so the street is made again (the kit arrived, or 3D models were switched on or off). */
  rebuild(): void {
    for (const [index] of this.views) this.release(index);
    this.pool.clear();
    this.templates.clear();
    this.featurePool.clear();
    this.zebraGeo = null;
    this.spans.clear();
    this.queue.length = 0;
    this.generation = -1;
  }

  /** Build every template of a district up front so nothing hitches mid-run. */
  prewarm(district: DistrictId = 'camden'): void {
    const kinds: ChunkKind[] = ['straight', 'left', 'right'];
    for (const k of kinds) { this.road(k); for (const t of this.themesOf(district)) for (let v = 0; v < 2; v++) this.template(k, t, v); }
    if (district === 'camden') this.bridge();
    this.zebra();
    for (let i = 0; i < 3; i++) this.template('straight', 'highstreet', 0, i);
  }

  /** Every street of a district, its set piece's included. */
  private themesOf(district: DistrictId): ThemeId[] {
    return district === 'southbank' ? [...DISTRICTS.southbank.themes, 'crossing'] : district === 'soho' ? [...DISTRICTS.soho.themes, 'chinatown'] : DISTRICTS[district].themes;
  }

  /** Queue a district's templates to be built a few at a time (`idle`), on the way to it. */
  prepare(district: DistrictId): void {
    const kinds: ChunkKind[] = ['straight', 'left', 'right'];
    this.queue.length = 0;
    for (const t of this.themesOf(district)) for (const k of kinds) for (let v = 0; v < 2; v++) {
      if (t === 'crossing' || t === 'chinatown') { if (k !== 'straight') continue; }
      if (!this.templates.has(`${k}|${t}|${v}`)) this.queue.push([k, t, v]);
    }
  }

  /** Build one queued template. Returns how many are still waiting. */
  idle(): number {
    const next = this.queue.shift();
    if (next) this.template(next[0], next[1], next[2]);
    return this.queue.length;
  }

  /** Let go of a district's templates once it is behind the rider (they are made again if the ride comes back round). */
  drop(district: DistrictId): void {
    const themes = new Set<string>(this.themesOf(district));
    for (const [key, t] of this.templates) {
      if (!themes.has(key.split('|')[1])) continue;
      if ([...this.views.values()].some(v => v.key === key)) continue;      // still on screen
      for (const g of [t.atlas, t.color, t.tall, t.glow, t.halo, t.water]) g?.dispose();
      this.templates.delete(key);
      this.pool.delete(key);
    }
  }

  private acquire(ch: Chunk, world: World): void {
    const key = ch.tunnel >= 0 ? `straight|tunnel|${ch.tunnel}` : `${ch.kind}|${ch.theme}|${ch.variant}`;
    let group = this.pool.get(key)?.pop();
    if (!group) {
      const t = this.template(ch.kind, ch.theme, ch.variant, ch.tunnel);
      group = new THREE.Group();
      const road = new THREE.Mesh(this.road(ch.kind), t.tunnel ? this.mats.tunnelRoad : this.mats.road);
      const atlas = new THREE.Mesh(t.atlas, this.mats.atlas);
      const color = new THREE.Mesh(t.color, this.mats.color);
      road.receiveShadow = true; atlas.receiveShadow = true; color.receiveShadow = true;
      atlas.castShadow = true; color.castShadow = !t.tunnel;
      road.userData.tunnel = !!t.tunnel;
      group.add(road, atlas, color);
      if (t.tall) group.add(new THREE.Mesh(t.tall, this.mats.atlas));
      if (t.water) { const w = new THREE.Mesh(t.water, this.mats.water); w.renderOrder = 1; group.add(w); }
      if (t.glow) group.add(new THREE.Mesh(t.glow, this.mats.glow));
      if (t.halo) { const h = new THREE.Mesh(t.halo, this.mats.halo); h.renderOrder = 3; group.add(h); }
      group.matrixAutoUpdate = false;
    }
    group.position.set(ch.x0, 0, ch.z0);
    group.rotation.y = -ch.h0;
    group.updateMatrix();
    this.group.add(group);

    let feature: THREE.Object3D | null = null;
    const featureKind = ch.feature === 'bridge' ? `bridge:${ch.district}` : ch.feature;
    if (ch.feature !== 'none') {
      feature = this.featurePool.get(featureKind)?.pop() ?? this.makeFeature(ch.feature, ch.district);
      world.path.pose(ch.s0 + L / 2, 0, 0, pose);
      feature.position.set(pose.x, 0, pose.z);
      feature.rotation.y = -pose.heading;
      feature.updateMatrix();
      this.group.add(feature);
    }
    // the light at each end of a tunnel stands in its first and last segments
    if (ch.tunnel === 0 || ch.tunnel === 2) {
      const veil = ch.tunnel === 0 ? this.veilIn : this.veilOut;
      world.path.pose(ch.tunnel === 0 ? ch.s0 + 0.6 : ch.s0 + L - 0.6, 0, 0, pose);
      veil.position.set(pose.x, 0, pose.z);
      veil.rotation.y = -pose.heading;
      veil.updateMatrix();
      veil.visible = true;
      veil.userData.chunk = ch.index;
    }
    this.views.set(ch.index, { key, group, feature, featureKind });
  }

  private makeFeature(kind: string, district: DistrictId): THREE.Object3D {
    if (kind === 'zebra') return this.makeZebra();
    if (kind === 'bridge' && district === 'camden') return this.makeBridge();
    const key = kind === 'bridge' ? `bridge:${district}` : kind;
    let parts = this.spans.get(key);
    if (!parts) {
      parts = kind === 'bascule' ? buildBascule(this.atlas) : kind === 'lion' ? buildLion(this.atlas) : buildSpan(district, this.atlas);
      this.spans.set(key, parts);
    }
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry | undefined, mat: THREE.Material, cast: boolean, order = 0) => {
      if (!geo) return;
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast; m.renderOrder = order;
      g.add(m);
    };
    add(parts.atlas, this.mats.atlas, true); add(parts.color, this.mats.color, true);
    add(parts.water, this.mats.water, false, 1); add(parts.glow, this.mats.glow, false); add(parts.halo, this.mats.halo, false, 3);
    if (kind === 'bridge') {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(FRONT * 2, parts.shadow ?? 8), this.mats.shadow);
      sh.rotation.x = -Math.PI / 2; sh.position.y = KERB + 0.02; sh.renderOrder = 2;
      sh.updateMatrix();
      g.add(sh);
    }
    g.matrixAutoUpdate = false;
    return g;
  }

  private release(index: number): void {
    const v = this.views.get(index);
    if (!v) return;
    this.group.remove(v.group);
    let list = this.pool.get(v.key);
    if (!list) { list = []; this.pool.set(v.key, list); }
    list.push(v.group);
    if (v.feature) {
      this.group.remove(v.feature);
      let spare = this.featurePool.get(v.featureKind);
      if (!spare) { spare = []; this.featurePool.set(v.featureKind, spare); }
      spare.push(v.feature);
    }
    for (const veil of [this.veilIn, this.veilOut]) if (veil.userData.chunk === index) { veil.visible = false; veil.userData.chunk = -1; }
    this.views.delete(index);
  }

  // ------------------------------------------------------------ road surface

  private road(kind: ChunkKind): THREE.BufferGeometry {
    let g = this.roadGeo.get(kind);
    if (g) return g;
    const k = curvatureOf(kind);
    const total = FRONT * 2;
    // cross-section: pavement, kerb face, carriageway, kerb face, pavement
    const section: [number, number, number][] = [
      [-FRONT, KERB, 0], [-HALF, KERB, (FRONT - HALF) / total], [-HALF, 0, (FRONT - HALF + 0.02) / total],
      [HALF, 0, (FRONT + HALF - 0.02) / total], [HALF, KERB, (FRONT + HALF) / total], [FRONT, KERB, 1],
    ];
    const rows = k === 0 ? 2 : 11;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let r = 0; r < rows; r++) {
      const s = (r / (rows - 1)) * L;
      for (const [x, y, u] of section) {
        localPoint(k, s, x, lp);
        pos.push(lp.x, y, lp.z); nor.push(0, 1, 0); uv.push(u, s / L);
      }
    }
    const n = section.length;
    for (let r = 0; r < rows - 1; r++) for (let i = 0; i < n - 1; i++) {
      const a = r * n + i, b = a + 1, c = a + n, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    this.roadGeo.set(kind, g);
    return g;
  }

  // -------------------------------------------------------------- templates

  private template(kind: ChunkKind, theme: ThemeId, variant: number, tunnel = -1): Template {
    const key = tunnel >= 0 ? `straight|tunnel|${tunnel}` : `${kind}|${theme}|${variant}`;
    let t = this.templates.get(key);
    if (t) return t;
    const rng = new Rng(theme.length * 977 + variant * 131 + kind.length * 17 + 5 + (CAMDEN_THEMES.has(theme) ? 0 : theme.charCodeAt(0) * 53 + theme.charCodeAt(2) * 7));
    const lay = new Layout(tunnel >= 0 ? 0 : curvatureOf(kind), new GeoBuilder(), new GeoBuilder(), this.atlas, rng, this.kit);
    if (tunnel >= 0 || !CAMDEN_THEMES.has(theme)) {
      // the tunnel between two districts, or a street of one of the districts after Camden (districtStreets.ts)
      if (tunnel >= 0) buildTunnel(lay, tunnel); else dressDistrict(this, lay, theme, variant);
      const some = (b: GeoBuilder) => (b.vertexCount ? b.build() : undefined);
      t = { atlas: lay.atlasGeo.build(), color: lay.color.build(), tall: some(lay.tall), glow: some(lay.glow), halo: some(lay.halo), water: some(lay.water), tunnel: tunnel >= 0 };
      this.templates.set(key, t);
      return t;
    }

    const sides: Partial<Record<ThemeId, [string, string]>> = {
      highstreet: ['shops', 'shops'],
      lock: ['arches', 'shops'],
      terrace: ['terrace', 'terrace'],
      canal: ['canal', 'terrace'],
      market: ['market', 'shops'],
    };
    let [left, right] = sides[theme]!;
    if (variant === 1 && theme !== 'highstreet' && theme !== 'terrace') [left, right] = [right, left];
    this.dressSide(lay, -1, left, variant);
    this.dressSide(lay, 1, right, variant);
    this.furniture(lay, theme, variant);

    t = { atlas: lay.atlasGeo.build(), color: lay.color.build() };
    this.templates.set(key, t);
    return t;
  }

  building(lay: Layout, s0: number, s1: number, side: number, depth: number, height: number, cell: string, tint: number, sideCell = 'brick'): void {
    const f = side * FRONT, bk = side * (FRONT + depth);
    const F0 = lay.P(s0, f, 0), F1 = lay.P(s1, f, 0), B0 = lay.P(s0, bk, 0), B1 = lay.P(s1, bk, 0);
    const up = (p: Vec3, y: number): Vec3 => [p[0], y, p[2]];
    const g = lay.atlasGeo, a = lay.atlas;
    const rect = a.rect(cell);
    if (side < 0) g.quad(F0, F1, up(F1, height), up(F0, height), tint, rect);
    else g.quad(F1, F0, up(F0, height), up(F1, height), tint, rect);
    g.quad(up(F0, height), up(F1, height), up(B1, height), up(B0, height), 0x8a8f99, a.rect('slate'));
    g.quad(B0, F0, up(F0, height), up(B0, height), tint, a.rect(sideCell));
    g.quad(F1, B1, up(B1, height), up(F1, height), tint, a.rect(sideCell));
  }

  awning(lay: Layout, s0: number, s1: number, side: number, col: number): void {
    const n = 8, y1 = 2.42, y0 = 2.02, out = 1.25;
    for (let i = 0; i < n; i++) {
      const a = s0 + 0.4 + ((s1 - s0 - 0.8) * i) / n, b = s0 + 0.4 + ((s1 - s0 - 0.8) * (i + 1)) / n;
      const c = i % 2 ? WHITE : col;
      const A = lay.P(a, side * (FRONT - 0.02), y1), B = lay.P(b, side * (FRONT - 0.02), y1);
      const C2 = lay.P(b, side * (FRONT - out), y0), D = lay.P(a, side * (FRONT - out), y0);
      lay.color.quad(A, B, C2, D, c);
      lay.color.quad(D, C2, [C2[0], y0 - 0.22, C2[2]], [D[0], y0 - 0.22, D[2]], c);
    }
  }

  private dressSide(lay: Layout, side: number, kit: string, variant: number): void {
    const rng = lay.rng;
    const tints = [0xffffff, 0xf4eee6, 0xe9e2da, 0xfff4e8];
    const awnings = [RED, 0x2f8f5a, 0x2f6fb5, 0xe8862a];
    if (kit === 'shops' || kit === 'market') {
      for (let i = 0; i < 5; i++) {
        const s0 = i * 8, s1 = s0 + 8;
        const cell = 'shop' + rng.int(0, 5);
        this.building(lay, s0, s1, side, 9, 9.6 + rng.next() * 1.6, cell, rng.pick(tints), rng.chance(0.5) ? 'brick' : 'brickYellow');
        if (rng.chance(0.6)) this.awning(lay, s0, s1, side, rng.pick(awnings));
        if (rng.chance(0.5)) this.planter(lay, s0 + rng.range(1.5, 6.5), side * (FRONT - 0.5));
      }
      if (kit === 'market') for (let s = 4; s < L; s += 8) this.stall(lay, s + rng.range(-1, 1), side * (FRONT - 1.5), rng.int(0, 3));
    } else if (kit === 'terrace') {
      for (let i = 0; i < 5; i++) {
        const s0 = i * 8, s1 = s0 + 8;
        const h = 9.4 + rng.next() * 0.8;
        this.building(lay, s0, s1, side, 9, h, 'terrace' + rng.int(0, 1), rng.pick(tints), 'brick');
        // chimney stack
        lay.box(1.2, 1.5, 0.7, s0 + 1, side * (FRONT + 3), h + 0.6, 0x8a4a36);
        for (const o of [-0.3, 0.3]) lay.cyl(0.13, 0.15, 0.4, s0 + 1 + o, side * (FRONT + 3), h + 1.5, 0xb5623f, 6);
        // front railings with gold finials
        const rx = side * (FRONT - 0.55);
        for (let s = s0 + 0.5; s < s1 - 3; s += 0.5) { lay.cyl(0.022, 0.022, 0.95, s, rx, KERB + 0.47, BLACK, 5); }
        for (let s = s0 + 0.5; s < s1 - 3; s += 1) lay.ball(0.05, s, rx, KERB + 0.98, GOLD, 1.4, 0, 0);
        const A = lay.P(s0 + 0.5, rx, KERB + 0.86), B = lay.P(s1 - 3.5, rx, KERB + 0.86);
        lay.color.tube(A, B, 0.025, BLACK, 5);
        lay.color.tube([A[0], KERB + 0.14, A[2]], [B[0], KERB + 0.14, B[2]], 0.025, BLACK, 5);
        if (rng.chance(0.6)) this.planter(lay, s0 + 3, side * (FRONT - 0.3));
      }
    } else if (kit === 'arches') {
      // With the painted arches (sheet 12) the viaduct is three lengths of three arches each, and a little lower,
      // which is the shape they were painted in; the code-drawn arches are five 8 m bays.
      const painted = lay.atlas.sheets, top = painted ? 6.9 : 8.6, up = top - 8.6;
      if (painted) for (let i = 0; i < 3; i++) this.building(lay, (i * L) / 3, ((i + 1) * L) / 3, side, 11, top, 'arches', 0xffffff, 'brickYellow');
      else for (let i = 0; i < 5; i++) {
        const s0 = i * 8, s1 = s0 + 8;
        const cell = rng.chance(0.3) ? 'arch1' : rng.chance(0.2) ? 'mural' : 'arch0';
        this.building(lay, s0, s1, side, 11, 8.6, cell, 0xffffff, 'brick');
      }
      // parapet, overhead line masts and a parked train on the viaduct
      lay.color.tube(lay.P(0, side * (FRONT + 0.3), 9.1 + up), lay.P(L, side * (FRONT + 0.3), 9.1 + up), 0.05, 0x3a3e46, 5);
      for (let s = 2; s < L; s += 4) lay.cyl(0.04, 0.04, 0.55, s, side * (FRONT + 0.3), 8.85 + up, 0x3a3e46, 5);
      for (let s = 6; s < L; s += 14) { lay.cyl(0.09, 0.09, 4.2, s, side * (FRONT + 1.2), 10.7 + up, 0x596270, 6); lay.box(0.1, 0.1, 3.2, s, side * (FRONT + 2.6), 12.6 + up, 0x596270, Math.PI / 2); }
      if (variant === 0) {
        for (const s of [11, 29]) {
          lay.box(2.7, 2.6, 17.2, s, side * (FRONT + 3.2), 10.2 + up, 0xf2f2ee);
          lay.box(2.74, 0.7, 17.2, s, side * (FRONT + 3.2), 9.25 + up, 0x1f3a8c);
          lay.box(2.76, 0.9, 15.6, s, side * (FRONT + 3.2), 10.5 + up, 0x22303f);
          for (const d of [-5.6, 0, 5.6]) lay.box(2.78, 2.0, 1.3, s + d, side * (FRONT + 3.2), 10.0 + up, 0xf28a1b);
        }
      }
    } else if (kit === 'canal') {
      const water = side * 34, wy = -1.25;
      // towpath railings
      const rx = side * (FRONT - 0.15);
      for (let s = 1; s < L; s += 2) { lay.cyl(0.04, 0.05, 1.1, s, rx, KERB + 0.55, BLACK, 6); lay.ball(0.07, s, rx, KERB + 1.14, GOLD, 1, 0, 0); }
      for (const y of [KERB + 0.95, KERB + 0.5]) for (let s = 0; s < L; s += 4) lay.color.tube(lay.P(s, rx, y), lay.P(s + 4, rx, y), 0.03, BLACK, 5);
      for (let s = 0; s < L; s += 8) {
        const A = lay.P(s, side * FRONT, 0), B = lay.P(s + 8, side * FRONT, 0), W0 = lay.P(s, water, 0), W1 = lay.P(s + 8, water, 0);
        const y = (p: Vec3, v: number): Vec3 => [p[0], v, p[2]];
        lay.color.quad(y(A, wy), y(B, wy), y(W1, wy), y(W0, wy), 0x3f7f8a, undefined, 0x5fa3b3);          // water
        lay.color.quad(y(A, wy), y(B, wy), y(B, KERB), y(A, KERB), 0x4a342a, undefined, 0x6e4a3a);          // near wall
        lay.color.quad(y(W0, wy), y(W1, wy), y(W1, 0.4), y(W0, 0.4), 0x4a342a, undefined, 0x7a5646);        // far wall
        this.building(lay, s, s + 8, side * ((34 - 0) / FRONT), 10, 8 + rng.next() * 4, rng.chance(0.5) ? 'terrace0' : 'mural', 0xdfe6ee, 'brick');
      }
      // a narrowboat
      const bs = variant ? 12 : 26, bx = side * (FRONT + 4.5);
      lay.box(2.1, 0.9, 14, bs, bx, wy + 0.35, 0x1f4d3a);
      lay.box(1.9, 0.9, 10, bs + 0.5, bx, wy + 1.2, variant ? RED : 0x1f3a8c);
      lay.box(2.0, 0.08, 10.2, bs + 0.5, bx, wy + 1.68, 0x2a2a2a);
      for (let d = -4; d <= 4; d += 2) lay.box(1.94, 0.34, 0.6, bs + 0.5 + d, bx, wy + 1.3, 0xf2d27a);
      for (let d = -3; d <= 3; d += 3) this.flowers(lay, bs + d, bx, wy + 1.74, 0.5);
      // far-bank trees
      for (let s = 5; s < L; s += 11) this.tree(lay, s + rng.range(-2, 2), side * 32.5, 0.4, 1.25);
    }
  }

  private furniture(lay: Layout, theme: ThemeId, variant: number): void {
    const rng = lay.rng;
    const kerbX = HALF + 0.75;
    // lamp posts with flags, alternating sides
    for (let i = 0; i < 2; i++) {
      const s = 6 + i * 20, side = (i + variant) % 2 ? 1 : -1;
      this.lamp(lay, s, side * kerbX, side, rng.chance(0.7));
    }
    // trees: leafier on residential and canal streets
    const treeStep = theme === 'terrace' || theme === 'canal' ? 10 : 20;
    for (let s = 13; s < L; s += treeStep) {
      for (const side of [-1, 1]) {
        if (theme === 'market' && side === (variant ? 1 : -1)) continue;
        if (rng.chance(0.8)) this.tree(lay, s + rng.range(-1.5, 1.5), side * (kerbX + 0.25), KERB, rng.range(0.9, 1.2));
      }
    }
    // kerbside bollards on one stretch
    if (theme !== 'canal') {
      const side = variant ? 1 : -1;
      for (let s = 22; s < 36; s += 2.8) this.bollard(lay, s, side * (HALF + 0.4));
    }
    // one or two set pieces per segment
    const spots = [3, 17, 31];
    const pick = ['phone', 'bench', 'bin', 'pillar', 'busstop', 'bikes'];
    if (lay.kit?.('LDN_Prop_TrafficLight')) pick.push('lights');
    for (const s of spots) {
      const side = rng.chance(0.5) ? 1 : -1;
      if ((theme === 'market' || theme === 'canal') && rng.chance(0.5)) continue;
      const what = rng.pick(pick);
      const x = side * (FRONT - 1.1);
      if (what === 'phone') this.phoneBox(lay, s, x);
      else if (what === 'bench') { this.bench(lay, s, x, side); this.bin(lay, s + 2.2, x); }
      else if (what === 'bin') this.bin(lay, s, side * (kerbX + 0.2));
      else if (what === 'pillar') this.pillarBox(lay, s, side * (kerbX + 0.3));
      else if (what === 'busstop') this.busStop(lay, s, side * (kerbX + 0.6), side);
      else if (what === 'lights') lay.prop('LDN_Prop_TrafficLight', s, side * (kerbX - 0.2), KERB, 0);
      else this.parkedBikes(lay, s, x, side);
    }
    // fallen leaves on the pavements and in the gutters
    for (let i = 0; i < 46; i++) {
      const s = rng.next() * L, gutter = rng.chance(0.4);
      const x = (rng.chance(0.5) ? 1 : -1) * (gutter ? HALF - rng.next() * 0.9 : HALF + 0.2 + rng.next() * (CFG.road.pavement - 0.5));
      const y = gutter ? 0.012 : KERB + 0.012;
      localPoint(lay.k, s, x, lp);
      const r = 0.1 + rng.next() * 0.09, a = rng.next() * 6.3, c = rng.pick(LEAF);
      const pt = (ang: number, rad: number): Vec3 => [lp.x + Math.cos(a + ang) * rad, y, lp.z + Math.sin(a + ang) * rad];
      lay.color.quad(pt(0, r * 1.5), pt(1.57, r * 0.8), pt(3.14, r * 1.5), pt(4.71, r * 0.8), c);
    }
  }

  // ------------------------------------------------------- street furniture

  tree(lay: Layout, s: number, x: number, baseY: number, scale: number): void {
    const rng = lay.rng;
    if (lay.kit) {
      // three Blender trees: mostly autumn planes, some green, some young red ones
      const roll = rng.next(), turn = rng.next() * Math.PI * 2;
      const [name, size] = roll < 0.5 ? ['LDN_Prop_Tree_Plane', 0.95] : roll < 0.8 ? ['LDN_Prop_Tree_Round', 1.12] : ['LDN_Prop_Tree_Young', 1.15];
      if (lay.prop(name as string, s, x, baseY, turn, scale * (size as number))) return;
    }
    lay.box(1.2, 0.02, 1.2, s, x, baseY + 0.011, 0x3d3229);
    lay.cyl(0.13 * scale, 0.2 * scale, 3.2 * scale, s, x, baseY + 1.6 * scale, 0x5a4030, 7);
    const c = rng.pick(AUTUMN), c2 = rng.pick(AUTUMN);
    const top = baseY + 4.3 * scale;
    lay.ball(1.75 * scale, s, x, top, c, 0.85, 0.4);
    lay.ball(1.25 * scale, s + 1.0 * scale, x + 0.5 * scale, top - 0.5 * scale, c2, 0.85, 0.4);
    lay.ball(1.2 * scale, s - 0.9 * scale, x - 0.6 * scale, top - 0.35 * scale, c, 0.85, 0.4);
    lay.ball(1.1 * scale, s - 0.2 * scale, x + 0.9 * scale, top + 0.5 * scale, c2, 0.85, 0.4);
    lay.ball(1.0 * scale, s + 0.3 * scale, x - 0.9 * scale, top + 0.6 * scale, rng.pick(AUTUMN), 0.85, 0.4);
  }

  lamp(lay: Layout, s: number, x: number, side: number, flag: boolean): void {
    if (!lay.prop('LDN_Prop_Lamp', s, x, KERB)) {
      lay.cyl(0.11, 0.16, 0.9, s, x, KERB + 0.45, BLACK, 8);
      lay.cyl(0.06, 0.08, 4.6, s, x, KERB + 3.2, BLACK, 8);
      lay.cyl(0.1, 0.1, 0.08, s, x, KERB + 0.95, GOLD, 8);
      lay.cyl(0.2, 0.1, 0.16, s, x, KERB + 5.55, BLACK, 6);
      lay.cyl(0.14, 0.2, 0.5, s, x, KERB + 5.9, 0xfff0a8, 6);            // lantern glass
      lay.cyl(0.02, 0.24, 0.26, s, x, KERB + 6.28, BLACK, 6);
      lay.ball(0.05, s, x, KERB + 6.45, GOLD, 1, 0, 0);
    }
    if (flag) {
      // Union flag hanging from a bracket towards the pavement
      const y0 = KERB + 3.6, y1 = KERB + 5.0, out = side * 1.15;
      lay.color.tube(lay.P(s, x, y1 + 0.05), lay.P(s, x + out, y1 + 0.05), 0.025, BLACK, 5);
      const A = lay.P(s + 0.02, x + side * 0.12, y0), B = lay.P(s + 0.02, x + out, y0);
      const rect = lay.atlas.rect('flag');
      if (side > 0) lay.atlasGeo.quad(A, B, [B[0], y1, B[2]], [A[0], y1, A[2]], 0xffffff, rect);
      else lay.atlasGeo.quad(B, A, [A[0], y1, A[2]], [B[0], y1, B[2]], 0xffffff, rect);
    }
  }

  bollard(lay: Layout, s: number, x: number): void {
    if (lay.prop('LDN_Prop_Bollard', s, x, KERB)) return;
    lay.cyl(0.085, 0.11, 0.85, s, x, KERB + 0.42, BLACK, 8);
    lay.cyl(0.115, 0.115, 0.06, s, x, KERB + 0.8, GOLD, 8);
    lay.ball(0.1, s, x, KERB + 0.92, GOLD, 0.9, 0, 0);
  }

  bin(lay: Layout, s: number, x: number): void {
    if (lay.prop('LDN_Prop_Bin', s, x, KERB)) return;
    lay.cyl(0.3, 0.27, 0.95, s, x, KERB + 0.47, 0x1d1f24, 12);
    lay.cyl(0.315, 0.315, 0.07, s, x, KERB + 0.78, GOLD, 12);
    lay.cyl(0.2, 0.32, 0.14, s, x, KERB + 1.0, 0x1d1f24, 12);
  }

  bench(lay: Layout, s: number, x: number, side: number): void {
    if (lay.prop('LDN_Prop_Bench', s, x, KERB, side * Math.PI / 2)) return;
    const r = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let i = 0; i < 4; i++) lay.box(1.9, 0.05, 0.11, s, x + side * (i * 0.13 - 0.2), KERB + 0.48, 0xa9713c, r);
    for (let i = 0; i < 3; i++) lay.box(1.9, 0.11, 0.05, s, x + side * 0.33, KERB + 0.62 + i * 0.16, 0xa9713c, r);
    for (const d of [-0.85, 0.85]) { lay.box(0.07, 0.48, 0.5, s + d, x, KERB + 0.24, BLACK, r + Math.PI / 2); lay.box(0.07, 0.5, 0.07, s + d, x + side * 0.33, KERB + 0.75, BLACK); }
  }

  planter(lay: Layout, s: number, x: number): void {
    if (lay.prop('LDN_Prop_Planter', s, x, KERB)) return;
    lay.box(1.5, 0.5, 0.55, s, x, KERB + 0.25, 0x23252b, Math.PI / 2);
    this.flowers(lay, s, x, KERB + 0.55, 0.7);
  }

  flowers(lay: Layout, s: number, x: number, y: number, spread: number): void {
    const cols = [0xff5fa8, 0xffd23a, 0xe53935, 0xff8a3a, 0xf4f1ea];
    lay.ball(0.34, s, x, y, 0x3f8f3a, 0.6, 0.3, 0);
    for (let i = 0; i < 5; i++) lay.ball(0.13, s + (lay.rng.next() - 0.5) * spread * 1.6, x + (lay.rng.next() - 0.5) * 0.3, y + 0.1 + lay.rng.next() * 0.14, lay.rng.pick(cols), 0.8, 0, 0);
  }

  phoneBox(lay: Layout, s: number, x: number): void {
    if (lay.prop('LDN_Prop_PhoneBox', s, x, KERB, Math.sign(x) * Math.PI / 2)) return;
    const w = 0.95, h = 2.3, y = KERB;
    lay.box(w + 0.1, 0.12, w + 0.1, s, x, y + 0.06, 0x8f1219);
    lay.box(w, h, w, s, x, y + 0.12 + h / 2, RED);
    lay.box(w + 0.06, 0.26, w + 0.06, s, x, y + h + 0.05, RED);
    lay.box(w + 0.07, 0.15, w + 0.07, s, x, y + h + 0.03, WHITE);       // TELEPHONE band
    lay.ball(0.56, s, x, y + h + 0.2, RED, 0.42, 0, 1);
    // glazing: dark panes with red bars, on all four sides
    for (const [dx, dz] of [[0.48, 0], [-0.48, 0], [0, 0.48], [0, -0.48]] as [number, number][]) {
      const alongZ = dx !== 0;
      lay.box(alongZ ? 0.02 : 0.68, 1.5, alongZ ? 0.68 : 0.02, s - dz, x + dx, y + 1.25, 0x243447);
      for (let i = 1; i < 6; i++) lay.box(alongZ ? 0.03 : 0.68, 0.035, alongZ ? 0.68 : 0.03, s - dz, x + dx * 1.01, y + 0.5 + i * 0.25, RED);
      for (const o of [-0.115, 0.115]) lay.box(alongZ ? 0.03 : 0.03, 1.5, alongZ ? 0.03 : 0.03, s - dz - (alongZ ? o : 0), x + dx * 1.01 + (alongZ ? 0 : o), y + 1.25, RED);
    }
  }

  pillarBox(lay: Layout, s: number, x: number): void {
    if (lay.prop('LDN_Prop_PillarBox', s, x, KERB, Math.sign(x) * Math.PI / 2)) return;
    lay.cyl(0.25, 0.25, 0.2, s, x, KERB + 0.1, BLACK, 12);
    lay.cyl(0.23, 0.23, 1.15, s, x, KERB + 0.77, RED, 12);
    lay.cyl(0.27, 0.27, 0.1, s, x, KERB + 1.37, RED, 12);
    lay.ball(0.26, s, x, KERB + 1.42, RED, 0.4, 0, 1);
    lay.box(0.22, 0.05, 0.02, s, x, KERB + 1.12, BLACK);
  }

  busStop(lay: Layout, s: number, x: number, side: number): void {
    if (lay.prop('LDN_Prop_BusStop', s, x + side * 0.1, KERB, side * Math.PI / 2)) return;
    // shelter
    for (const d of [-1.4, 1.4]) lay.cyl(0.04, 0.04, 2.4, s + d, x + side * 0.6, KERB + 1.2, 0x3a3e46, 6);
    lay.box(1.5, 0.08, 3.2, s, x + side * 0.3, KERB + 2.44, 0x3a3e46);
    lay.box(0.04, 1.6, 2.8, s, x + side * 0.62, KERB + 1.3, 0x9fc4e6);
    lay.box(0.4, 0.06, 2.4, s, x + side * 0.42, KERB + 0.5, RED);
    // flag pole with roundel
    lay.cyl(0.04, 0.04, 2.9, s + 2.2, x - side * 0.2, KERB + 1.45, 0x3a3e46, 6);
    lay.box(0.5, 0.5, 0.05, s + 2.2, x - side * 0.2, KERB + 2.7, WHITE);
    lay.box(0.36, 0.36, 0.06, s + 2.2, x - side * 0.2, KERB + 2.7, RED);
    lay.box(0.5, 0.1, 0.07, s + 2.2, x - side * 0.2, KERB + 2.7, 0x1c2f6b);
  }

  parkedBikes(lay: Layout, s: number, x: number, side: number): void {
    if (lay.prop('LDN_Prop_BikeRack', s + 0.8, x, KERB, Math.PI / 2)) return;
    for (let i = 0; i < 3; i++) {
      const ss = s + i * 0.8;
      // hoop stand
      lay.cyl(0.03, 0.03, 0.8, ss, x - 0.3, KERB + 0.4, 0x8b9099, 5);
      lay.cyl(0.03, 0.03, 0.8, ss, x + 0.3, KERB + 0.4, 0x8b9099, 5);
      lay.color.tube(lay.P(ss, x - 0.3, KERB + 0.8), lay.P(ss, x + 0.3, KERB + 0.8), 0.03, 0x8b9099, 5);
      if (i === 1) continue;
      const col = [0x2f6fb5, 0xf2b81e, 0x2f8f5a][i];
      for (const d of [-0.5, 0.5]) { localPoint(lay.k, ss + 0.12, x + d, lp); lay.color.cyl(0.32, 0.32, 0.05, lp.x, KERB + 0.34, lp.z, 0x17181c, 12, Math.PI / 2, 0, lay.rot(ss)); }
      lay.color.tube(lay.P(ss + 0.12, x - 0.5, KERB + 0.34), lay.P(ss + 0.12, x + 0.1, KERB + 0.8), 0.03, col, 5);
      lay.color.tube(lay.P(ss + 0.12, x + 0.1, KERB + 0.8), lay.P(ss + 0.12, x + 0.5, KERB + 0.34), 0.03, col, 5);
      lay.color.tube(lay.P(ss + 0.12, x - 0.5, KERB + 0.34), lay.P(ss + 0.12, x + 0.05, KERB + 0.38), 0.03, col, 5);
      void side;
    }
  }

  stall(lay: Layout, s: number, x: number, style: number): void {
    const awn = [RED, 0x2f8f5a, 0x2f6fb5, 0xe8862a][style];
    for (const ds of [-1.3, 1.3]) for (const dx of [-0.8, 0.8]) lay.cyl(0.035, 0.035, 2.2, s + ds, x + dx, KERB + 1.1, 0x3a3e46, 5);
    for (let i = 0; i < 6; i++) lay.box(1.9, 0.06, 2.9 / 6, s - 1.45 + (i + 0.5) * (2.9 / 6), x, KERB + 2.26 + (i % 2) * 0.01, i % 2 ? WHITE : awn);
    lay.box(1.4, 0.8, 2.5, s, x, KERB + 0.4, 0x5a3e2a);
    const goods = [0xe53935, 0xf2b632, 0x6fb53a, 0xf28a1b, 0x8a3fa0, 0x39c8f2];
    for (let i = 0; i < 4; i++) lay.ball(0.3, s - 0.9 + i * 0.6, x, KERB + 0.86, goods[(i + style) % 6], 0.5, 0.15, 1);
  }

  // ---------------------------------------------------------------- features

  private bridge(): Template {
    if (this.bridgeGeo) return this.bridgeGeo;
    const a = new GeoBuilder(), c = new GeoBuilder(), at = this.atlas;
    const span = FRONT + 0.6, y0 = 5.3, y1 = 7.1, hz = 4.5;
    const girder = at.rect('girder');
    const plain: UvRect = [girder[0], girder[1], girder[0] + (girder[2] - girder[0]) * 0.07, girder[3]];
    for (const z of [hz, -hz]) {
      const flip = z > 0 ? 1 : -1;
      const q = (x0: number, x1: number, rect: UvRect) => a.quad([x0 * flip, y0, z], [x1 * flip, y0, z], [x1 * flip, y1, z], [x0 * flip, y1, z], 0xffffff, rect);
      // the painted lettering (sheet 12) is a longer panel than the code-drawn one
      const half = at.sheets ? 4.1 : 2.9;
      q(-span, -half, plain); q(-half, half, girder); q(half, span, plain);
    }
    c.box(span * 2, 0.5, hz * 2, 0, y0 + 0.1, 0, 0x1b2a33);
    for (let x = -span + 1; x < span; x += 2.2) c.box(0.25, 0.3, hz * 2, x, y0 - 0.1, 0, 0x143a50);
    // brick abutments standing on the pavements
    const brick = at.rect(at.sheets ? 'brickYellow' : 'brick');
    for (const sx of [-1, 1]) {
      const x0 = sx * (HALF + 1.5), x1 = sx * (FRONT + 0.6);
      for (const z of [hz, -hz]) a.quad([x0, 0, z], [x1, 0, z], [x1, y0, z], [x0, y0, z], 0xffffff, brick);
      a.quad([x0, 0, hz], [x0, 0, -hz], [x0, y0, -hz], [x0, y0, hz], 0xd9d2c8, brick);
    }
    // a train crossing the bridge
    c.box(span * 2, 2.5, 2.7, 0, y1 + 1.45, 0, 0xf2f2ee);
    c.box(span * 2 + 0.02, 0.7, 2.74, 0, y1 + 0.55, 0, 0x1f3a8c);
    c.box(span * 2 - 2, 0.85, 2.76, 0, y1 + 1.8, 0, 0x22303f);
    for (const x of [-5.5, 0, 5.5]) c.box(1.3, 2.0, 2.78, x, y1 + 1.3, 0, 0xf28a1b);
    c.box(span * 2, 0.12, 0.12, 0, y1 + 0.1, hz - 0.1, 0x3a3e46); c.box(span * 2, 0.12, 0.12, 0, y1 + 0.1, -hz + 0.1, 0x3a3e46);
    this.bridgeGeo = { atlas: a.build(), color: c.build() };
    return this.bridgeGeo;
  }

  private makeBridge(): THREE.Object3D {
    const t = this.bridge();
    const g = new THREE.Group();
    const m1 = new THREE.Mesh(t.atlas, this.mats.atlas), m2 = new THREE.Mesh(t.color, this.mats.color);
    m1.castShadow = m2.castShadow = true;
    // soft shadow band on the road beneath
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(FRONT * 2, 12), this.mats.shadow);
    sh.rotation.x = -Math.PI / 2; sh.position.y = KERB + 0.02; sh.renderOrder = 2;
    g.add(m1, m2, sh);
    g.matrixAutoUpdate = false;
    sh.updateMatrix();
    return g;
  }

  private zebra(): THREE.BufferGeometry {
    if (this.zebraGeo) return this.zebraGeo;
    const b = new GeoBuilder();
    const y = 0.014, len = 3.4;
    // stripes
    for (let x = -HALF + 0.55; x < HALF - 0.4; x += 1.12) b.box(0.6, 0.006, len, x + 0.3, y, 0, WHITE);
    // give-way dashes either side
    for (const z of [len / 2 + 0.9, -len / 2 - 0.9]) for (let x = -HALF + 0.3; x < HALF; x += 0.75) b.box(0.4, 0.006, 0.16, x + 0.2, y, z, WHITE);
    // zig-zag approach markings along the kerbs and lane lines
    for (const dir of [1, -1]) for (let i = 0; i < 5; i++) {
      const z = dir * (len / 2 + 2.2 + i * 2.0);
      for (const x of [-HALF + 0.95, HALF - 0.95, -CFG.road.laneWidth / 2, CFG.road.laneWidth / 2])
        b.box(0.11, 0.006, 2.05, x, y, z, WHITE, (i % 2 ? 0.2 : -0.2));
    }
    // tactile paving and Belisha beacons
    for (const sx of [-1, 1]) {
      b.box(1.2, 0.012, len, sx * (HALF + 0.75), KERB + 0.008, 0, 0xd9b25c);
      const bx = sx * (HALF + 0.45), bz = sx * (len / 2 + 0.5);
      const pole = this.kit?.('LDN_Prop_Belisha');
      if (pole) b.addColoured(pole, kitMatrix.makeTranslation(bx, KERB, bz));
      else {
        b.cyl(0.1, 0.13, 0.3, bx, KERB + 0.15, bz, BLACK, 8);
        for (let i = 0; i < 6; i++) b.cyl(0.055, 0.055, 0.42, bx, KERB + 0.5 + i * 0.42, bz, i % 2 ? BLACK : WHITE, 8);
        b.cyl(0.08, 0.08, 0.06, bx, KERB + 2.84, bz, BLACK, 8);
      }
    }
    this.zebraGeo = b.build();
    return this.zebraGeo;
  }

  private makeZebra(): THREE.Object3D {
    const g = new THREE.Group();
    const m = new THREE.Mesh(this.zebra(), this.mats.color);
    m.receiveShadow = true;
    g.add(m);
    const globe = new THREE.SphereGeometry(0.21, 12, 10);
    for (const sx of [-1, 1]) {
      const lampMesh = new THREE.Mesh(globe, this.mats.beacon);
      lampMesh.position.set(sx * (HALF + 0.45), KERB + 3.05, sx * (3.4 / 2 + 0.5));
      lampMesh.updateMatrix(); lampMesh.matrixAutoUpdate = false;
      g.add(lampMesh);
    }
    g.matrixAutoUpdate = false;
    return g;
  }
}
