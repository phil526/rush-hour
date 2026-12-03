// The street's textures: building façade atlas, wet road surface, sky,
// landmarks, coins and small sprites. Each is first drawn in code, so the game
// can start at once and still works if a picture is missing. Since 0.14.0 the
// painted art sheets (sheetArt.ts) are then laid over the code-drawn façades,
// road, sky and skyline: the `paint(art)` methods below. What is still only
// drawn in code is listed in ASSET_MANIFEST.md.

import * as THREE from 'three';
import { Rng } from '../core/rng';
import type { UvRect } from './geo';
import { SHOP_EDGES, SURFACE, type SheetArt } from './sheetArt';
import { rgbCss, skyColour, skyPlace, type RoadStyle, type SkyStop } from './districtLooks';

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

function finish(c: HTMLCanvasElement, opts: { srgb?: boolean; repeat?: boolean; aniso?: number } = {}): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat) { t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = opts.aniso ?? 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const shade = (hex: string, f: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
};

function drawUnionFlag(ctx: Ctx, x: number, y: number, W: number, H: number): void {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, W, H); ctx.clip();
  ctx.translate(x, y);
  ctx.fillStyle = '#1c2f6b'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = H * 0.2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, H); ctx.moveTo(W, 0); ctx.lineTo(0, H); ctx.stroke();
  ctx.strokeStyle = '#d0202c'; ctx.lineWidth = H * 0.075;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, H); ctx.moveTo(W, 0); ctx.lineTo(0, H); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(W / 2 - H * 0.165, 0, H * 0.33, H); ctx.fillRect(0, H / 2 - H * 0.165, W, H * 0.33);
  ctx.fillStyle = '#d0202c'; ctx.fillRect(W / 2 - H * 0.1, 0, H * 0.2, H); ctx.fillRect(0, H / 2 - H * 0.1, W, H * 0.2);
  ctx.restore();
}

// ------------------------------------------------------------------ façades

const CELL_W = 512, CELL_H = 640, ATLAS = 2048;

export interface FacadeAtlas {
  texture: THREE.CanvasTexture;
  rect(name: string): UvRect;
  names: string[];
  /** True once the painted sheets are on it: the street is then laid out to suit them (RoadView). */
  art: boolean;
  /** True once Camden's painted sheets have been given: Camden's streets are laid out to suit them even while another district is on the atlas. */
  sheets: boolean;
  /** How long the lettering in the `girder` cell is for its height (whatever spans the road is cut to suit it). */
  banner: number;
  /** Lay the painted shopfronts, arches, bridge lettering and brick over the code-drawn cells. */
  paint(art: SheetArt): void;
  /** The atlas's own canvas, for the other districts' pictures (districtArt.ts), and where a cell is on it: x, y, width, height. */
  ctx: CanvasRenderingContext2D;
  cell(name: string): [number, number, number, number];
  /** Draw Camden's code-drawn cells again (coming back round to Camden, before `paint`). */
  reset(): void;
  /** Tell the graphics card the picture has changed. */
  touch(): void;
}

/** One of the five surface tiles of sheet 09, repeated over a rectangle; each repeat is `tw` x `th` pixels. */
function tile(ctx: Ctx, art: SheetArt, which: number, x: number, y: number, w: number, h: number, tw: number, th: number): void {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let yy = y; yy < y + h; yy += th) for (let xx = x; xx < x + w; xx += tw) ctx.drawImage(art.surfaces, which * 256, 0, 256, 256, xx, yy, tw + 0.5, th + 0.5);
  ctx.restore();
}

function bricks(ctx: Ctx, x: number, y: number, w: number, h: number, base: string, rng: Rng): void {
  ctx.fillStyle = shade(base, 0.62);            // mortar
  ctx.fillRect(x, y, w, h);
  const bh = 10, bw = 30;
  for (let row = 0, yy = y; yy < y + h; yy += bh, row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let xx = x - off; xx < x + w; xx += bw) {
      ctx.fillStyle = shade(base, 0.86 + rng.next() * 0.3);
      const x0 = Math.max(x, xx + 1), x1 = Math.min(x + w, xx + bw - 1);
      if (x1 > x0) ctx.fillRect(x0, yy + 1, x1 - x0, Math.min(bh - 2, y + h - yy - 1));
    }
  }
}

function plaster(ctx: Ctx, x: number, y: number, w: number, h: number, base: string, rng: Rng): void {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = shade(base, 0.9 + rng.next() * 0.18);
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x + rng.next() * w, y + rng.next() * h, 6 + rng.next() * 40, 2 + rng.next() * 4);
  }
  ctx.globalAlpha = 1;
}

function sashWindow(ctx: Ctx, x: number, y: number, w: number, h: number, lit: boolean): void {
  ctx.fillStyle = '#e9e2d0';                     // stone surround
  ctx.fillRect(x - 8, y - 14, w + 16, h + 26);
  ctx.fillStyle = '#f7f4ea';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  const g = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
  if (lit) { g.addColorStop(0, '#ffd98a'); g.addColorStop(1, '#f2a94a'); }
  else { g.addColorStop(0, '#9fc4e6'); g.addColorStop(0.5, '#4d6f93'); g.addColorStop(1, '#2a3f5c'); }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';      // sky glint
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w * 0.55, y); ctx.lineTo(x + w * 0.8, y); ctx.lineTo(x, y + h * 0.8); ctx.fill();
  ctx.fillStyle = '#f7f4ea';
  ctx.fillRect(x, y + h / 2 - 3, w, 6);
  ctx.fillRect(x + w / 2 - 2, y, 4, h);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x - 8, y + h + 12, w + 16, 5);    // sill shadow
}

function sign(ctx: Ctx, x: number, y: number, w: number, h: number, bg: string, fg: string, text: string): void {
  ctx.fillStyle = shade(bg, 0.7);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  ctx.fillStyle = fg;
  let size = h * 0.56;
  ctx.font = `900 ${size}px "Arial Black", "Trebuchet MS", Arial, sans-serif`;
  while (ctx.measureText(text).width > w - 36 && size > 12) { size -= 2; ctx.font = `900 ${size}px "Arial Black", "Trebuchet MS", Arial, sans-serif`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 2);
}

function shopGround(ctx: Ctx, x: number, y: number, w: number, h: number, frame: string, rng: Rng, kind: number): void {
  // pilasters
  ctx.fillStyle = shade(frame, 0.8);
  ctx.fillRect(x, y, 22, h); ctx.fillRect(x + w - 22, y, 22, h);
  // stall riser
  ctx.fillStyle = frame;
  ctx.fillRect(x + 22, y + h - 52, w - 44, 52);
  ctx.fillStyle = shade(frame, 0.75);
  for (let px = x + 36; px < x + w - 60; px += 84) ctx.fillRect(px, y + h - 42, 64, 30);
  // door
  const doorX = kind % 2 ? x + 40 : x + w - 40 - 96;
  ctx.fillStyle = shade(frame, 0.9);
  ctx.fillRect(doorX, y + 10, 96, h - 10);
  const dg = ctx.createLinearGradient(0, y, 0, y + h);
  dg.addColorStop(0, '#33485f'); dg.addColorStop(1, '#141c28');
  ctx.fillStyle = dg;
  ctx.fillRect(doorX + 12, y + 22, 72, h - 80);
  // display window with warm interior
  const wx = kind % 2 ? doorX + 110 : x + 34, ww = w - 96 - 80;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#5a7896'); g.addColorStop(0.45, '#f1c373'); g.addColorStop(1, '#8f5d2c');
  ctx.fillStyle = g;
  ctx.fillRect(wx, y + 12, ww, h - 72);
  // things on display
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = ['#d8452e', '#f2b632', '#2f8f7a', '#f4efe2', '#5a3e8c', '#e77b2f'][rng.int(0, 5)];
    const bw = 18 + rng.next() * 30, bh = 20 + rng.next() * 46;
    ctx.fillRect(wx + 10 + rng.next() * (ww - 50), y + h - 64 - bh, bw, bh);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(wx, y + h * 0.55); ctx.lineTo(wx + ww * 0.4, y + 12); ctx.lineTo(wx + ww * 0.62, y + 12); ctx.lineTo(wx, y + h * 0.82); ctx.fill();
  ctx.strokeStyle = frame; ctx.lineWidth = 6;
  ctx.strokeRect(wx, y + 12, ww, h - 72);
  ctx.beginPath(); ctx.moveTo(wx + ww / 2, y + 12); ctx.lineTo(wx + ww / 2, y + h - 60); ctx.stroke();
}

function graffiti(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng): void {
  const pal = ['#ff4fa3', '#9b5cf0', '#39c8f2', '#ffd23a', '#58e08a', '#ff7a3a'];
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  // drips of colour behind
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = pal[rng.int(0, pal.length - 1)];
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(x + rng.next() * w, y + h * (0.3 + rng.next() * 0.5), w * (0.12 + rng.next() * 0.14), h * (0.14 + rng.next() * 0.2), 0, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // bubble letters
  const n = Math.max(3, Math.round(w / 80));
  const lw = w / (n + 0.4);
  for (let i = 0; i < n; i++) {
    const cx = x + lw * (i + 0.7), cy = y + h * (0.5 + (rng.next() - 0.5) * 0.18);
    const rw = lw * 0.62, rh = h * (0.3 + rng.next() * 0.1);
    const col = pal[(i + rng.int(0, 2)) % pal.length];
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate((rng.next() - 0.5) * 0.4);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14; ctx.strokeStyle = '#1b1030';
    ctx.fillStyle = col;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-rw, -rh, rw * 2, rh * 2, Math.min(rw, rh) * 0.7); else ctx.rect(-rw, -rh, rw * 2, rh * 2);
    ctx.stroke(); ctx.fill();
    // letter hole and shine
    ctx.fillStyle = '#1b1030';
    ctx.beginPath(); ctx.ellipse((rng.next() - 0.5) * rw * 0.5, (rng.next() - 0.5) * rh * 0.6, rw * 0.22, rh * 0.26, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-rw * 0.45, -rh * 0.5, rw * 0.2, rh * 0.1, -0.6, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

interface ShopSpec { wall: string; brick: boolean; frame: string; fascia: string; ink: string; name: string; }

function drawShop(ctx: Ctx, x: number, y: number, s: ShopSpec, rng: Rng, kind: number): void {
  const W = CELL_W, H = CELL_H, ground = 210;
  if (s.brick) bricks(ctx, x, y, W, H - ground, s.wall, rng); else plaster(ctx, x, y, W, H - ground, s.wall, rng);
  // parapet and cornice
  ctx.fillStyle = '#e9e2d0'; ctx.fillRect(x, y, W, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + 26, W, 6);
  // two storeys of sash windows
  for (let floor = 0; floor < 2; floor++) {
    for (let i = 0; i < 3; i++) sashWindow(ctx, x + 58 + i * 156, y + 64 + floor * 186, 84, 124, rng.chance(0.18));
  }
  ctx.fillStyle = '#e9e2d0'; ctx.fillRect(x, y + 232, W, 8);
  // shop
  const gy = y + H - ground;
  ctx.fillStyle = shade(s.frame, 0.55); ctx.fillRect(x, gy, W, ground);
  sign(ctx, x + 8, gy + 4, W - 16, 60, s.fascia, s.ink, s.name);
  shopGround(ctx, x, gy + 66, W, ground - 66, s.frame, rng, kind);
  // damp streaks near the pavement
  const g = ctx.createLinearGradient(0, y + H - 60, 0, y + H);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = g; ctx.fillRect(x, y + H - 60, W, 60);
}

function drawTerrace(ctx: Ctx, x: number, y: number, wall: string, door: string, rng: Rng): void {
  const W = CELL_W, H = CELL_H;
  bricks(ctx, x, y, W, H, wall, rng);
  ctx.fillStyle = '#e9e2d0'; ctx.fillRect(x, y, W, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + 22, W, 6);
  for (let floor = 0; floor < 2; floor++) for (let i = 0; i < 2; i++) sashWindow(ctx, x + 70 + i * 250, y + 60 + floor * 190, 96, 130, rng.chance(0.25));
  // ground floor: door with fanlight and one tall window
  const gy = y + 430;
  ctx.fillStyle = '#e9e2d0'; ctx.fillRect(x + 50, gy - 14, 150, H - 430 + 14);
  ctx.fillStyle = door; ctx.fillRect(x + 66, gy + 40, 118, H - 470);
  ctx.fillStyle = shade(door, 0.7);
  ctx.fillRect(x + 80, gy + 56, 40, 60); ctx.fillRect(x + 130, gy + 56, 40, 60);
  ctx.fillRect(x + 80, gy + 128, 40, 66); ctx.fillRect(x + 130, gy + 128, 40, 66);
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x + 172, gy + 126, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#9fc4e6'; ctx.beginPath(); ctx.ellipse(x + 125, gy + 36, 58, 30, 0, Math.PI, 0); ctx.fill();
  sashWindow(ctx, x + 290, gy + 10, 130, 140, rng.chance(0.3));
  // step and damp
  ctx.fillStyle = '#b9b3a6'; ctx.fillRect(x + 40, y + H - 14, 170, 14);
  const g = ctx.createLinearGradient(0, y + H - 50, 0, y + H);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g; ctx.fillRect(x, y + H - 50, W, 50);
}

function drawArch(ctx: Ctx, x: number, y: number, rng: Rng, shopName: string | null): void {
  const W = CELL_W, H = CELL_H;
  bricks(ctx, x, y, W, H, '#8a4a36', rng);
  // soot and weathering
  const sg = ctx.createLinearGradient(0, y, 0, y + H);
  sg.addColorStop(0, 'rgba(20,10,10,0.35)'); sg.addColorStop(0.3, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = sg; ctx.fillRect(x, y, W, H);
  ctx.fillStyle = '#d9cfbd'; ctx.fillRect(x, y + 34, W, 16);   // stone string course
  const cx = x + W / 2, r = 200, top = y + 150;
  // arch ring
  ctx.fillStyle = '#6e3626';
  ctx.beginPath(); ctx.moveTo(cx - r - 22, y + H); ctx.lineTo(cx - r - 22, top + r); ctx.arc(cx, top + r, r + 22, Math.PI, 0); ctx.lineTo(cx + r + 22, y + H); ctx.closePath(); ctx.fill();
  // opening
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx - r, y + H); ctx.lineTo(cx - r, top + r); ctx.arc(cx, top + r, r, Math.PI, 0); ctx.lineTo(cx + r, y + H); ctx.closePath(); ctx.clip();
  if (shopName) {
    const g = ctx.createLinearGradient(0, top, 0, y + H);
    g.addColorStop(0, '#2b2f3a'); g.addColorStop(0.5, '#f1c373'); g.addColorStop(1, '#7a4e26');
    ctx.fillStyle = g; ctx.fillRect(cx - r, top, r * 2, H);
    sign(ctx, cx - r + 20, top + 150, r * 2 - 40, 56, '#12203f', '#ffd23a', shopName);
    ctx.fillStyle = '#12203f'; ctx.fillRect(cx - 44, top + 240, 88, H);
    ctx.strokeStyle = '#12203f'; ctx.lineWidth = 8; ctx.strokeRect(cx - r + 24, top + 226, r * 2 - 48, 190);
  } else {
    // roller shutter with graffiti
    ctx.fillStyle = '#7d8590'; ctx.fillRect(cx - r, top, r * 2, H);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let yy = top; yy < y + H; yy += 14) ctx.fillRect(cx - r, yy, r * 2, 4);
    graffiti(ctx, cx - r + 10, top + 150, r * 2 - 20, 250, rng);
  }
  ctx.restore();
}

function drawMural(ctx: Ctx, x: number, y: number, rng: Rng): void {
  bricks(ctx, x, y, CELL_W, CELL_H, '#9a5a40', rng);
  ctx.fillStyle = '#e9e2d0'; ctx.fillRect(x, y, CELL_W, 22);
  graffiti(ctx, x + 6, y + 190, CELL_W - 12, 250, rng);
  graffiti(ctx, x + 40, y + 440, CELL_W - 120, 170, rng);
}

export function makeFacadeAtlas(): FacadeAtlas {
  const [c, ctx] = canvas(ATLAS, ATLAS);
  const cells = new Map<string, [number, number, number, number]>();
  const cell = (name: string, col: number, row: number) => { cells.set(name, [col * CELL_W, row * CELL_H, CELL_W, CELL_H]); return [col * CELL_W, row * CELL_H] as const; };
  const drawBase = (): void => {
  const rng = new Rng(2026);
  ctx.fillStyle = '#777'; ctx.fillRect(0, 0, ATLAS, ATLAS);

  const shops: ShopSpec[] = [
    { wall: '#a8563c', brick: true, frame: '#1f3a5c', fascia: '#12203f', ink: '#ffd23a', name: 'LOCK RECORDS' },
    { wall: '#c9a25a', brick: true, frame: '#7a1f1f', fascia: '#b3261e', ink: '#fff4d6', name: 'CANAL CAFÉ' },
    { wall: '#e86a5a', brick: false, frame: '#1d5a4c', fascia: '#14463b', ink: '#f7f4ea', name: 'CHALK CYCLES' },
    { wall: '#5aa7c7', brick: false, frame: '#2a2a33', fascia: '#16161c', ink: '#ff4fa3', name: 'VINYL & INK' },
    { wall: '#f0c75e', brick: false, frame: '#3a2a5c', fascia: '#5a3e8c', ink: '#ffe9a8', name: 'TOWPATH TATTOO' },
    { wall: '#9c4a34', brick: true, frame: '#20452c', fascia: '#2f6b3f', ink: '#fff4d6', name: 'NAZ GROCERS' },
  ];
  shops.forEach((s, i) => { const [x, y] = cell('shop' + i, i % 4, Math.floor(i / 4)); drawShop(ctx, x, y, s, rng, i); });
  { const [x, y] = cell('terrace0', 2, 1); drawTerrace(ctx, x, y, '#a8563c', '#1f3a5c', rng); }
  { const [x, y] = cell('terrace1', 3, 1); drawTerrace(ctx, x, y, '#b98c4e', '#b3261e', rng); }
  { const [x, y] = cell('arch0', 0, 2); drawArch(ctx, x, y, rng, null); }
  { const [x, y] = cell('arch1', 1, 2); drawArch(ctx, x, y, rng, 'ARCH 7 BIKES'); }
  { const [x, y] = cell('mural', 2, 2); drawMural(ctx, x, y, rng); }
  {
    // bridge girder with lettering, plus a strip of plain brick below it
    const [x, y] = cell('spare', 3, 2);
    const g = ctx.createLinearGradient(0, y, 0, y + 200);
    g.addColorStop(0, '#2c6f8f'); g.addColorStop(1, '#1d4f6b');
    ctx.fillStyle = g; ctx.fillRect(x, y, CELL_W, 200);
    ctx.fillStyle = '#143a50'; ctx.fillRect(x, y, CELL_W, 16); ctx.fillRect(x, y + 184, CELL_W, 16);
    ctx.fillStyle = '#f2c14e';
    for (let px = x + 12; px < x + CELL_W; px += 28) { ctx.beginPath(); ctx.arc(px, y + 8, 3.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(px, y + 192, 3.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f7f1dc';
    ctx.font = '900 92px "Arial Black", "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 10; ctx.strokeStyle = '#123246'; ctx.lineJoin = 'round';
    ctx.strokeText('CAMDEN', x + CELL_W / 2, y + 104);
    ctx.fillText('CAMDEN', x + CELL_W / 2, y + 104);
    cells.set('girder', [x, y, CELL_W, 200]);
    bricks(ctx, x, y + 208, CELL_W, 200, '#8a4a36', rng);
    cells.set('brick', [x + 8, y + 216, CELL_W - 16, 184]);
    bricks(ctx, x, y + 416, 250, 216, '#b98c4e', rng);
    cells.set('brickYellow', [x + 8, y + 424, 234, 200]);
    ctx.fillStyle = '#3d4350'; ctx.fillRect(x + 258, y + 416, 254, 216);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 258, y + 416 + i * 18, 254, 3); }
    cells.set('slate', [x + 266, y + 424, 238, 200]);
  }
  // plain white cell for untextured parts of an atlas mesh
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 1930, 110, 110);
  cells.set('white', [8, 1938, 94, 94]);
  drawUnionFlag(ctx, 130, 1930, 176, 110);
  cells.set('flag', [130, 1930, 176, 110]);
  // the two arch cells together: the other districts put one wide front there (Camden's painted arches use it too)
  const a0 = cells.get('arch0')!;
  cells.set('arches', [a0[0], a0[1], a0[2] * 2, a0[3]]);
  };
  drawBase();

  const texture = finish(c, { aniso: 8 });
  return {
    texture,
    names: [...cells.keys()].filter(n => n !== 'arches'),
    art: false,
    sheets: false,
    banner: 3.2,
    ctx,
    cell(name: string) { return cells.get(name) ?? cells.get('white')!; },
    reset(): void { drawBase(); this.art = false; this.banner = 3.2; this.names = this.names.filter(n => n !== 'arches'); texture.needsUpdate = true; },
    touch(): void { texture.needsUpdate = true; },
    rect(name: string): UvRect {
      const r = cells.get(name) ?? cells.get('white')!;
      const pad = 2;
      return [(r[0] + pad) / ATLAS, 1 - (r[1] + r[3] - pad) / ATLAS, (r[0] + r[2] - pad) / ATLAS, 1 - (r[1] + pad) / ATLAS];
    },
    paint(art: SheetArt): void {
      const E = SHOP_EDGES, SH = art.shops.height;
      // Each 8 m building is two of the sheet's narrow shopfronts side by side: that keeps their proportions.
      const pair = (name: string, i: number, j: number) => {
        const r = cells.get(name)!;
        [i, j].forEach((shop, k) => ctx.drawImage(art.shops, E[shop], 0, E[shop + 1] - E[shop], SH, r[0] + (k * r[2]) / 2, r[1], r[2] / 2, r[3]));
      };
      pair('shop0', 0, 1); pair('shop1', 2, 3); pair('shop2', 4, 5); pair('shop3', 1, 2); pair('shop4', 3, 4); pair('shop5', 5, 0);
      pair('mural', 3, 0);
      // Terraced houses, put together from the same sheet: two narrow houses to a cell, each the brick upper floors
      // of a shop, with its lower row of windows repeated at street level and a front door from another shop.
      const TOP = 172 / 584, MID = 302 / 584;                     // parapet + first-floor windows, then second floor
      const house = (name: string, k: number, shop: number, door: number) => {
        const r = cells.get(name)!, x = r[0] + (k * r[2]) / 2, w = r[2] / 2, sx = E[shop], sw = E[shop + 1] - E[shop];
        const rows = [[0, TOP], [TOP, MID], [TOP, MID]];
        const total = rows.reduce((n, [a, b]) => n + (b - a), 0);
        let y = r[1];
        for (const [a, b] of rows) {
          const h = ((b - a) / total) * r[3];
          ctx.drawImage(art.shops, sx, a * SH, sw, (b - a) * SH, x, y, w, h + 0.5);
          y += h;
        }
        // the door, with its painted surround, over the middle window of the ground floor
        const D = [[162, 231], [386, 451], [614, 674], [832, 899], [1056, 1118]][door];
        const dh = (r[3] * (MID - TOP)) / total * 0.94, dw = dh * ((D[1] - D[0]) / (584 - 432));
        ctx.drawImage(art.shops, D[0], 432, D[1] - D[0], 584 - 432, x + w / 2 - dw / 2, r[1] + r[3] - dh, dw, dh);
      };
      house('terrace0', 0, 0, 2); house('terrace0', 1, 3, 0);
      house('terrace1', 0, 5, 4); house('terrace1', 1, 2, 3);
      // the railway arches take the two arch cells together (three arches, twice as wide as they are high)
      const a0 = cells.get('arch0')!;
      ctx.drawImage(art.arches, a0[0], a0[1], a0[2] * 2, a0[3]);
      if (!this.names.includes('arches')) this.names.push('arches');
      // the bridge girder and its lettering
      const g = cells.get('girder')!;
      ctx.drawImage(art.girder, g[0], g[1], g[2], g[3]);
      // brick for the sides of buildings and the bridge's piers
      const b = cells.get('brick')!, by = cells.get('brickYellow')!;
      tile(ctx, art, SURFACE.brickRed, b[0] - 8, b[1] - 8, b[2] + 16, b[3] + 16, 128, 100);
      tile(ctx, art, SURFACE.brickYellow, by[0] - 8, by[1] - 8, by[2] + 16, by[3] + 16, 125, 108);
      this.art = true;
      this.sheets = true;
      this.banner = 4.56;
      texture.needsUpdate = true;
    },
  };
}

// --------------------------------------------------------------------- road

export interface RoadTextures {
  map: THREE.CanvasTexture; roughness: THREE.CanvasTexture;
  /**
   * Redraw the street on the painted tarmac and paving of sheet 09 (the lines and puddles stay as they are).
   * `style` is another district's road (0.15.0): its tint, its paving, its kerbside lines, the shop lights on it.
   */
  paint(art: SheetArt | null, style?: RoadStyle): void;
}

/** One 40 m length of street: pavements, kerbs, double red lines, lane dashes, puddles. */
export function makeRoadTextures(totalWidth: number, pavement: number, laneWidth: number, length: number): RoadTextures {
  const W = 1024, H = 2048;
  const [c, ctx] = canvas(W, H);
  const [rc, rctx] = canvas(W / 2, H / 2);
  const px = W / totalWidth, py = H / length;   // pixels per metre
  const kerbL = pavement * px, kerbR = W - pavement * px;
  const grey = (v: number) => { const n = Math.round(v * 255); return `rgb(${n},${n},${n})`; };
  const R = (fn: (g: Ctx) => void) => { rctx.save(); rctx.scale(0.5, 0.5); fn(rctx); rctx.restore(); };

  const draw = (art: SheetArt | null, style: RoadStyle | null = null): void => {
  const rng = new Rng(77);
  // asphalt: the painted tarmac of sheet 09, or flat grey with a speckle
  ctx.fillStyle = '#33363d'; ctx.fillRect(0, 0, W, H);
  R(g => { g.fillStyle = grey(0.4); g.fillRect(0, 0, W, H); });
  if (art) {
    tile(ctx, art, SURFACE.tarmac, 0, 0, W, H, 2.2 * px, (H / Math.round(length / 2.2)));
    ctx.fillStyle = style ? style.tarmac || 'rgba(0,0,0,0)' : 'rgba(20,22,30,0.18)'; ctx.fillRect(0, 0, W, H);
  } else for (let i = 0; i < 26000; i++) {
    const v = rng.next();
    ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)';
    ctx.fillRect(rng.next() * W, rng.next() * H, 1 + rng.next() * 2.5, 1 + rng.next() * 2.5);
  }
  // large resurfaced patches and joints, as in the concept art
  for (let i = 0; i < 9; i++) {
    const x = kerbL + rng.next() * (kerbR - kerbL - 200), y = rng.next() * H, w = 120 + rng.next() * 240, h = 200 + rng.next() * 380;
    ctx.fillStyle = `rgba(${rng.chance(0.5) ? '0,0,0' : '255,255,255'},0.05)`; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  }
  // wet streaks along the direction of travel
  for (let i = 0; i < 70; i++) {
    const x = kerbL + rng.next() * (kerbR - kerbL), y = rng.next() * H, h = 150 + rng.next() * 500, w = 6 + rng.next() * 26;
    ctx.fillStyle = 'rgba(120,150,190,0.07)'; ctx.fillRect(x, y, w, h);
    R(g => { g.fillStyle = 'rgba(40,40,40,0.5)'; g.fillRect(x, y, w, h); });
  }

  if (style && !art && style.tarmac) { ctx.fillStyle = style.tarmac; ctx.fillRect(0, 0, W, H); }
  // the lights of the shops lying on a wet road at night: long soft streaks of colour, and the road shines there
  if (style && style.neon.length) {
    const r3 = new Rng(909);
    for (let i = 0; i < 26; i++) {
      const left = r3.chance(0.5), x = left ? kerbL + r3.next() * (kerbR - kerbL) * 0.45 : kerbR - r3.next() * (kerbR - kerbL) * 0.45;
      const y = r3.next() * H, w = 26 + r3.next() * 70, h = 240 + r3.next() * 520, col = style.neon[r3.int(0, style.neon.length - 1)];
      for (const wrap of [-H, 0, H]) {
        const g = ctx.createRadialGradient(x, y + wrap, 2, x, y + wrap, h / 2);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save(); ctx.globalAlpha = 0.5; ctx.globalCompositeOperation = 'lighter';
        ctx.translate(x, y + wrap); ctx.scale(w / h, 1); ctx.translate(-x, -(y + wrap));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + wrap, h / 2, 0, 7); ctx.fill();
        ctx.restore();
        R(g2 => { g2.fillStyle = 'rgba(30,30,30,0.55)'; g2.fillRect(x - w / 2, y + wrap - h / 2, w, h); });
      }
    }
  }
  // puddles: sky-blue sheen in the colour map, mirror-smooth in the roughness map
  for (let i = 0; i < (style ? style.puddles : 9); i++) {
    const cx = kerbL + 40 + rng.next() * (kerbR - kerbL - 80), cy = rng.next() * H;
    const rx = 40 + rng.next() * 90, ry = 60 + rng.next() * 170;
    const blobs = 5;
    for (const [target, isRough] of [[ctx, false], [rctx, true]] as [Ctx, boolean][]) {
      target.save();
      if (isRough) target.scale(0.5, 0.5);
      const r2 = new Rng(1000 + i);
      for (let b = 0; b < blobs; b++) {
        const ox = (r2.next() - 0.5) * rx, oy = (r2.next() - 0.5) * ry;
        const g = target.createRadialGradient(cx + ox, cy + oy, 2, cx + ox, cy + oy, Math.max(rx, ry) * 0.7);
        if (isRough) { g.addColorStop(0, 'rgba(8,8,8,1)'); g.addColorStop(0.7, 'rgba(8,8,8,0.9)'); g.addColorStop(1, 'rgba(8,8,8,0)'); }
        else if (style && style.neon.length) { const col = style.neon[(i + b) % style.neon.length]; g.addColorStop(0, col); g.addColorStop(0.5, 'rgba(60,40,120,0.35)'); g.addColorStop(1, 'rgba(20,20,60,0)'); target.globalAlpha = 0.5; }
        else { g.addColorStop(0, 'rgba(96,150,214,0.5)'); g.addColorStop(0.6, 'rgba(70,110,170,0.32)'); g.addColorStop(1, 'rgba(60,90,140,0)'); }
        target.fillStyle = g;
        target.beginPath(); target.ellipse(cx + ox, cy + oy, rx * 0.75, ry * 0.75, 0, 0, 7); target.fill();
      }
      target.restore();
    }
  }

  // lane dashes (period 8 m: 3 m line, 5 m gap)
  const dash = 3 * py, period = 8 * py, lw = 0.16 * px;
  for (const lx of [W / 2 - (laneWidth / 2) * px, W / 2 + (laneWidth / 2) * px]) {
    for (let y = period * 0.3; y < H; y += period) {
      ctx.fillStyle = '#e8e6df'; ctx.fillRect(lx - lw / 2, y, lw, dash);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let k = 0; k < 14; k++) ctx.fillRect(lx - lw / 2 + rng.next() * lw, y + rng.next() * dash, 2, 6 + rng.next() * 14);
      R(g => { g.fillStyle = grey(0.5); g.fillRect(lx - lw / 2, y, lw, dash); });
    }
  }
  // double red lines (red route) beside each kerb; double yellow in the City and Soho, none on the South Bank
  const lines = style ? style.lines : 'red';
  if (lines) for (const side of [-1, 1]) {
    for (const off of [0.24, 0.5]) {
      const x = side < 0 ? kerbL + off * px : kerbR - off * px - 0.13 * px;
      ctx.fillStyle = lines === 'red' ? '#c9252d' : '#e2b62a'; ctx.fillRect(x, 0, 0.13 * px, H);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      for (let k = 0; k < 90; k++) ctx.fillRect(x, rng.next() * H, 0.13 * px, 4 + rng.next() * 16);
    }
  }
  // gully grates by the kerb
  for (let y = 300; y < H; y += 1024) {
    for (const x of [kerbL + 4, kerbR - 4 - 0.45 * px]) {
      ctx.fillStyle = '#1a1c20'; ctx.fillRect(x, y, 0.45 * px, 0.6 * py);
      ctx.fillStyle = '#4a4e57'; for (let k = 0; k < 5; k++) ctx.fillRect(x + 3 + k * 5.4, y + 3, 2.4, 0.6 * py - 6);
    }
  }

  // pavements: staggered paving slabs
  const slabW = 0.62 * px, slabH = 0.9 * py;
  for (const [x0, x1] of [[0, kerbL], [kerbR, W]]) {
    ctx.fillStyle = '#8f8a80'; ctx.fillRect(x0, 0, x1 - x0, H);
    R(g => { g.fillStyle = grey(0.62); g.fillRect(x0, 0, x1 - x0, H); });
    if (art) {
      // the painted paving slabs of sheet 09, with a few damp patches that shine
      tile(ctx, art, style ? style.paving : SURFACE.paving, x0, 0, x1 - x0, H, 2.4 * px, H / Math.round(length / 2.4));
      ctx.fillStyle = style ? style.pavingTint : 'rgba(60,62,70,0.16)'; ctx.fillRect(x0, 0, x1 - x0, H);
      for (let i = 0; i < 16; i++) {
        const cx = x0 + rng.next() * (x1 - x0), cy = rng.next() * H, rx = 30 + rng.next() * 60, ry = 50 + rng.next() * 120;
        for (const [target, rough] of [[ctx, false], [rctx, true]] as [Ctx, boolean][]) {
          target.save();
          target.beginPath(); target.rect(rough ? x0 / 2 : x0, 0, rough ? (x1 - x0) / 2 : x1 - x0, H); target.clip();
          if (rough) target.scale(0.5, 0.5);
          const g = target.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry));
          if (rough) { g.addColorStop(0, 'rgba(40,40,40,0.9)'); g.addColorStop(1, 'rgba(40,40,40,0)'); }
          else { g.addColorStop(0, 'rgba(40,50,70,0.3)'); g.addColorStop(1, 'rgba(40,50,70,0)'); }
          target.fillStyle = g; target.beginPath(); target.ellipse(cx, cy, rx, ry, 0, 0, 7); target.fill();
          target.restore();
        }
      }
      continue;
    }
    let col = 0;
    for (let x = x0; x < x1; x += slabW, col++) {
      for (let y = -(col % 2) * slabH * 0.5; y < H; y += slabH) {
        const f = 0.9 + rng.next() * 0.22;
        ctx.fillStyle = shade('#b3aca0', f);
        ctx.fillRect(x + 1.5, y + 1.5, Math.min(slabW, x1 - x) - 3, slabH - 3);
        if (rng.chance(0.3)) {
          // a damp slab: darker and shinier
          ctx.fillStyle = 'rgba(40,50,70,0.22)'; ctx.fillRect(x + 1.5, y + 1.5, Math.min(slabW, x1 - x) - 3, slabH - 3);
          R(g => { g.fillStyle = grey(0.28); g.fillRect(x + 1.5, y + 1.5, Math.min(slabW, x1 - x) - 3, slabH - 3); });
        }
      }
    }
  }
  if (style && !art) for (const [x0, x1] of [[0, kerbL], [kerbR, W]]) { ctx.fillStyle = style.pavingTint; ctx.fillRect(x0, 0, x1 - x0, H); }
  // granite kerb stones
  const kerbW = 0.3 * px;
  for (const x of [kerbL - kerbW, kerbR]) {
    ctx.fillStyle = '#c9c6bf'; ctx.fillRect(x, 0, kerbW, H);
    if (style) { ctx.fillStyle = style.pavingTint; ctx.fillRect(x, 0, kerbW, H); }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let y = 0; y < H; y += 0.9 * py) ctx.fillRect(x, y, kerbW, 2);
    R(g => { g.fillStyle = grey(0.45); g.fillRect(x, 0, kerbW, H); });
  }

  };
  draw(null);
  const map = finish(c, { repeat: true, aniso: 8 }), roughness = finish(rc, { srgb: false, repeat: true, aniso: 4 });
  return { map, roughness, paint(art: SheetArt | null, style?: RoadStyle): void { draw(art, style ?? null); map.needsUpdate = true; roughness.needsUpdate = true; } };
}

/** The road inside a tunnel: plain dark tarmac, white lines, a narrow footway each side. It is not repainted between districts. */
export function makeTunnelRoadTexture(totalWidth: number, pavement: number, laneWidth: number, length: number): THREE.CanvasTexture {
  const W = 512, H = 1024;
  const [c, ctx] = canvas(W, H);
  const px = W / totalWidth, py = H / length, rng = new Rng(31);
  const kerbL = pavement * px, kerbR = W - pavement * px;
  ctx.fillStyle = '#3d4049'; ctx.fillRect(0, 0, W, H);
  // pools of lamplight down each side, a strip of dark where the wheels run
  const pool = ctx.createLinearGradient(0, 0, W, 0);
  pool.addColorStop(0, 'rgba(255,214,150,0.22)'); pool.addColorStop(0.3, 'rgba(255,214,150,0.05)'); pool.addColorStop(0.5, 'rgba(0,0,0,0.12)'); pool.addColorStop(0.7, 'rgba(255,214,150,0.05)'); pool.addColorStop(1, 'rgba(255,214,150,0.22)');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { ctx.fillStyle = rng.chance(0.5) ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; ctx.fillRect(rng.next() * W, rng.next() * H, 1 + rng.next() * 2, 1 + rng.next() * 2); }
  for (const lx of [W / 2 - (laneWidth / 2) * px, W / 2 + (laneWidth / 2) * px]) for (let y = 8 * py * 0.3; y < H; y += 8 * py) { ctx.fillStyle = '#e8e6df'; ctx.fillRect(lx - 0.08 * px, y, 0.16 * px, 3 * py); }
  for (const x of [kerbL + 0.3 * px, kerbR - 0.46 * px]) { ctx.fillStyle = '#e8e6df'; ctx.fillRect(x, 0, 0.16 * px, H); }
  for (const [x0, x1] of [[0, kerbL], [kerbR, W]]) { ctx.fillStyle = '#5b5d63'; ctx.fillRect(x0, 0, x1 - x0, H); }
  for (const x of [kerbL - 0.3 * px, kerbR]) { ctx.fillStyle = '#9a9890'; ctx.fillRect(x, 0, 0.3 * px, H); }
  return finish(c, { repeat: true, aniso: 4 });
}

// ---------------------------------------------------------------------- sky

/** Sky dome texture (equirectangular): gradient, soft clouds and a low hazy skyline. */
export function makeSkyTexture(): THREE.CanvasTexture {
  const [c] = canvas(2048, 1024);
  const t = finish(c, { aniso: 2 });
  drawCodeSky(t);
  return t;
}

/** Camden's code-drawn sky (the one the game starts with, and the one `?noart` keeps). */
export function drawCodeSky(sky: THREE.CanvasTexture): void {
  const c = sky.image as HTMLCanvasElement, ctx = c.getContext('2d')!, W = c.width, H = c.height;
  const rng = new Rng(404);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1f6fd0'); g.addColorStop(0.3, '#3f93e4'); g.addColorStop(0.44, '#9fd0f2'); g.addColorStop(0.5, '#dcecf3'); g.addColorStop(0.52, '#b9c7c9'); g.addColorStop(1, '#8f9a9c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // warm glow where the sun sits (upper left of the direction of travel)
  const sunX = W * 0.66, sunY = H * 0.3;
  const sg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 420);
  sg.addColorStop(0, 'rgba(255,244,214,0.95)'); sg.addColorStop(0.06, 'rgba(255,236,190,0.7)'); sg.addColorStop(0.3, 'rgba(255,224,170,0.25)'); sg.addColorStop(1, 'rgba(255,224,170,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
  // clouds
  for (let i = 0; i < 46; i++) {
    const cx = rng.next() * W, cy = H * (0.2 + rng.next() * 0.26), s = 30 + rng.next() * 70;
    for (let k = 0; k < 9; k++) {
      const ox = (rng.next() - 0.5) * s * 4, oy = (rng.next() - 0.5) * s * 0.7, r = s * (0.5 + rng.next() * 0.7);
      const cg = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
      cg.addColorStop(0, 'rgba(255,255,255,0.75)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      for (const wrap of [-W, 0, W]) { ctx.beginPath(); ctx.arc(cx + ox + wrap, cy + oy, r, 0, 7); ctx.fill(); }
    }
  }
  // hazy rooftops all the way round the horizon
  const hz = H * 0.505;
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer === 0 ? '#aebfcd' : '#93a7b8';
    let x = 0;
    while (x < W) {
      const w = 10 + rng.next() * 34, h = (layer === 0 ? 10 : 5) + rng.next() * (layer === 0 ? 26 : 16);
      ctx.fillRect(x, hz - h, w + 1, h + 14);
      if (rng.chance(0.3)) ctx.fillRect(x + w * 0.3, hz - h - 5, 4, 5);    // chimney
      x += w;
    }
  }
  sky.needsUpdate = true;
}

/**
 * Another district's sky (0.15.0): its colours from the top down to the horizon, its clouds, and stars at night.
 * Below the horizon the dome is the colour of the haze.
 */
export function paintSkyStops(sky: THREE.CanvasTexture, fog: string, stops: SkyStop[], clouds: [string, string] | null, stars: boolean): void {
  const c = sky.image as HTMLCanvasElement, ctx = c.getContext('2d')!, W = c.width, H = c.height;
  for (let y = 0; y < H / 2; y++) {
    ctx.fillStyle = rgbCss(skyColour(stops, skyPlace((0.5 - y / H) * Math.PI))); ctx.fillRect(0, y, W, 1);
  }
  ctx.fillStyle = fog; ctx.fillRect(0, H / 2, W, H / 2);
  const rng = new Rng(515);
  if (stars) for (let i = 0; i < 700; i++) {
    const x = rng.next() * W, y = rng.next() * H * 0.44, r = 0.6 + rng.next() * 1.3;
    ctx.fillStyle = `rgba(${220 + rng.int(0, 35)},${225 + rng.int(0, 30)},255,${0.25 + rng.next() * 0.7})`;
    ctx.fillRect(x, y, r, r);
  }
  if (clouds) for (let i = 0; i < 30; i++) {
    const cx = rng.next() * W, cy = H * (0.22 + rng.next() * 0.22), s = 26 + rng.next() * 56;
    for (let k = 0; k < 8; k++) {
      const ox = (rng.next() - 0.5) * s * 4.4, oy = (rng.next() - 0.5) * s * 0.55, r = s * (0.5 + rng.next() * 0.7);
      const cg = ctx.createRadialGradient(cx + ox, cy + oy + r * 0.25, 0, cx + ox, cy + oy, r);
      cg.addColorStop(0, clouds[0]); cg.addColorStop(0.6, clouds[1]); cg.addColorStop(1, clouds[1].replace(/[\d.]+\)$/, '0)'));
      ctx.fillStyle = cg;
      for (const wrap of [-W, 0, W]) { ctx.beginPath(); ctx.arc(cx + ox + wrap, cy + oy, r, 0, 7); ctx.fill(); }
    }
  }
  sky.needsUpdate = true;
}

/** The sky of sheet 17 from the top of the picture down to its horizon, as [how far down the picture, colour]. */
const SHEET_SKY: [number, number, number, number][] = [
  [0, 0x5b, 0xa2, 0xfa], [0.09, 0x66, 0xa7, 0xfc], [0.18, 0x71, 0xac, 0xfd], [0.27, 0x7f, 0xb2, 0xe9], [0.36, 0x96, 0xb7, 0xe6],
  [0.45, 0xbb, 0xbb, 0xde], [0.495, 0xd5, 0xbc, 0xd6], [0.54, 0xec, 0xbe, 0xc2], [0.585, 0xf9, 0xc0, 0xaa], [0.66, 0xf6, 0xc6, 0xae],
];
/**
 * How the skyline picture hangs at the end of the street: a flat backdrop `distance` away, `height` tall and three
 * times as wide, with the game's horizon `horizon` of the way down it (the foot of the picture's rooftops).
 */
export const BACKDROP = { distance: 2300, height: 1500, horizon: 0.87 };

/** Repaint the sky dome in the colours of sheet 17, so that the skyline backdrop melts into it. */
export function paintSky(sky: THREE.CanvasTexture, fog: string): void {
  const c = sky.image as HTMLCanvasElement, ctx = c.getContext('2d')!, W = c.width, H = c.height;
  const at = (v: number): string => {
    const S = SHEET_SKY;
    let i = 0;
    while (i < S.length - 2 && v > S[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (v - S[i][0]) / (S[i + 1][0] - S[i][0])));
    const m = (k: number) => Math.round(S[i][k] + (S[i + 1][k] - S[i][k]) * t);
    return `rgb(${m(1)},${m(2)},${m(3)})`;
  };
  // each row of the dome is one angle above the horizon: give it the colour the backdrop has at that angle
  for (let y = 0; y < H / 2; y++) {
    const elevation = (0.5 - y / H) * Math.PI;
    const v = BACKDROP.horizon - (Math.tan(Math.min(elevation, 1.45)) * BACKDROP.distance) / BACKDROP.height;
    ctx.fillStyle = at(Math.max(0, v)); ctx.fillRect(0, y, W, 1);
  }
  ctx.fillStyle = fog; ctx.fillRect(0, H / 2, W, H / 2);
  // a few warm evening clouds high up, all the way round
  const rng = new Rng(404);
  for (let i = 0; i < 26; i++) {
    const cx = rng.next() * W, cy = H * (0.2 + rng.next() * 0.2), s = 26 + rng.next() * 50;
    for (let k = 0; k < 8; k++) {
      const ox = (rng.next() - 0.5) * s * 4, oy = (rng.next() - 0.5) * s * 0.6, r = s * (0.5 + rng.next() * 0.7);
      const cg = ctx.createRadialGradient(cx + ox, cy + oy - r * 0.2, 0, cx + ox, cy + oy, r);
      cg.addColorStop(0, 'rgba(255,236,214,0.8)'); cg.addColorStop(0.6, 'rgba(248,196,206,0.45)'); cg.addColorStop(1, 'rgba(240,180,210,0)');
      ctx.fillStyle = cg;
      for (const wrap of [-W, 0, W]) { ctx.beginPath(); ctx.arc(cx + ox + wrap, cy + oy, r, 0, 7); ctx.fill(); }
    }
  }
  sky.needsUpdate = true;
}

/** The skyline backdrop: sheet 17, fading out into the sky dome at the top and sides and into the haze at the foot. */
export function makeBackdropTexture(art: SheetArt, fog: string): THREE.CanvasTexture {
  const W = art.skyline.width, H = art.skyline.height;
  const [c, ctx] = canvas(W, H);
  ctx.drawImage(art.skyline, 0, 0);
  // the mist the picture's rooftops stand in becomes the game's own haze
  const mist = ctx.createLinearGradient(0, H * 0.8, 0, H * 0.93);
  mist.addColorStop(0, fog.replace('rgb(', 'rgba(').replace(')', ',0)')); mist.addColorStop(1, fog.replace('rgb(', 'rgba(').replace(')', ',1)'));
  ctx.fillStyle = mist; ctx.fillRect(0, H * 0.8, W, H * 0.2);
  ctx.globalCompositeOperation = 'destination-in';
  const top = ctx.createLinearGradient(0, 0, 0, H * 0.3);
  top.addColorStop(0, 'rgba(0,0,0,0)'); top.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = top; ctx.fillRect(0, 0, W, H);
  const sides = ctx.createLinearGradient(0, 0, W, 0);
  sides.addColorStop(0, 'rgba(0,0,0,0)'); sides.addColorStop(0.05, 'rgba(0,0,0,1)'); sides.addColorStop(0.95, 'rgba(0,0,0,1)'); sides.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sides; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  return finish(c, { aniso: 4 });
}

/** Billboard of Westminster landmarks for the far end of the street (hazy, stylised). The code-drawn stand-in for the backdrop. */
export function makeLandmarkTexture(): THREE.CanvasTexture {
  const W = 1024, H = 1024;
  const [c, ctx] = canvas(W, H);
  ctx.clearRect(0, 0, W, H);
  const stone = '#c8ab78', stoneDark = '#a98c5e', roof = '#5d6f86';
  const base = H - 40;
  // parliament: long low range with pinnacles
  ctx.fillStyle = stone; ctx.fillRect(120, base - 190, 640, 190);
  ctx.fillStyle = stoneDark;
  for (let x = 124; x < 760; x += 16) ctx.fillRect(x, base - 180, 5, 176);
  ctx.fillStyle = roof; ctx.fillRect(120, base - 212, 640, 24);
  for (let x = 130; x < 760; x += 62) {
    ctx.fillStyle = stone; ctx.fillRect(x, base - 250, 14, 64);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 3, base - 250); ctx.lineTo(x + 7, base - 292); ctx.lineTo(x + 17, base - 250); ctx.fill();
  }
  // a square tower at the far end
  ctx.fillStyle = stone; ctx.fillRect(110, base - 380, 90, 380);
  ctx.fillStyle = stoneDark; for (let x = 116; x < 196; x += 14) ctx.fillRect(x, base - 370, 4, 366);
  ctx.fillStyle = roof;
  for (const x of [110, 186]) { ctx.beginPath(); ctx.moveTo(x - 2, base - 380); ctx.lineTo(x + 7, base - 430); ctx.lineTo(x + 16, base - 380); ctx.fill(); }

  // clock tower
  const tx = 420, tw = 104, th = 640;
  ctx.fillStyle = stone; ctx.fillRect(tx, base - th, tw, th);
  ctx.fillStyle = stoneDark; for (let x = tx + 8; x < tx + tw; x += 16) ctx.fillRect(x, base - th + 150, 5, th - 150);
  // clock stage
  ctx.fillStyle = '#d9bd86'; ctx.fillRect(tx - 12, base - th, tw + 24, 150);
  ctx.fillStyle = '#2f2a22'; ctx.beginPath(); ctx.arc(tx + tw / 2, base - th + 76, 56, 0, 7); ctx.fill();
  ctx.fillStyle = '#f7f1dc'; ctx.beginPath(); ctx.arc(tx + tw / 2, base - th + 76, 48, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2f2a22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(tx + tw / 2, base - th + 76); ctx.lineTo(tx + tw / 2, base - th + 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx + tw / 2, base - th + 76); ctx.lineTo(tx + tw / 2 + 24, base - th + 90); ctx.stroke();
  // belfry and spire
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(tx - 14, base - th); ctx.lineTo(tx + tw / 2 - 30, base - th - 90); ctx.lineTo(tx + tw / 2 + 30, base - th - 90); ctx.lineTo(tx + tw + 14, base - th); ctx.fill();
  ctx.fillStyle = '#d9bd86'; ctx.fillRect(tx + tw / 2 - 30, base - th - 130, 60, 44);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(tx + tw / 2 - 34, base - th - 130); ctx.lineTo(tx + tw / 2, base - th - 250); ctx.lineTo(tx + tw / 2 + 34, base - th - 130); ctx.fill();
  ctx.fillStyle = '#e8c35a'; ctx.fillRect(tx + tw / 2 - 2, base - th - 290, 4, 44);

  // observation wheel
  const ex = 760, ey = base - 330, er = 300;
  ctx.strokeStyle = '#eef3f7'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex, ey, er - 22, 0, 7); ctx.stroke();
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(a) * er, ey + Math.sin(a) * er); ctx.stroke(); }
  ctx.fillStyle = '#dfe8ef';
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ctx.beginPath(); ctx.ellipse(ex + Math.cos(a) * (er + 14), ey + Math.sin(a) * (er + 14), 15, 10, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#eef3f7'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 150, base); ctx.moveTo(ex, ey); ctx.lineTo(ex + 110, base); ctx.stroke();
  ctx.beginPath(); ctx.arc(ex, ey, 20, 0, 7); ctx.fillStyle = '#eef3f7'; ctx.fill();

  // atmospheric haze over everything, strongest at the bottom
  ctx.globalCompositeOperation = 'source-atop';
  const hg = ctx.createLinearGradient(0, 0, 0, H);
  hg.addColorStop(0, 'rgba(190,220,242,0.22)'); hg.addColorStop(1, 'rgba(220,236,243,0.72)');
  ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  return finish(c, { aniso: 2 });
}

// ------------------------------------------------------------ small sprites

/** Gold coin face with an embossed star, as in the concept art. */
export function makeCoinTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, ctx] = canvas(S, S);
  const g = ctx.createRadialGradient(S * 0.4, S * 0.35, 10, S / 2, S / 2, S / 2);
  g.addColorStop(0, '#fff3a6'); g.addColorStop(0.45, '#ffc928'); g.addColorStop(1, '#e88f0c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#d97f08'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 22, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 12, 0, 7); ctx.stroke();
  const star = (r: number, fill: string, dx: number, dy: number) => {
    ctx.fillStyle = fill; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.44 : r;
      ctx.lineTo(S / 2 + dx + Math.cos(a) * rr, S / 2 + dy + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  };
  star(72, '#c9720a', 3, 5);
  star(70, '#fff0a0', 0, 0);
  star(54, '#ffd84a', 0, 2);
  return finish(c, { aniso: 4 });
}

export function makeGlowTexture(inner = 'rgba(255,214,90,0.9)', outer = 'rgba(255,170,30,0)'): THREE.CanvasTexture {
  const S = 128;
  const [c, ctx] = canvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, outer);
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  return finish(c);
}

export function makeSoftShadowTexture(): THREE.CanvasTexture {
  const S = 128;
  const [c, ctx] = canvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(0.6, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  return finish(c);
}

export function makeLeafTexture(): THREE.CanvasTexture {
  const S = 64;
  const [c, ctx] = canvas(S, S);
  ctx.translate(S / 2, S / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 11 : 28; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
  return finish(c);
}

export function makeUnionFlagTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(128, 80);
  drawUnionFlag(ctx, 0, 0, 128, 80);
  return finish(c);
}

/** The old drawn HUD portrait. No longer used: the HUD shows a picture of the 3D rider's face (assets/ui/ldn_ui_portrait_rider.jpg, made by tools/rider3d). Kept as a fallback drawing. */
export function makePortraitDataUrl(): string {
  const S = 128;
  const [c, ctx] = canvas(S, S);
  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#5ec0f5'); g.addColorStop(1, '#2a78c9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#9aa0a8'; ctx.beginPath(); ctx.ellipse(64, 122, 50, 30, 0, 0, 7); ctx.fill();     // hood
  ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.ellipse(64, 138, 44, 26, 0, 0, 7); ctx.fill();     // hoodie
  ctx.fillStyle = '#8b5634'; ctx.beginPath(); ctx.ellipse(64, 72, 30, 34, 0, 0, 7); ctx.fill();      // face
  ctx.fillStyle = '#2a1a12';                                                                          // twists
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(34 + i * 7.5, 54 + Math.abs(4 - i) * 1.6, 6, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#d32f2f'; ctx.beginPath(); ctx.ellipse(64, 44, 33, 22, 0, Math.PI, 0); ctx.fill(); // cap
  ctx.fillRect(31, 40, 66, 8);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(52, 74, 6, 7, 0, 0, 7); ctx.ellipse(76, 74, 6, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(53, 75, 3, 0, 7); ctx.arc(77, 75, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(64, 84, 12, 0.25, Math.PI - 0.25); ctx.stroke();
  return c.toDataURL('image/png');
}
