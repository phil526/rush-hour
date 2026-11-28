// The Rush Hour logo, drawn as an SVG so it is the same on every device and
// each part can be animated: slanted red letters with a yellow edge and a navy
// outline, speed lines, a BMX wheel for the O, a LONDON banner and a skyline
// (after ChatGPT art sheets 15, 19 and 20). The entrance, "skid in", is
// storyboard 1 on sheet 20 and is driven by the `play` class (see ui.css).
// Temporary: built in code from the sheets, not exported production artwork.

import { GLYPHS } from './logoGlyphs';

const NAVY = '#12203f', INK = '#0b1433', GOLD = '#ffd21f', SLANT = -13;
const tan = Math.tan(-SLANT * Math.PI / 180);

/** The four layers of one word: hard shadow, navy outline, yellow edge, glossy red face. */
function word(paths: string[], x: number, y: number, scale: number, id: string): string {
  const t = `translate(${x} ${y}) skewX(${SLANT}) scale(${scale})`;
  const d = paths.join(' ');
  const w = (px: number) => (px / scale).toFixed(0);
  return `
    <clipPath id="${id}"><path d="${d}" transform="${t}"/></clipPath>
    <g transform="${t}" stroke-linejoin="round">
      <path d="${d}" transform="translate(${w(3)} ${w(8)})" fill="${INK}" stroke="${INK}" stroke-width="${w(24)}"/>
      <path d="${d}" fill="${NAVY}" stroke="${NAVY}" stroke-width="${w(22)}"/>
      <path d="${d}" fill="${GOLD}" stroke="${GOLD}" stroke-width="${w(8)}"/>
      <path d="${d}" fill="url(#lgRed)"/>
    </g>
    <g clip-path="url(#${id})"><g class="lg-glint"><rect x="-150" y="${y - 150}" width="46" height="200" fill="#fff" opacity="0.75" transform="skewX(-24)"/></g></g>`;
}

/** Three tapering yellow streaks trailing off to the left of a word. */
function lines(x: number, top: number, height: number): string {
  let out = '';
  for (let i = 0; i < 3; i++) {
    const y = top + height * (0.18 + i * 0.3), len = [92, 132, 104][i], h = height * 0.17;
    const lean = (top + height - y) * tan;
    out += `<path d="M${x + lean} ${y - h / 2} L${x + lean - len} ${y + h * 0.15} L${x + lean - 6} ${y + h / 2} Z" fill="url(#lgGold)" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>`;
  }
  return out;
}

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
  return `
    <circle r="${r}" fill="${NAVY}"/>
    <circle r="${r * 0.9}" fill="#262a36"/>
    <circle r="${r * 0.9}" fill="none" stroke="#3b4152" stroke-width="${r * 0.05}" stroke-dasharray="${r * 0.09} ${r * 0.1}"/>
    <circle r="${r * 0.7}" fill="${NAVY}"/>
    <circle r="${r * 0.62}" fill="#1c2f5c"/>
    <g stroke-linecap="round">${spokes}</g>
    <circle r="${r * 0.68}" fill="none" stroke="${GOLD}" stroke-width="${r * 0.14}"/>
    <circle r="${r * 0.2}" fill="${GOLD}" stroke="${NAVY}" stroke-width="${r * 0.07}"/>
    <circle r="${r * 0.07}" fill="${NAVY}"/>`;
}

/** A London skyline as one silhouette: clock tower, big wheel, dome, bridge towers. Generic shapes, no real artwork. */
function skyline(): string {
  const base = 150;
  let wheelSpokes = '';
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; wheelSpokes += `<path d="M${(292 - Math.cos(a) * 40).toFixed(1)} ${(88 - Math.sin(a) * 40).toFixed(1)} L${(292 + Math.cos(a) * 40).toFixed(1)} ${(88 + Math.sin(a) * 40).toFixed(1)}"/>`; }
  return `
    <g fill="#1c2f5c" stroke="#fff" stroke-width="3" stroke-linejoin="round">
      <path d="M196 ${base} V62 l-4 -6 14 -34 14 34 -4 6 V${base} Z"/>
      <path d="M352 ${base} V96 q0 -34 34 -40 v-12 h8 v12 q34 6 34 40 V${base} Z"/>
      <path d="M452 ${base} V70 l11 -22 11 22 V98 h46 V70 l11 -22 11 22 V${base} Z"/>
    </g>
    <circle cx="205" cy="74" r="8" fill="#fff"/>
    <g fill="none" stroke="#fff" stroke-width="3"><circle cx="292" cy="88" r="40"/></g>
    <g fill="none" stroke="#fff" stroke-width="1.6">${wheelSpokes}</g>
    <circle cx="292" cy="88" r="6" fill="#1c2f5c" stroke="#fff" stroke-width="3"/>`;
}

function burst(cx: number, cy: number, rx: number, ry: number): string {
  let pts = '';
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, k = i % 2 ? 0.66 : 1 - (i % 4 ? 0 : 0.1);
    pts += `${(cx + Math.cos(a) * rx * k).toFixed(0)},${(cy + Math.sin(a) * ry * k).toFixed(0)} `;
  }
  return `<polygon points="${pts}" fill="#ffe45c" stroke="#ff9d00" stroke-width="6" stroke-linejoin="round"/>`;
}

function puffs(spots: [number, number, number][], cls: string): string {
  return `<g class="${cls}">${spots.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f4f6" stroke="#c9cdd8" stroke-width="2" style="--i:${i};--d:${x < 320 ? -1 : 1}"/>`).join('')}</g>`;
}

/** The whole logo. Add the class `play` to run the entrance; without it the finished logo is shown. */
export function logoSvg(): string {
  const sR = 0.135, sH = 0.15, xR = 156, yR = 176, xH = 112, yH = 300;
  const capH = GLYPHS.cap * sH;
  const ox = xH + (GLYPHS.o.x + GLYPHS.o.w / 2) * sH + tan * capH / 2, oy = yH - capH / 2;
  const sL = 0.031, wL = GLYPHS.london.w * sL, xL = 338 - wL / 2, yL = 366;
  return `
<svg class="logo-svg" viewBox="0 0 640 400" role="img" aria-label="Rush Hour, London" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="lgRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b4a"/><stop offset="0.45" stop-color="#f21b36"/><stop offset="0.46" stop-color="#de0a2a"/><stop offset="1" stop-color="#b3001e"/></linearGradient>
    <linearGradient id="lgGold" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffe45c"/><stop offset="1" stop-color="#ffab00"/></linearGradient>
  </defs>
  <g transform="rotate(-6 320 210)">
    <g class="lg-sky">${skyline()}</g>
    <g class="lg-skid" fill="none" stroke="#1b1d26" stroke-width="10" stroke-linecap="round">
      <path pathLength="1" d="M-30 318 C 120 286, 300 322, 560 300"/>
      <path pathLength="1" d="M-30 334 C 120 302, 300 338, 560 316"/>
    </g>
    <g class="lg-burst">${burst(332, 246, 335, 178)}</g>
    <g class="lg-rush">${lines(xR - 8, yR - GLYPHS.cap * sR, GLYPHS.cap * sR)}${word([GLYPHS.rush.d], xR, yR, sR, 'lgClipRush')}</g>
    ${puffs([[150, 170, 22], [118, 150, 26], [176, 186, 18], [92, 176, 20], [138, 190, 16], [70, 156, 15]], 'lg-smoke')}
    <g class="lg-hour">
      ${lines(xH - 8, yH - capH, capH)}${word([GLYPHS.h.d, GLYPHS.ur.d], xH, yH, sH, 'lgClipHour')}
      <g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)})"><g class="lg-wheel">${wheel(capH * 0.56)}</g></g>
    </g>
    ${puffs([[150, 306, 20], [96, 300, 26], [210, 312, 16], [500, 306, 20], [556, 300, 26], [440, 312, 16]], 'lg-dust')}
    <g class="lg-london">
      <g transform="translate(338 ${yL - 11}) skewX(${SLANT})">
        <rect x="${-wL / 2 - 46}" y="-21" width="${wL + 92}" height="42" rx="9" fill="#fff" stroke="${NAVY}" stroke-width="6"/>
        <rect x="${-wL / 2 - 34}" y="-4" width="20" height="8" rx="2" fill="#e4002b"/><rect x="${wL / 2 + 14}" y="-4" width="20" height="8" rx="2" fill="#e4002b"/>
      </g>
      <path d="${GLYPHS.london.d}" transform="translate(${xL.toFixed(1)} ${yL}) skewX(${SLANT}) scale(${sL})" fill="${NAVY}"/>
    </g>
  </g>
</svg>`;
}
