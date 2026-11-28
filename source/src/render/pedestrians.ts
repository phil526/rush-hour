// Pedestrians for the zebra crossings: eight characters with swinging legs and
// arms, a fist to shake and a comic shout bubble.
//
// The people themselves are Blender models (assets/models/ldn_pedestrian_*.glb,
// built by tools/blender/make_pedestrians.py from art sheet 13). Each model has
// five parts (body, two legs, two arms) whose origins are the joints, and this
// file turns them. The code-made people below are the fallback when a model has
// not loaded or 3D models are switched off in Settings.

import * as THREE from 'three';
import type { Pedestrian, PedestrianType } from '../world/PedestrianManager';
import type { AssetManager } from './AssetManager';
import { makeAngerTexture, makeBubbleTexture } from './extras';
import { GeoBuilder } from './geo';

/** What people on a crossing shout at a BMX going through it. */
export const PED_SHOUTS = ['OI! YOU!', 'WATCH IT!', 'ARE YOU BLIND?!', "IT'S A ZEBRA!", 'SLOW DOWN!', 'MANIAC!', 'HOOLIGAN!', 'GET OFF THE ROAD!', '#@&%!', 'MY SHOPPING!', 'YOU LITTLE...!', "I'LL HAVE YOU!"];
/** What a bus queue says after a soaking. */
export const SOAK_SHOUTS = ["I'M SOAKED!", 'MY SUIT!', 'OI!!', 'YOU LITTLE...!', 'MY HAIR!', 'NOT AGAIN!', '#@&%!', 'COME BACK HERE!'];
/** The way a queue faces: out over the road and back down it, towards where the bus (and the rider) comes from. */
const QUEUE_YAW = Math.atan2(-0.9, -1);

interface Look { coat: number; legs: number; skin: number; hair: number; shoes: number; size: number; }

// `size` scales the model. Since 0.7.0 the people are a fifth smaller than they were (Philip: "a bit smaller").
const LOOKS: Record<PedestrianType, Look> = {
  commuter: { coat: 0x3a3f4b, legs: 0x2b2f38, skin: 0xe9b48c, hair: 0x2a1c14, shoes: 0x17181c, size: 1.20 },
  shopper: { coat: 0xf08a24, legs: 0x3b5b8c, skin: 0x8a5a3a, hair: 0x1c1210, shoes: 0xf4f1ea, size: 1.16 },
  tourist: { coat: 0x2f9bd8, legs: 0xd9c9a0, skin: 0xf0c7a4, hair: 0xb5651d, shoes: 0x8a5a3a, size: 1.20 },
  jogger: { coat: 0xd8f032, legs: 0x1f2228, skin: 0xc98d62, hair: 0xe8c66a, shoes: 0xff3b6b, size: 1.18 },
  granny: { coat: 0xb79ad6, legs: 0x6b5a7a, skin: 0xf0c7a4, hair: 0xd8d8dc, shoes: 0x5a3a2a, size: 1.04 },
  builder: { coat: 0xff7a1a, legs: 0x2b3a55, skin: 0xc98d62, hair: 0x2a1c14, shoes: 0x8a6a3a, size: 1.24 },
  student: { coat: 0x2f6b3f, legs: 0x55585e, skin: 0x7a4a2b, hair: 0x17110d, shoes: 0x17181c, size: 1.00 },
  chef: { coat: 0xf2f2ee, legs: 0x4a4d55, skin: 0xe9b48c, hair: 0x2a1c14, shoes: 0x17181c, size: 1.22 },
};

const DARK = 0x17181c, WHITE = 0xfbf8f0, SILVER = 0xc9ccd4;

interface Parts { body: THREE.BufferGeometry; leg: THREE.BufferGeometry; armL: THREE.BufferGeometry; armR: THREE.BufferGeometry; }
const cache = new Map<PedestrianType, Parts>();

function build(type: PedestrianType): Parts {
  const L = LOOKS[type];
  const skinD = new THREE.Color(L.skin).multiplyScalar(0.8).getHex();
  const b = new GeoBuilder();
  // ---- body (origin at the feet, front at -Z)
  if (type === 'granny') b.ell(0.25, 0.3, 0.2, 0, 0.72, 0, L.legs, 0, 0, 0, 2, 0.2);            // long skirt
  else b.ell(0.19, 0.14, 0.135, 0, 0.86, 0, L.legs, 0, 0, 0, 1);
  b.ell(0.22, 0.31, 0.155, 0, 1.17, 0, L.coat, 0, 0, 0, 2, 0.18);
  b.ell(0.255, 0.09, 0.135, 0, 1.38, 0, L.coat, 0, 0, 0, 1);
  b.cyl(0.06, 0.07, 0.12, 0, 1.46, 0, skinD, 8);
  // ---- head and a cross face
  const hy = 1.63;
  b.ball(0.17, 0, hy, 0, L.skin, 1.02, 2, 0.1);
  for (const sx of [-1, 1]) {
    b.ell(0.04, 0.045, 0.02, sx * 0.064, hy + 0.012, -0.15, WHITE, 0, sx * -0.3, 0, 1);
    b.ell(0.018, 0.02, 0.012, sx * 0.064, hy + 0.008, -0.166, 0x0b0b0f, 0, sx * -0.3, 0, 1);
    b.box(0.095, 0.024, 0.03, sx * 0.064, hy + 0.068, -0.15, type === 'granny' ? 0x9a9aa0 : DARK, sx * -0.35, 0, sx * 0.42);   // furious brows
    b.ell(0.02, 0.045, 0.03, sx * 0.168, hy - 0.01, 0, L.skin, 0, 0, 0, 1);                       // ears
  }
  b.ell(0.024, 0.024, 0.024, 0, hy - 0.03, -0.168, skinD, 0, 0, 0, 1);                              // nose
  b.ell(0.052, 0.046, 0.02, 0, hy - 0.095, -0.145, 0x4a1712, 0, 0, 0, 1);                           // shouting mouth
  b.ell(0.04, 0.012, 0.016, 0, hy - 0.07, -0.152, WHITE, 0, 0, 0, 1);                               // teeth
  // ---- hair, hats and what they wear
  if (type === 'commuter') {
    b.ball(0.175, 0, hy + 0.045, 0.02, L.hair, 0.8, 2);
    b.box(0.05, 0.2, 0.02, 0, 1.24, -0.15, 0xc62828, 0, -0.1);                                      // tie
    b.box(0.13, 0.06, 0.02, 0, 1.38, -0.125, WHITE);                                                // collar
    for (const sx of [-1, 1]) b.box(0.085, 0.06, 0.012, sx * 0.064, hy + 0.012, -0.172, DARK);       // glasses
  } else if (type === 'shopper') {
    b.ball(0.18, 0, hy + 0.04, 0.03, L.hair, 0.85, 2);
    b.ell(0.15, 0.2, 0.09, 0, hy - 0.14, 0.11, L.hair, 0, 0, 0, 1);                                 // long hair
    b.ell(0.23, 0.05, 0.16, 0, 1.4, 0, 0xfbe9c8, 0, 0, 0, 1);                                       // scarf
  } else if (type === 'tourist') {
    b.cyl(0.3, 0.3, 0.02, 0, hy + 0.1, 0, 0xe8d28a, 14);                                            // sun hat
    b.ball(0.165, 0, hy + 0.1, 0, 0xe8d28a, 0.7, 2);
    b.cyl(0.168, 0.168, 0.03, 0, hy + 0.12, 0, 0xc62828, 14);
    b.box(0.13, 0.09, 0.07, 0, 1.2, -0.17, DARK); b.cyl(0.035, 0.035, 0.05, 0, 1.2, -0.22, 0x3a3f4b, 8, Math.PI / 2);  // camera
    b.tube([-0.1, 1.42, -0.1], [-0.06, 1.24, -0.16], 0.008, DARK); b.tube([0.1, 1.42, -0.1], [0.06, 1.24, -0.16], 0.008, DARK);
  } else if (type === 'jogger') {
    b.ball(0.175, 0, hy + 0.04, 0.02, L.hair, 0.82, 2);
    b.cyl(0.176, 0.176, 0.04, 0, hy + 0.075, 0, 0xff3b6b, 14);                                      // headband
    b.ell(0.05, 0.14, 0.05, 0, hy - 0.05, 0.2, L.hair, 0.5, 0, 0, 1);                               // ponytail
    b.box(0.3, 0.03, 0.02, 0, 1.22, -0.15, SILVER);                                                 // reflective stripe
  } else if (type === 'granny') {
    b.ball(0.18, 0, hy + 0.04, 0.02, L.hair, 0.86, 2);
    b.ball(0.08, 0, hy + 0.17, 0.06, L.hair, 1, 1);                                                 // bun
    for (const sx of [-1, 1]) b.cyl(0.045, 0.045, 0.012, sx * 0.064, hy + 0.012, -0.172, 0x7a1f2b, 10, Math.PI / 2);   // glasses
    b.ell(0.24, 0.06, 0.17, 0, 1.39, 0, 0xfbe9c8, 0, 0, 0, 1);                                      // shawl collar
  } else if (type === 'builder') {
    b.ball(0.185, 0, hy + 0.07, 0, 0xffd21a, 0.72, 2);                                              // hard hat
    b.ell(0.2, 0.014, 0.23, 0, hy + 0.06, -0.03, 0xffd21a, 0, 0, 0, 1);
    for (const y of [1.08, 1.26]) b.ell(0.225, 0.022, 0.16, 0, y, 0, SILVER, 0, 0, 0, 1);           // hi-vis bands
    b.ell(0.1, 0.05, 0.03, 0, hy - 0.115, -0.14, L.hair, 0, 0, 0, 1);                               // beard
  } else if (type === 'student') {
    b.ball(0.178, 0, hy + 0.045, 0.02, L.hair, 0.82, 2);
    for (let i = 0; i < 7; i++) b.ball(0.045, Math.cos(i * 0.9) * 0.1, hy + 0.17, Math.sin(i * 0.9) * 0.1, L.hair, 1, 1);  // curls
    b.box(0.26, 0.3, 0.12, 0, 1.18, 0.19, 0xc62828);                                                // rucksack
    b.box(0.04, 0.2, 0.02, 0, 1.25, -0.15, 0xffd21a, 0, -0.1);                                      // school tie
  } else {
    b.cyl(0.15, 0.13, 0.2, 0, hy + 0.22, 0, WHITE, 12);                                             // chef's hat
    b.ball(0.18, 0, hy + 0.33, 0, WHITE, 0.6, 2);
    b.ell(0.085, 0.022, 0.03, 0, hy - 0.05, -0.16, L.hair, 0, 0, 0, 1);                             // moustache
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) b.ball(0.016, sx * 0.05, 1.3 - i * 0.1, -0.15, 0x3a3f4b, 1, 0);  // buttons
    b.ell(0.2, 0.2, 0.05, 0, 0.98, -0.12, WHITE, 0, 0, 0, 1);                                       // apron
  }

  // ---- a leg (origin at the hip, hanging down)
  const lg = new GeoBuilder();
  const bare = type === 'tourist' || type === 'jogger';
  lg.cyl(0.085, 0.07, bare ? 0.36 : 0.74, 0, bare ? -0.18 : -0.37, 0, L.legs, 8);
  if (bare) lg.cyl(0.06, 0.05, 0.4, 0, -0.56, 0, L.skin, 8);
  lg.ball(0.085, 0, 0, 0, L.legs, 1, 1);
  lg.ell(0.075, 0.05, 0.14, 0, -0.78, -0.045, L.shoes, 0, 0, 0, 1);

  // ---- arms (origin at the shoulder, hanging down); the left one carries whatever they have with them
  const arm = (carry: boolean) => {
    const g = new GeoBuilder();
    g.cyl(0.068, 0.052, 0.5, 0, -0.25, 0, type === 'jogger' || type === 'tourist' ? L.skin : L.coat, 8);
    g.ball(0.07, 0, 0, 0, L.coat, 1, 1);
    g.ell(0.062, 0.066, 0.06, 0, -0.55, 0, L.skin, 0, 0, 0, 1);                                     // fist
    for (let i = 0; i < 4; i++) g.ball(0.02, 0, -0.6, -0.04 + i * 0.027, L.skin, 1, 0);              // knuckles
    if (!carry) return g.build();
    if (type === 'commuter') { g.box(0.09, 0.26, 0.38, 0, -0.76, 0, 0x6b4423); g.box(0.095, 0.03, 0.1, 0, -0.62, 0, DARK); }
    else if (type === 'shopper') {
      g.box(0.12, 0.3, 0.3, -0.02, -0.8, 0.02, WHITE); g.box(0.125, 0.08, 0.305, -0.02, -0.82, 0.02, 0xc62828);
      g.box(0.1, 0.24, 0.24, 0.06, -0.78, -0.12, 0xffd21a);
    } else if (type === 'granny') { g.box(0.1, 0.2, 0.26, 0, -0.72, 0, 0x7a1f2b); g.cyl(0.02, 0.02, 0.08, 0, -0.6, 0, 0xd9b25c, 6); }
    else if (type === 'builder') { g.cyl(0.07, 0.06, 0.16, 0, -0.66, -0.03, 0xfbe9c8, 10); g.cyl(0.072, 0.072, 0.02, 0, -0.58, -0.03, WHITE, 10); }    // a cup of tea
    else if (type === 'chef') { g.cyl(0.02, 0.02, 0.3, 0, -0.62, -0.14, 0x8a6a3a, 6, Math.PI / 2); g.ell(0.07, 0.09, 0.05, 0, -0.62, -0.34, SILVER, 0, 0, 0, 1); }   // ladle
    else if (type === 'tourist') { g.box(0.02, 0.24, 0.17, 0.03, -0.62, -0.06, 0xf4f1ea); g.box(0.022, 0.1, 0.1, 0.03, -0.6, -0.06, 0x2f9bd8); }       // a map
    return g.build();
  };
  return { body: b.build(), leg: lg.build(), armL: arm(true), armR: arm(false) };
}

export interface PedRig {
  root: THREE.Group;
  body: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];           // [left, right]: the right one shakes a fist
  bubble: THREE.Sprite;
  anger: THREE.Sprite;           // the comic temper mark by the head
  fury: number;                  // 0..1, eased: how worked up they are
  yaw: number;                   // smoothed facing, radians, relative to the road
  stride: number; raise: number; pop: number;
  size: number;
}

/** The five parts of a Blender pedestrian, or null if that model is not available. */
function modelParts(type: PedestrianType, assets?: AssetManager) {
  if (!assets) return null;
  const id = `LDN_Pedestrian_${type[0].toUpperCase()}${type.slice(1)}`;
  const part = (name: string) => assets.baked(id, `${id}_${name}`);
  const body = part('body'), legL = part('leg_l'), legR = part('leg_r'), armL = part('arm_l'), armR = part('arm_r');
  return body && legL && legR && armL && armR ? { body, legL, legR, armL, armR } : null;
}

export function makePedestrian(type: PedestrianType, material: THREE.Material, assets?: AssetManager): PedRig {
  const root = new THREE.Group(), body = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true;
    g.add(m);
    parent.add(g);
    return g;
  };
  const model = modelParts(type, assets);
  let legs: THREE.Group[], arms: THREE.Group[];
  if (model) {
    const torso = new THREE.Mesh(model.body.geometry, material);
    torso.castShadow = true;
    body.add(torso);
    root.add(body);
    const at = (p: { geometry: THREE.BufferGeometry; position: THREE.Vector3 }, parent: THREE.Object3D) => add(p.geometry, parent, p.position.x, p.position.y, p.position.z);
    legs = [at(model.legL, root), at(model.legR, root)];
    arms = [at(model.armL, body), at(model.armR, body)];
    root.userData.production = true;
  } else {
    let parts = cache.get(type);
    if (!parts) { parts = build(type); cache.set(type, parts); }
    const torso = new THREE.Mesh(parts.body, material);
    torso.castShadow = true;
    body.add(torso);
    root.add(body);
    legs = [add(parts.leg, root, -0.1, 0.84), add(parts.leg, root, 0.1, 0.84)];
    arms = [add(parts.armL, body, -0.28, 1.37), add(parts.armR, body, 0.28, 1.37)];
  }
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeBubbleTexture(PED_SHOUTS[0]), transparent: true, depthWrite: false }));
  bubble.material.depthTest = false;      // a comic bubble is never hidden behind anything
  bubble.renderOrder = 6;
  bubble.visible = false;
  root.add(bubble);
  const anger = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeAngerTexture(), transparent: true, depthWrite: false }));
  anger.material.depthTest = false;
  anger.renderOrder = 6;
  anger.visible = false;
  root.add(anger);
  const size = LOOKS[type].size;
  root.scale.setScalar(size);
  return { root, body, legs, arms, bubble, anger, yaw: 0, stride: 0, raise: 0, pop: 0, fury: 0, size };
}

/** Give a pooled rig to a new person: their line, and no leftover pose. */
export function startPedestrian(rig: PedRig, q: Pedestrian): void {
  const mat = rig.bubble.material as THREE.SpriteMaterial;
  mat.map = makeBubbleTexture(q.stop !== undefined ? SOAK_SHOUTS[q.shout % SOAK_SHOUTS.length] : PED_SHOUTS[q.shout % PED_SHOUTS.length]);
  mat.needsUpdate = true;
  rig.yaw = q.stop !== undefined ? QUEUE_YAW : q.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  rig.stride = 0; rig.raise = 0; rig.pop = 0; rig.fury = 0;
  rig.bubble.visible = false; rig.anger.visible = false;
}

const ease = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * Math.min(1, rate * dt);

/**
 * Pose a pedestrian for this frame. `heading` is the road's heading where they stand; `riderX` and `riderS`
 * are where the bike is, so that an angry pedestrian turns to follow it.
 */
export function posePedestrian(rig: PedRig, q: Pedestrian, heading: number, time: number, dt: number, riderX = q.x, riderS = q.s - 10): void {
  const moving = q.state === 'walk' || q.state === 'dodge';
  // a soaked bus queue jumps like a leap, on the spot
  const leaping = q.state === 'dodge' || (q.state === 'soaked' && q.hop < 1);
  const queueing = q.state === 'queue';
  // face the way they are walking; turn on the rider to shout, and keep facing him as he goes by
  const at = Math.atan2(-(riderX - q.x), riderS - q.s);
  // a queue looks out over the road and back down it for the bus, each glancing about in their own time
  const want = q.shouting || q.state === 'stand' ? at : queueing ? QUEUE_YAW + Math.sin(time * 0.45 + q.id * 1.7) * 0.3 : q.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  let d = want - rig.yaw;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  rig.yaw += d * Math.min(1, dt * 9);
  rig.root.rotation.y = -heading + rig.yaw;

  rig.stride = ease(rig.stride, moving ? (leaping ? 0.95 : 0.55) : 0, 10, dt);
  rig.raise = ease(rig.raise, q.shouting ? 1 : 0, 9, dt);
  const swing = Math.sin(q.walked * 4.4) * rig.stride;
  rig.legs[0].rotation.x = swing;
  rig.legs[1].rotation.x = -swing;
  // fury: once they are shouting and have their feet on the ground they lean at the rider, jab the air with
  // both arms, stamp and jump up and down
  const t = time * 16 + q.id * 1.9;
  rig.fury = ease(rig.fury, q.shouting && !leaping ? 1 : 0, 8, dt);
  const fury = rig.fury, stamp = Math.sin(t * 0.55);
  rig.legs[0].rotation.x += fury * Math.max(0, stamp) * 0.5;
  rig.legs[1].rotation.x += fury * Math.max(0, -stamp) * 0.5;
  rig.body.position.y = Math.abs(Math.sin(q.walked * 4.4)) * 0.04 * rig.stride + fury * Math.abs(Math.sin(t * 0.55)) * 0.07;
  rig.body.rotation.x = (leaping ? 0.18 : 0) - fury * (0.2 + Math.sin(t * 0.5) * 0.09);
  // waiting: shifting from foot to foot
  rig.body.rotation.z = fury * Math.sin(t * 0.27) * 0.07 + (queueing ? Math.sin(time * 0.9 + q.id * 2.3) * 0.035 : 0);

  // right arm: a shaking fist; left arm: swings, flies up during a leap, or waves whatever it is carrying
  const up = leaping ? 1 : 0;
  rig.arms[1].rotation.x = -swing * 0.6 * (1 - rig.raise) + rig.raise * (2.45 + Math.sin(t) * 0.42);
  rig.arms[1].rotation.z = rig.raise * (-0.25 + Math.sin(t * 0.5) * 0.16);
  rig.arms[0].rotation.x = swing * 0.6 * (1 - up) * (1 - fury) + up * 2.7 + (1 - up) * fury * (1.75 + Math.sin(t + 1.6) * 0.5);
  rig.arms[0].rotation.z = up * 0.45 + (1 - up) * fury * 0.3;

  // the temper mark by the head, throbbing
  rig.anger.visible = rig.raise > 0.3;
  if (rig.anger.visible) {
    const k = rig.raise * (0.5 + Math.abs(Math.sin(t * 0.4)) * 0.16);
    rig.anger.scale.set(k, k, 1);
    rig.anger.position.set(0.3, 2.02 + rig.body.position.y, 0);
  }

  rig.pop = ease(rig.pop, q.shouting ? 1 : 0, 12, dt);
  rig.bubble.visible = rig.pop > 0.03;
  if (rig.bubble.visible) {
    const k = rig.pop * (1 + Math.sin(time * 22 + q.id) * 0.1) / rig.size;
    rig.bubble.scale.set(3.3 * k, 1.65 * k, 1);
    rig.bubble.position.set(0, (2.9 + q.tier * 0.98) / rig.size, 0);
    (rig.bubble.material as THREE.SpriteMaterial).rotation = Math.sin(time * 19 + q.id * 2.3) * 0.07;
  }
}
