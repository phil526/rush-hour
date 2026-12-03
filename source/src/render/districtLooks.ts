// How each district looks (0.15.0): its light, its haze, its sky and its road. The simulation's side of a
// district (where it is, what is in the way) is in src/world/districts.ts.
//
// Every number here can be blended, so the picture fades from one district into the dark of the tunnel and out
// into the next (Renderer.applyLook).

import type { DistrictId } from '../world/districts';
import { CFG } from '../core/config';

/**
 * One row of a sky: how far down from the top of the sky to the horizon (0..1, see `skyPlace`), and its colour.
 * Camden has none: its sky is taken from its painted skyline (sheet 17) in textures.ts.
 */
export type SkyStop = [number, number];

export interface RoadStyle {
  /** Laid over the tarmac to tint it, as a CSS colour (with its own transparency), or '' for none. */
  tarmac: string;
  /** Which of sheet 09's tiles paves the footway: 1 paving slabs, 4 cobbles. */
  paving: number;
  /** Laid over the paving to tint it. */
  pavingTint: string;
  /** The lines by the kerb: London's double red, the City's double yellow, or none. */
  lines: '' | 'red' | 'yellow';
  /** Colours of shop lights lying on a wet road, or none. */
  neon: string[];
  /** How many puddles in a 40 m length. */
  puddles: number;
}

export interface DistrictLook {
  fog: number; fogNear: number; fogFar: number;
  hemiSky: number; hemiGround: number; hemi: number;
  sun: number; sunPower: number;
  exposure: number; env: number;
  ground: number;
  /** 0..1: how much the buildings shine with their own light (night). */
  night: number;
  sky: SkyStop[];
  /** Cloud colours (lit side, shaded side), or null for a clear sky. */
  clouds: [string, string] | null;
  stars: boolean;
  road: RoadStyle;
  /** What blows about in the wind: leaf colours in Camden, paper in the City, nothing at night. */
  litter: number[];
}


export const LOOKS: Record<DistrictId, DistrictLook> = {
  camden: {
    fog: 0xd3e6f1, fogNear: CFG.fog.near, fogFar: CFG.fog.far,
    hemiSky: 0xcfe4ff, hemiGround: 0x9a8468, hemi: 1.25, sun: 0xffe9c4, sunPower: 2.5,
    exposure: 1.02, env: 0.55, ground: 0x6f7477, night: 0,
    sky: [], clouds: ['rgba(255,236,214,0.8)', 'rgba(248,196,206,0.45)'], stars: false,
    road: { tarmac: 'rgba(20,22,30,0.18)', paving: 1, pavingTint: 'rgba(60,62,70,0.16)', lines: 'red', neon: [], puddles: 9 },
    litter: [0xf2a51e, 0xe8862a, 0xd9541e, 0xf2c12e, 0xc7b23a],
  },
  // 8:59 on a bright cold morning: pale sky, hard light, glass
  city: {
    fog: 0xdfe9f2, fogNear: 80, fogFar: 290,
    hemiSky: 0xdcebff, hemiGround: 0x8d929c, hemi: 1.3, sun: 0xfff6e6, sunPower: 2.75,
    exposure: 1.04, env: 0.7, ground: 0x7b8088, night: 0,
    sky: [[0, 0x3f8fe6], [0.3, 0x62a9f0], [0.55, 0x94c6f5], [0.78, 0xc6e0f6], [0.92, 0xe6eff5], [1, 0xf3f1ea]],
    clouds: ['rgba(255,255,255,0.85)', 'rgba(225,235,246,0.4)'], stars: false,
    road: { tarmac: 'rgba(16,20,30,0.3)', paving: 1, pavingTint: 'rgba(215,222,232,0.3)', lines: 'yellow', neon: [], puddles: 4 },
    litter: [0xf4f1ea, 0xe9e6dc, 0xf7f3c8, 0xdfe6ee],
  },
  // sunset by the river: everything orange on one side and violet on the other
  southbank: {
    fog: 0xf0b48c, fogNear: 70, fogFar: 270,
    hemiSky: 0xffc7a0, hemiGround: 0x6d5c80, hemi: 1.12, sun: 0xff9d5c, sunPower: 2.3,
    exposure: 1.0, env: 0.6, ground: 0x6b6470, night: 0.22,
    sky: [[0, 0x35489c], [0.22, 0x5a57ad], [0.45, 0x9a62b0], [0.64, 0xdc7a96], [0.8, 0xf79d6c], [0.92, 0xffc46a], [1, 0xffd98a]],
    clouds: ['rgba(255,190,130,0.85)', 'rgba(190,110,170,0.45)'], stars: false,
    road: { tarmac: 'rgba(70,34,40,0.2)', paving: 4, pavingTint: 'rgba(255,170,110,0.16)', lines: '', neon: [], puddles: 6 },
    litter: [0xf2c12e, 0xe8a020, 0xb8c43a, 0xf2a51e],
  },
  // midnight in the rain: the only light is the shops'
  soho: {
    fog: 0x161a36, fogNear: 45, fogFar: 230,
    hemiSky: 0x8f9ce8, hemiGround: 0x6a4f76, hemi: 1.3, sun: 0x9fb2ff, sunPower: 0.8,
    exposure: 1.12, env: 0.5, ground: 0x10121e, night: 1,
    sky: [[0, 0x05071a], [0.45, 0x0b1030], [0.75, 0x1a1a48], [0.92, 0x35255e], [1, 0x55306a]],
    clouds: ['rgba(70,60,120,0.5)', 'rgba(30,30,70,0.3)'], stars: true,
    road: { tarmac: 'rgba(4,6,20,0.55)', paving: 1, pavingTint: 'rgba(10,14,44,0.6)', lines: 'yellow', neon: ['#ff3fa4', '#35e0ff', '#ffd23a', '#ff5a36', '#9b5cf0'], puddles: 14 },
    litter: [],
  },
};

/** Inside a tunnel: dark, with a little warm light from the lamps along the walls. */
export const TUNNEL_LOOK: DistrictLook = {
  fog: 0x0e1016, fogNear: 38, fogFar: 230,
  hemiSky: 0xffe2b0, hemiGround: 0x5a5048, hemi: 0.95, sun: 0xffe9c4, sunPower: 0,
  exposure: 1.0, env: 0.25, ground: 0x0c0d12, night: 0,
  sky: [], clouds: null, stars: false, road: LOOKS.camden.road, litter: [],
};

const mixHex = (a: number, b: number, t: number): number => {
  const ch = (sh: number) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A look part of the way from `a` to `b`. Only what can be blended is: the sky and the road are `b`'s. */
export function mixLook(a: DistrictLook, b: DistrictLook, t: number, out: DistrictLook): DistrictLook {
  out.fog = mixHex(a.fog, b.fog, t); out.fogNear = mix(a.fogNear, b.fogNear, t); out.fogFar = mix(a.fogFar, b.fogFar, t);
  out.hemiSky = mixHex(a.hemiSky, b.hemiSky, t); out.hemiGround = mixHex(a.hemiGround, b.hemiGround, t); out.hemi = mix(a.hemi, b.hemi, t);
  out.sun = mixHex(a.sun, b.sun, t); out.sunPower = mix(a.sunPower, b.sunPower, t);
  out.exposure = mix(a.exposure, b.exposure, t); out.env = mix(a.env, b.env, t);
  out.ground = mixHex(a.ground, b.ground, t); out.night = mix(a.night, b.night, t);
  return out;
}

export const hexCss = (n: number): string => '#' + n.toString(16).padStart(6, '0');
export const rgbCss = (n: number, alpha?: number): string => alpha === undefined ? `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})` : `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;

/** Where an angle above the horizon (radians) falls in a list of sky stops: most of the list is spent near the horizon, where the game looks. */
export const skyPlace = (elevation: number): number => 1 - Math.sqrt(Math.max(0, Math.min(1, elevation / (Math.PI / 2))));

/** The colour of a sky at one place in its list of stops. */
export function skyColour(stops: SkyStop[], place: number): number {
  let i = 0;
  while (i < stops.length - 2 && place > stops[i + 1][0]) i++;
  const t = Math.max(0, Math.min(1, (place - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
  return mixHex(stops[i][1], stops[i + 1][1], t);
}
