// The pictures of the districts after Camden (0.15.0): The City, the South Bank, and Soho.
//
// All four districts share one façade atlas, one road and one sky (textures.ts), repainted in the dark of the
// tunnel between two districts, so that only one district's pictures are in memory at a time. This file does the
// repainting for the three new districts:
//
//   * from the painted art sheets when they are in the build (assets/art/ldn_art_<district>_*.jpg, cut from
//     Philip's ChatGPT sheets by tools/art/make_sheet_art.py), and
//   * from drawings made here in code where a sheet is not in yet, or has not loaded. Those are TEMPORARY
//     stand-ins and are listed as such in ASSET_MANIFEST.md.
//
// The cells of the atlas keep their Camden names, whatever is painted in them:
//   shop0..shop5    two fronts side by side (a 10 m building)
//   terrace0/1      a tile for the upper floors of a tall building, or a low stall (South Bank)
//   arches          one wide picture across two cells (three fronts, 16 m)
//   mural           a spare pair of fronts
//   girder          the lettering on whatever spans the road
//   brick, brickYellow, slate   wall tiles and a roof

import * as THREE from 'three';
import { Rng } from '../core/rng';
import { DISTRICTS, type DistrictId } from '../world/districts';
import { hexCss, rgbCss, skyColour, skyPlace, type DistrictLook, type SkyStop } from './districtLooks';
import { BACKDROP, type FacadeAtlas } from './textures';

type Ctx = CanvasRenderingContext2D;
type Box = [number, number, number, number];

/** The painted pictures of one district. Any of them may be missing: its place is then drawn in code. */
export interface DistrictArt {
  /** Six fronts side by side, roof to pavement. */
  fronts?: HTMLImageElement;
  /** The lettering for over the road (top strip) and four square tiles in a row beneath it. */
  extras?: HTMLImageElement;
  /** Sky and skyline, three times as wide as it is high. */
  skyline?: HTMLImageElement;
}

// every picture of this kind that is in the build (a district whose sheets are not in yet simply has none)
const FILES = import.meta.glob('../../assets/art/ldn_art_{city,southbank,soho}_*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const load = (url: string | undefined) => new Promise<HTMLImageElement | undefined>(resolve => {
  if (!url) { resolve(undefined); return; }
  const im = new Image();
  im.onload = () => resolve(im);
  im.onerror = () => resolve(undefined);
  im.src = url;
});

/** Which of a district's painted pictures are in this build. */
export function districtArtIn(id: DistrictId): { fronts: boolean; extras: boolean; skyline: boolean } {
  const has = (part: string) => Object.keys(FILES).some(k => k.endsWith(`ldn_art_${id}_${part}.jpg`));
  return { fronts: has('fronts'), extras: has('extras'), skyline: has('skyline') };
}

/** Load a district's painted pictures (those that exist). They are let go again once they have been painted. */
export async function loadDistrictArt(id: DistrictId): Promise<DistrictArt> {
  const url = (part: string) => Object.entries(FILES).find(([k]) => k.endsWith(`ldn_art_${id}_${part}.jpg`))?.[1];
  const [fronts, extras, skyline] = await Promise.all([load(url('fronts')), load(url('extras')), load(url('skyline'))]);
  return { fronts, extras, skyline };
}

// ---------------------------------------------------------------- what goes where

/** Where one front ends and the next begins, as fractions of the picture's width. */
const EDGES: Record<string, number[]> = {
  city: [0, 372, 720, 1030, 1373, 1715, 2061].map(x => x / 2061),
  southbank: [0, 383, 688, 1005, 1375, 1676, 2061].map(x => x / 2061),
  soho: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1],          // replaced by measured edges when sheet 29 is cut
};

/** One cell of the atlas: the fronts that go in it side by side, and (optionally) the part of each front used: x0, y0, x1, y1 as fractions. */
interface Piece { cell: string; fronts: number[]; crop?: Box; }

const PAIRS = (pairs: [number, number][]): Piece[] => pairs.map((p, i) => ({ cell: 'shop' + i, fronts: p }));

const LAYOUT: Record<string, Piece[]> = {
  // 0 glass lobby, 1 bank, 2 coffee shop, 3 pub, 4 market arcade, 5 steel and glass lobby
  city: [
    ...PAIRS([[0, 5], [1, 2], [3, 4], [2, 3], [4, 1], [5, 0]]),
    { cell: 'terrace0', fronts: [0], crop: [0.14, 0, 0.87, 0.215] },    // one glass floor, for stacking into a tower
    { cell: 'terrace1', fronts: [5], crop: [0.1, 0.085, 0.9, 0.29] },
    { cell: 'arches', fronts: [1, 4, 3] },
    { cell: 'mural', fronts: [2, 1] },
  ],
  // 0 concert hall, 1 skate space, 2 book stall (low), 3 gallery in a warehouse, 4 ice cream kiosk (low), 5 fish bar
  southbank: [
    ...PAIRS([[0, 1], [3, 5], [1, 3], [5, 0], [3, 0], [5, 1]]),
    { cell: 'terrace0', fronts: [2], crop: [0, 0.385, 1, 1] },
    { cell: 'terrace1', fronts: [4], crop: [0, 0.29, 1, 1] },
    { cell: 'arches', fronts: [1, 0, 1] },
    { cell: 'mural', fronts: [1, 1] },
  ],
  // 0 theatre, 1 noodle bar, 2 record shop, 3 jazz club, 4 bakery, 5 cinema
  soho: [
    ...PAIRS([[0, 1], [2, 3], [4, 5], [1, 2], [3, 4], [5, 0]]),
    { cell: 'arches', fronts: [5, 0, 1] },
    { cell: 'mural', fronts: [3, 2] },
  ],
};

// ---------------------------------------------------------------- code-drawn stand-ins (TEMPORARY)

interface Front { name: string; wall: string; trim: string; sign: string; ink: string; glass?: boolean; brick?: boolean; awning?: string; neon?: string; low?: boolean; graffiti?: boolean; }

const FRONTS: Record<string, Front[]> = {
  city: [
    { name: 'HARGREAVE & PIKE', wall: '#5f86ad', trim: '#2b3a4d', sign: '#c9a44a', ink: '#1b1b1f', glass: true },
    { name: "MERCER'S BANK", wall: '#e6ddc8', trim: '#b9ad92', sign: '#efe7d2', ink: '#2a2620' },
    { name: 'FLAT WHITE CITY', wall: '#a8563c', trim: '#1d5a4c', sign: '#f1e7c8', ink: '#1b1b1f', brick: true, awning: '#d0262c' },
    { name: 'THE QUILL & LEDGER', wall: '#f2ead6', trim: '#1b1b1f', sign: '#1b1b1f', ink: '#e8c35a' },
    { name: 'POULTRY LANE MARKET', wall: '#2f8f6a', trim: '#b3261e', sign: '#f4ecd8', ink: '#7a1f1f' },
    { name: 'ONE CORNHILL YARD', wall: '#8ea2b8', trim: '#59616d', sign: '#c9ccd2', ink: '#1b1b1f', glass: true },
  ],
  southbank: [
    { name: 'RIVERSIDE HALL', wall: '#b9a79c', trim: '#8a7a72', sign: '#cbb9ae', ink: '#1b1b1f' },
    { name: '', wall: '#a8968c', trim: '#7a6a62', sign: '#a8968c', ink: '#ffffff', graffiti: true },
    { name: 'BRIDGE BOOKS', wall: '#3d2f24', trim: '#20452c', sign: '#20452c', ink: '#f2d27a', awning: '#2f6b3f', low: true },
    { name: 'TIDE GALLERY', wall: '#b56a3c', trim: '#7a4326', sign: '#f1e7c8', ink: '#2a2620', brick: true },
    { name: '99 FLAKES', wall: '#fbe9ee', trim: '#e2557f', sign: '#fbe9ee', ink: '#8a1f3a', awning: '#f06a9a', low: true },
    { name: 'THE SALTY PIER', wall: '#2f4a8c', trim: '#1c2f5c', sign: '#f1e7c8', ink: '#1c2f5c' },
  ],
  soho: [
    { name: 'THE REGAL', wall: '#2a1420', trim: '#5a1626', sign: '#3a0c18', ink: '#ffd23a', neon: '#ff3fa4' },
    { name: 'LUCKY NOODLE', wall: '#1c1420', trim: '#7a1f1f', sign: '#2a0c0c', ink: '#ff5a36', neon: '#ffd23a' },
    { name: 'SPIN CITY RECORDS', wall: '#141a2c', trim: '#1f2f5c', sign: '#0c1226', ink: '#35e0ff', neon: '#35e0ff' },
    { name: 'BLUE CAT CLUB', wall: '#0f1430', trim: '#1b2460', sign: '#0a0e26', ink: '#6f8cff', neon: '#9b5cf0' },
    { name: 'GOLDEN BUN BAKERY', wall: '#2a1c14', trim: '#6b4a1c', sign: '#24160c', ink: '#ffc24a', neon: '#ffb02e' },
    { name: 'THE ELECTRIC', wall: '#1a1024', trim: '#4a1f6b', sign: '#160c22', ink: '#ff7ad6', neon: '#58e08a' },
  ],
};

const shade = (hex: string, f: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (sh: number) => Math.max(0, Math.min(255, Math.round(((n >> sh) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

function fitText(ctx: Ctx, text: string, cx: number, cy: number, w: number, size: number, fill: string, glow = ''): void {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const face = '"Arial Black", "Trebuchet MS", Arial, sans-serif';
  ctx.font = `900 ${size}px ${face}`;
  while (ctx.measureText(text).width > w && size > 9) { size -= 1; ctx.font = `900 ${size}px ${face}`; }
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = size * 0.7; ctx.fillStyle = glow; ctx.fillText(text, cx, cy); ctx.fillText(text, cx, cy); }
  ctx.fillStyle = fill; ctx.fillText(text, cx, cy);
  ctx.restore();
}

/** One code-drawn front (a stand-in for a painted one), filling a box of the atlas. */
function standIn(ctx: Ctx, x: number, y: number, w: number, h: number, f: Front, rng: Rng, night: boolean): void {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const lit = (a: number) => `rgba(255,${190 + rng.int(0, 40)},${90 + rng.int(0, 60)},${a})`;
  // wall
  ctx.fillStyle = f.wall; ctx.fillRect(x, y, w, h);
  if (f.brick || night) {
    for (let yy = y, row = 0; yy < y + h; yy += 9, row++) for (let xx = x - (row % 2 ? 13 : 0); xx < x + w; xx += 26) {
      ctx.fillStyle = shade(f.wall, 0.84 + rng.next() * 0.3); ctx.fillRect(xx + 1, yy + 1, 24, 7);
    }
  } else if (!f.glass) for (let i = 0; i < 60; i++) { ctx.fillStyle = shade(f.wall, 0.92 + rng.next() * 0.14); ctx.globalAlpha = 0.4; ctx.fillRect(x + rng.next() * w, y + rng.next() * h, 10 + rng.next() * 50, 2 + rng.next() * 5); ctx.globalAlpha = 1; }
  const shopY = y + h * (f.low ? 0.3 : 0.56), signH = h * (f.low ? 0.16 : 0.085);
  if (f.graffiti) {
    // a concrete undercroft: deck above, shadow below, colour all over the wall
    ctx.fillStyle = shade(f.wall, 0.45); ctx.fillRect(x, y + h * 0.33, w, h * 0.67);
    const pal = ['#ff4fa3', '#9b5cf0', '#39c8f2', '#ffd23a', '#58e08a', '#ff7a3a'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = pal[rng.int(0, 5)]; ctx.strokeStyle = '#1b1030'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(x + w * (0.12 + rng.next() * 0.76), y + h * (0.55 + rng.next() * 0.32), w * (0.08 + rng.next() * 0.1), h * (0.05 + rng.next() * 0.07), rng.next() * 3, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = shade(f.wall, 1.05); ctx.fillRect(x, y + h * 0.1, w, h * 0.06); ctx.fillRect(x, y + h * 0.27, w, h * 0.07);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,214,150,0.9)'; ctx.fillRect(x + w * (0.12 + i * 0.3), y + h * 0.36, w * 0.18, 5); }
  } else if (f.glass) {
    // a curtain wall: panes, mullions, a few lit offices
    const cols = 4, rows = 5, pw = w / cols, ph = (shopY - y) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const g = ctx.createLinearGradient(0, y + r * ph, 0, y + (r + 1) * ph);
      g.addColorStop(0, shade(f.wall, 1.25)); g.addColorStop(1, shade(f.wall, 0.8));
      ctx.fillStyle = g; ctx.fillRect(x + c * pw + 3, y + r * ph + 3, pw - 6, ph - 6);
      if (rng.chance(0.3)) { ctx.fillStyle = lit(0.55); ctx.fillRect(x + c * pw + 3, y + r * ph + ph * 0.45, pw - 6, ph * 0.5); }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.moveTo(x, y + (shopY - y) * 0.7); ctx.lineTo(x + w * 0.7, y); ctx.lineTo(x + w, y); ctx.lineTo(x, y + (shopY - y)); ctx.fill();
  } else if (!f.low) {
    // two floors of windows
    ctx.fillStyle = shade(f.trim, 1.0); ctx.fillRect(x, y, w, h * 0.03);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const wx = x + w * (0.14 + c * 0.44), wy = y + h * (0.09 + r * 0.22), ww = w * 0.28, wh = h * 0.15;
      ctx.fillStyle = night ? '#0c0c14' : shade(f.trim, 1.25); ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
      const on = night ? rng.chance(0.7) : rng.chance(0.25);
      const g = ctx.createLinearGradient(0, wy, 0, wy + wh);
      if (on) { g.addColorStop(0, '#ffe2a0'); g.addColorStop(1, '#f2a94a'); } else if (night) { g.addColorStop(0, '#1a2140'); g.addColorStop(1, '#0c1024'); } else { g.addColorStop(0, '#9fc4e6'); g.addColorStop(1, '#3a5578'); }
      ctx.fillStyle = g; ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = night ? '#0c0c14' : '#f4f1ea'; ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh); ctx.fillRect(wx, wy + wh / 2 - 2, ww, 4);
    }
  } else {
    // a low stall: what is above it is trees and sky in the painted sheet; here, plain dusk
    const g = ctx.createLinearGradient(0, y, 0, shopY); g.addColorStop(0, '#b06aa8'); g.addColorStop(1, '#f2a070');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, shopY - y);
  }
  if (!f.graffiti) {
    // the shop: sign, window, door
    ctx.fillStyle = shade(f.trim, 0.7); ctx.fillRect(x, shopY, w, y + h - shopY);
    ctx.fillStyle = f.sign; ctx.fillRect(x + 6, shopY + 4, w - 12, signH);
    fitText(ctx, f.name, x + w / 2, shopY + 4 + signH / 2 + 1, w - 30, signH * 0.62, f.ink, night ? f.neon ?? '' : '');
    if (night && f.neon) { ctx.strokeStyle = f.neon; ctx.lineWidth = 3; ctx.shadowColor = f.neon; ctx.shadowBlur = 14; ctx.strokeRect(x + 8, shopY + 6, w - 16, signH - 4); ctx.strokeRect(x + 8, shopY + 6, w - 16, signH - 4); ctx.shadowBlur = 0; }
    const top = shopY + signH + 10, bh = y + h - top;
    if (f.awning) for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#f7f3e6' : f.awning; ctx.fillRect(x + (w / 8) * i, top, w / 8 + 1, bh * 0.16); }
    const wy = top + (f.awning ? bh * 0.18 : 6), wh = bh * 0.72 - (f.awning ? bh * 0.16 : 0);
    const g = ctx.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, night ? '#ffe9b0' : '#6f8fb0'); g.addColorStop(0.5, '#f1c373'); g.addColorStop(1, night ? '#c9762c' : '#8f5d2c');
    ctx.fillStyle = g; ctx.fillRect(x + w * 0.07, wy, w * 0.56, wh);
    ctx.fillStyle = shade(f.trim, 0.5); ctx.fillRect(x + w * 0.7, wy, w * 0.22, y + h - wy);
    ctx.fillStyle = night ? '#ffd98a' : '#33485f'; ctx.fillRect(x + w * 0.73, wy + 10, w * 0.16, wh * 0.6);
    for (let i = 0; i < 7; i++) { ctx.fillStyle = ['#d8452e', '#f2b632', '#2f8f7a', '#f4efe2', '#5a3e8c', '#e77b2f'][rng.int(0, 5)]; const bw = 10 + rng.next() * 22, bhh = 12 + rng.next() * 30; ctx.fillRect(x + w * 0.09 + rng.next() * (w * 0.5 - bw), wy + wh - bhh, bw, bhh); }
    ctx.strokeStyle = f.trim; ctx.lineWidth = 5; ctx.strokeRect(x + w * 0.07, wy, w * 0.56, wh);
    if (night && f.neon) {
      // a blade sign up the wall, and the glow of the shop on the wet pavement
      const bx = x + w * 0.5 - 13, by = y + h * 0.1;
      ctx.shadowColor = f.neon; ctx.shadowBlur = 16; ctx.fillStyle = f.neon; ctx.fillRect(bx, by, 26, h * 0.34); ctx.fillRect(bx, by, 26, h * 0.34);
      ctx.shadowBlur = 0; ctx.fillStyle = '#12081a'; ctx.fillRect(bx + 4, by + 4, 18, h * 0.34 - 8);
      ctx.fillStyle = f.ink; for (let i = 0; i < 5; i++) ctx.fillRect(bx + 7, by + 12 + i * (h * 0.34 - 24) / 5, 12, 9);
    }
  }
  // damp at the foot of the wall
  const dg = ctx.createLinearGradient(0, y + h - 40, 0, y + h);
  dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, night ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.28)');
  ctx.fillStyle = dg; ctx.fillRect(x, y + h - 40, w, 40);
  ctx.restore();
}

/** A wall tile drawn in code: blocks of stone, concrete, brick, or glass. */
function wallTile(ctx: Ctx, r: Box, base: string, kind: 'blocks' | 'concrete' | 'brick' | 'glass' | 'roof' | 'windows', rng: Rng): void {
  const [x, y, w, h] = [r[0] - 8, r[1] - 8, r[2] + 16, r[3] + 16];
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  if (kind === 'blocks' || kind === 'brick' || kind === 'windows') {
    const bh = kind === 'blocks' ? 26 : 10, bw = kind === 'blocks' ? 64 : 30;
    ctx.fillStyle = shade(base, 0.7); ctx.fillRect(x, y, w, h);
    for (let yy = y, row = 0; yy < y + h; yy += bh, row++) for (let xx = x - (row % 2 ? bw / 2 : 0); xx < x + w; xx += bw) { ctx.fillStyle = shade(base, 0.9 + rng.next() * 0.2); ctx.fillRect(xx + 1, yy + 1, bw - 2, bh - 2); }
    if (kind === 'windows') for (let c = 0; c < 2; c++) for (let rw = 0; rw < 2; rw++) {
      const wx = x + w * (0.14 + c * 0.5), wy = y + h * (0.1 + rw * 0.48), ww = w * 0.22, wh = h * 0.3;
      ctx.fillStyle = rng.chance(0.65) ? '#ffd98a' : '#141a36'; ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = '#0c0c14'; ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
    }
  } else if (kind === 'concrete') {
    for (let yy = y; yy < y + h; yy += 14) { ctx.fillStyle = shade(base, 0.92 + rng.next() * 0.14); ctx.fillRect(x, yy, w, 13); }
    for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(40,30,30,0.12)'; ctx.fillRect(x + rng.next() * w, y, 3 + rng.next() * 8, h); }
  } else if (kind === 'glass') {
    const cols = 4, rows = 3, pw = w / cols, ph = h / rows;
    for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
      const g = ctx.createLinearGradient(0, y + rr * ph, 0, y + (rr + 1) * ph);
      g.addColorStop(0, shade(base, 1.3)); g.addColorStop(1, shade(base, 0.82));
      ctx.fillStyle = g; ctx.fillRect(x + c * pw + 2, y + rr * ph + 2, pw - 4, ph - 4);
    }
  } else for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + i * 18, w, 3); }
  ctx.restore();
}

interface Banner { text: string; bg: [string, string]; ink: string; edge: string; stud: string; }
const BANNERS: Record<string, Banner> = {
  city: { text: 'THE CITY', bg: ['#dfe6ee', '#aebccb'], ink: '#1f2a3a', edge: '#59616d', stud: '#f4f6f8' },
  southbank: { text: 'SOUTH BANK', bg: ['#7a2a3a', '#4f1826'], ink: '#f7ead2', edge: '#33101a', stud: '#e8b93a' },
  soho: { text: 'CHINATOWN', bg: ['#c8202a', '#8f1219'], ink: '#ffd45a', edge: '#e8b93a', stud: '#ffd45a' },
};

function banner(ctx: Ctx, r: Box, b: Banner): void {
  const [x, y, w, h] = r;
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, b.bg[0]); g.addColorStop(1, b.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = b.edge; ctx.fillRect(x, y, w, 16); ctx.fillRect(x, y + h - 16, w, 16);
  ctx.fillStyle = b.stud; for (let px = x + 12; px < x + w; px += 28) { ctx.beginPath(); ctx.arc(px, y + 8, 3.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(px, y + h - 8, 3.5, 0, 7); ctx.fill(); }
  // the lettering sits in the middle of the cell: RoadView stretches only the plain ends
  ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = b.edge; ctx.lineJoin = 'round';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = 86; const face = '"Arial Black", "Trebuchet MS", Arial, sans-serif';
  ctx.font = `900 ${size}px ${face}`;
  while (ctx.measureText(b.text).width > w * 0.8 && size > 20) { size -= 2; ctx.font = `900 ${size}px ${face}`; }
  ctx.strokeText(b.text, x + w / 2, y + h / 2 + 3); ctx.fillStyle = b.ink; ctx.fillText(b.text, x + w / 2, y + h / 2 + 3);
  ctx.restore();
}

// ---------------------------------------------------------------- painting the atlas

/** Repaint the shared façade atlas for one of the three new districts. */
export function paintDistrictAtlas(atlas: FacadeAtlas, id: Exclude<DistrictId, 'camden'>, art: DistrictArt): void {
  const ctx = atlas.ctx, rng = new Rng(3000 + id.length * 37), night = id === 'soho';
  const fronts = FRONTS[id], E = EDGES[id];
  // 1. the fronts
  for (const piece of LAYOUT[id]) {
    const r = atlas.cell(piece.cell), n = piece.fronts.length;
    piece.fronts.forEach((fi, k) => {
      const x = r[0] + (k * r[2]) / n, w = r[2] / n;
      if (art.fronts) {
        const W = art.fronts.width, H = art.fronts.height, c = piece.crop ?? [0, 0, 1, 1];
        const fx = E[fi] * W, fw = (E[fi + 1] - E[fi]) * W;
        ctx.drawImage(art.fronts, fx + c[0] * fw, c[1] * H, (c[2] - c[0]) * fw, (c[3] - c[1]) * H, x, r[1], w + 0.5, r[3]);
      } else if (piece.crop && !fronts[fi].low) {
        // an upper-floor tile cut from a front: in code, a tile of the same wall
        wallTile(ctx, [x + 8, r[1] + 8, w - 16, r[3] - 16], fronts[fi].wall, fronts[fi].glass ? 'glass' : 'windows', rng);
      } else standIn(ctx, x, r[1], w, r[3], piece.crop ? { ...fronts[fi], low: false, awning: fronts[fi].awning } : fronts[fi], rng, night);
    });
  }
  // Soho's upper floors (no painted tile for them): dark brick with lit windows
  if (id === 'soho') for (const name of ['terrace0', 'terrace1']) { const r = atlas.cell(name); wallTile(ctx, [r[0] + 8, r[1] + 8, r[2] - 16, r[3] - 16], name === 'terrace0' ? '#2a1c2c' : '#1c2038', 'windows', rng); }
  // 2. what spans the road, and the wall tiles
  const g = atlas.cell('girder'), b = atlas.cell('brick'), by = atlas.cell('brickYellow'), sl = atlas.cell('slate');
  if (art.extras) {
    // the sheet: a long panel across the top third, then four square tiles in a row (wall, wall, paving, road)
    const W = art.extras.width, H = art.extras.height, th = H * 0.36, tw = W / 4;
    ctx.drawImage(art.extras, 0, 0, W, th, g[0], g[1], g[2], g[3]);
    const tileInto = (i: number, r: Box, size: number) => {
      ctx.save(); ctx.beginPath(); ctx.rect(r[0] - 8, r[1] - 8, r[2] + 16, r[3] + 16); ctx.clip();
      for (let yy = r[1] - 8; yy < r[1] + r[3] + 8; yy += size) for (let xx = r[0] - 8; xx < r[0] + r[2] + 8; xx += size) ctx.drawImage(art.extras!, i * tw + 6, th + 6, tw - 12, H - th - 12, xx, yy, size + 0.5, size + 0.5);
      ctx.restore();
    };
    tileInto(0, b, 200); tileInto(1, by, 200);
  } else {
    banner(ctx, g, BANNERS[id]);
    if (id === 'city') { wallTile(ctx, b, '#d9cfb9', 'blocks', rng); wallTile(ctx, by, '#6f93b8', 'glass', rng); }
    else if (id === 'southbank') { wallTile(ctx, b, '#b3a197', 'concrete', rng); wallTile(ctx, by, '#7a4630', 'brick', rng); }
    else { wallTile(ctx, b, '#2a1c2c', 'brick', rng); wallTile(ctx, by, '#1c2038', 'brick', rng); }
  }
  wallTile(ctx, sl, id === 'soho' ? '#14141c' : id === 'city' ? '#4a5260' : '#4a3f48', 'roof', rng);
  atlas.art = false;
  atlas.banner = art.extras ? 5.5 : 2.56;
  atlas.touch();
}

// ---------------------------------------------------------------- sky and skyline

/** The colours of a painted skyline's sky, read from the picture itself: top of the picture down to its horizon. */
export function sampleSky(img: HTMLImageElement): SkyStop[] {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, 8, 64);
  const px = ctx.getImageData(0, 0, 8, 64).data;
  const row = (v: number): number => {
    const y = Math.max(0, Math.min(63, Math.round(v * 63)));
    let r = 0, g = 0, b = 0;
    for (let x = 0; x < 8; x++) { r += px[(y * 8 + x) * 4]; g += px[(y * 8 + x) * 4 + 1]; b += px[(y * 8 + x) * 4 + 2]; }
    return (Math.round(r / 8) << 16) | (Math.round(g / 8) << 8) | Math.round(b / 8);
  };
  // each stop is the picture's colour at the height that angle of sky has on the backdrop
  const stops: SkyStop[] = [];
  for (let i = 0; i <= 10; i++) {
    const place = i / 10, elevation = (1 - place) * (1 - place) * (Math.PI / 2);
    const v = BACKDROP.horizon - (Math.tan(Math.min(elevation, 1.45)) * BACKDROP.distance) / BACKDROP.height;
    stops.push([place, row(Math.max(0, Math.min(0.62, v)))]);
  }
  return stops;
}

/** A district's skyline for the far end of the road, drawn in code (a TEMPORARY stand-in for a painted sheet). */
function drawSkyline(ctx: Ctx, id: DistrictId, W: number, H: number, look: DistrictLook): void {
  const rng = new Rng(8100 + id.length * 13), base = H * BACKDROP.horizon;
  // the sky behind, in the same colours as the dome at each height
  for (let y = 0; y < H; y++) {
    const elevation = Math.atan(((BACKDROP.horizon - y / H) * BACKDROP.height) / BACKDROP.distance);
    ctx.fillStyle = rgbCss(skyColour(look.sky, skyPlace(Math.max(0, elevation)))); ctx.fillRect(0, y, W, 1);
  }
  const haze = (col: number, t: number) => { const f = look.fog; const ch = (sh: number) => Math.round(((col >> sh) & 255) + (((f >> sh) & 255) - ((col >> sh) & 255)) * t); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
  if (id === 'southbank') {
    // the sun going down behind the bridge
    const sx = W * 0.5, sy = base - H * 0.1, g = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.5);
    g.addColorStop(0, 'rgba(255,244,200,1)'); g.addColorStop(0.08, 'rgba(255,214,130,0.9)'); g.addColorStop(0.4, 'rgba(255,150,90,0.3)'); g.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (id === 'soho') {
    const g = ctx.createRadialGradient(W * 0.3, base - H * 0.42, 0, W * 0.3, base - H * 0.42, 60);
    g.addColorStop(0, 'rgba(240,240,255,1)'); g.addColorStop(0.28, 'rgba(230,232,255,0.95)'); g.addColorStop(0.32, 'rgba(160,170,255,0.22)'); g.addColorStop(1, 'rgba(160,170,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // two rows of buildings, the farther one paler
  for (let layer = 0; layer < 2; layer++) {
    const far = layer === 0;
    const col = id === 'city' ? (far ? 0x7f93ac : 0x5d7391) : id === 'southbank' ? (far ? 0x7a4a78 : 0x4a2f5c) : (far ? 0x1c2046 : 0x0e1128);
    ctx.fillStyle = haze(col, far ? 0.5 : 0.22);
    let x = -20;
    while (x < W) {
      const tower = id === 'city' && rng.chance(far ? 0.4 : 0.3);
      const w = tower ? 34 + rng.next() * 46 : 26 + rng.next() * 60;
      const h = tower ? H * (0.2 + rng.next() * (far ? 0.3 : 0.2)) : H * (0.035 + rng.next() * (id === 'city' ? 0.1 : 0.07)) * (far ? 1.5 : 1);
      // leave the middle of the South Bank's skyline to the bridge
      const quiet = id === 'southbank' && !far && Math.abs(x + w / 2 - W / 2) < W * 0.14;
      if (!quiet) {
        const top = rng.int(0, 3);
        ctx.beginPath();
        ctx.moveTo(x, base + 4); ctx.lineTo(x, base - h);
        if (tower && top === 1) ctx.lineTo(x + w, base - h * 0.86);                   // a sloping top
        else if (tower && top === 2) { ctx.lineTo(x + w * 0.3, base - h); ctx.lineTo(x + w * 0.3, base - h * 1.08); ctx.lineTo(x + w * 0.7, base - h * 1.08); ctx.lineTo(x + w * 0.7, base - h); ctx.lineTo(x + w, base - h); }
        else if (tower && top === 3) ctx.quadraticCurveTo(x + w / 2, base - h * 1.22, x + w, base - h);   // a rounded top
        else ctx.lineTo(x + w, base - h);
        ctx.lineTo(x + w, base + 4); ctx.closePath(); ctx.fill();
        // windows: glints by day, lights after dark
        const lights = id === 'soho' ? 0.5 : id === 'southbank' ? 0.3 : 0.12;
        const save: string = ctx.fillStyle as string;
        for (let wy = base - h + 6; wy < base - 4; wy += 9) for (let wx = x + 4; wx < x + w - 5; wx += 8) if (rng.chance(lights)) {
          ctx.fillStyle = id === 'city' ? 'rgba(255,255,255,0.35)' : `rgba(255,${200 + rng.int(0, 40)},${110 + rng.int(0, 60)},${far ? 0.5 : 0.85})`;
          ctx.fillRect(wx, wy, 3.5, 4.5);
        }
        if (id === 'soho' && !far && rng.chance(0.3)) { const nc = look.road.neon[rng.int(0, look.road.neon.length - 1)]; ctx.shadowColor = nc; ctx.shadowBlur = 14; ctx.fillStyle = nc; ctx.fillRect(x + w * 0.2, base - h - 9, w * 0.6, 6); ctx.shadowBlur = 0; }
        if (id === 'city' && tower && rng.chance(0.35)) {
          // a crane on top
          ctx.strokeStyle = haze(0xc23a2a, far ? 0.5 : 0.25); ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(x + w * 0.5, base - h); ctx.lineTo(x + w * 0.5, base - h - 46); ctx.moveTo(x + w * 0.5 - 22, base - h - 40); ctx.lineTo(x + w * 0.5 + 70, base - h - 40); ctx.moveTo(x + w * 0.5 + 54, base - h - 40); ctx.lineTo(x + w * 0.5 + 54, base - h - 16); ctx.stroke();
        }
        ctx.fillStyle = save;
      }
      x += w + (tower ? rng.next() * 8 : 0);
    }
  }
  if (id === 'southbank') {
    // the lifting bridge: two towers, the walkways between their tops, the chains down to the banks
    ctx.fillStyle = haze(0x3a2550, 0.12); ctx.strokeStyle = ctx.fillStyle;
    const cx = W / 2, tw = 26, gap = 74, th = H * 0.2;
    for (const sx of [-1, 1]) {
      const tx = cx + sx * gap - tw / 2;
      ctx.fillRect(tx, base - th, tw, th + 4);
      ctx.beginPath(); ctx.moveTo(tx - 3, base - th); ctx.lineTo(tx + tw / 2, base - th - 30); ctx.lineTo(tx + tw + 3, base - th); ctx.fill();
      for (const cxn of [tx, tx + tw]) { ctx.beginPath(); ctx.moveTo(cxn - 4, base - th); ctx.lineTo(cxn, base - th - 16); ctx.lineTo(cxn + 4, base - th); ctx.fill(); }
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + sx * (gap + tw / 2), base - th * 0.8); ctx.quadraticCurveTo(cx + sx * (gap + 90), base - th * 0.2, cx + sx * (gap + 190), base - 8); ctx.stroke();
      ctx.fillStyle = 'rgba(255,214,150,0.9)'; for (let i = 0; i < 4; i++) ctx.fillRect(tx + tw / 2 - 2, base - th + 12 + i * 16, 4, 6);
      ctx.fillStyle = haze(0x3a2550, 0.12);
    }
    ctx.fillRect(cx - gap, base - th * 0.86, gap * 2, 5); ctx.fillRect(cx - gap, base - th * 0.74, gap * 2, 3);
    ctx.fillRect(cx - gap - 200, base - 14, gap * 2 + 400, 6);
  }
}

/**
 * The backdrop at the far end of the road for one of the new districts: the painted skyline if there is one,
 * otherwise the code-drawn one. It melts into the dome at the top and sides and into the haze at its foot.
 */
export function makeDistrictBackdrop(id: DistrictId, look: DistrictLook, art: DistrictArt): THREE.CanvasTexture {
  const W = art.skyline ? art.skyline.width : 1536, H = art.skyline ? art.skyline.height : 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  if (art.skyline) ctx.drawImage(art.skyline, 0, 0); else drawSkyline(ctx, id, W, H, look);
  const mist = ctx.createLinearGradient(0, H * 0.8, 0, H * 0.93);
  mist.addColorStop(0, rgbCss(look.fog, 0)); mist.addColorStop(1, rgbCss(look.fog, 1));
  ctx.fillStyle = mist; ctx.fillRect(0, H * 0.8, W, H * 0.2);
  ctx.globalCompositeOperation = 'destination-in';
  const top = ctx.createLinearGradient(0, 0, 0, H * 0.3);
  top.addColorStop(0, 'rgba(0,0,0,0)'); top.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = top; ctx.fillRect(0, 0, W, H);
  const sides = ctx.createLinearGradient(0, 0, W, 0);
  sides.addColorStop(0, 'rgba(0,0,0,0)'); sides.addColorStop(0.05, 'rgba(0,0,0,1)'); sides.addColorStop(0.95, 'rgba(0,0,0,1)'); sides.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sides; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** The name of a district as the game shows it. */
export const districtName = (id: DistrictId): string => DISTRICTS[id].name;
export { hexCss };
