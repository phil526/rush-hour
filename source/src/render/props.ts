// TEMPORARY placeholder geometry for obstacles and vehicles, built from simple
// shapes with vertex colours. Each builder returns one merged geometry with its
// origin on the road at the object's centre and its front towards -Z (the
// direction of travel), which is exactly the convention the Blender exports use,
// so a GLB can replace any of these one-for-one via the asset manifest.

import * as THREE from 'three';
import { GeoBuilder, type Vec3 } from './geo';

const C = {
  orange: 0xf2671b, white: 0xf4f1ea, red: 0xd0262c, wood: 0xb98a4e, woodDark: 0x8a6234, woodLight: 0xd3a868,
  metal: 0x8b9099, metalDark: 0x3a3e46, black: 0x17181c, yellow: 0xf2b81e, rubble: 0x8a8378, dirt: 0x6e4f36,
  gold: 0xe8b93a, busRed: 0xd5202a, glass: 0x1f2c3d, glassLight: 0x4b6a8c, tyre: 0x15161a, hub: 0xb9bcc4,
  taxi: 0x121317, chrome: 0xc9ced6, lampWarm: 0xfff0a8, tail: 0xff3b30, plateY: 0xf5d21f, net: 0x2f7f8f,
};

function wheel(b: GeoBuilder, x: number, z: number, r: number, w: number): void {
  b.cyl(r, r, w, x, r, z, C.tyre, 12, 0, Math.PI / 2);
  b.cyl(r * 0.55, r * 0.55, w + 0.02, x, r, z, C.hub, 8, 0, Math.PI / 2);
}

function stripedPlank(b: GeoBuilder, cx: number, y: number, z: number, w: number, h: number, alongZ = false): void {
  // white board with red diagonal bands on both faces
  if (alongZ) b.box(0.06, h, w, cx, y, z, C.white); else b.box(w, h, 0.06, cx, y, z, C.white);
  const n = Math.max(3, Math.round(w / 0.42));
  const step = w / n, slant = h * 0.6;
  for (let i = 0; i < n; i += 2) {
    const a0 = -w / 2 + i * step, a1 = a0 + step;
    for (const side of [1, -1]) {
      const o = 0.034 * side;
      const p = (u: number, v: number): Vec3 => alongZ ? [cx + o, y + v, z + u] : [cx + u, y + v, z + o];
      const lo0 = Math.max(-w / 2, a0 - slant / 2), lo1 = Math.min(w / 2, a1 - slant / 2);
      const hi0 = Math.max(-w / 2, a0 + slant / 2), hi1 = Math.min(w / 2, a1 + slant / 2);
      const A = p(lo0, -h / 2), B = p(lo1, -h / 2), Cc = p(hi1, h / 2), D = p(hi0, h / 2);
      // wind the quad so it faces outwards on each side
      const front = alongZ ? side > 0 : side > 0;
      if (alongZ ? !front : front) b.quad(A, B, Cc, D, C.red); else b.quad(B, A, D, Cc, C.red);
    }
  }
}

export function buildObstacle(id: string, variant: number): THREE.BufferGeometry {
  const b = new GeoBuilder();
  switch (id) {
    case 'cones':
      for (const x of [-0.75, 0, 0.75]) {
        b.box(0.4, 0.05, 0.4, x, 0.025, 0, C.black);
        b.cyl(0.045, 0.16, 0.66, x, 0.38, 0, C.orange, 10);
        b.cyl(0.085, 0.118, 0.17, x, 0.42, 0, C.white, 10);
      }
      break;
    case 'barrier':
      for (const x of [-0.98, 0.98]) {
        b.box(0.09, 0.95, 0.09, x, 0.47, 0.16, C.woodLight, 0, 0.32);
        b.box(0.09, 0.95, 0.09, x, 0.47, -0.16, C.woodLight, 0, -0.32);
      }
      stripedPlank(b, 0, 0.72, 0, 2.3, 0.4);
      b.box(2.1, 0.1, 0.05, 0, 0.3, 0, C.woodLight);
      break;
    case 'branch':
      b.tube([-1.15, 0.14, 0.1], [1.1, 0.3, -0.12], 0.13, 0x6b4a2e, 7);
      b.tube([0.1, 0.24, 0], [0.75, 0.46, 0.3], 0.07, 0x6b4a2e, 6);
      b.tube([-0.5, 0.2, 0.05], [-0.9, 0.44, -0.28], 0.06, 0x6b4a2e, 6);
      b.ball(0.26, 0.8, 0.44, 0.32, 0xe8862a, 0.8, 1, 0.3);
      b.ball(0.22, -0.92, 0.42, -0.3, 0xf2b632, 0.8, 1, 0.3);
      b.ball(0.2, 1.1, 0.34, -0.14, 0xd9541e, 0.8, 1, 0.3);
      break;
    case 'crates': {
      const cols = [C.wood, 0x2f6fb5, C.red];
      const crate = (x: number, y: number, z: number, s: number, col: number, r: number) => {
        b.box(s, s * 0.72, s, x, y, z, col, r);
        b.box(s + 0.03, 0.05, s + 0.03, x, y + s * 0.3, z, C.woodDark, r);
        b.box(s + 0.03, 0.05, s + 0.03, x, y - s * 0.28, z, C.woodDark, r);
      };
      crate(-0.5, 0.22, 0, 0.62, cols[variant % 3], 0.1);
      crate(0.42, 0.22, 0.05, 0.62, cols[(variant + 1) % 3], -0.2);
      crate(-0.05, 0.6, 0, 0.5, cols[(variant + 2) % 3], 0.35);
      break;
    }
    case 'drain':
      b.box(1.9, 0.06, 1.5, 0, 0.03, 0, C.metal);
      b.box(1.56, 0.02, 1.16, 0, 0.062, 0, 0x08090c);
      b.box(1.7, 0.03, 0.08, 0, 0.07, -0.56, C.metalDark); b.box(1.7, 0.03, 0.08, 0, 0.07, 0.56, C.metalDark);
      for (let i = -3; i <= 3; i++) b.box(0.06, 0.03, 1.16, i * 0.22, 0.08, 0, C.metalDark);
      b.box(1.2, 0.01, 0.5, 0.05, 0.075, 0.1, 0x3d6f9a);       // water glint below the bars
      break;
    case 'manhole':
      b.cyl(0.68, 0.68, 0.03, 0, 0.015, 0, C.metal, 16);
      b.cyl(0.58, 0.58, 0.02, 0, 0.032, 0, 0x06070a, 16);
      b.cyl(0.6, 0.6, 0.07, 0.42, 0.2, -0.38, 0x7a5646, 16, 0.35, 0.2);     // the cover, propped beside the hole
      b.cyl(0.36, 0.36, 0.08, 0.42, 0.21, -0.38, 0x5c4034, 12, 0.35, 0.2);
      break;
    case 'pothole':
      b.cyl(0.8, 0.8, 0.02, 0, 0.012, 0, 0x0b0c10, 9);
      b.cyl(0.55, 0.55, 0.02, 0.35, 0.014, 0.25, 0x0b0c10, 8);
      b.cyl(0.5, 0.5, 0.02, -0.38, 0.016, -0.2, 0x0b0c10, 7);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + variant;
        b.box(0.14, 0.08, 0.11, Math.cos(a) * 0.85, 0.04, Math.sin(a) * 0.62, C.rubble, a);
      }
      break;
    case 'scaffold': {
      for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.5]) {
        b.cyl(0.05, 0.05, 3.0, x, 1.5, z, C.metal, 6);
        b.box(0.22, 0.04, 0.22, x, 0.02, z, C.woodDark);
      }
      for (const z of [-0.5, 0.5]) { b.tube([-1.25, 1.26, z], [1.25, 1.26, z], 0.045, C.metal); b.tube([-1.25, 2.9, z], [1.25, 2.9, z], 0.045, C.metal); }
      for (const x of [-1.2, 1.2]) { b.tube([x, 1.26, -0.55], [x, 1.26, 0.55], 0.045, C.metal); b.tube([x, 2.9, -0.55], [x, 2.9, 0.55], 0.045, C.metal); }
      b.box(2.5, 0.09, 1.2, 0, 1.36, 0, C.wood);                   // deck boards
      // hazard edge facing the rider, and debris netting above
      for (let i = 0; i < 8; i++) b.box(2.5 / 8, 0.16, 0.05, -1.25 + (i + 0.5) * (2.5 / 8), 1.28, 0.62, i % 2 ? C.black : C.yellow);
      b.box(2.4, 1.4, 0.04, 0, 2.15, 0.5, C.net);
      b.box(2.4, 1.4, 0.04, 0, 2.15, -0.5, C.net);
      break;
    }
    case 'skip': {
      const y0 = 0.14, y1 = 1.36, col = C.yellow, dark = 0xc9951a;
      const bl = 1.2, tl = 1.7, bw = 0.72, tw = 0.95;   // half lengths / widths at bottom and top
      const p = (x: number, y: number, z: number): Vec3 => [x, y, z];
      b.quad(p(-bw, y0, bl), p(bw, y0, bl), p(tw, y1, tl), p(-tw, y1, tl), col);            // rear (towards the rider)
      b.quad(p(bw, y0, -bl), p(-bw, y0, -bl), p(-tw, y1, -tl), p(tw, y1, -tl), col);        // front
      b.quad(p(bw, y0, bl), p(bw, y0, -bl), p(tw, y1, -tl), p(tw, y1, tl), dark);           // right
      b.quad(p(-bw, y0, -bl), p(-bw, y0, bl), p(-tw, y1, tl), p(-tw, y1, -tl), dark);       // left
      b.box(tw * 2 + 0.08, 0.08, tl * 2 + 0.08, 0, y1, 0, 0xd9a51c);
      b.box(tw * 2 - 0.1, 0.06, tl * 2 - 0.1, 0, y1 + 0.03, 0, C.rubble);
      b.ball(0.5, -0.2, y1, 0.4, C.rubble, 0.45, 1, 0.2, 1.3, 1.6);
      b.ball(0.4, 0.3, y1, -0.6, C.dirt, 0.45, 1, 0.2, 1.2, 1.4);
      for (const x of [-tw - 0.02, tw + 0.02]) { b.box(0.07, 0.5, 0.12, x, 1.0, 0.9, C.metalDark); b.box(0.07, 0.5, 0.12, x, 1.0, -0.9, C.metalDark); }
      b.box(bw * 2, 0.14, 0.14, 0, 0.07, 0.8, C.metalDark); b.box(bw * 2, 0.14, 0.14, 0, 0.07, -0.8, C.metalDark);
      break;
    }
    case 'roadworks': {
      const hw = 1.08, hl = 1.7;
      for (const z of [-hl, hl]) {
        stripedPlank(b, 0, 0.95, z, hw * 2, 0.36);
        b.box(hw * 2, 0.08, 0.05, 0, 0.5, z, C.orange);
      }
      for (const x of [-hw, hw]) {
        stripedPlank(b, x, 0.95, 0, hl * 2, 0.36, true);
        b.box(0.05, 0.08, hl * 2, x, 0.5, 0, C.orange);
      }
      for (const x of [-hw, hw]) for (const z of [-hl, hl]) {
        b.box(0.1, 1.2, 0.1, x, 0.6, z, C.orange);
        b.box(0.34, 0.06, 0.34, x, 0.03, z, C.black);
        b.ball(0.09, x, 1.27, z, 0xffc93a, 1, 1);
      }
      b.cyl(0.9, 0.9, 0.02, 0, 0.012, 0, 0x0b0c10, 10);
      b.ball(0.6, 0.25, 0.1, -0.5, C.dirt, 0.6, 1, 0.3, 1.2, 1.2);
      b.box(0.08, 0.9, 0.08, -0.4, 0.45, 0.5, C.woodDark, 0, 0.5);     // a shovel left in the hole
      break;
    }
    case 'bollards':
      for (const x of [-0.8, 0, 0.8]) {
        b.cyl(0.1, 0.13, 0.86, x, 0.43, 0, C.black, 10);
        b.cyl(0.135, 0.135, 0.07, x, 0.82, 0, C.gold, 10);
        b.ball(0.12, x, 0.95, 0, C.gold, 0.9, 1);
        b.cyl(0.17, 0.17, 0.06, x, 0.03, 0, C.black, 10);
      }
      break;
    case 'stall': {
      const awn = [C.red, 0x2f8f5a, 0x2f6fb5][variant % 3];
      for (const x of [-1.05, 1.05]) for (const z of [-1.15, 1.15]) b.cyl(0.04, 0.04, 2.3, x, 1.15, z, C.metalDark, 6);
      for (let i = 0; i < 8; i++) b.box(2.4, 0.06, 2.6 / 8, 0, 2.38 + 0.02 * (i % 2), -1.3 + (i + 0.5) * (2.6 / 8), i % 2 ? C.white : awn);
      for (let i = 0; i < 8; i++) b.box(0.05, 0.3, 2.6 / 8, 1.2, 2.24, -1.3 + (i + 0.5) * (2.6 / 8), i % 2 ? C.white : awn);
      for (let i = 0; i < 8; i++) b.box(0.05, 0.3, 2.6 / 8, -1.2, 2.24, -1.3 + (i + 0.5) * (2.6 / 8), i % 2 ? C.white : awn);
      b.box(2.0, 0.08, 2.2, 0, 0.9, 0, C.wood);
      b.box(1.9, 0.8, 2.1, 0, 0.45, 0, 0x2a5a8c);
      const fruit = [0xe53935, 0xf2b632, 0x6fb53a, 0xf28a1b, 0x8a3fa0];
      for (let i = 0; i < 6; i++) {
        const z = -0.8 + (i % 3) * 0.8, x = i < 3 ? -0.45 : 0.45;
        b.box(0.7, 0.16, 0.62, x, 1.02, z, C.woodLight);
        b.ball(0.3, x, 1.1, z, fruit[(i + variant) % 5], 0.5, 1, 0.15, 1.05, 0.95);
      }
      break;
    }
    case 'ramp': {
      const hw = 1.15, hl = 1.6, h = 0.95;
      const p = (x: number, y: number, z: number): Vec3 => [x, y, z];
      b.quad(p(-hw, 0, hl), p(hw, 0, hl), p(hw, h, -hl), p(-hw, h, -hl), C.wood);           // riding surface
      b.quad(p(hw, 0, -hl), p(-hw, 0, -hl), p(-hw, h, -hl), p(hw, h, -hl), C.woodDark);     // back
      // sides (triangles written as degenerate quads)
      b.quad(p(hw, 0, hl), p(hw, 0, -hl), p(hw, h, -hl), p(hw, h, -hl), C.woodDark);
      b.quad(p(-hw, 0, -hl), p(-hw, 0, hl), p(-hw, h, -hl), p(-hw, h, -hl), C.woodDark);
      const slope = Math.atan2(h, hl * 2), len = Math.hypot(h, hl * 2);
      // plank lines
      for (let i = 1; i < 6; i++) {
        const t = i / 6, z = hl - t * hl * 2, y = t * h;
        b.box(hw * 2, 0.012, 0.035, 0, y + 0.012, z, C.woodDark, 0, slope);
      }
      // white chevrons pointing up the ramp
      for (const t of [0.34, 0.6]) {
        const z = hl - t * hl * 2, y = t * h + 0.02;
        for (const s of [-1, 1]) b.box(0.74, 0.012, 0.2, s * 0.3, y + 0.004, z, C.white, s * 0.62, slope);
      }
      b.box(hw * 2 + 0.06, 0.05, 0.1, 0, 0.03, hl, C.metalDark);
      void len;
      break;
    }
    case 'load': {
      // The City: a bundle of steel beams on a crane's hook, swinging low over the lane (duck under it).
      // TEMPORARY placeholder, like the rest of this file: a Blender model can take its place one for one.
      const steel = [0xb5482f, 0x8b9099, 0xb5482f][variant % 3];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const x = -0.9 + i * 0.6, y = 1.36 + j * 0.3;
        b.box(0.5, 0.05, 1.6, x, y - 0.11, 0, steel); b.box(0.5, 0.05, 1.6, x, y + 0.11, 0, steel); b.box(0.06, 0.2, 1.6, x, y, 0, steel);   // an I-beam
      }
      // hazard boards on the end the rider sees, and at the back
      for (const z of [0.82, -0.82]) for (let i = 0; i < 8; i++) b.box(2.5 / 8, 0.2, 0.04, -1.25 + (i + 0.5) * (2.5 / 8), 1.3, z, i % 2 ? C.black : C.yellow);
      // slings round the bundle, up to the hook, and the cable on up out of sight
      for (const z of [-0.55, 0.55]) {
        b.box(2.56, 0.05, 0.1, 0, 1.2, z, C.yellow); b.box(2.56, 0.05, 0.1, 0, 1.86, z, C.yellow);
        for (const x of [-1.27, 1.27]) { b.box(0.05, 0.7, 0.1, x, 1.53, z, C.yellow); b.tube([x, 1.86, z], [0, 3.3, 0], 0.025, C.metalDark); }
      }
      b.box(0.34, 0.5, 0.26, 0, 3.5, 0, C.yellow);                      // the hook block
      b.cyl(0.16, 0.16, 0.1, 0, 3.52, 0.15, C.metalDark, 10, Math.PI / 2);
      b.cyl(0.035, 0.035, 26, 0, 16.7, 0, C.metalDark, 5);
      break;
    }
    case 'pedicab': {
      // Soho: a pedicab touting for a fare at the kerb, all fur, fairy lights and a speaker. TEMPORARY placeholder.
      const fur = [0xff3fa4, 0x35e0ff, 0xffd23a][variant % 3], trim = [0x9b5cf0, 0xff3fa4, 0xff5a36][variant % 3];
      // three wheels: one in front, two under the bench
      b.cyl(0.34, 0.34, 0.06, 0, 0.34, -1.22, C.tyre, 14, 0, Math.PI / 2); b.cyl(0.2, 0.2, 0.07, 0, 0.34, -1.22, C.hub, 8, 0, Math.PI / 2);
      for (const x of [-0.66, 0.66]) { b.cyl(0.34, 0.34, 0.06, x, 0.34, 0.75, C.tyre, 14, 0, Math.PI / 2); b.cyl(0.2, 0.2, 0.07, x, 0.34, 0.75, C.hub, 8, 0, Math.PI / 2); }
      // frame, saddle and bars
      b.tube([0, 0.34, -1.22], [0, 1.05, -0.95], 0.035, trim); b.tube([0, 0.95, -0.95], [0, 0.6, 0.1], 0.04, trim); b.tube([0, 0.6, 0.1], [0, 0.34, 0.75], 0.04, trim);
      b.tube([-0.3, 1.08, -0.93], [0.3, 1.08, -0.93], 0.025, C.chrome);
      b.tube([0, 0.6, -0.2], [0, 0.98, -0.3], 0.03, trim); b.ell(0.13, 0.05, 0.2, 0, 1.0, -0.3, C.black, 0, 0, 0, 1);
      // the bench for two, under a furry canopy
      b.box(1.3, 0.14, 0.62, 0, 0.72, 0.72, fur); b.box(1.3, 0.62, 0.14, 0, 1.06, 1.02, fur);
      b.box(1.36, 0.36, 0.08, 0, 0.5, 0.42, trim);
      for (const x of [-0.66, 0.66]) { b.box(0.08, 0.4, 0.7, x, 0.86, 0.72, trim); b.cyl(0.025, 0.025, 1.0, x, 1.38, 1.04, C.chrome, 6); b.cyl(0.025, 0.025, 1.1, x, 1.36, 0.36, C.chrome, 6, 0.28); }
      b.box(1.46, 0.1, 1.1, 0, 1.88, 0.66, fur, 0, 0.1);
      for (let i = 0; i < 7; i++) b.ball(0.07, -0.66 + i * 0.22, 1.78, 0.12, i % 2 ? 0xfff0a8 : trim, 1, 1);           // fairy lights along the front of the canopy
      for (let i = 0; i < 5; i++) for (const x of [-0.73, 0.73]) b.ball(0.06, x, 1.8, 0.3 + i * 0.2, i % 2 ? trim : 0xfff0a8, 1, 1);
      // the speaker on the back, and a number plate that is not one
      b.box(0.5, 0.42, 0.3, 0, 0.62, 1.26, C.black); b.cyl(0.15, 0.15, 0.03, 0, 0.62, 1.42, 0x3a3e46, 12, Math.PI / 2); b.cyl(0.07, 0.07, 0.04, 0, 0.62, 1.43, C.chrome, 10, Math.PI / 2);
      b.box(0.5, 0.14, 0.03, 0, 0.3, 1.2, C.plateY);
      break;
    }
    case 'gutter':
      // a long ragged pool against the left-hand kerb
      b.cyl(1.15, 1.15, 0.012, -0.1, 0.012, 0, 0xffffff, 16);
      b.cyl(1.05, 1.05, 0.012, -0.15, 0.013, 1.5, 0xffffff, 14);
      b.cyl(1.0, 1.0, 0.012, -0.2, 0.013, -1.5, 0xffffff, 14);
      b.cyl(0.95, 0.95, 0.012, -0.1, 0.014, 2.8, 0xffffff, 14);
      b.cyl(0.9, 0.9, 0.012, -0.25, 0.014, -2.8, 0xffffff, 14);
      b.cyl(0.7, 0.7, 0.012, -0.35, 0.015, 3.85, 0xffffff, 12);
      b.cyl(0.65, 0.65, 0.012, -0.4, 0.015, -3.9, 0xffffff, 12);
      b.cyl(0.5, 0.5, 0.012, 0.6, 0.016, 0.8, 0xffffff, 10);
      b.cyl(0.42, 0.42, 0.012, 0.65, 0.016, -2.2, 0xffffff, 10);
      break;
    case 'puddle':
      b.cyl(1.0, 1.0, 0.012, 0, 0.012, 0, 0xffffff, 14);
      b.cyl(0.7, 0.7, 0.012, 0.55, 0.013, 0.7, 0xffffff, 12);
      b.cyl(0.62, 0.62, 0.012, -0.5, 0.014, -0.75, 0xffffff, 11);
      b.cyl(0.5, 0.5, 0.012, 0.3, 0.015, -0.95, 0xffffff, 10);
      break;
    default:
      b.box(1, 1, 1, 0, 0.5, 0, 0xff00ff);
  }
  return b.build();
}

// ------------------------------------------------------------------ vehicles

const CAR_COLOURS = [0x2f6fb5, 0xc9ccd2, 0x2f8f5a];
const VAN_STRIPES = [0xd0262c, 0x2f8f5a, 0x2f6fb5];

export function buildVehicle(kind: string, variant: number): THREE.BufferGeometry {
  const b = new GeoBuilder();
  // front of the vehicle is at -Z
  if (kind === 'bus') {
    const L = 10.5, W = 2.5, y0 = 0.38, top = 4.4;
    b.box(W, top - y0, L, 0, (top + y0) / 2, 0, C.busRed);
    b.box(W - 0.3, 0.1, L - 0.5, 0, top + 0.03, 0, 0xe9e6de);                    // pale roof
    b.box(W + 0.02, 0.1, L + 0.02, 0, 2.62, 0, 0xa3151d);                        // deck band
    for (const sx of [-1, 1]) {
      b.box(0.04, 0.82, L - 2.0, sx * (W / 2 + 0.01), 1.92, 0.3, C.glass);       // lower windows
      b.box(0.04, 0.8, L - 0.9, sx * (W / 2 + 0.01), 3.45, 0, C.glass);          // upper windows
      for (let z = -L / 2 + 1.4; z < L / 2 - 0.6; z += 1.5) b.box(0.05, 0.84, 0.09, sx * (W / 2 + 0.015), 3.45, z, C.busRed);
      for (let z = -L / 2 + 2.6; z < L / 2 - 1.4; z += 1.5) b.box(0.05, 0.86, 0.09, sx * (W / 2 + 0.015), 1.92, z, C.busRed);
      b.box(0.05, 0.5, 3.2, sx * (W / 2 + 0.012), 2.86, 0.6, 0xf4f1ea);          // advert panel
    }
    // front
    const f = -L / 2 - 0.01;
    b.box(W - 0.3, 1.1, 0.04, 0, 1.9, f, C.glassLight);
    b.box(W - 0.3, 0.85, 0.04, 0, 3.5, f, C.glassLight);
    b.box(1.3, 0.42, 0.05, 0, 2.78, f, 0x101216);                                // destination blind
    b.box(0.5, 0.26, 0.06, 0, 2.78, f - 0.005, C.plateY);                        // route number glow
    b.box(1.5, 0.34, 0.05, 0, 0.9, f, 0x8f1219);
    for (const x of [-0.92, 0.92]) b.ball(0.15, x, 0.95, f, C.lampWarm, 1, 1, 0, 1, 0.5);
    b.box(0.5, 0.12, 0.05, 0, 0.6, f, C.white);
    // rear
    const r = L / 2 + 0.01;
    b.box(W - 0.4, 0.8, 0.04, 0, 3.5, r, C.glass);
    b.box(W - 0.6, 0.7, 0.04, 0, 1.9, r, C.glass);
    for (const x of [-1.0, 1.0]) b.box(0.22, 0.34, 0.05, x, 1.1, r, C.tail);
    b.box(0.5, 0.12, 0.05, 0, 0.75, r, C.plateY);
    for (const z of [-L / 2 + 2.0, L / 2 - 2.4]) for (const x of [-W / 2 + 0.16, W / 2 - 0.16]) wheel(b, x, z, 0.5, 0.32);
  } else if (kind === 'taxi') {
    const L = 4.6, W = 1.85;
    b.box(W, 0.72, L, 0, 0.72, 0, C.taxi);                                       // lower body
    b.box(W - 0.06, 0.18, 1.25, 0, 1.15, -L / 2 + 0.72, C.taxi, 0, -0.08);       // bonnet
    b.box(W - 0.12, 0.74, 2.7, 0, 1.44, 0.45, C.taxi);                           // tall cabin
    b.box(W - 0.3, 0.06, 2.4, 0, 1.83, 0.45, 0x1c1d22);
    for (const sx of [-1, 1]) b.box(0.04, 0.46, 2.3, sx * (W / 2 - 0.05), 1.48, 0.45, C.glass);
    b.box(W - 0.32, 0.5, 0.05, 0, 1.5, -0.91, C.glassLight, 0, 0.25);            // windscreen
    b.box(W - 0.36, 0.42, 0.05, 0, 1.5, 1.81, C.glass);
    b.box(0.5, 0.16, 0.24, 0, 1.92, -0.5, 0xffb300);                             // TAXI light, lit
    const f = -L / 2 - 0.01;
    b.box(0.74, 0.42, 0.06, 0, 0.84, f, C.chrome);                               // grille
    for (let i = -2; i <= 2; i++) b.box(0.03, 0.4, 0.07, i * 0.14, 0.84, f - 0.004, 0x5c6068);
    for (const x of [-0.68, 0.68]) b.ball(0.14, x, 0.88, f, C.lampWarm, 1, 1, 0, 1, 0.5);
    b.box(W + 0.04, 0.14, 0.12, 0, 0.42, f, C.chrome);
    b.box(0.46, 0.11, 0.05, 0, 0.56, f - 0.03, C.white);
    const r = L / 2 + 0.01;
    for (const x of [-0.72, 0.72]) b.box(0.2, 0.2, 0.05, x, 0.86, r, C.tail);
    b.box(0.46, 0.11, 0.05, 0, 0.6, r, C.plateY);
    b.box(W + 0.04, 0.14, 0.12, 0, 0.42, r, C.chrome);
    for (const z of [-1.45, 1.4]) for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) wheel(b, x, z, 0.34, 0.24);
  } else if (kind === 'van') {
    const L = 5.4, W = 2.05, stripe = VAN_STRIPES[variant % 3];
    b.box(W, 1.85, 3.6, 0, 1.33, 0.9, 0xf2f2ee);                                 // load box
    b.box(W, 1.3, 1.9, 0, 1.05, -1.75, 0xf2f2ee);                                // cab
    b.box(W - 0.1, 0.5, 0.9, 0, 1.9, -1.35, 0xf2f2ee, 0, 0.5);
    b.box(W - 0.24, 0.62, 0.05, 0, 1.72, -2.22, C.glassLight, 0, 0.42);
    for (const sx of [-1, 1]) { b.box(0.04, 0.5, 0.9, sx * (W / 2 + 0.005), 1.6, -1.7, C.glass); b.box(0.04, 0.34, 3.5, sx * (W / 2 + 0.008), 1.15, 0.9, stripe); }
    const f = -L / 2 - 0.01;
    b.box(1.1, 0.26, 0.05, 0, 0.82, f, 0x33363d);
    for (const x of [-0.78, 0.78]) b.box(0.3, 0.2, 0.06, x, 0.9, f, C.lampWarm);
    b.box(W + 0.04, 0.16, 0.14, 0, 0.44, f, 0x33363d);
    const r = L / 2 + 0.01;
    b.box(0.03, 1.7, 0.03, 0, 1.33, r, 0xbdbdb8);
    for (const x of [-0.92, 0.92]) b.box(0.16, 0.5, 0.05, x, 1.0, r, C.tail);
    b.box(0.46, 0.11, 0.05, 0, 0.56, r, C.plateY);
    for (const z of [-1.7, 1.55]) for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) wheel(b, x, z, 0.36, 0.26);
  } else {
    const L = 4.1, W = 1.8, col = CAR_COLOURS[variant % 3];
    b.box(W, 0.62, L, 0, 0.64, 0, col);
    b.box(W - 0.16, 0.56, 2.2, 0, 1.2, 0.25, col);
    b.box(W - 0.3, 0.05, 2.0, 0, 1.49, 0.25, 0x22252b);
    for (const sx of [-1, 1]) b.box(0.04, 0.38, 1.95, sx * (W / 2 - 0.075), 1.22, 0.25, C.glass);
    b.box(W - 0.3, 0.46, 0.05, 0, 1.2, -0.88, C.glassLight, 0, 0.45);
    b.box(W - 0.3, 0.42, 0.05, 0, 1.2, 1.37, C.glass, 0, -0.3);
    const f = -L / 2 - 0.01;
    for (const x of [-0.62, 0.62]) b.box(0.34, 0.16, 0.06, x, 0.74, f, C.lampWarm);
    b.box(0.8, 0.14, 0.05, 0, 0.6, f, 0x22252b);
    b.box(0.46, 0.11, 0.05, 0, 0.44, f - 0.01, C.white);
    b.box(W + 0.04, 0.14, 0.1, 0, 0.4, f, 0x22252b);
    const r = L / 2 + 0.01;
    for (const x of [-0.66, 0.66]) b.box(0.3, 0.16, 0.05, x, 0.8, r, C.tail);
    b.box(0.46, 0.11, 0.05, 0, 0.58, r, C.plateY);
    b.box(W + 0.04, 0.14, 0.1, 0, 0.4, r, 0x22252b);
    for (const z of [-1.3, 1.25]) for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) wheel(b, x, z, 0.32, 0.22);
  }
  return b.build();
}
