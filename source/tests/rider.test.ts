// The 3D rider's posing maths, checked on a small stand-in skeleton with the
// same bone names and layout as the generated model (no GLB or WebGL needed).

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RiderModel, type RiderPose } from '../src/render/RiderModel';

/** A standing figure facing +Z with its left side at +X, in centimetres under a 0.01 armature, like the real file. */
function standIn(): THREE.Object3D {
  const bone = (name: string, x: number, y: number, z: number, parent?: THREE.Bone) => {
    const b = new THREE.Bone();
    b.name = name; b.position.set(x, y, z);
    parent?.add(b);
    return b;
  };
  const hips = bone('Hips', 0, 84, 4);
  const s2 = bone('Spine02', 0, 9.5, 0, hips), s1 = bone('Spine01', 0, 9.5, 0, s2), s0 = bone('Spine', 0, 9.8, 0, s1);
  const neck = bone('neck', 0, 5.7, 0, s0), head = bone('Head', 0, 8.3, 0, neck);
  bone('head_end', 0, 21, 0, head);
  for (const [side, sx] of [['Left', 1], ['Right', -1]] as const) {
    const clav = bone(`${side}Shoulder`, sx * 3, 1.5, 0, s0);
    const arm = bone(`${side}Arm`, sx * 12, 0, 0, clav);
    const fore = bone(`${side}ForeArm`, sx * (sx > 0 ? 13 : 14), -13, 0, arm);       // arms out and down: an A-pose
    bone(`${side}Hand`, sx * 13, -13, 0, fore);
    const thigh = bone(`${side}UpLeg`, sx * 8.2, -7.4, 0, hips);
    const shin = bone(`${side}Leg`, 0, -30, 0.5, thigh);
    const foot = bone(`${side}Foot`, 0, sx > 0 ? -34 : -32, -0.5, shin);   // generated rigs are a little lopsided: so is this one
    bone(`${side}ToeBase`, 0, -6, 12, foot);
  }
  const bones: THREE.Bone[] = [];
  hips.traverse(o => bones.push(o as THREE.Bone));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.1, 0, 0, 0, 0.1, 0], 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
  const armature = new THREE.Group();
  armature.scale.setScalar(0.01);
  armature.add(mesh, hips);
  armature.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  const scene = new THREE.Group();
  scene.add(armature);
  return scene;
}

function ridingPose(): RiderPose {
  return {
    hip: new THREE.Vector3(0, 0.885, 0.25), lean: 0.84,
    ankles: [new THREE.Vector3(-0.14, 0.3, 0.2), new THREE.Vector3(0.14, 0.52, 0.12)],
    footPitch: [0.1, -0.1],
    grips: [new THREE.Vector3(-0.3, 1.095, -0.28), new THREE.Vector3(0.3, 1.095, -0.28)],
    headYaw: -0.3, headPitch: 0, headRoll: 0,
  };
}

describe('3D rider posing', () => {
  it('finds the skeleton and scales it to the leg length asked for', () => {
    const m = new RiderModel(standIn(), null, 0.69);
    expect(m.ok).toBe(true);
    expect(m.thigh + m.shin).toBeCloseTo(0.69, 3);
    expect(m.upperArm).toBeGreaterThan(0.15);
    expect(m.ankleHeight).toBeGreaterThan(0.03);
  });

  it('refuses a model without a usable skeleton', () => {
    const empty = new THREE.Group();
    empty.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
    expect(new RiderModel(empty, null, 0.69).ok).toBe(false);
  });

  it('puts the hips, feet and hands on their targets', () => {
    const m = new RiderModel(standIn(), null, 0.69);
    const pose = ridingPose();
    m.pose(pose);
    const mid = m.joint('lThigh').add(m.joint('rThigh')).multiplyScalar(0.5);
    expect(mid.distanceTo(pose.hip)).toBeLessThan(0.002);
    // his left is the game's -X side
    expect(m.joint('lThigh').x).toBeLessThan(0);
    expect(m.joint('lFoot').distanceTo(pose.ankles[0])).toBeLessThan(0.001);
    expect(m.joint('rFoot').distanceTo(pose.ankles[1])).toBeLessThan(0.001);
    expect(m.joint('lHand').distanceTo(pose.grips[0])).toBeLessThan(0.001);
    expect(m.joint('rHand').distanceTo(pose.grips[1])).toBeLessThan(0.001);
  });

  it('keeps every limb its own length, with knees forward and elbows down', () => {
    const m = new RiderModel(standIn(), null, 0.69);
    m.pose(ridingPose());
    expect(m.joint('lThigh').distanceTo(m.joint('lShin'))).toBeCloseTo(m.thigh, 3);
    expect(m.joint('lShin').distanceTo(m.joint('lFoot'))).toBeCloseTo(m.shin, 3);
    expect(m.joint('lUpper').distanceTo(m.joint('lFore'))).toBeCloseTo(m.upperArm, 3);
    expect(m.joint('rUpper').distanceTo(m.joint('rFore'))).toBeGreaterThan(m.upperArm);     // his right arm is the longer one
    for (const s of ['l', 'r']) {
      const hip = m.joint(`${s}Thigh`), knee = m.joint(`${s}Shin`);
      expect(knee.z).toBeLessThan(hip.z);                                   // forward is -Z
      const sh = m.joint(`${s}Upper`), el = m.joint(`${s}Fore`), hand = m.joint(`${s}Hand`);
      expect(el.y).toBeLessThan((sh.y + hand.y) / 2 + 0.02);
    }
  });

  it('leans forward, and gives the same pose every frame', () => {
    const m = new RiderModel(standIn(), null, 0.69);
    const pose = ridingPose();
    m.pose(pose);
    const shoulder = m.joint('lUpper').clone(), hip = m.joint('lThigh').clone(), hand = m.joint('rHand').clone();
    expect(shoulder.z).toBeLessThan(hip.z - 0.15);                          // shoulders well ahead of the hips
    for (let i = 0; i < 5; i++) m.pose(pose);
    expect(m.joint('rHand').distanceTo(hand)).toBeLessThan(1e-6);
    // a target out of reach stretches the arm towards it without blowing up
    pose.grips[1].set(0.3, 1.2, -2);
    m.pose(pose);
    const reach = m.joint('rUpper').distanceTo(m.joint('rHand'));
    expect(reach).toBeLessThanOrEqual(m.upperArm + m.foreArm + 0.02);
    expect(Number.isFinite(m.joint('rHand').x)).toBe(true);
  });
});
