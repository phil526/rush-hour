// The changeover from one district to the next (0.15.0), as the picture sees it.
//
// All the districts share one set of street pictures (the façade atlas, the road, the sky, the skyline), so the
// next district cannot be on screen until those have been repainted for it. That is done in the dark of the
// tunnel between the two, a part a frame, and this file runs it:
//
//   about 320 m before the tunnel   the next district's pictures start loading, and its streets are built a
//                                   template a frame (they only need to know where each picture will be)
//   35 m into the tunnel            the pictures are repainted, one part a frame for `PAINT_STEPS` frames, and
//                                   then the road beyond the tunnel is allowed on screen (`RoadView.showLap`)
//   the last 75 m of the tunnel     the light at the far end clears and the new district is there
//
// It also sets the light and the haze every frame: a district's own, fading into the tunnel's and out again.
// The simulation's side (where the tunnels are, what is on the road) is in src/world/districts.ts.

import type { World } from '../world/World';
import { DISTRICT_ORDER, tunnelSpan, type DistrictId } from '../world/districts';
import { loadDistrictArt, type DistrictArt } from './districtArt';
import { LOOKS, TUNNEL_LOOK, mixLook, type DistrictLook } from './districtLooks';
import { PAINT_STEPS, type Renderer } from './Renderer';
import type { RoadView } from './RoadView';
import type * as THREE from 'three';

const smooth = (t: number): number => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const NONE: DistrictArt = {};

/** A veil's colour: the haze of the district beyond, a little brighter by day (light at the end of the tunnel). */
const veilColour = (look: DistrictLook): number => {
  if (look.night > 0.5) return look.fog;
  const ch = (sh: number) => Math.round(((look.fog >> sh) & 255) + (255 - ((look.fog >> sh) & 255)) * 0.4);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

export class DistrictDirector {
  /** The district a ride starts in. */
  start: DistrictId = 'camden';
  /** How many districts into the ride the picture is (it runs a little behind the simulation, until the repaint). */
  lap = 0;
  /** How many repaints have been done, for tests. */
  repaints = 0;
  private generation = -1;
  private step = -1;            // the next part to repaint, or -1 when there is nothing to do
  private prepared = -1;        // the lap whose following district has been made ready
  private held = new Map<DistrictId, DistrictArt>();
  private look: DistrictLook = { ...LOOKS.camden };

  constructor(private renderer: Renderer, private road: RoadView) {}

  /** Nothing beyond this is drawn yet: the far end of the tunnel ahead (see `EntityViews.limitS`). */
  limitS = Infinity;

  /** The district the picture is in. */
  get district(): DistrictId { return this.districtOf(this.lap); }

  private districtOf(lap: number): DistrictId {
    return DISTRICT_ORDER[(Math.max(0, DISTRICT_ORDER.indexOf(this.start)) + lap) % DISTRICT_ORDER.length];
  }

  /**
   * Have a district's pictures in memory before a ride starts there (Camden's always are). The game waits for
   * this before it puts the title street or a ride in that district.
   */
  async hold(id: DistrictId): Promise<void> {
    if (id === 'camden' || this.held.has(id)) return;
    this.held.set(id, await loadDistrictArt(id));
  }

  /** Repaint everything for a district at once (a new ride, or the title street: a hitch does not matter there). */
  private paintAll(id: DistrictId): void {
    const art = this.held.get(id) ?? NONE;
    for (let step = 0; step < PAINT_STEPS; step++) this.renderer.paintDistrict(id, art, step);
    this.repaints++;
  }

  /** Call once a frame, after the simulation has moved and before the street is matched to it (`RoadView.sync`). */
  update(world: World): void {
    const s = world.player.s, r = this.renderer, road = this.road;
    if (world.generation !== this.generation) {
      // a new street: start again in its first district
      this.generation = world.generation;
      this.start = world.road.start;
      this.lap = 0; this.step = -1; this.prepared = -1;
      road.showLap = 0;
      if (r.district !== this.start) { this.paintAll(this.start); road.prewarm(this.start); }
      for (const id of [...this.held.keys()]) if (id !== this.start) this.held.delete(id);
    }
    const veilIn = road.veilIn.material as THREE.MeshBasicMaterial, veilOut = road.veilOut.material as THREE.MeshBasicMaterial;
    if (world.road.single) { r.applyLook(LOOKS[this.start]); veilIn.opacity = 0; veilOut.opacity = 1; this.limitS = Infinity; return; }

    let here = this.districtOf(this.lap);
    const next = this.districtOf(this.lap + 1);
    const { a } = tunnelSpan(this.lap);

    // ---- on the way to the tunnel: get the next district ready
    if (s > a - 320 && this.prepared < this.lap) {
      this.prepared = this.lap;
      road.prepare(next);
      if (next !== 'camden' && !this.held.has(next)) {
        const generation = this.generation, lap = this.lap;
        void loadDistrictArt(next).then(art => { if (this.generation === generation && this.lap === lap) this.held.set(next, art); });
      }
    }
    if (this.prepared === this.lap) road.idle();

    // ---- in the tunnel: repaint, a part a frame (waiting a little for the pictures if they are still loading)
    if (this.step < 0 && s > a + 35 && (next === 'camden' || this.held.has(next) || s > a + 62)) this.step = 0;
    if (this.step >= 0) {
      r.paintDistrict(next, this.held.get(next) ?? NONE, this.step);
      if (++this.step >= PAINT_STEPS) {
        this.step = -1;
        this.repaints++;
        // the district behind is finished with, and so are the pictures just painted (they are on the canvases now)
        if (here !== this.start) road.drop(here);
        for (const id of [...this.held.keys()]) if (id !== this.start) this.held.delete(id);
        this.lap++;
        road.showLap = this.lap;
        here = next;
      }
    }

    // ---- the light and the haze, and the light at each end of the tunnel
    const before = this.lap > 0 ? tunnelSpan(this.lap - 1).b : -1e9;      // the far end of the tunnel just come through
    const ahead = tunnelSpan(this.lap).a;
    this.limitS = tunnelSpan(this.lap).b - 1;
    const own = LOOKS[here];
    if (s < before + 8) {
      // the rest of the tunnel, and out into the new district
      r.applyLook(mixLook(TUNNEL_LOOK, own, smooth((s - (before - 42)) / 50), this.look));
      veilOut.color.setHex(veilColour(own));
      veilOut.opacity = 1 - smooth((s - (before - 75)) / 45);
      veilIn.opacity = 1;
    } else {
      r.applyLook(s > ahead - 12 ? mixLook(own, TUNNEL_LOOK, smooth((s - (ahead - 12)) / 34), this.look) : own);
      veilOut.color.setHex(veilColour(LOOKS[this.districtOf(this.lap + 1)]));
      veilOut.opacity = 1;
      veilIn.color.setHex(veilColour(own));
      veilIn.opacity = smooth((s - (ahead + 6)) / 22);
    }
  }
}
