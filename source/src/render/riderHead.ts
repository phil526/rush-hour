// TEMPORARY placeholder head for the rider, modelled in code after the ChatGPT
// character sheet (art/reference/ldnrush_concept_04_design_board.jpg):
// a round young face with big dark eyes, thick arched eyebrows, a button nose
// and a lopsided closed smile; loose black curls spilling out from under a red
// cap worn forwards with the peak tipped up. The face is on the -Z side.
//
// The skin is one sphere pushed into shape (cheeks, chin, brow, eye sockets,
// nose) so there are no visible joins; the curls are tapered curved tubes.
// The Blender character (ASSET_MANIFEST.md: LDN_Character_Rider01) replaces it.

import * as THREE from 'three';
import { GeoBuilder, type Vec3 } from './geo';

export const SKIN = 0xae683e, SKIN_D = 0x87492b, SKIN_L = 0xc27a4a;
const BLUSH = 0xb9553a, LIP = 0x9c5236, NOSE = 0xad683e, MOUTH = 0x3a1510, BROW = 0x17100c;
const HAIR = 0x1a1310, HAIR_M = 0x2a1d16, HAIR_L = 0x3b2a20;
const RED = 0xd0262c, RED_D = 0x9c1b21, RED_L = 0xe2433f, WHITE = 0xfbf8f0;

const RX = 0.156, RY = 0.186, RZ = 0.172;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const v = new THREE.Vector3(), w = new THREE.Vector3();

/** Soft lumps and hollows on the unit sphere: direction, angular width (radians), height (metres). */
const BUMPS: [number, number, number, number, number][] = [];
function bump(x: number, y: number, z: number, width: number, height: number, mirror = false): void {
  const l = Math.hypot(x, y, z);
  BUMPS.push([x / l, y / l, z / l, width, height]);
  if (mirror) BUMPS.push([-x / l, y / l, z / l, width, height]);
}
bump(0.5, -0.36, -0.79, 0.3, 0.017, true);      // cheeks
bump(0.385, 0.0, -0.92, 0.2, -0.012, true);     // eye sockets
bump(0.36, 0.34, -0.87, 0.22, 0.006, true);     // brow
bump(0, -0.5, -0.86, 0.24, 0.01);               // mouth area
bump(0, -0.84, -0.54, 0.26, 0.012);             // chin
bump(0, 0.5, -0.86, 0.4, 0.004);                // forehead
bump(0, -0.2, 1, 0.6, 0.008);                   // back of the skull

/** A point on the head for a direction on the unit sphere. Returns the cheek amount (for the blush). */
function shape(dx: number, dy: number, dz: number, out: THREE.Vector3): number {
  // the face narrows below the eyes to a small rounded chin; the jaw is shallower than the skull
  const low = smooth(0.1, -1, dy);
  const rx = RX * (1 - 0.2 * low * low - 0.05 * low), rz = RZ * (1 - 0.1 * low), ry = RY * (dy < 0 ? 0.88 : 1);
  let r = 0, cheek = 0;
  for (const b of BUMPS) {
    const dot = Math.min(1, dx * b[0] + dy * b[1] + dz * b[2]);
    const ang = Math.acos(dot);
    const k = Math.exp(-(ang * ang) / (2 * b[3] * b[3]));
    r += k * b[4];
    if (b[4] === 0.017) cheek += k;
  }
  out.set(dx * (rx + r), dy * (ry + r), dz * (rz + r));
  return cheek;
}

/** Where the face surface is for a given x and y (front of the head). */
export function onFace(x: number, y: number, lift = 0): Vec3 {
  let dx = x / RX, dy = y / RY;
  for (let i = 0; i < 6; i++) {
    const dz = -Math.sqrt(Math.max(0.01, 1 - dx * dx - dy * dy));
    shape(dx, dy, dz, v);
    dx += (x - v.x) / RX; dy += (y - v.y) / RY;
  }
  shape(dx, dy, -Math.sqrt(Math.max(0.01, 1 - dx * dx - dy * dy)), v);
  return [x, y, v.z - lift];
}

function skinGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 44, 30);
  g.rotateY(Math.PI / 2);                         // put the seam at the back, under the hair
  const pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(SKIN), dark = new THREE.Color(SKIN_D), light = new THREE.Color(SKIN_L), blush = new THREE.Color(BLUSH), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i), dy = pos.getY(i), dz = pos.getZ(i);
    const cheek = shape(dx, dy, dz, v);
    pos.setXYZ(i, v.x, v.y, v.z);
    // painted light: warmer and lighter on the front and top, deeper under the jaw and round the back
    c.copy(base);
    c.lerp(light, 0.45 * smooth(0.2, 1, -dz) * smooth(-0.6, 0.4, dy));
    c.lerp(dark, 0.55 * smooth(-0.35, -1, dy) + 0.3 * smooth(0.1, 1, dz));
    c.lerp(blush, Math.min(0.3, cheek * 0.3) * smooth(0, 0.6, -dz));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  // the sphere's seam and poles share positions but not normals: use the direction from the centre there
  const nor = g.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) {
    const u = g.getAttribute('uv').getX(i), vv = g.getAttribute('uv').getY(i);
    if (u < 0.001 || u > 0.999 || vv < 0.02 || vv > 0.98) { w.set(pos.getX(i) / RX, pos.getY(i) / RY, pos.getZ(i) / RZ).normalize(); nor.setXYZ(i, w.x, w.y, w.z); }
  }
  return g;
}

/** A curl: a curved tube that starts fat at the scalp and tapers to a point. */
function lock(b: GeoBuilder, p0: Vec3, p1: Vec3, p2: Vec3, r0: number, color: number, tip = 0.22): void {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p0), new THREE.Vector3(...p1), new THREE.Vector3(...p2));
  const SEG = 5, RAD = 5;
  const g = new THREE.TubeGeometry(curve, SEG, 1, RAD, false);
  const pos = g.getAttribute('position');
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    curve.getPointAt(t, v);
    // swell a little after the root, then taper
    const r = r0 * (tip + (1 - tip) * Math.sqrt(Math.max(0, 1 - t * t))) * (0.85 + 0.3 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5));
    for (let j = 0; j <= RAD; j++) {
      const k = i * (RAD + 1) + j;
      w.set(pos.getX(k), pos.getY(k), pos.getZ(k)).sub(v).multiplyScalar(r).add(v);
      pos.setXYZ(k, w.x, w.y, w.z);
    }
  }
  b.add(g, new THREE.Matrix4(), color);
  b.ball(r0 * 0.86, p0[0], p0[1], p0[2], color, 1, 0);
}

/** Repeatable "random" numbers so every build gives the same head of hair. */
function rnd(n: number): number { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

/** A point round the head: `a` = angle from the front (0 = face, pi = back of the head), at height y and radius r. */
const round = (a: number, y: number, r: number): Vec3 => [Math.sin(a) * r * 0.94, y, -Math.cos(a) * r + 0.012];

export interface RiderHead { group: THREE.Group; lids: THREE.Mesh; }

export function buildRiderHead(material: THREE.Material): RiderHead {
  const group = new THREE.Group();
  const mesh = (geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, material); m.castShadow = true; return m; };

  // ---- skin
  group.add(mesh(skinGeometry()));

  // ---- features
  const f = new GeoBuilder();
  f.cyl(0.056, 0.064, 0.11, 0, -0.185, 0.02, SKIN_D, 12);                       // neck
  for (const sx of [-1, 1]) {
    // ears
    f.ell(0.02, 0.046, 0.032, sx * 0.158, -0.012, 0.012, SKIN, 0, sx * 0.25, sx * -0.1, 2);
    f.ell(0.01, 0.028, 0.018, sx * 0.168, -0.014, 0.004, SKIN_D, 0, sx * 0.25, 0, 1);
    // eyes: big, dark and round, as on the sheet
    const ex = sx * 0.06, ey = -0.004, turn = sx * -0.24;
    const [, , ez] = onFace(ex, ey);
    f.ell(0.035, 0.038, 0.026, ex, ey, ez + 0.017, WHITE, 0, turn, 0, 2, 0.12);
    const ix = ex + sx * 0.0015, iy = ey - 0.001, iz = ez - 0.0015;
    f.ell(0.0245, 0.0265, 0.01, ix, iy, iz, 0x3d2412, 0, turn, 0, 2);            // iris
    f.ell(0.019, 0.0205, 0.009, ix, iy, iz - 0.0035, 0x24140a, 0, turn, 0, 2);   // darker towards the pupil
    f.ell(0.012, 0.013, 0.007, ix, iy, iz - 0.0065, 0x050506, 0, turn, 0, 2);    // pupil
    f.ball(0.0065, ix - 0.009, iy + 0.011, iz - 0.011, 0xffffff, 1, 2);          // the light catches both eyes on the same side
    f.ball(0.003, ix + 0.008, iy - 0.009, iz - 0.011, 0xffffff, 1, 1);
    // upper lash line: a fine arc over the eye
    const arc = new THREE.TorusGeometry(1, 0.085, 6, 16, Math.PI);
    f.add(arc, new THREE.Matrix4().compose(new THREE.Vector3(ex, ey - 0.003, ez + 0.001), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, turn, 0, 'YXZ')), new THREE.Vector3(0.0365, 0.04, 0.018)), BROW);
    // eyebrows: thick, dark and softly arched, fuller near the nose, as on the sheet
    const up = sx > 0 ? 0.004 : 0;
    lock(f, onFace(sx * 0.018, 0.043 + up, 0.003), onFace(sx * 0.062, 0.07 + up, 0.006), onFace(sx * 0.106, 0.04 + up, 0.002), 0.0118, BROW, 0.3);
    // nostril wings
    const nw = onFace(sx * 0.0145, -0.062);
    f.ell(0.0078, 0.007, 0.008, nw[0], nw[1], nw[2] - 0.0005, NOSE, 0, 0, 0, 2);
  }
  // a small round nose
  const nt = onFace(0, -0.056);
  f.ell(0.016, 0.014, 0.018, 0, -0.056, nt[2] - 0.005, NOSE, 0, 0, 0, 2);
  f.ell(0.0085, 0.017, 0.009, 0, -0.04, nt[2] + 0.0075, NOSE, -0.25, 0, 0, 2);               // bridge, barely raised
  // a closed, lopsided smile, as on the sheet
  const smile: Vec3[] = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12, x = -0.05 + t * 0.106;
    const y = -0.107 + Math.pow(Math.abs(t - 0.45) * 2, 2) * 0.015 + t * 0.009;      // his left corner sits higher
    smile.push(onFace(x, y, 0.002));
  }
  for (let k = 0; k < 12; k++) f.tube(smile[k], smile[k + 1], 0.0034, MOUTH, 5);
  for (const k of [0, 12]) f.ball(0.0034, smile[k][0], smile[k][1], smile[k][2], MOUTH, 1, 1);
  const ll = onFace(0.004, -0.1185);
  f.ell(0.027, 0.0075, 0.007, 0.004, -0.1185, ll[2] + 0.0035, LIP, 0, 0, 0.05, 2);           // lower lip
  group.add(mesh(f.build()));

  // ---- hair: short, loose black curls. A dark mass gives the shape, small hooked curls give the texture.
  const h = new GeoBuilder();
  h.ell(0.168, 0.17, 0.182, 0, 0.035, 0.03, HAIR, 0, 0, 0, 2);
  for (let i = 0; i < 13; i++) {                                    // the thick band of hair that shows below the cap
    const a = 1.15 + (i / 12) * (Math.PI * 2 - 2.3), back = smooth(1.4, 2.6, Math.min(a, Math.PI * 2 - a));
    h.ell(0.05, 0.062, 0.05, ...round(a, 0.012 - back * 0.03, 0.15 + back * 0.004), HAIR, 0, 0, 0, 1);
  }
  let n = 0;
  const tone = () => { const r = rnd(n * 3.3 + 1); return r < 0.4 ? HAIR : r < 0.8 ? HAIR_M : HAIR_L; };
  /** One small curl at angle a, height y: out from the head, then hooking round. */
  const curl = (a: number, y: number, r: number, size: number) => {
    const da = (rnd(n + 11) - 0.5) * 0.5, dy = -0.012 - rnd(n + 13) * 0.038 + (rnd(n + 17) < 0.25 ? 0.045 : 0);
    const out = 0.03 + rnd(n + 19) * 0.02;
    lock(h, round(a, y, r - 0.012), round(a + da * 0.25, y + dy * 0.2 + 0.012, r + out), round(a + da, y + dy, r + out * 0.55), size, tone(), 0.24);
    n++;
  };
  // sides and back, in four rows from under the cap down to the nape
  for (let row = 0; row < 4; row++) {
    const count = [19, 18, 15, 9][row];
    for (let i = 0; i < count; i++) {
      const span = row === 3 ? 1.9 : 1.05;                           // the lowest row is only at the back
      const a = span + ((i + (row % 2) * 0.5) / count) * (Math.PI * 2 - span * 2) + (rnd(n) - 0.5) * 0.1;
      const back = smooth(1.4, 2.6, Math.min(a, Math.PI * 2 - a));
      const y = 0.078 - row * 0.036 - back * row * 0.008 + (rnd(n + 2) - 0.5) * 0.014;
      const r = 0.176 + (row === 1 ? 0.012 : row === 2 ? 0.004 : 0) - (row === 3 ? 0.02 : 0) + (1 - back) * 0.004;
      curl(a, y, r, 0.021 + rnd(n + 5) * 0.007);
    }
  }
  // fringe: short curls spilling out under the peak, swept to his left, leaving the eyebrows clear
  for (let i = 0; i < 12; i++, n++) {
    const a = -0.98 + (i / 11) * 1.96 + (rnd(n) - 0.5) * 0.06;
    const edge = Math.abs(a) / 0.98;                                // longer towards the temples
    const len = 0.02 + rnd(n + 7) * 0.016 + edge * 0.014, sweep = 0.14 + rnd(n + 3) * 0.14;
    lock(h, round(a, 0.122, 0.15), round(a + sweep * 0.5, 0.118 - len * 0.3, 0.19), round(a + sweep, 0.118 - len, 0.172 + rnd(n + 9) * 0.008), 0.02 + rnd(n + 5) * 0.006, tone(), 0.26);
  }
  for (let i = 0; i < 7; i++, n++) {                                // a second, shorter layer curling the other way
    const a = -0.8 + (i / 6) * 1.6 + (rnd(n) - 0.5) * 0.1;
    lock(h, round(a, 0.128, 0.156), round(a - 0.06, 0.128, 0.198), round(a - 0.2, 0.108 + rnd(n + 2) * 0.012, 0.186), 0.018, tone(), 0.3);
  }
  // curls in front of the ears
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++, n++) {
    const a = sx * (1.0 + i * 0.07);
    lock(h, round(a, 0.075 - i * 0.03, 0.15), round(a - sx * 0.07, 0.06 - i * 0.03, 0.184), round(a - sx * 0.13, 0.035 - i * 0.03, 0.166), 0.018, tone(), 0.25);
  }
  group.add(mesh(h.build()));

  // ---- red cap, worn forwards and pushed back, with the peak tipped up and a touch askew
  const cap = new THREE.Group();
  const c = new GeoBuilder();
  const CX = 0.182, CY = 0.166, CZ = 0.196;
  const dome = new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  c.add(dome, new THREE.Matrix4().makeScale(CX, CY, CZ), RED, undefined, 0.25);
  c.ell(CX * 0.995, 0.016, CZ * 0.995, 0, 0.004, 0, RED_D, 0, 0, 0, 2);                       // sweatband edge
  c.ball(0.02, 0, CY + 0.003, 0, RED_D, 0.55, 2);                                             // button
  const onCap = (phi: number, al: number, lift = 1.004): Vec3 => [Math.sin(phi) * Math.cos(al) * CX * lift, Math.sin(al) * CY * lift, -Math.cos(phi) * Math.cos(al) * CZ * lift];
  for (let s = 0; s < 6; s++) {                                                               // six panel seams
    const phi = (s / 6) * Math.PI * 2 + Math.PI / 6;
    for (let k = 0; k < 8; k++) c.tube(onCap(phi, (k / 8) * 1.52), onCap(phi, ((k + 1) / 8) * 1.52), 0.003, RED_D, 4);
    c.ball(0.005, ...onCap(phi + Math.PI / 6, 1.05, 1.002), RED_D, 0.5, 0);                   // eyelets
  }
  // peak: a rounded visor, lighter on top, dark underneath
  c.ell(0.128, 0.01, 0.098, 0, 0.014, -0.205, RED_L, 0.06, 0, 0, 2);
  c.ell(0.123, 0.008, 0.093, 0, 0.006, -0.203, 0x6e1419, 0.06, 0, 0, 2);
  c.ell(0.128, 0.014, 0.03, 0, 0.012, -0.172, RED, 0, 0, 0, 2);                               // where the peak meets the crown
  // badge on the front panel
  const bd = onCap(0, 0.3, 1.0);
  c.ell(0.044, 0.03, 0.008, bd[0], bd[1], bd[2], 0x2b1b14, 0.36, 0, 0, 2);
  c.ell(0.03, 0.017, 0.008, bd[0], bd[1] + 0.0005, bd[2] - 0.002, 0xd9c9a8, 0.36, 0, 0, 2);
  c.ell(0.011, 0.01, 0.008, bd[0], bd[1] + 0.001, bd[2] - 0.004, RED_D, 0.36, 0, 0, 1);
  // the opening at the back with its strap: this is what the chase camera sees
  const op = onCap(Math.PI, 0.2, 1.0);
  c.ell(0.06, 0.05, 0.01, op[0], op[1], op[2], HAIR, -0.25, 0, 0, 2);
  c.box(0.15, 0.02, 0.012, 0, 0.012, 0.194, RED_D);
  c.box(0.03, 0.026, 0.016, 0, 0.012, 0.197, 0xb9bcc4);                                       // buckle
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) c.ball(0.0045, sx * (0.03 + k * 0.016), 0.012, 0.201, WHITE, 1, 0);
  cap.add(mesh(c.build()));
  cap.position.set(0, 0.088, 0.012);
  cap.rotation.set(0.17, 0.1, 0.05, 'YXZ');
  group.add(cap);

  // ---- eyelids, shown for a blink
  const lg = new GeoBuilder();
  for (const sx of [-1, 1]) { const [, , ez] = onFace(sx * 0.06, -0.004); lg.ell(0.038, 0.041, 0.028, sx * 0.06, -0.004, ez + 0.016, SKIN, 0, sx * -0.24, 0, 2); }
  const lids = new THREE.Mesh(lg.build(), material);
  lids.visible = false;
  group.add(lids);

  return { group, lids };
}
