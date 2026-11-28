// Bicycle controller: the bike's own motion state (wheel spin, cranks, steering,
// lean, pitch and trick rotations), derived from the rider's gameplay state.
// The bike view (placeholder now, rigged Blender model later) only reads these
// values, so swapping the model does not change how the bike behaves.

import { clamp, damp } from '../core/rng';
import type { PlayerController } from './PlayerController';

const WHEEL_RADIUS = 0.26;
const TAU = Math.PI * 2;

export class BicycleController {
  wheelAngle = 0;      // radians, both wheels
  crankAngle = 0;      // radians, pedals
  steer = 0;           // handlebar yaw, radians (positive = right)
  lean = 0;            // roll, radians (positive = right)
  pitch = 0;           // radians (positive = front wheel up)
  barspin = 0;         // handlebar rotation during a barspin
  whip = 0;            // frame rotation during a tailwhip
  spin = 0;            // whole-bike yaw during a 360
  flip = 0;            // whole-bike pitch during a backflip (positive) or a front flip (negative)
  superman = 0;        // 0..1: legs thrown out behind the bike
  /** Skids. `slide` is how far the bike has turned across its direction of travel (radians, positive = nose
   *  to the right, so the back wheel is out to the left); `skid` is 0..1 how hard the back tyre is scrubbing
   *  (smoke, marks on the road, the screech); `footDown` is 0..1 with the inside foot off its pedal. */
  slide = 0;
  skid = 0;
  footDown = 0;
  rearAngle = 0;       // the back wheel locks in a skid, so it has its own angle
  skidDir = 1;         // which way the current (or last) skid went
  pedalling = true;
  sprint = 0;          // 0..1: out of the saddle, pedalling hard (the pedal button)
  /** Title screen: hold a long skid with a foot down, whatever the brake is doing. */
  showOff = false;
  private clock = 0;
  private kick = 0;    // 1 just after a landing, falling to 0: the back end steps out and comes back
  private wasGrounded = true;
  private wasBraking = false;

  reset(): void {
    this.wheelAngle = 0; this.crankAngle = 0; this.steer = 0; this.lean = 0; this.pitch = 0;
    this.barspin = 0; this.whip = 0; this.spin = 0; this.pedalling = true;
    this.flip = 0; this.superman = 0; this.slide = 0; this.skid = 0; this.footDown = 0; this.rearAngle = 0; this.skidDir = 1;
    this.kick = 0; this.wasGrounded = true; this.wasBraking = false; this.sprint = 0; this.showOff = false; this.clock = 0;
  }

  update(dt: number, p: PlayerController): void {
    this.wheelAngle = (this.wheelAngle + (p.speed / WHEEL_RADIUS) * dt) % TAU;

    // pedal while rolling on the ground and not braking or ducking
    this.clock += dt;
    this.pedalling = p.alive && p.grounded && !p.braking && !p.crouching && !this.showOff;
    this.sprint = damp(this.sprint, this.pedalling && p.sprinting ? 1 : 0, 9, dt);
    if (this.pedalling) this.crankAngle = (this.crankAngle + (4.5 + p.speed * 0.28) * (1 + this.sprint * 0.7) * dt) % TAU;
    else {
      // coast with level pedals
      const level = Math.round(this.crankAngle / Math.PI) * Math.PI;
      this.crankAngle = damp(this.crankAngle, level, 10, dt);
    }

    this.lean = damp(this.lean, p.alive ? p.lean : 0, 14, dt);
    this.steer = damp(this.steer, clamp(p.vx * 0.05, -0.4, 0.4), 14, dt);

    let pitchTarget = 0;
    if (!p.grounded) pitchTarget = clamp(p.vy * 0.035, -0.28, 0.42);
    else if (p.y > 0.02) pitchTarget = 0.28;            // climbing a ramp
    this.pitch = damp(this.pitch, pitchTarget, p.grounded ? 16 : 9, dt);

    // smooth start and finish for trick rotations
    const t = p.trick ? p.trickProgress : 0;
    const e = t * t * (3 - 2 * t) * TAU;
    this.barspin = p.trick === 'barspin' ? e : 0;
    this.whip = p.trick === 'tailwhip' ? e : 0;
    this.spin = p.trick === 'spin360' ? e : 0;
    this.flip = p.trick === 'backflip' ? e : p.trick === 'frontflip' ? -e : 0;
    // out by a quarter of the way through, held, and back on the pedals for the landing
    const out = p.trick === 'superman' ? Math.min(1, t / 0.25) * Math.min(1, (1 - t) / 0.3) : 0;
    this.superman = damp(this.superman, out, 22, dt);

    // ---- skids: on the brakes, for a moment after every landing, and all the way to a stop after the last knock
    const moving = p.speed > 5;
    if (p.braking && !this.wasBraking) this.skidDir = -this.skidDir;
    if (p.grounded && !this.wasGrounded && p.alive) { this.kick = p.fromRamp ? 1 : 0.62; this.skidDir = -this.skidDir; }
    this.wasGrounded = p.grounded; this.wasBraking = p.braking;
    if (this.kick > 0) this.kick = Math.max(0, this.kick - dt * 2.4);
    let turn = 0, scrub = 0, locked = false;
    if (!p.alive) {
      // the last knock: the bike goes down broadside and slides to a stop
      turn = 1.3; scrub = p.grounded ? clamp(p.speed / 7, 0, 1) : 0; locked = true;
    } else if (p.grounded) {
      if (p.braking && moving) { turn = 0.5; scrub = 0.85; locked = true; }
      // the title screen's pose: a long skid that never quite ends
      if (this.showOff) { turn = 0.56 + Math.sin(this.clock * 1.7) * 0.08; scrub = 0.9; locked = true; }
      if (this.kick > 0 && moving) {
        // the back end swings out and wags back into line
        turn += 0.8 * this.kick * Math.cos((1 - this.kick) * 6.5);
        scrub = Math.max(scrub, this.kick > 0.25 ? this.kick : 0);
      }
    }
    this.slide = damp(this.slide, turn * this.skidDir, p.alive ? 13 : 7, dt);
    this.skid = damp(this.skid, scrub, 16, dt);
    this.footDown = damp(this.footDown, p.alive && p.grounded && ((p.braking && moving) || this.showOff) ? 1 : 0, 11, dt);
    if (!locked) this.rearAngle = (this.rearAngle + (p.speed / WHEEL_RADIUS) * dt) % TAU;
  }
}
