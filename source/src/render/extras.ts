// The extras of the 0.2 features: power-up icons, the shouting speech bubbles and the angry drivers who lean out
// of their windows. Since 0.14.0 the HUD's power-up pictures and the warning sign over a hole in the road are
// Blender renders (tools/blender/make_ui.py). The speech bubbles and the temper mark are drawn here on a canvas,
// after art sheet 18, because their words change. The code-drawn icons and merged-shape drivers further down
// are the fall-backs for when a model or picture is missing (see ASSET_MANIFEST.md).

import * as THREE from 'three';
import iconRush from '../../assets/ui/ldn_ui_icon_rush.webp?url';
import iconMagnet from '../../assets/ui/ldn_ui_icon_magnet.webp?url';
import iconShield from '../../assets/ui/ldn_ui_icon_shield.webp?url';
import iconDouble from '../../assets/ui/ldn_ui_icon_double.webp?url';
import signHop from '../../assets/ui/ldn_ui_sign_hop.webp?url';
import { GeoBuilder } from './geo';
import { RiderModel, type RiderPose } from './RiderModel';

const css = (n: number) => '#' + n.toString(16).padStart(6, '0');

const iconCanvases = new Map<string, HTMLCanvasElement>();
const iconUrls = new Map<string, string>();

function drawIcon(kind: string, colour: number): HTMLCanvasElement {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const cx = S / 2, cy = S / 2;
  // badge
  g.beginPath(); g.arc(cx, cy, 58, 0, Math.PI * 2);
  g.fillStyle = '#0b1226'; g.fill();
  const grad = g.createRadialGradient(cx - 14, cy - 18, 6, cx, cy, 56);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.18, css(colour)); grad.addColorStop(1, css(colour));
  g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2);
  g.fillStyle = grad; g.fill();
  g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#0b1226'; g.lineWidth = 5; g.lineJoin = 'round';

  if (kind === 'rush') {
    // lightning bolt
    g.beginPath();
    const pts = [[74, 20], [38, 70], [60, 70], [50, 110], [92, 54], [68, 54]];
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath(); g.stroke(); g.fillStyle = '#fff2a6'; g.fill();
  } else if (kind === 'magnet') {
    // horseshoe magnet, open end up
    g.lineCap = 'butt';
    g.beginPath(); g.arc(cx, cy + 6, 26, 0, Math.PI); g.lineTo(cx - 26, cy - 26); g.moveTo(cx + 26, cy + 6); g.lineTo(cx + 26, cy - 26);
    g.lineWidth = 26; g.strokeStyle = '#0b1226'; g.stroke();
    g.lineWidth = 17; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = '#ffd84a';
    g.fillRect(cx - 35, cy - 34, 18, 13); g.fillRect(cx + 17, cy - 34, 18, 13);
  } else if (kind === 'shield') {
    g.beginPath();
    g.moveTo(cx, 24); g.lineTo(96, 38); g.lineTo(96, 66); g.quadraticCurveTo(94, 92, cx, 106); g.quadraticCurveTo(34, 92, 32, 66); g.lineTo(32, 38);
    g.closePath(); g.stroke(); g.fill();
    g.beginPath(); g.moveTo(cx, 36); g.lineTo(cx, 96); g.moveTo(40, 60); g.lineTo(88, 60);
    g.lineWidth = 7; g.strokeStyle = css(colour); g.stroke();
  } else {
    g.font = '900 italic 58px "Segoe UI", system-ui, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeText('x2', cx, cy + 4); g.fillText('x2', cx, cy + 4);
  }
  return c;
}

function iconCanvas(kind: string, colour: number): HTMLCanvasElement {
  let c = iconCanvases.get(kind);
  if (!c) { c = drawIcon(kind, colour); iconCanvases.set(kind, c); }
  return c;
}

/** Texture for the pickup floating in the street. */
export function makePowerUpTexture(kind: string, colour: number): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(iconCanvas(kind, colour));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The four tokens as Blender renders (tools/blender/make_ui.py, 0.14.0): the pictures the HUD and How to play use. */
const TOKEN_ART: Record<string, string> = { rush: iconRush, magnet: iconMagnet, shield: iconShield, double: iconDouble };

/** The picture of a power-up for the HUD: the Blender render of its token, or the code-drawn icon if there is none. */
export function powerUpIconUrl(kind: string, colour: number): string {
  if (TOKEN_ART[kind]) return TOKEN_ART[kind];
  let u = iconUrls.get(kind);
  if (!u) { u = iconCanvas(kind, colour).toDataURL('image/png'); iconUrls.set(kind, u); }
  return u;
}

/** A soft column of light, brightest at the bottom, for the pickup beam. */
export function makeBeamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 128;
  const g = c.getContext('2d')!;
  const img = g.createImageData(32, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) {
    const across = 1 - Math.abs(x - 15.5) / 15.5, up = y / 127;      // y = 0 is the top of the beam
    const a = Math.pow(across, 1.6) * Math.pow(up, 1.4);
    const i = (y * 32 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

let hazardSignTex: THREE.CanvasTexture | null = null;
let hazardStripeTex: THREE.CanvasTexture | null = null;

/**
 * The floating sign over a hole in the road (0.13.0): a red warning triangle with an exclamation mark, and under it
 * what to do about it. Since 0.14.0 the picture is a Blender render (tools/blender/make_ui.py); the sign drawn
 * here in code is what shows for the instant before that picture has loaded, or if it cannot be read.
 */
export function makeHazardSignTexture(): THREE.CanvasTexture {
  if (hazardSignTex) return hazardSignTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const g = c.getContext('2d')!;
  const tri = (inset: number) => {
    g.beginPath();
    g.moveTo(128, 14 + inset * 1.9); g.lineTo(242 - inset * 1.7, 206 - inset); g.lineTo(14 + inset * 1.7, 206 - inset);
    g.closePath();
  };
  g.lineJoin = 'round';
  tri(0); g.fillStyle = '#12203f'; g.strokeStyle = '#12203f'; g.lineWidth = 22; g.stroke(); g.fill();       // navy outline, as on the buttons
  tri(0); g.fillStyle = '#e4002b'; g.strokeStyle = '#e4002b'; g.lineWidth = 10; g.stroke(); g.fill();
  tri(22); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); g.fill();
  g.fillStyle = '#12203f';
  g.beginPath(); g.moveTo(113, 78); g.lineTo(143, 78); g.lineTo(136, 150); g.lineTo(120, 150); g.closePath(); g.fill();
  g.beginPath(); g.arc(128, 172, 13, 0, 7); g.fill();
  // the label: HOP on a yellow plate
  const x = 46, y = 226, w = 164, h = 80, r = 22;
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  g.fillStyle = '#ffc526'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#12203f'; g.stroke();
  g.fillStyle = '#12203f'; g.font = 'italic 900 54px "Segoe UI", system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('HOP', 128, y + h / 2 + 3);
  const tex = hazardSignTex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const art = new Image();
  art.onload = () => { tex.image = art; tex.needsUpdate = true; tex.userData.art = true; };
  art.src = signHop;
  return tex;
}

/** Yellow and black warning stripes, repeating every half metre, for the frame painted round a hole in the road. */
export function makeHazardStripeTexture(): THREE.CanvasTexture {
  if (hazardStripeTex) return hazardStripeTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffd21f'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#14161c';
  for (const o of [-64, 0, 64]) { g.beginPath(); g.moveTo(o + 0, 64); g.lineTo(o + 26, 64); g.lineTo(o + 90, 0); g.lineTo(o + 64, 0); g.closePath(); g.fill(); }
  hazardStripeTex = new THREE.CanvasTexture(c);
  hazardStripeTex.wrapS = hazardStripeTex.wrapT = THREE.RepeatWrapping;
  hazardStripeTex.repeat.set(2, 2);
  hazardStripeTex.colorSpace = THREE.SRGBColorSpace;
  hazardStripeTex.anisotropy = 4;
  return hazardStripeTex;
}

export const SHOUTS = ['OI!', 'WATCH IT!', 'MOVE!', 'GET OFF THE ROAD!', '#@&%!', 'USE THE CYCLE LANE!'];
const bubbleCache = new Map<string, THREE.CanvasTexture>();

let angerTex: THREE.CanvasTexture | null = null;

/** The comic sign for a temper: a red cross of four bent strokes, with two puffs of steam. */
export function makeAngerTexture(): THREE.CanvasTexture {
  if (angerTex) return angerTex;
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const g = c.getContext('2d')!;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const mark = (cx: number, cy: number, r: number) => {
    for (const pass of [0, 1]) {
      g.strokeStyle = pass ? '#ff1f3d' : '#0b1226';
      g.lineWidth = pass ? r * 0.34 : r * 0.62;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        const ox = cx + Math.cos(a) * r * 0.42, oy = cy + Math.sin(a) * r * 0.42;
        g.beginPath();
        g.moveTo(ox + Math.cos(a - 0.95) * r * 0.62, oy + Math.sin(a - 0.95) * r * 0.62);
        g.quadraticCurveTo(ox, oy, ox + Math.cos(a + 0.95) * r * 0.62, oy + Math.sin(a + 0.95) * r * 0.62);
        g.stroke();
      }
    }
  };
  mark(50, 62, 44);
  // steam
  for (const [x, y, r] of [[98, 34, 15], [112, 14, 10], [90, 12, 8]] as const) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = '#ffffff'; g.fill();
    g.lineWidth = 4; g.strokeStyle = '#0b1226'; g.stroke();
  }
  angerTex = new THREE.CanvasTexture(c);
  angerTex.colorSpace = THREE.SRGBColorSpace;
  return angerTex;
}

/** A spiky comic shout bubble. */
export function makeBubbleTexture(text: string): THREE.CanvasTexture {
  let t = bubbleCache.get(text);
  if (t) return t;
  const W = 320, H = 160;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const cx = W / 2, cy = H / 2 - 6, n = 22;
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 ? 0.78 : 1;
    const x = cx + Math.cos(a) * (W / 2 - 8) * r, y = cy + Math.sin(a) * (H / 2 - 14) * r;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath();
  g.fillStyle = '#ffffff'; g.fill();
  g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#0b1226'; g.stroke();
  g.fillStyle = '#e4002b';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = text.split(' ');
  const lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [text];
  let size = lines.length > 1 ? 34 : 52;
  g.font = `900 italic ${size}px "Segoe UI", system-ui, Arial, sans-serif`;
  while (size > 18 && Math.max(...lines.map(l => g.measureText(l).width)) > W * 0.58) { size -= 2; g.font = `900 italic ${size}px "Segoe UI", system-ui, Arial, sans-serif`; }
  lines.forEach((l, i) => g.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * size * 1.05));
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  bubbleCache.set(text, t);
  return t;
}

// ------------------------------------------------------------------ drivers

/** Where the driver's window is on each placeholder vehicle: half width, sill height, distance from the middle towards the front. */
const WINDOW: Record<string, { half: number; sill: number; front: number }> = {
  car: { half: 0.9, sill: 1.02, front: 0.3 },
  taxi: { half: 0.925, sill: 1.26, front: 0.35 },
  van: { half: 1.025, sill: 1.36, front: 1.7 },
  bus: { half: 1.25, sill: 1.55, front: 4.3 },
};

/** The same for the Blender vehicles (measured from tools/blender/make_bus.py and make_cars.py). */
const WINDOW_MODEL: Record<string, { half: number; sill: number; front: number }> = {
  car: { half: 0.88, sill: 1.1, front: 0.1 },
  taxi: { half: 0.91, sill: 1.18, front: 0.25 },
  van: { half: 1.0, sill: 1.36, front: 1.0 },
  bus: { half: 1.25, sill: 1.52, front: 4.02 },
};

const SHIRTS = [0x2f6fb5, 0xf2f2ee, 0x3d8f5a, 0xf2a51e, 0x6b4fa8, 0x33363d];
const SKINS = [0xe9b48c, 0xc98d62, 0x8a5a3a, 0xf0c7a4];
const HAIRS = [0x23160f, 0x5a3a1c, 0x9a9a9a, 0x17181c];

export interface DriverRig {
  root: THREE.Group;        // sits on the window sill; local +X points out of the window
  arm: THREE.Group;         // the fist-shaking arm (code-made driver only)
  bubble: THREE.Sprite;
  bubbleY: number;          // where the bubble sits above the window
  out: number;              // 0 inside .. 1 leaning right out (smoothed by the view)
  model: RiderModel | null; // the character model, when this driver has one (0.11.0)
  who: string;              // which character: 'taxi', 'van', 'bus', or '' for the code-made driver
  outSign: number;          // which side of the character the window is on: +1 his right, -1 his left
  pose: RiderPose | null;
}

/** A driver's character model: a copy of the scene with its own skeleton, and the shared picture (see AssetManager.driver). */
export interface DriverCharacter { kind: string; scene: THREE.Object3D; texture: THREE.Texture; }

/**
 * How a character model leans out of a window, in metres before the driver is scaled up: hip-to-shoulder length,
 * how far inside the door and below the sill the hips sit, the lean forward and the lean out (radians).
 */
const DRIVER = { spine: 0.5, inside: 0.14, below: 0.2, lean: 0.3, roll: 0.62 };

const driverGeo = new Map<string, { body: THREE.BufferGeometry; arm: THREE.BufferGeometry }>();

/**
 * An angry driver for a vehicle whose front is at -Z.
 * `side` +1 puts them at the right-hand window (the UK driver's seat), -1 at the
 * left (a passenger, used when the driver's side faces the kerb).
 * `face` -1 looks towards the front of the vehicle, +1 looks back down the road.
 */
export function makeDriver(kind: string, side: number, face: number, seed: number, material: THREE.Material, blenderModel = false, character: DriverCharacter | null = null): DriverRig {
  const table = blenderModel ? WINDOW_MODEL : WINDOW;
  const w = table[kind] ?? table.car;
  const root = new THREE.Group();
  root.position.set(side * w.half, w.sill, -w.front);
  if (side < 0) root.rotation.y = Math.PI;       // local +X always points out of the window
  const arm = new THREE.Group();
  const localFace = side < 0 ? -face : face;     // the way they face along the root's own Z
  let model: RiderModel | null = null;
  if (character) {
    // the character model: scaled by the length of the back, because the legs are never seen
    const m = new RiderModel(character.scene, character.texture, DRIVER.spine, 'spine');
    if (m.ok) {
      m.hideLegs();
      m.group.traverse(o => { o.castShadow = false; });
      if (localFace > 0) m.group.rotation.y = Math.PI;    // the model faces -Z
      root.add(m.group);
      model = m;
    }
  }
  if (!model) addCodeDriver(root, arm, side, face, seed, material);
  root.add(arm);
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeBubbleTexture(SHOUTS[seed % SHOUTS.length]), transparent: true, depthWrite: false }));
  bubble.position.set(1.0, kind === 'bus' ? 2.1 : 1.9, 0);
  bubble.material.depthTest = false;      // a comic bubble is never hidden behind its own vehicle
  bubble.scale.set(0.01, 0.01, 1);
  bubble.renderOrder = 6;
  root.add(bubble);
  root.visible = false;
  const pose: RiderPose | null = model ? {
    hip: new THREE.Vector3(), lean: 0, ankles: [new THREE.Vector3(), new THREE.Vector3()], footPitch: [0, 0],
    grips: [new THREE.Vector3(), new THREE.Vector3()], headYaw: 0, headPitch: 0, headRoll: 0, roll: 0, wave: [0, 0], legs: false,
  } : null;
  return { root, arm, bubble, bubbleY: bubble.position.y, out: 0, model, who: model ? character!.kind : '', outSign: localFace > 0 ? -1 : 1, pose };
}

/** The code-made driver: a ball for the shoulders, a head with a furious face, and an arm with a fist. The fallback when there is no character model. */
function addCodeDriver(root: THREE.Group, arm: THREE.Group, side: number, face: number, seed: number, material: THREE.Material): void {
  const look = seed % 12;
  const key = `${look}:${face}`;
  let geo = driverGeo.get(key);
  if (!geo) {
    const shirt = SHIRTS[look % SHIRTS.length], skin = SKINS[look % SKINS.length], hair = HAIRS[(look >> 1) % HAIRS.length];
    const f = face;   // the way the face points along Z
    const b = new GeoBuilder();
    b.ball(0.3, -0.08, 0.12, 0, shirt, 1.05, 1, 0.25, 1.15, 1.1);                 // shoulders, half out of the window
    b.ball(0.25, 0.2, 0.5, 0, skin, 1.05, 2);                                       // head
    b.ball(0.26, 0.2, 0.6, -f * 0.03, hair, 0.62, 1);                               // hair
    for (const sx of [-1, 1]) {
      b.ball(0.05, 0.2 + sx * 0.1, 0.55, f * 0.22, 0xffffff, 1, 1);                // eyes
      b.ball(0.025, 0.2 + sx * 0.1, 0.55, f * 0.262, 0x101216, 1, 1);
      b.box(0.15, 0.04, 0.04, 0.2 + sx * 0.1, 0.64, f * 0.23, 0x17181c, 0, 0, sx * f * 0.5); // furious eyebrows
    }
    b.box(0.16, 0.1, 0.04, 0.2, 0.38, f * 0.235, 0x5a0f14);                         // shouting mouth
    b.box(0.13, 0.03, 0.045, 0.2, 0.415, f * 0.236, 0xffffff);                      // teeth
    const a = new GeoBuilder();
    a.tube([0, 0, 0], [0.34, 0.16, 0], 0.085, shirt, 6);                            // upper arm out of the window
    a.tube([0.34, 0.16, 0], [0.42, 0.62, 0], 0.075, skin, 6);                       // forearm up
    a.ball(0.15, 0.43, 0.74, 0, skin, 1, 1, 0, 1.05, 1.1);                          // fist
    a.box(0.2, 0.07, 0.24, 0.43, 0.8, 0, skin);                                     // knuckles
    geo = { body: b.build(), arm: a.build() };
    driverGeo.set(key, geo);
  }
  const body = new THREE.Mesh(geo.body, material);
  // rotating the root for the left-hand window turns the face round too; undo that
  if (side < 0) body.scale.z = -1;
  root.add(body);
  arm.position.set(0.1, 0.12, (side < 0 ? -face : face) * 0.3);
  arm.add(new THREE.Mesh(geo.arm, material));
}

const shoulder = new THREE.Vector3();

/** Pose a character model at its window: chest on the sill, the outside fist pumping in the air, the other hand on the door, shouting at the rider. */
function poseCharacter(rig: DriverRig, t: number): void {
  const m = rig.model!, P = rig.pose!, s = rig.outSign;
  const outer = s > 0 ? 1 : 0, inner = 1 - outer;            // RiderPose lists left then right
  P.hip.set(-s * DRIVER.inside, -DRIVER.below, 0);
  P.lean = DRIVER.lean + Math.sin(t * 0.5) * 0.05;
  P.roll = -s * (DRIVER.roll + Math.sin(t * 0.5 + 2) * 0.05);
  // the fist: up in the air at the top of each pump, down to just outside the shoulder at the bottom
  m.joint(s > 0 ? 'rUpper' : 'lUpper', shoulder);
  const len = m.upperArm + m.foreArm;
  P.grips[outer].set(shoulder.x + s * len * 0.62, shoulder.y + len * 0.18, shoulder.z - len * 0.42);
  P.wave![outer] = 0.62 + 0.38 * Math.sin(t);
  P.wave![inner] = 0;
  P.grips[inner].set(s * 0.05, 0.05, -0.2);                   // the other hand grips the top of the door
  P.headYaw = -s * 0.4 + Math.sin(t * 0.5 + 1) * 0.14;        // towards the rider, shaking with rage
  P.headPitch = Math.sin(t) * 0.06;
  P.headRoll = Math.sin(t * 0.5) * 0.08;
  m.pose(P);
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Pose a driver for this frame. `gap` is the distance in metres from the rider
 * to the vehicle (positive = still ahead), `reach` how far away they start.
 */
export function poseDriver(rig: DriverRig, gap: number, reach: number, time: number, phase: number, dt: number, size = 1.3, bubble = 1): void {
  const want = gap < reach && gap > -9 ? 1 : 0;
  rig.out += (want - rig.out) * Math.min(1, dt * 7);
  if (rig.out < 0.02) { rig.root.visible = false; return; }
  rig.root.visible = true;
  const o = rig.out;
  rig.root.scale.setScalar((0.2 + 0.8 * o) * size);  // larger than life so it reads at speed
  // the fist pumps up and down and the whole arm shakes
  const t = time * 15 + phase;
  if (rig.model) poseCharacter(rig, t);
  rig.arm.rotation.z = -0.25 + Math.sin(t) * 0.32 * o;
  rig.arm.rotation.x = Math.sin(t * 0.5 + 1) * 0.3 * o;
  rig.arm.position.y = 0.12 + Math.abs(Math.sin(t)) * 0.08;
  // the bubble shrinks away as the vehicle comes alongside: between the rider and the camera it filled the screen
  const shout = smooth(reach * 0.72, reach * 0.55, gap) * smooth(3, 13, gap);
  const pop = shout * (1 + Math.sin(time * 22 + phase) * 0.06);
  rig.bubble.visible = shout > 0.02;
  // `bubble` below 1 is a smaller, lower bubble (the title screen, where they must not cover the logo)
  rig.bubble.scale.set(4.4 * pop * bubble / size, 2.2 * pop * bubble / size, 1);
  rig.bubble.position.y = rig.bubbleY * (bubble < 1 ? 0.55 : 1);
}
