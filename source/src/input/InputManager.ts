// Input manager: keyboard and touch are translated into one InputFrame per
// simulation step. Key bindings are data (saved with the settings) so every
// control can be changed. Gameplay never reads the keyboard or touches directly.

import type { InputFrame } from '../core/types';

export type Action = 'left' | 'right' | 'jump' | 'crouch' | 'brake' | 'pedal' | 'trick' | 'pause';

export const ACTIONS: { id: Action; label: string }[] = [
  { id: 'left', label: 'Move left' },
  { id: 'right', label: 'Move right' },
  { id: 'jump', label: 'Bunny hop / trick in the air' },
  { id: 'crouch', label: 'Crouch' },
  { id: 'brake', label: 'Brake (hold)' },
  { id: 'pedal', label: 'Pedal faster (hold)' },
  { id: 'trick', label: 'Trick (in the air)' },
  { id: 'pause', label: 'Pause' },
];

export type Bindings = Record<Action, string[]>;

export const DEFAULT_BINDINGS: Bindings = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['KeyW', 'ArrowUp', 'Space'],
  crouch: ['KeyS', 'ArrowDown'],
  brake: ['ShiftLeft', 'ShiftRight'],
  pedal: ['KeyF'],
  trick: ['KeyE'],
  pause: ['Escape'],
};

export function keyLabel(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const names: Record<string, string> = {
    ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift',
    Escape: 'Esc', Enter: 'Enter', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt',
  };
  return names[code] ?? code;
}

export class InputManager {
  bindings: Bindings = structuredClone(DEFAULT_BINDINGS);
  swipeSensitivity = 1;         // 0.7 = needs a longer swipe, 1.4 = shorter
  onPause: () => void = () => {};
  onFirstGesture: () => void = () => {};
  /** Set while the settings screen is waiting for a key to bind. */
  captureKey: ((code: string) => void) | null = null;
  touchSeen = false;

  private held = new Set<string>();
  private edge = { left: false, right: false, jump: false, crouch: false, trick: false };
  private touchBrake = false;
  private touchPedal = false;
  private gestured = false;
  private pointerId = -1;
  private startX = 0; private startY = 0; private startT = 0; private swiped = false;
  private lastDir = '';
  enabled = false;              // only feeds the game while a run is in progress

  constructor(private surface: HTMLElement) {
    window.addEventListener('keydown', e => this.keyDown(e));
    window.addEventListener('keyup', e => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.touchBrake = false; this.touchPedal = false; });
    surface.addEventListener('pointerdown', e => this.pointerDown(e));
    surface.addEventListener('pointermove', e => this.pointerMove(e));
    surface.addEventListener('pointerup', e => this.pointerUp(e));
    surface.addEventListener('pointercancel', e => this.pointerUp(e));
    surface.addEventListener('contextmenu', e => e.preventDefault());
  }

  private gesture(): void { if (!this.gestured) { this.gestured = true; this.onFirstGesture(); } }

  private actionFor(code: string): Action | null {
    for (const a of ACTIONS) if (this.bindings[a.id].includes(code)) return a.id;
    return null;
  }

  private keyDown(e: KeyboardEvent): void {
    this.gesture();
    if (this.captureKey) { e.preventDefault(); const fn = this.captureKey; this.captureKey = null; fn(e.code); return; }
    const action = this.actionFor(e.code);
    if (!action) return;
    if (this.enabled || action === 'pause') e.preventDefault();
    if (e.repeat) return;
    this.held.add(e.code);
    if (action === 'pause') { this.onPause(); return; }
    if (!this.enabled) return;
    if (action === 'left') this.edge.left = true;
    else if (action === 'right') this.edge.right = true;
    else if (action === 'jump') this.edge.jump = true;
    else if (action === 'crouch') this.edge.crouch = true;
    else if (action === 'trick') this.edge.trick = true;
  }

  private isHeld(action: Action): boolean {
    for (const code of this.bindings[action]) if (this.held.has(code)) return true;
    return false;
  }

  private threshold(): number {
    const base = Math.max(24, Math.min(window.innerWidth, window.innerHeight) * 0.06);
    return base / this.swipeSensitivity;
  }

  private pointerDown(e: PointerEvent): void {
    this.gesture();
    if (e.pointerType === 'touch') this.touchSeen = true;
    if (this.pointerId !== -1) return;
    this.pointerId = e.pointerId;
    this.startX = e.clientX; this.startY = e.clientY; this.startT = performance.now(); this.swiped = false; this.lastDir = '';
  }

  private pointerMove(e: PointerEvent): void {
    if (e.pointerId !== this.pointerId || !this.enabled) return;
    const dx = e.clientX - this.startX, dy = e.clientY - this.startY;
    const t = this.threshold();
    if (Math.abs(dx) < t && Math.abs(dy) < t) return;
    // fire the moment the finger has travelled far enough, without waiting for release
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'jump' : 'crouch');
    // re-arm from here: carrying on in the same direction never repeats the move
    // (one swipe = one lane), but turning the finger chains a second move
    this.startX = e.clientX; this.startY = e.clientY;
    if (dir === this.lastDir) return;
    this.lastDir = dir;
    this.edge[dir] = true;
    this.swiped = true;
  }

  private pointerUp(e: PointerEvent): void {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = -1;
    // a quick tap is the trick button
    if (this.enabled && !this.swiped && performance.now() - this.startT < 260) this.edge.trick = true;
  }

  // ---- on-screen buttons (wired by the UI manager)
  setBrake(down: boolean): void { this.gesture(); this.touchBrake = down; }
  setPedal(down: boolean): void { this.gesture(); this.touchPedal = down; }
  pressTrick(): void { this.gesture(); if (this.enabled) this.edge.trick = true; }
  press(action: 'left' | 'right' | 'jump' | 'crouch'): void { if (this.enabled) this.edge[action] = true; }

  /** Collect this step's input and clear the one-shot presses. */
  frame(out: InputFrame): InputFrame {
    out.left = this.edge.left; out.right = this.edge.right; out.jump = this.edge.jump; out.crouch = this.edge.crouch; out.trick = this.edge.trick;
    out.crouchHeld = this.enabled && this.isHeld('crouch');
    out.brake = this.enabled && (this.touchBrake || this.isHeld('brake'));
    out.pedal = this.enabled && (this.touchPedal || this.isHeld('pedal'));
    this.edge.left = this.edge.right = this.edge.jump = this.edge.crouch = this.edge.trick = false;
    return out;
  }

  clear(): void {
    this.edge.left = this.edge.right = this.edge.jump = this.edge.crouch = this.edge.trick = false;
    this.touchBrake = false; this.touchPedal = false;
  }
}
