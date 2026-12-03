// Helpers for placing things along a (possibly curved) road segment in its own frame: the street builders
// (RoadView.ts for Camden, districtStreets.ts for the other districts) put every wall, lamp and light through one.

import * as THREE from 'three';
import { Rng } from '../core/rng';
import { localPoint } from '../world/RoadPath';
import { GeoBuilder, type Vec3 } from './geo';
import type { FacadeAtlas } from './textures';

/** Looks up a prop from the Blender street kit by its object name (null = not available: use the code-made one). */
export type KitLookup = (name: string) => THREE.BufferGeometry | null;

const kitMatrix = new THREE.Matrix4();
const kitQuat = new THREE.Quaternion();
const kitPos = new THREE.Vector3();
const kitScale = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

const lp = { x: 0, z: 0, heading: 0 };

/** Helpers for placing things along a (possibly curved) segment in its local frame. */
export class Layout {
  /** Upper floors of tall buildings (they cast no shadow, or a street of towers would be in the dark). */
  readonly tall = new GeoBuilder();
  /** Things that shine by themselves, and the soft discs of light round them. */
  readonly glow = new GeoBuilder();
  readonly halo = new GeoBuilder();
  /** The river. */
  readonly water = new GeoBuilder();
  constructor(readonly k: number, readonly color: GeoBuilder, readonly atlasGeo: GeoBuilder, readonly atlas: FacadeAtlas, readonly rng: Rng, readonly kit: KitLookup | null = null) {}
  glowBox(w: number, h: number, d: number, s: number, x: number, y: number, col: number, extraRot = 0): void {
    localPoint(this.k, s, x, lp);
    this.glow.box(w, h, d, lp.x, y, lp.z, col, this.rot(s) + extraRot);
  }
  glowBall(r: number, s: number, x: number, y: number, col: number, sy = 1): void {
    localPoint(this.k, s, x, lp);
    this.glow.ball(r, lp.x, y, lp.z, col, sy, 1);
  }
  /** A soft disc of light, `size` metres across, facing back down the road. */
  light(s: number, x: number, y: number, size: number, col: number): void {
    const a = this.P(s, x - size / 2, y - size / 2), b = this.P(s, x + size / 2, y - size / 2);
    this.halo.quad(a, b, [b[0], y + size / 2, b[2]], [a[0], y + size / 2, a[2]], col, [0, 0, 1, 1]);
  }
  /**
   * Stand a Blender prop on the street: its origin goes to (s, x, y) and it is
   * turned by `turn` on top of the road's own direction (a prop's front faces
   * up the road at turn 0; `side * Math.PI / 2` turns it to face the carriageway).
   * Returns false if the kit does not have it, so the caller can build the old one.
   */
  prop(name: string, s: number, x: number, y: number, turn = 0, scale = 1): boolean {
    const geo = this.kit?.(name);
    if (!geo) return false;
    localPoint(this.k, s, x, lp);
    kitMatrix.compose(kitPos.set(lp.x, y, lp.z), kitQuat.setFromAxisAngle(UP, this.rot(s) + turn), kitScale.setScalar(scale));
    this.color.addColoured(geo, kitMatrix);
    return true;
  }
  P(s: number, x: number, y: number): Vec3 { localPoint(this.k, s, x, lp); return [lp.x, y, lp.z]; }
  rot(s: number): number { return -this.k * s; }
  box(w: number, h: number, d: number, s: number, x: number, y: number, col: number, extraRot = 0): void {
    localPoint(this.k, s, x, lp);
    this.color.box(w, h, d, lp.x, y, lp.z, col, this.rot(s) + extraRot);
  }
  cyl(rt: number, rb: number, h: number, s: number, x: number, y: number, col: number, seg = 8): void {
    localPoint(this.k, s, x, lp);
    this.color.cyl(rt, rb, h, lp.x, y, lp.z, col, seg);
  }
  ball(r: number, s: number, x: number, y: number, col: number, sy = 1, shade = 0, detail = 1): void {
    localPoint(this.k, s, x, lp);
    this.color.ball(r, lp.x, y, lp.z, col, sy, detail, shade);
  }
}

