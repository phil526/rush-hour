// Draws the app icon (home screen, browser tab) and renders it to PNG:
//   npx tsx scripts/icon.ts
// Writes assets/ui/app_icon.svg and assets/ui/icons/icon-{180,192,512}.png.
// Temporary: drawn in code after art sheet 15 (red and yellow, the BMX wheel, speed lines), not production artwork.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { GLYPHS } from '../src/ui/logoGlyphs';

const require = createRequire(import.meta.url);
let chromium: any;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const NAVY = '#12203f', GOLD = '#ffd21f';
function wheel(r: number): string {
  let spokes = '';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, x = Math.sin(a) * r * 0.66, y = -Math.cos(a) * r * 0.66;
    spokes += `<path d="M0 0 L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${NAVY}" stroke-width="${(r * 0.3).toFixed(1)}"/>`;
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, x = Math.sin(a) * r * 0.68, y = -Math.cos(a) * r * 0.68;
    spokes += `<path d="M0 0 L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${GOLD}" stroke-width="${(r * 0.17).toFixed(1)}"/>`;
  }
  return `<circle r="${r}" fill="${NAVY}"/><circle r="${r * 0.9}" fill="#262a36"/>
    <circle r="${r * 0.9}" fill="none" stroke="#3b4152" stroke-width="${r * 0.05}" stroke-dasharray="${r * 0.09} ${r * 0.1}"/>
    <circle r="${r * 0.7}" fill="${NAVY}"/><circle r="${r * 0.62}" fill="#1c2f5c"/>
    <g stroke-linecap="round">${spokes}</g>
    <circle r="${r * 0.68}" fill="none" stroke="${GOLD}" stroke-width="${r * 0.14}"/>
    <circle r="${r * 0.2}" fill="${GOLD}" stroke="${NAVY}" stroke-width="${r * 0.07}"/><circle r="${r * 0.07}" fill="${NAVY}"/>`;
}
const sR = 0.118, wR = GLYPHS.rush.w * sR, xR = 256 - wR / 2 + 34, yR = 176;
const word = `translate(${xR} ${yR}) skewX(-13) scale(${sR})`;
const lines = [0, 1, 2].map(i => {
  const y = 262 + i * 58, len = [150, 205, 165][i];
  return `<path d="M${214 - i * 12} ${y - 15} L${214 - i * 12 - len} ${y + 4} L${208 - i * 12} ${y + 15} Z" fill="url(#g)" stroke="${NAVY}" stroke-width="7" stroke-linejoin="round"/>`;
}).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a3c"/><stop offset="0.55" stop-color="#e4002b"/><stop offset="1" stop-color="#9c001a"/></linearGradient>
    <linearGradient id="g" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffe45c"/><stop offset="1" stop-color="#ffab00"/></linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <path d="M0 400 L512 330 L512 512 L0 512 Z" fill="${NAVY}" opacity="0.55"/>
  <g transform="rotate(-6 256 256)">
    ${lines}
    <g transform="translate(316 322)">${wheel(128)}</g>
    <g stroke-linejoin="round">
      <path d="${GLYPHS.rush.d}" transform="${word}" fill="${NAVY}" stroke="${NAVY}" stroke-width="${(30 / sR).toFixed(0)}"/>
      <path d="${GLYPHS.rush.d}" transform="${word}" fill="${GOLD}" stroke="${GOLD}" stroke-width="${(10 / sR).toFixed(0)}"/>
      <path d="${GLYPHS.rush.d}" transform="${word}" fill="#fff"/>
    </g>
  </g>
</svg>`;
fs.mkdirSync('assets/ui/icons', { recursive: true });
fs.writeFileSync('assets/ui/app_icon.svg', svg);
const browser = await chromium.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body>`);
  await page.screenshot({ path: `assets/ui/icons/icon-${size}.png` });
  await page.close();
}
await browser.close();
console.log('icons written to assets/ui/icons/');
