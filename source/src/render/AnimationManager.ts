// Animation manager: turns gameplay state into an animation state plus a few
// smooth blend values. Today those values drive the procedural placeholder
// cyclist. When the rigged Blender character arrives, bindClips() plays the
// matching clips from its GLB through a THREE.AnimationMixer using the same
// state names, so gameplay code does not change.

import * as THREE from 'three';
import { damp } from '../core/rng';
import type { PlayerController } from '../world/PlayerController';

export type AnimState = 'pedal' | 'coast' | 'brake' | 'crouch' | 'jump' | 'fall' | 'land' | 'trick_barspin' | 'trick_tailwhip' | 'trick_spin360' | 'hurt' | 'crash';

/** Clip names expected in the character GLB (documented in BLENDER_PIPELINE.md). */
export const CLIP_FOR_STATE: Record<AnimState, string> = {
  pedal: 'Pedal', coast: 'Idle', brake: 'Brake', crouch: 'Crouch', jump: 'Jump', fall: 'Fall', land: 'Land',
  trick_barspin: 'Trick_Barspin', trick_tailwhip: 'Trick_Tailwhip', trick_spin360: 'Trick_Spin360', hurt: 'Hurt', crash: 'Crash',
};

export class AnimationManager {
  state: AnimState = 'pedal';
  crouch = 0;      // 0 upright .. 1 fully tucked under an obstacle
  stand = 0;       // 0 seated .. 1 standing on the pedals (in the air)
  tuck = 0;        // 0..1 feet lifted (tailwhip)
  crash = 0;       // 0..1 fallen over
  squash = 0;      // landing compression
  visible = true;  // blinks while invulnerable after a knock

  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<string, THREE.AnimationAction>();
  private current: THREE.AnimationAction | null = null;

  reset(): void {
    this.state = 'pedal'; this.crouch = 0; this.stand = 0; this.tuck = 0; this.crash = 0; this.squash = 0; this.visible = true;
  }

  /** Hook up a rigged model's clips (not exercised until the Blender character exists). */
  bindClips(root: THREE.Object3D, clips: THREE.AnimationClip[]): void {
    this.mixer = new THREE.AnimationMixer(root);
    this.actions.clear();
    for (const clip of clips) this.actions.set(clip.name, this.mixer.clipAction(clip));
    this.current = null;
  }

  update(dt: number, p: PlayerController, time: number): void {
    let next: AnimState;
    if (!p.alive) next = 'crash';
    else if (p.trick) next = ('trick_' + p.trick) as AnimState;
    else if (!p.grounded) next = p.vy > 0 ? 'jump' : 'fall';
    else if (p.landSquash > 0.4) next = 'land';
    else if (p.crouching) next = 'crouch';
    else if (p.braking) next = 'brake';
    else next = 'pedal';
    if (next !== this.state) { this.state = next; this.play(next); }

    this.crouch = damp(this.crouch, p.crouching ? 1 : 0, 18, dt);
    this.stand = damp(this.stand, !p.grounded && p.alive ? 1 : 0, 12, dt);
    this.tuck = damp(this.tuck, p.trick === 'tailwhip' ? 1 : 0, 20, dt);
    this.crash = damp(this.crash, p.alive ? 0 : 1, 7, dt);
    this.squash = p.landSquash;
    this.visible = !(p.alive && p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0);

    if (this.mixer) this.mixer.update(dt);
  }

  private play(state: AnimState): void {
    if (!this.mixer) return;
    const action = this.actions.get(CLIP_FOR_STATE[state]);
    if (!action || action === this.current) return;
    action.reset().fadeIn(0.12).play();
    if (this.current) this.current.fadeOut(0.12);
    this.current = action;
  }
}
