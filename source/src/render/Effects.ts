// Lightweight effects: drifting autumn leaves around the rider and short
// particle bursts (coin sparkle, puddle splash, landing dust, knocks).
// Two draw calls in total; all particles are pooled.

import * as THREE from 'three';
import { Rng } from '../core/rng';
import type { Textures } from './Renderer';

const LEAF_COUNT = 70;
const BURST_MAX = 220;
const STREAKS = 72;
const DROPS = 64;            // chunky drops of water (the bus stop soaking and puddle splashes)
const MARKS = 150;          // pieces of tyre mark kept on the road before the oldest is reused
const LEAF_COLOURS = [0xf2a51e, 0xe8862a, 0xd9541e, 0xf2c12e, 0xc7b23a];

export class Effects {
  readonly group = new THREE.Group();
  private rng = new Rng(9);
  private drops: THREE.InstancedMesh;
  private dPos = new Float32Array(DROPS * 3);
  private dVel = new Float32Array(DROPS * 3);
  private dLife = new Float32Array(DROPS);
  private dSize = new Float32Array(DROPS);
  private dNext = 0;
  private dLive = 0;
  private dMat = new THREE.Matrix4();
  private leaves: THREE.Points;
  private leafPos: Float32Array;
  private leafVel: Float32Array;
  private bursts: THREE.Points;
  private bPos: Float32Array; private bCol: Float32Array; private bVel: Float32Array; private bLife: Float32Array; private bBase: Float32Array;
  private bNext = 0;
  private streaks: THREE.Mesh;
  private sPos: Float32Array;
  private sData: Float32Array;      // per streak: along, side, height, length
  private sMat: THREE.MeshBasicMaterial;
  private marks: THREE.Mesh;
  private mPos: Float32Array;
  private mNext = 0;
  enabled = true;
  /** Speed lines can be switched off in Settings for a calmer picture. */
  streaksOn = true;
  /** 0..1 how strongly the speed lines show (set every frame by the game). */
  rushAmount = 0;
  /** 0..1 blend towards the hot rush colour. */
  rushHeat = 0;

  constructor(tex: Textures) {
    this.leafPos = new Float32Array(LEAF_COUNT * 3);
    this.leafVel = new Float32Array(LEAF_COUNT * 3);
    const col = new Float32Array(LEAF_COUNT * 3);
    const c = new THREE.Color();
    for (let i = 0; i < LEAF_COUNT; i++) {
      c.set(this.rng.pick(LEAF_COLOURS));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      this.leafPos[i * 3 + 1] = -100;
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(this.leafPos, 3));
    lg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.leaves = new THREE.Points(lg, new THREE.PointsMaterial({ map: tex.leaf, size: 0.42, sizeAttenuation: true, vertexColors: true, transparent: true, alphaTest: 0.4 }));
    this.leaves.frustumCulled = false;
    this.group.add(this.leaves);

    this.bPos = new Float32Array(BURST_MAX * 3); this.bCol = new Float32Array(BURST_MAX * 3);
    this.bVel = new Float32Array(BURST_MAX * 3); this.bLife = new Float32Array(BURST_MAX); this.bBase = new Float32Array(BURST_MAX * 4);
    for (let i = 0; i < BURST_MAX; i++) this.bPos[i * 3 + 1] = -100;
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(this.bPos, 3));
    bg.setAttribute('color', new THREE.BufferAttribute(this.bCol, 3));
    this.bursts = new THREE.Points(bg, new THREE.PointsMaterial({ map: tex.glowWhite, size: 0.5, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.bursts.frustumCulled = false;
    this.group.add(this.bursts);

    // ---- water: solid pale-blue drops that fly in an arc, so a splash reads against a light pavement
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.88, depthWrite: false }), DROPS);
    this.drops.frustumCulled = false;
    this.dMat.makeScale(0, 0, 0);
    for (let i = 0; i < DROPS; i++) this.drops.setMatrixAt(i, this.dMat);
    this.drops.visible = false;
    this.group.add(this.drops);

    // ---- speed lines: thin bright streaks that tear past the rider at pace.
    // Each streak is two crossed quads, bright at the front and fading to nothing at the tail.
    this.sPos = new Float32Array(STREAKS * 8 * 3);
    this.sData = new Float32Array(STREAKS * 4);
    const sCol = new Float32Array(STREAKS * 8 * 3);
    const sIdx: number[] = [];
    for (let i = 0; i < STREAKS; i++) {
      this.sData[i * 4] = -100;
      for (let qd = 0; qd < 2; qd++) {
        const b = i * 8 + qd * 4;
        // verts 0,1 = tail (dark), 2,3 = head (bright)
        for (const k of [2, 3]) { sCol[(b + k) * 3] = 1; sCol[(b + k) * 3 + 1] = 1; sCol[(b + k) * 3 + 2] = 1; }
        sIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    sg.setIndex(sIdx);
    this.sMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.streaks = new THREE.Mesh(sg, this.sMat);
    this.streaks.frustumCulled = false;
    this.streaks.visible = false;
    this.streaks.renderOrder = 4;
    this.group.add(this.streaks);

    // ---- tyre marks: dark strips left on the road by a skidding back wheel
    this.mPos = new Float32Array(MARKS * 4 * 3);
    for (let i = 0; i < this.mPos.length; i += 3) this.mPos[i + 1] = -100;
    const mIdx: number[] = [];
    for (let i = 0; i < MARKS; i++) { const b = i * 4; mIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(this.mPos, 3));
    mg.setIndex(mIdx);
    this.marks = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x0d0d10, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.marks.frustumCulled = false;
    this.marks.renderOrder = 1;
    this.group.add(this.marks);
  }

  /** Lay one piece of tyre mark on the road between two points. */
  skidMark(x0: number, z0: number, x1: number, z1: number, y: number, width = 0.07): void {
    if (!this.enabled) return;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 0.01 || len > 4) return;
    const nx = (-dz / len) * width, nz = (dx / len) * width;
    const p = this.mPos;
    let o = this.mNext * 12; this.mNext = (this.mNext + 1) % MARKS;
    p[o++] = x0 - nx; p[o++] = y; p[o++] = z0 - nz;
    p[o++] = x0 + nx; p[o++] = y; p[o++] = z0 + nz;
    p[o++] = x1 - nx; p[o++] = y; p[o++] = z1 - nz;
    p[o++] = x1 + nx; p[o++] = y; p[o++] = z1 + nz;
    this.marks.geometry.getAttribute('position').needsUpdate = true;
  }

  /** Take every tyre mark off the road (a new run). */
  clearMarks(): void {
    for (let i = 0; i < this.mPos.length; i += 3) this.mPos[i + 1] = -100;
    this.marks.geometry.getAttribute('position').needsUpdate = true;
  }

  /** Throw out `count` particles from a point. */
  /**
   * Throw `count` drops of water from around one point so that they land around another `time` seconds later
   * (`scatter` = how loose the throw is, metres).
   */
  water(x: number, y: number, z: number, toX: number, toY: number, toZ: number, time: number, count: number, scatter = 0.5, size = 0.16): void {
    if (!this.enabled) return;
    const G = 16, r = () => (this.rng.next() - 0.5) * 2 * scatter;
    for (let n = 0; n < count; n++) {
      const i = this.dNext; this.dNext = (this.dNext + 1) % DROPS;
      const j = i * 3, t = time * (0.8 + this.rng.next() * 0.45);
      const px = x + r() * 0.5, py = y + this.rng.next() * 0.2, pz = z + r() * 0.5;
      this.dPos[j] = px; this.dPos[j + 1] = py; this.dPos[j + 2] = pz;
      this.dVel[j] = (toX + r() - px) / t; this.dVel[j + 1] = (toY + r() * 0.6 - py) / t + 0.5 * G * t; this.dVel[j + 2] = (toZ + r() - pz) / t;
      this.dLife[i] = t + 0.25;
      this.dSize[i] = size * (0.6 + this.rng.next() * 0.8);
    }
    this.dLive = Math.max(this.dLive, time * 1.25 + 0.3);
    this.drops.visible = true;
  }

  burst(x: number, y: number, z: number, colour: number, count: number, speed: number, up: number, life = 0.6): void {
    if (!this.enabled) return;
    const c = new THREE.Color(colour);
    for (let n = 0; n < count; n++) {
      const i = this.bNext; this.bNext = (this.bNext + 1) % BURST_MAX;
      const a = this.rng.next() * Math.PI * 2, r = speed * (0.4 + this.rng.next() * 0.6);
      this.bPos[i * 3] = x; this.bPos[i * 3 + 1] = y; this.bPos[i * 3 + 2] = z;
      this.bVel[i * 3] = Math.cos(a) * r; this.bVel[i * 3 + 1] = up * (0.5 + this.rng.next()); this.bVel[i * 3 + 2] = Math.sin(a) * r;
      this.bLife[i] = life * (0.6 + this.rng.next() * 0.4);
      this.bBase[i * 4] = c.r; this.bBase[i * 4 + 1] = c.g; this.bBase[i * 4 + 2] = c.b; this.bBase[i * 4 + 3] = this.bLife[i];
    }
  }

  update(dt: number, focus: THREE.Vector3, forwardX: number, forwardZ: number, speed: number): void {
    // ---- leaves: a loose cloud ahead of the rider, recycled as it is passed
    const lp = this.leafPos, lv = this.leafVel;
    for (let i = 0; i < LEAF_COUNT; i++) {
      const j = i * 3;
      const dx = lp[j] - focus.x, dz = lp[j + 2] - focus.z;
      const along = dx * forwardX + dz * forwardZ;
      if (lp[j + 1] < 0.02 || along < 3 || along > 75 || Math.abs(dx * forwardZ - dz * forwardX) > 16) {
        const a = 20 + this.rng.next() * 50 + (lp[j + 1] < -50 ? -20 * this.rng.next() : 0), side = (this.rng.next() - 0.5) * 22;
        lp[j] = focus.x + forwardX * a + forwardZ * side;
        lp[j + 2] = focus.z + forwardZ * a - forwardX * side;
        lp[j + 1] = 1 + this.rng.next() * 7;
        lv[j] = (this.rng.next() - 0.5) * 1.2; lv[j + 1] = -(0.5 + this.rng.next() * 0.9); lv[j + 2] = (this.rng.next() - 0.5) * 1.2;
      }
      const t = performance.now() * 0.001 + i;
      lp[j] += (lv[j] + Math.sin(t * 1.7) * 0.8) * dt;
      lp[j + 1] += lv[j + 1] * dt;
      lp[j + 2] += (lv[j + 2] + Math.cos(t * 1.3) * 0.8) * dt;
    }
    this.leaves.geometry.getAttribute('position').needsUpdate = true;

    // ---- speed lines
    const amount = this.enabled && this.streaksOn ? this.rushAmount : 0;
    this.streaks.visible = amount > 0.02;
    if (this.streaks.visible) {
      this.sMat.opacity = Math.min(1, amount * 0.85);
      this.sMat.color.setRGB(1, 1 - this.rushHeat * 0.35, 1 - this.rushHeat * 0.7);
      const sp = this.sPos, sd = this.sData;
      const rx = forwardZ, rz = -forwardX;     // across the road
      for (let i = 0; i < STREAKS; i++) {
        const j = i * 4;
        sd[j] -= speed * 1.25 * dt;
        if (sd[j] < -9) {
          sd[j] = 45 + this.rng.next() * 55;
          // keep the middle of the road clear so the lines frame the action rather than hide it
          const high = this.rng.next() < 0.3;
          sd[j + 1] = (this.rng.next() < 0.5 ? -1 : 1) * (high ? this.rng.next() * 9 : 3.2 + this.rng.next() * 6.5);
          sd[j + 2] = high ? 4.2 + this.rng.next() * 4 : 0.25 + this.rng.next() * 4.5;
          sd[j + 3] = 3 + this.rng.next() * 5;
        }
        const len = sd[j + 3] * (0.7 + amount * 1.3), w = 0.05 + amount * 0.04;
        const hx = focus.x + forwardX * sd[j] + rx * sd[j + 1], hz = focus.z + forwardZ * sd[j] + rz * sd[j + 1], y = sd[j + 2];
        const tx = hx + forwardX * len, tz = hz + forwardZ * len;      // tail is further up the road (it was there first)
        let o = i * 24;
        // flat quad
        sp[o++] = tx - rx * w; sp[o++] = y; sp[o++] = tz - rz * w;
        sp[o++] = tx + rx * w; sp[o++] = y; sp[o++] = tz + rz * w;
        sp[o++] = hx - rx * w; sp[o++] = y; sp[o++] = hz - rz * w;
        sp[o++] = hx + rx * w; sp[o++] = y; sp[o++] = hz + rz * w;
        // upright quad
        sp[o++] = tx; sp[o++] = y - w; sp[o++] = tz;
        sp[o++] = tx; sp[o++] = y + w; sp[o++] = tz;
        sp[o++] = hx; sp[o++] = y - w; sp[o++] = hz;
        sp[o++] = hx; sp[o++] = y + w; sp[o++] = hz;
      }
      this.streaks.geometry.getAttribute('position').needsUpdate = true;
    }

    // ---- bursts
    const bp = this.bPos, bv = this.bVel, bc = this.bCol;
    for (let i = 0; i < BURST_MAX; i++) {
      if (this.bLife[i] <= 0) continue;
      this.bLife[i] -= dt;
      const j = i * 3;
      if (this.bLife[i] <= 0) { bp[j + 1] = -100; continue; }
      bv[j + 1] -= 9 * dt;
      bp[j] += bv[j] * dt; bp[j + 1] += bv[j + 1] * dt; bp[j + 2] += bv[j + 2] * dt;
      const f = this.bLife[i] / this.bBase[i * 4 + 3];
      bc[j] = this.bBase[i * 4] * f; bc[j + 1] = this.bBase[i * 4 + 1] * f; bc[j + 2] = this.bBase[i * 4 + 2] * f;
    }
    this.bursts.geometry.getAttribute('position').needsUpdate = true;
    this.bursts.geometry.getAttribute('color').needsUpdate = true;

    // ---- water drops
    if (this.drops.visible) {
      this.dLive -= dt;
      const dp = this.dPos, dv = this.dVel, m = this.dMat;
      for (let i = 0; i < DROPS; i++) {
        const j = i * 3;
        if (this.dLife[i] > 0) {
          this.dLife[i] -= dt;
          dv[j + 1] -= 16 * dt;
          dp[j] += dv[j] * dt; dp[j + 1] += dv[j + 1] * dt; dp[j + 2] += dv[j + 2] * dt;
        }
        const k = this.dLife[i] > 0 && dp[j + 1] > 0.02 ? this.dSize[i] * Math.min(1, this.dLife[i] / 0.2) : 0;
        // stretched a little along the fall so a drop reads as water, not a ball
        m.makeScale(k, k * 1.5, k); m.setPosition(dp[j], dp[j + 1], dp[j + 2]);
        this.drops.setMatrixAt(i, m);
      }
      this.drops.instanceMatrix.needsUpdate = true;
      if (this.dLive <= 0) this.drops.visible = false;
    }
  }
}
