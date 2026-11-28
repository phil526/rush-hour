// Small pictures for the arcade buttons (style B on art sheet 21). Inline SVG,
// drawn here; temporary until production artwork is exported.

const NAVY = '#12203f', RED = '#e4002b';
const svg = (body: string, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

/** A little rider on a bike; `lift` raises it off a ground line with motion ticks (the hop). */
const bike = (lift: boolean) => svg(`
  <g fill="none" stroke="${NAVY}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 ${lift ? -2 : 1})">
    <circle cx="8" cy="19" r="5"/><circle cx="25" cy="19" r="5"/>
    <path d="M8 19 L14 11 L22 11 L25 19 M14 11 L17 19 L8 19 M21 8 L24 8"/>
    <path d="M13 11 L16 5 L20 8"/>
  </g>
  <circle cx="17" cy="${lift ? 0.8 : 3.6}" r="2.6" fill="${NAVY}"/>
  ${lift ? `<path d="M3 27.5 H30" stroke="${NAVY}" stroke-width="2.2" stroke-linecap="round"/><path d="M1 12 q-1.5 4 0 8 M-2.5 13.5 q-1 2.5 0 5" fill="none" stroke="${NAVY}" stroke-width="1.8" stroke-linecap="round" transform="translate(2 -2)"/>` : ''}`, '-2 -3 35 32');

export const ICON = {
  play: svg(`<path d="M6 3.2 L20.5 12 L6 20.8 Z" fill="${RED}" stroke="${NAVY}" stroke-width="2.2" stroke-linejoin="round"/>`),
  book: svg(`<path d="M12 6 C9 3.6 5 3.6 2.5 5 V19 C5 17.6 9 17.6 12 20 C15 17.6 19 17.6 21.5 19 V5 C19 3.6 15 3.6 12 6 Z M12 6 V20" fill="none" stroke="${NAVY}" stroke-width="2.4" stroke-linejoin="round"/>`),
  gear: svg(`<path d="M10.3 2 h3.4 l.5 2.6 1.9 .8 2.2 -1.5 2.4 2.4 -1.5 2.2 .8 1.9 2.6 .5 v3.4 l-2.6 .5 -.8 1.9 1.5 2.2 -2.4 2.4 -2.2 -1.5 -1.9 .8 -.5 2.6 h-3.4 l-.5 -2.6 -1.9 -.8 -2.2 1.5 -2.4 -2.4 1.5 -2.2 -.8 -1.9 -2.6 -.5 v-3.4 l2.6 -.5 .8 -1.9 -1.5 -2.2 2.4 -2.4 2.2 1.5 1.9 -.8 Z" fill="${NAVY}"/><circle cx="12" cy="12" r="3.6" fill="#ffd62e"/>`),
  again: svg(`<g fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 9 A8 8 0 0 0 5 8.5"/><path d="M4.5 15 A8 8 0 0 0 19 15.5"/><path d="M5.2 3.6 V8.6 H10.2"/><path d="M18.8 20.4 V15.4 H13.8"/></g>`),
  home: svg(`<path d="M3 11.5 L12 3.5 L21 11.5 M5.5 10 V20 H10 V14.5 H14 V20 H18.5 V10" fill="none" stroke="${NAVY}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`),
  back: svg(`<path d="M14 5 L7 12 L14 19" fill="none" stroke="${NAVY}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`),
  cup: svg(`<path d="M7 3 H17 V8 A5 5 0 0 1 7 8 Z M7 4.5 H3.5 A3.5 3.5 0 0 0 7 9 M17 4.5 H20.5 A3.5 3.5 0 0 1 17 9 M12 13 V17 M8 20 H16 V17.5 H8 Z" fill="#ffd62e" stroke="#b96f00" stroke-width="1.6" stroke-linejoin="round"/>`),
  pedal: bike(false),
  hop: bike(true),
  brake: svg(`<circle cx="15" cy="13" r="11.5" fill="none" stroke="${NAVY}" stroke-width="3"/><circle cx="15" cy="13" r="7" fill="none" stroke="${NAVY}" stroke-width="2.4" stroke-dasharray="2.4 2.2"/><circle cx="15" cy="13" r="2.6" fill="${NAVY}"/>`, '0 0 30 26'),
};
