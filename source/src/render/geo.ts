// Geometry builder: merges many simple shapes into one BufferGeometry with
// vertex colours (and optional atlas UVs), so a whole street segment or a
// vehicle draws in one or two draw calls.
//
// Everything built with this is TEMPORARY placeholder geometry; production
// models come from Blender as GLB files (see BLENDER_PIPELINE.md).

import * as THREE from 'three';

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const cylCache = new Map<string, THREE.BufferGeometry>();
const ballCache = new Map<number, THREE.BufferGeometry>();
const m4 = new THREE.Matrix4();
const n3 = new THREE.Matrix3();
const v = new THREE.Vector3();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const sc = new THREE.Vector3();
const c = new THREE.Color();
const c2 = new THREE.Color();

export type Vec3 = [number, number, number];
export type UvRect = [number, number, number, number]; // u0, v0, u1, v1

export class GeoBuilder {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];

  get vertexCount(): number { return this.pos.length / 3; }

  /** Append any geometry, transformed, tinted, with its UVs remapped into `rect`. */
  add(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number, rect?: UvRect, shade = 0): this {
    const base = this.pos.length / 3;
    const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), t = geo.getAttribute('uv');
    n3.getNormalMatrix(matrix);
    c.set(color);
    let minY = Infinity, maxY = -Infinity;
    if (shade) for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < minY) minY = y; if (y > maxY) maxY = y; }
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
      this.nor.push(v.x, v.y, v.z);
      if (rect && t) this.uv.push(rect[0] + t.getX(i) * (rect[2] - rect[0]), rect[1] + t.getY(i) * (rect[3] - rect[1]));
      else this.uv.push(0, 0);
      if (shade) {
        const f = 1 - shade * (1 - (p.getY(i) - minY) / Math.max(1e-6, maxY - minY));
        this.col.push(c.r * f, c.g * f, c.b * f);
      } else this.col.push(c.r, c.g, c.b);
    }
    const index = geo.getIndex();
    if (index) for (let i = 0; i < index.count; i++) this.idx.push(base + index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    return this;
  }

  /** Append a geometry that already has vertex colours (a baked Blender model), transformed by `matrix`. */
  addColoured(geo: THREE.BufferGeometry, matrix: THREE.Matrix4): this {
    const base = this.pos.length / 3;
    const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), k = geo.getAttribute('color');
    n3.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
      this.nor.push(v.x, v.y, v.z);
      this.uv.push(0, 0);
      this.col.push(k.getX(i), k.getY(i), k.getZ(i));
    }
    const index = geo.getIndex();
    if (index) for (let i = 0; i < index.count; i++) this.idx.push(base + index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    return this;
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, rotY = 0, rotX = 0, rotZ = 0): this {
    q.setFromEuler(e.set(rotX, rotY, rotZ, 'YXZ'));
    m4.compose(v.set(x, y, z), q, sc.set(w, h, d));
    return this.add(unitBox, m4.clone(), color);
  }

  /** Cylinder standing on its base centre unless rotated. y is the centre. */
  cyl(rTop: number, rBottom: number, h: number, x: number, y: number, z: number, color: number, seg = 8, rotX = 0, rotZ = 0, rotY = 0): this {
    const key = `${(rTop / (rBottom || 1e-6)).toFixed(3)}:${seg}`;
    let g = cylCache.get(key);
    if (!g) { g = new THREE.CylinderGeometry(rTop / (rBottom || 1), 1, 1, seg); cylCache.set(key, g); }
    q.setFromEuler(e.set(rotX, rotY, rotZ, 'YXZ'));
    const r = rBottom || rTop;
    m4.compose(v.set(x, y, z), q, sc.set(r, h, r));
    return this.add(g, m4.clone(), color);
  }

  ball(r: number, x: number, y: number, z: number, color: number, sy = 1, detail = 1, shade = 0, sx = 1, sz = 1): this {
    let g = ballCache.get(detail);
    if (!g) { g = new THREE.IcosahedronGeometry(1, detail); ballCache.set(detail, g); }
    m4.compose(v.set(x, y, z), q.identity(), sc.set(r * sx, r * sy, r * sz));
    return this.add(g, m4.clone(), color, undefined, shade);
  }

  /** An ellipsoid with its own three radii and a rotation (faces, shoes, anything that should not look like a ball). */
  ell(rx: number, ry: number, rz: number, x: number, y: number, z: number, color: number, rotX = 0, rotY = 0, rotZ = 0, detail = 2, shade = 0): this {
    let g = ballCache.get(detail);
    if (!g) { g = new THREE.IcosahedronGeometry(1, detail); ballCache.set(detail, g); }
    q.setFromEuler(e.set(rotX, rotY, rotZ, 'YXZ'));
    m4.compose(v.set(x, y, z), q, sc.set(rx, ry, rz));
    return this.add(g, m4.clone(), color, undefined, shade);
  }

  /** Four corners in counter-clockwise order as seen from the visible side. */
  quad(a: Vec3, b: Vec3, cc: Vec3, d: Vec3, color: number, rect?: UvRect, color2?: number): this {
    const base = this.pos.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    c.set(color);
    c2.set(color2 ?? color);
    const pts = [a, b, cc, d];
    const uvs = rect ? [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]] : [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let i = 0; i < 4; i++) {
      this.pos.push(pts[i][0], pts[i][1], pts[i][2]);
      this.nor.push(nx, ny, nz);
      this.uv.push(uvs[i][0], uvs[i][1]);
      const cc2 = i < 2 ? c : c2;   // bottom pair uses colour, top pair colour2
      this.col.push(cc2.r, cc2.g, cc2.b);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return this;
  }

  /** A thin tube between two points (frames, railings, branches). */
  tube(a: Vec3, b: Vec3, r: number, color: number, seg = 6): this {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    const key = `1.000:${seg}`;
    let g = cylCache.get(key);
    if (!g) { g = new THREE.CylinderGeometry(1, 1, 1, seg); cylCache.set(key, g); }
    q.setFromUnitVectors(v.set(0, 1, 0), sc.set(dx / len, dy / len, dz / len));
    m4.compose(v.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, sc.set(r, len, r));
    return this.add(g, m4.clone(), color);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
