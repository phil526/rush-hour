// Player controller: the rider's gameplay state in track space. Lane changes,
// bunny hops, crouching, braking, ramp launches, air tricks and knocks.
// No rendering here; the cyclist view reads this state every frame.

import { CFG, LANE_X } from '../core/config';
import type { EventBus } from '../core/events';
import { clamp, damp } from '../core/rng';
import type { InputFrame } from '../core/types';
import { ObstacleManager, type Obstacle } from './ObstacleManager';

export type TrickId = 'barspin' | 'tailwhip' | 'spin360' | 'backflip' | 'superman' | 'frontflip';

export class PlayerController {
  s = 0; x = 0; y = 0;
  vx = 0; vy = 0;
  lane = 1;
  speed = 0;
  grounded = true;
  crouching = false;
  braking = false;
  /** The pedal button is held: riding faster than the street's cruising speed. */
  sprinting = false;
  private coasting = false;   // easing back down after a sprint
  hearts = CFG.player.hearts;
  invulnerable = 0;
  alive = true;
  crashTime = 0;

  // air / tricks
  airTime = 0;
  fromRamp = false;
  trick: TrickId | null = null;
  trickProgress = 0;          // 0..1 while a trick is running
  tricksThisAir = 0;
  private trickCycle = 0;
  private rampCycle = 0;
  /** How long the trick in progress takes, seconds. */
  trickDuration = CFG.tricks.duration;
  lastLandedTrick: TrickId | null = null;

  private crouchTimer = 0;
  private crouchQueued = false;
  private jumpBuffer = 0;
  private fastFall = false;
  private onRamp: Obstacle | null = null;
  /** Set by the world while the rush power-up is running. */
  boosting = false;
  landSquash = 0;             // 1 just after landing, decays to 0 (view + camera use it)

  constructor(private events: EventBus, private obstacles: ObstacleManager) {}

  reset(startSpeed: number): void {
    this.s = 0; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.lane = 1; this.speed = startSpeed;
    this.grounded = true; this.crouching = false; this.braking = false; this.sprinting = false; this.coasting = false;
    this.hearts = CFG.player.hearts; this.invulnerable = 0; this.alive = true; this.crashTime = 0;
    this.airTime = 0; this.fromRamp = false; this.trick = null; this.trickProgress = 0; this.tricksThisAir = 0;
    this.trickCycle = 0; this.rampCycle = 0; this.trickDuration = CFG.tricks.duration; this.lastLandedTrick = null;
    this.crouchTimer = 0; this.crouchQueued = false; this.jumpBuffer = 0; this.fastFall = false;
    this.onRamp = null; this.landSquash = 0; this.boosting = false;
  }

  /** Height of the rider's collision box right now. */
  get boxHeight(): number { return this.crouching ? CFG.player.crouchHeight : CFG.player.height; }

  step(dt: number, input: InputFrame, cruise: number): void {
    const P = CFG.player;
    if (!this.alive) {
      this.sprinting = false;
      // slide to a stop after the final knock
      this.crashTime += dt;
      this.speed = Math.max(0, this.speed - 22 * dt);
      this.s += this.speed * dt;
      if (!this.grounded) { this.vy -= P.gravity * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.grounded = true; } }
      return;
    }

    // ---- lanes
    if (input.left && this.lane > 0) { this.lane--; this.events.emit('laneChange', { dir: -1 }); }
    if (input.right && this.lane < 2) { this.lane++; this.events.emit('laneChange', { dir: 1 }); }
    const prevX = this.x;
    this.x = damp(this.x, LANE_X[this.lane], P.laneSnap, dt);
    this.vx = (this.x - prevX) / Math.max(dt, 1e-4);

    // ---- speed and braking (brakes do nothing in the air)
    this.braking = input.brake && this.grounded;
    const hurtSlow = this.invulnerable > P.invulnerable - 0.5 ? CFG.speed.hurtFactor : 1;
    // the pedal button: faster than the street's own pace for as long as it is held (the rush is faster still)
    this.sprinting = input.pedal && !input.brake && !this.boosting;
    if (this.sprinting) this.coasting = true;
    const target = cruise * (this.braking ? CFG.speed.brakeFactor : 1) * hurtSlow * (this.sprinting ? CFG.speed.pedalFactor : 1);
    if (this.grounded || this.speed < target) {
      if (this.speed > target) {
        // letting go of the pedals eases the speed back; the brakes and the end of a rush pull it back hard
        const decel = this.coasting && !this.braking ? CFG.speed.coastDecel : CFG.speed.brakeDecel;
        this.speed = Math.max(target, this.speed - decel * dt);
        if (this.speed <= target) this.coasting = false;
      } else {
        this.speed = Math.min(target, this.speed + CFG.speed.accel * (this.boosting ? 4 : this.sprinting ? CFG.speed.pedalAccel : 1) * dt);
        if (!this.sprinting) this.coasting = false;
      }
    }
    this.s += this.speed * dt;

    // ---- crouch
    if (input.crouch) {
      if (this.grounded) { this.crouchTimer = P.crouchTime; this.events.emit('crouch', {}); }
      else { this.fastFall = true; this.crouchQueued = true; }
    }
    if (this.crouchTimer > 0) this.crouchTimer -= dt;
    this.crouching = this.grounded && (this.crouchTimer > 0 || input.crouchHeld);

    // ---- jump / trick input
    if (input.jump) {
      if (this.grounded) this.jumpBuffer = P.jumpBuffer;
      else this.startTrick();
      // a hop pressed just before landing is remembered
      if (!this.grounded && this.y < 0.45 && this.vy < 0) this.jumpBuffer = P.jumpBuffer;
    }
    if (input.trick && !this.grounded) this.startTrick();
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;

    // ---- vertical motion, ramps
    const ramp = this.obstacles.rampAt(this.s, this.x);
    if (this.grounded) {
      if (ramp) {
        this.onRamp = ramp;
        this.y = ObstacleManager.rampHeight(ramp, this.s);
      } else if (this.onRamp) {
        const left = this.onRamp;
        this.onRamp = null;
        if (left.def.down) {
          // off the foot of a ramp that slopes down: back on the road
          this.y = 0;
        } else if (this.s >= left.sEnd - 0.05) {
          // rode off the lip: launch
          this.y = left.def.yMax;
          this.launch(P.rampLaunch, true);
          this.speed = Math.max(this.speed, P.rampMinSpeed);
        } else {
          // rolled off the side
          this.grounded = false; this.vy = 0; this.airTime = 0; this.fromRamp = false; this.tricksThisAir = 0;
        }
      } else {
        this.y = 0;
      }
      if (this.grounded && this.jumpBuffer > 0) {
        this.jumpBuffer = 0;
        this.crouchTimer = 0; this.crouching = false;
        const onRampNow = this.onRamp;
        this.onRamp = null;
        this.launch(P.jumpVelocity + (onRampNow ? 2.4 : 0), !!onRampNow);
      }
    } else {
      this.airTime += dt;
      this.vy -= (this.fastFall ? P.fastFallGravity : P.gravity) * dt;
      this.y += this.vy * dt;
      const floor = ramp ? ObstacleManager.rampHeight(ramp, this.s) : 0;
      if (this.y <= floor && this.vy <= 0) this.land(floor, ramp);
    }

    // ---- trick progress
    if (this.trick) {
      // dropping fast (a duck in the air) hurries the trick round so it still lands clean
      this.trickProgress += (dt / this.trickDuration) * (this.fastFall ? 2.6 : 1);
      if (this.trickProgress >= 1) this.completeTrick();
    }

    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.landSquash > 0) this.landSquash = Math.max(0, this.landSquash - dt * 4);
  }

  private launch(vy: number, ramp: boolean): void {
    this.grounded = false;
    this.vy = vy;
    this.airTime = 0;
    this.fromRamp = ramp;
    this.fastFall = false;
    this.tricksThisAir = 0;
    this.events.emit('jump', { ramp });
    // a ramp always gets a flip or a trick, with no button to press
    if (ramp && this.alive) {
      const def = CFG.tricks.ramp[this.rampCycle++ % CFG.tricks.ramp.length];
      this.trick = def.id as TrickId;
      this.trickProgress = 0;
      this.trickDuration = def.duration;
    }
  }

  /** Thrown up off the ground by something (the river under the lifting bridge). */
  bounce(vy: number): void {
    this.y = Math.max(this.y, 0.01);
    this.onRamp = null;
    this.speed = Math.max(this.speed, CFG.player.rampMinSpeed);
    this.launch(vy, false);
  }

  private land(floor: number, ramp: Obstacle | null): void {
    const hard = this.vy < -11;
    this.y = floor;
    this.vy = 0;
    this.grounded = true;
    this.fastFall = false;
    this.onRamp = ramp;
    this.landSquash = 1;
    if (this.trick) {
      // nearly-finished tricks still count; otherwise it is a sketchy landing
      if (this.trickProgress >= 0.8) this.completeTrick();
      else { this.trick = null; this.trickProgress = 0; this.events.emit('trickFail', {}); }
    }
    if (this.crouchQueued) { this.crouchQueued = false; this.crouchTimer = CFG.player.crouchTime * 0.7; }
    this.events.emit('land', { hard });
  }

  private startTrick(): void {
    if (this.trick || !this.alive) return;
    // need a little height so the trick can be seen and finished
    if (this.y < 0.35 && this.vy <= 0) return;
    const def = CFG.tricks.list[this.trickCycle % CFG.tricks.list.length];
    this.trickCycle++;
    this.trick = def.id as TrickId;
    this.trickProgress = 0;
    this.trickDuration = CFG.tricks.duration;
  }

  private completeTrick(): void {
    const id = this.trick!;
    const def = (CFG.tricks.list.find(t => t.id === id) ?? CFG.tricks.ramp.find(t => t.id === id))!;
    this.trick = null;
    this.trickProgress = 0;
    this.tricksThisAir++;
    this.lastLandedTrick = id;
    this.events.emit('trick', { id, label: def.label, points: def.points });
  }

  /** A knock. Returns true if it ended the run. */
  hurt(kind: string): boolean {
    if (this.invulnerable > 0 || !this.alive) return false;
    this.hearts--;
    this.trick = null; this.trickProgress = 0;
    if (this.hearts <= 0) {
      this.alive = false;
      this.crashTime = 0;
      this.events.emit('crash', { kind });
      return true;
    }
    this.invulnerable = CFG.player.invulnerable;
    this.speed *= CFG.speed.hurtFactor;
    this.events.emit('hit', { hearts: this.hearts, kind });
    return false;
  }

  /** Lean angle hint for the view (radians, positive = leaning right). */
  get lean(): number { return clamp(this.vx * 0.075, -0.5, 0.5); }
}
