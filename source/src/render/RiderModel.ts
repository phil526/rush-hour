// The rider as a real 3D model: a skinned mesh generated from the ChatGPT
// character sheet (see tools/rider3d/README.md), posed every frame onto the
// bike. The model has an ordinary humanoid skeleton and no animation clips;
// riding is done here with two-bone IK (feet to the pedals, hands to the
// grips), a leaning spine and a turning head, so it follows the bike exactly
// as the code-made placeholder did.
//
// All the maths is done in "rider space": the bike's own space, front at -Z,
// up +Y, metres. The skeleton's bones are walked by hand (a couple of dozen
// matrices) so that nothing depends on when Three.js updates world matrices.

import * as THREE from 'three';

/** Bones the rig needs, and the names generated rigs use for them. */
const WANTED: Record<string, RegExp> = {
  hips: /^(hips|pelvis)$/i,
  spine: /^spine$/i, spine1: /^spine0?1$/i, spine2: /^spine0?2$/i,
  neck: /^neck$/i, head: /^head$/i,
  lThigh: /^left(upleg|thigh)$/i, lShin: /^left(leg|shin|calf)$/i, lFoot: /^leftfoot$/i, lToe: /^lefttoe(base)?$/i,
  rThigh: /^right(upleg|thigh)$/i, rShin: /^right(leg|shin|calf)$/i, rFoot: /^rightfoot$/i, rToe: /^righttoe(base)?$/i,
  lClav: /^leftshoulder$/i, lUpper: /^left(arm|upperarm)$/i, lFore: /^leftfore?arm$/i, lHand: /^lefthand$/i,
  rClav: /^rightshoulder$/i, rUpper: /^right(arm|upperarm)$/i, rFore: /^rightfore?arm$/i, rHand: /^righthand$/i,
};

export interface RiderPose {
  /** Where the hip joint centre sits, and how far the body leans forward (radians, positive = forward). */
  hip: THREE.Vector3; lean: number;
  /** Ankle targets, left then right. */
  ankles: [THREE.Vector3, THREE.Vector3];
  /** Toes point down by this much (radians), left then right. */
  footPitch: [number, number];
  /** Where the palms go, left then right. */
  grips: [THREE.Vector3, THREE.Vector3];
  /** Head turn to the rider's left (radians), nod down, and tilt. */
  headYaw: number; headPitch: number; headRoll: number;
  /** The whole body tips sideways from the hips by this much (radians, positive = to his left). Used by the passenger. */
  roll?: number;
  /** Raise an arm in a wave instead of reaching for its grip: 0 = no, 1 = fully up. Left then right. Used by the passenger. */
  wave?: [number, number];
  /** False for someone seen from the waist up (a driver at a window): the legs are left alone. See `hideLegs`. */
  legs?: boolean;
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const m1 = new THREE.Matrix4();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

export class RiderModel {
  /** Add this to the rider group. */
  readonly group = new THREE.Group();
  readonly ok: boolean;
  /** Lengths in rider space (measured on his left side), for whoever sets the targets. */
  thigh = 0.4; shin = 0.4; upperArm = 0.25; foreArm = 0.25; hipWidth = 0.1; shoulderWidth = 0.18; spineLength = 0.5; ankleHeight = 0.08;
  readonly triangles: number;

  private bones: THREE.Bone[] = [];
  private parent: number[] = [];
  private restP: THREE.Vector3[] = []; private restQ: THREE.Quaternion[] = [];
  private mat: THREE.Matrix4[] = []; private rot: THREE.Quaternion[] = [];
  private prefix = new THREE.Matrix4(); private prefixQ = new THREE.Quaternion(); private prefixInv = new THREE.Matrix4();
  private idx: Record<string, number> = {};
  private restRot: Record<string, THREE.Quaternion> = {};

  /**
   * `scene` is the loaded GLB scene (the model standing, facing +Z, feet on the ground).
   * `legLength` is how long hip-to-ankle should be in the game, which sets the scale;
   * with `fit` 'spine' it is how long hip-to-shoulder should be instead (for someone whose legs are never seen).
   */
  constructor(scene: THREE.Object3D, texture: THREE.Texture | null, legLength: number, fit: 'legs' | 'spine' = 'legs') {
    let skinned: THREE.SkinnedMesh | null = null, tris = 0;
    scene.traverse(o => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
      if (m.isSkinnedMesh && !skinned) skinned = m;
      m.castShadow = true;
      m.frustumCulled = false;             // the bones move it well away from its rest box
      const old = m.material as THREE.MeshStandardMaterial;
      // matte and unlit-ish, to sit with the rest of the game's flat-shaded look
      m.material = new THREE.MeshLambertMaterial({ map: texture ?? old.map ?? null, color: 0xffffff });
    });
    this.triangles = tris;
    const sk = skinned as THREE.SkinnedMesh | null;
    if (!sk) { this.ok = false; return; }

    // the model faces +Z; the game's front is -Z
    this.group.add(scene);
    scene.rotation.y = Math.PI;

    // bones in parent-before-child order
    const order: THREE.Bone[] = [];
    const rootBones = sk.skeleton.bones.filter(b => !(b.parent as THREE.Bone)?.isBone);
    const walk = (b: THREE.Object3D) => { if ((b as THREE.Bone).isBone) order.push(b as THREE.Bone); for (const c of b.children) walk(c); };
    rootBones.forEach(walk);
    this.bones = order;
    for (const b of order) {
      this.parent.push(order.indexOf(b.parent as THREE.Bone));
      this.restP.push(b.position.clone()); this.restQ.push(b.quaternion.clone());
      this.mat.push(new THREE.Matrix4()); this.rot.push(new THREE.Quaternion());
    }
    for (const key of Object.keys(WANTED)) {
      const i = order.findIndex(b => WANTED[key].test(b.name.replace(/[^a-z0-9]/gi, '').replace(/^mixamorig/i, '')));
      if (i >= 0) this.idx[key] = i;
    }
    const need = ['hips', 'head', 'lThigh', 'lShin', 'lFoot', 'rThigh', 'rShin', 'rFoot', 'lUpper', 'lFore', 'lHand', 'rUpper', 'rFore', 'rHand'];
    this.ok = need.every(k => this.idx[k] !== undefined);
    if (!this.ok) return;

    // measure the standing model at scale 1, then scale it to the game's leg length
    this.setPrefix(order[0]);
    this.fk();
    const P = (k: string, out = new THREE.Vector3()) => out.setFromMatrixPosition(this.mat[this.idx[k]]);
    const raw = fit === 'spine' ? P('lUpper').y - P('lThigh').y : P('lThigh').distanceTo(P('lShin')) + P('lShin').distanceTo(P('lFoot'));
    scene.scale.setScalar(legLength / raw);
    this.setPrefix(order[0]);
    this.fk();
    this.thigh = P('lThigh').distanceTo(P('lShin')); this.shin = P('lShin').distanceTo(P('lFoot'));
    this.upperArm = P('lUpper').distanceTo(P('lFore')); this.foreArm = P('lFore').distanceTo(P('lHand'));
    this.hipWidth = Math.abs(P('lThigh').x - P('rThigh').x) / 2;
    this.shoulderWidth = Math.abs(P('lUpper').x - P('rUpper').x) / 2;
    this.spineLength = P('lUpper').y - P('lThigh').y;
    // the model stands on the ground (y = 0) in its rest pose, so the ankle's height is simply its rest height
    this.ankleHeight = P('lFoot').y;
    for (const k of Object.keys(this.idx)) this.restRot[k] = this.rot[this.idx[k]].clone();
  }

  /** Shrink the legs to nothing at the hips, for someone who leans out of a window: nothing can poke through the door. */
  hideLegs(): void {
    if (!this.ok) return;
    for (const k of ['lThigh', 'rThigh']) this.bones[this.idx[k]].scale.setScalar(0.001);
  }

  /** The fixed transform from rider space down to the skeleton's root bone's parent. */
  private setPrefix(rootBone: THREE.Bone): void {
    this.prefix.identity();
    const chain: THREE.Object3D[] = [];
    for (let o = rootBone.parent; o && o !== this.group; o = o.parent) chain.unshift(o);
    for (const o of chain) { o.updateMatrix(); this.prefix.multiply(o.matrix); }
    this.prefix.decompose(v1, this.prefixQ, v2);
    this.prefixInv.copy(this.prefix).invert();
  }

  /** Rider-space matrix and rotation of every bone, from the bones' current local transforms. */
  private fk(from = 0): void {
    for (let i = from; i < this.bones.length; i++) {
      const b = this.bones[i], p = this.parent[i];
      m1.compose(b.position, b.quaternion, b.scale);
      if (p < 0) { this.mat[i].multiplyMatrices(this.prefix, m1); this.rot[i].multiplyQuaternions(this.prefixQ, b.quaternion); }
      else { this.mat[i].multiplyMatrices(this.mat[p], m1); this.rot[i].multiplyQuaternions(this.rot[p], b.quaternion); }
    }
  }

  private pos(key: string, out: THREE.Vector3): THREE.Vector3 { return out.setFromMatrixPosition(this.mat[this.idx[key]]); }

  /** Give a bone a rotation expressed in rider space. */
  private setRot(key: string, q: THREE.Quaternion): void {
    const i = this.idx[key], p = this.parent[i];
    q2.copy(p < 0 ? this.prefixQ : this.rot[p]).invert();
    this.bones[i].quaternion.multiplyQuaternions(q2, q);
    this.fk(i);
  }

  /** Turn a bone (from where it is now) by a rider-space rotation. */
  private turn(key: string, by: THREE.Quaternion): void {
    q3.multiplyQuaternions(by, this.rot[this.idx[key]]);
    this.setRot(key, q3);
  }

  /** Swing a bone so that its child lies in the given direction from it. */
  private aim(key: string, child: string, target: THREE.Vector3): void {
    this.pos(key, v1); this.pos(child, v2);
    v2.sub(v1).normalize();
    v3.subVectors(target, v1).normalize();
    q1.setFromUnitVectors(v2, v3);
    this.turn(key, q1);
  }

  /** Two-bone IK: bend `a`-`b` so that `c` reaches the target, the middle joint leaning towards `pole`. */
  private reach(a: string, b: string, c: string, target: THREE.Vector3, pole: THREE.Vector3): void {
    const root = this.pos(a, new THREE.Vector3());
    // measured here, not taken from the other side: generated rigs are not perfectly symmetrical
    const l1 = root.distanceTo(this.pos(b, v1)), l2 = v1.distanceTo(this.pos(c, v2));
    const d = v4.subVectors(target, root);
    const dist = Math.min(Math.max(d.length(), 0.001), l1 + l2 - 0.002);
    d.normalize();
    const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const side = new THREE.Vector3().copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const mid = new THREE.Vector3().copy(root).addScaledVector(d, along).addScaledVector(side, h);
    const end = new THREE.Vector3().copy(root).addScaledVector(d, dist);
    this.aim(a, b, mid);
    this.aim(b, c, end);
  }

  pose(t: RiderPose): void {
    if (!this.ok) return;
    for (let i = 0; i < this.bones.length; i++) { this.bones[i].position.copy(this.restP[i]); this.bones[i].quaternion.copy(this.restQ[i]); }
    this.fk();

    // pelvis: tip it forward by part of the lean, then put the hip joints' midpoint on the target
    const lean = t.lean;
    q1.setFromAxisAngle(X, -lean * 0.45);
    this.turn('hips', q1);
    const share = this.idx.spine2 !== undefined ? 3 : this.idx.spine1 !== undefined ? 2 : 1;
    for (const k of ['spine', 'spine1', 'spine2']) {
      if (this.idx[k] === undefined) continue;
      q1.setFromAxisAngle(X, (-lean * 0.55) / share);
      this.turn(k, q1);
    }
    if (t.roll) this.turn('hips', q1.setFromAxisAngle(Z, t.roll));
    const hi = this.idx.hips;
    this.pos('lThigh', v1).add(this.pos('rThigh', v2)).multiplyScalar(0.5);
    v3.subVectors(t.hip, v1);                                    // how far to move, in rider space
    v1.setFromMatrixPosition(this.mat[hi]).add(v3);              // new rider-space position of the hips bone
    const p = this.parent[hi];
    m1.copy(p < 0 ? this.prefix : this.mat[p]).invert();
    this.bones[hi].position.copy(v1.applyMatrix4(m1));
    this.fk();

    // head: undo the body's lean so he looks where he is going, then turn and nod
    q1.setFromAxisAngle(X, t.headPitch).premultiply(q2.setFromAxisAngle(Y, t.headYaw)).multiply(q3.setFromAxisAngle(Z, t.headRoll));
    if (this.idx.neck !== undefined) {
      q2.slerpQuaternions(this.rot[this.idx.neck], this.restRot.neck, 0.5);
      this.setRot('neck', q2.clone());
    }
    q3.multiplyQuaternions(q1, this.restRot.head);
    this.setRot('head', q3.clone());

    for (let s = 0; s < 2; s++) {
      const L = s === 0, sx = L ? -1 : 1;
      // legs
      const thigh = L ? 'lThigh' : 'rThigh', shin = L ? 'lShin' : 'rShin', foot = L ? 'lFoot' : 'rFoot';
      if (t.legs !== false) {
        this.reach(thigh, shin, foot, t.ankles[s], new THREE.Vector3(sx * 0.35, 0.25, -1));
        q1.setFromAxisAngle(X, t.footPitch[s]);
        q3.multiplyQuaternions(q1, this.restRot[foot]);
        this.setRot(foot, q3.clone());
      }
      // arms
      const upper = L ? 'lUpper' : 'rUpper', fore = L ? 'lFore' : 'rFore', hand = L ? 'lHand' : 'rHand';
      const wave = t.wave ? t.wave[s] : 0;
      if (wave > 0.001) {
        // an arm in the air: the hand goes up and out from the shoulder, elbow out to the side, fingers up
        const up = this.pos(upper, new THREE.Vector3());
        const len = up.distanceTo(this.pos(fore, v1)) + v1.distanceTo(this.pos(hand, v2));
        const target = new THREE.Vector3(up.x + sx * len * 0.5, up.y + len * 0.78, up.z - len * 0.12).lerp(t.grips[s], 1 - wave);
        this.reach(upper, fore, hand, target, new THREE.Vector3(sx * 1, -0.3, 0.2));
        this.pos(fore, v1); this.pos(hand, v2);
        v2.sub(v1).normalize();
        v3.set(sx * 0.1, 1, -0.1).normalize();
        this.turn(hand, q1.setFromUnitVectors(v2, v3).clone());
        continue;
      }
      this.reach(upper, fore, hand, t.grips[s], new THREE.Vector3(sx * 1, -0.7, 0.45));
      // the hand drapes over the grip: fingers forward and down, rather than straight on from the forearm
      this.pos(fore, v1); this.pos(hand, v2);
      v2.sub(v1).normalize();
      v3.set(sx * -0.12, -0.62, -1).normalize();
      this.turn(hand, q1.setFromUnitVectors(v2, v3).clone());
    }
  }

  /** Rider-space position of a named joint after the last pose (for tests and tools). */
  joint(key: string, out = new THREE.Vector3()): THREE.Vector3 { return this.idx[key] === undefined ? out.set(0, 0, 0) : this.pos(key, out); }
}
