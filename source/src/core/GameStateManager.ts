// Game state manager: owns the main loop and the boot / menu / playing /
// paused / game-over state machine, and wires the systems together. It is the
// only place that knows about every system; the systems do not know about
// each other beyond the simulation state and the event bus.

import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { InputManager } from '../input/InputManager';
import { AnimationManager } from '../render/AnimationManager';
import { AssetManager, fetchBytes } from '../render/AssetManager';
import { CameraController } from '../render/CameraController';
import { CyclistView } from '../render/CyclistView';
import { Effects } from '../render/Effects';
import { EntityViews } from '../render/EntityViews';
import { Renderer } from '../render/Renderer';
import { DistrictDirector } from '../render/DistrictDirector';
import { DISTRICTS, DISTRICT_ORDER, type DistrictId } from '../world/districts';
import { RoadView } from '../render/RoadView';
import { UIManager } from '../ui/UIManager';
import { botInput } from '../world/Bot';
import { POWERUPS, type PowerUpId } from '../world/PowerUpManager';
import { World } from '../world/World';
import { CFG } from './config';
import { EventBus } from './events';
import { PerformanceManager } from './PerformanceManager';
import { clamp, damp, lerp } from './rng';
import { SaveSystem } from './SaveSystem';
import { loadSheetArt } from '../render/sheetArt';
import musicUrl from '../../assets/audio/ldn_music_camden_theme.mp3?url';
import { EMPTY_INPUT, type GameState, type InputFrame, type Pose, type Quality } from './types';

export interface GameOptions {
  test: boolean;        // expose hooks, no adaptive resolution
  bot: boolean;         // the scripted rider plays
  seed: number | null;  // fixed street
  autostart: boolean;
  quality: Quality | null;
  models: boolean | null;
  fps: boolean;
  tv?: boolean;         // the television layout, as on an Xbox
  art?: boolean;        // false = keep the code-drawn street (`?noart`); otherwise the painted art sheets
  district?: string;    // start in this district whether or not it has been reached (`?district=city`), for testing
}

const pose: Pose = { x: 0, y: 0, z: 0, heading: 0 };
const pose2: Pose = { x: 0, y: 0, z: 0, heading: 0 };
const MAX_STEP = 1 / 60 + 1e-4;

export class GameStateManager {
  state: GameState = 'boot';
  readonly events = new EventBus();
  readonly world = new World(this.events);
  readonly save = new SaveSystem();
  readonly audio = new AudioManager();
  readonly renderer: Renderer;
  readonly input: InputManager;
  readonly ui: UIManager;
  readonly assets: AssetManager;
  readonly perf: PerformanceManager;
  readonly camera: CameraController;
  private road: RoadView;
  /** Runs the changeover from one district to the next (0.15.0). */
  readonly director: DistrictDirector;
  private entities: EntityViews;
  private cyclist: CyclistView;
  private anim = new AnimationManager();
  private effects: Effects;
  private frameInput: InputFrame = { ...EMPTY_INPUT };
  /** Seconds of slow motion left (a soaked bus queue). */
  private slow = 0;
  private focus = new THREE.Vector3();
  private lastTime = 0;
  private clock = 0;          // seconds of rendered time (keeps running while paused for menu motion)
  private runSeed = 1;
  private runs = 0;
  private warned = false;
  private markOn = false; private markX = 0; private markZ = 0; private smoke = 0;   // the tyre mark being drawn
  private zoneAnnounced = false;
  frames = 0;
  lastError = '';
  /** Running in a console's browser on a television (see the constructor). */
  tv = false;

  constructor(private host: HTMLElement, private opts: GameOptions) {
    const canvas = document.createElement('canvas');
    canvas.className = 'game';
    host.appendChild(canvas);

    this.save.load();
    this.renderer = new Renderer(canvas);
    const m = this.renderer.materials, t = this.renderer.textures;
    this.assets = new AssetManager(m.prop, m.paint, m.puddle);
    this.road = new RoadView(m, t.atlas);
    this.director = new DistrictDirector(this.renderer, this.road);
    this.entities = new EntityViews(this.assets, m, t);
    this.cyclist = new CyclistView(m.paint, t.flag);
    this.effects = new Effects(t);
    this.renderer.scene.add(this.road.group, this.entities.group, this.cyclist.root, this.effects.group);
    this.camera = new CameraController(this.renderer.camera);
    this.perf = new PerformanceManager(this.renderer);
    this.perf.adaptive = !opts.test;

    this.input = new InputManager(host);
    this.input.onFirstGesture = () => this.audio.unlock();
    // a console's browser may not let sound start on the first controller press: try again on each, except while paused
    this.input.onGesture = () => { if (this.state !== 'paused') this.audio.resume(); };
    this.input.onPause = () => this.togglePause();
    this.input.onPadNav = dir => this.ui.padNav(dir);
    this.input.onPadScroll = px => this.ui.padScroll(px);
    this.input.onDevice = () => this.ui.deviceChanged();

    this.ui = new UIManager(host, this.save, this.input, {
      play: () => this.startRun(),
      resume: () => this.resume(),
      restart: () => this.startRun(),
      toMenu: () => this.toMenu(),
      pause: () => this.pause(),
      applySettings: () => this.applySettings(),
      resetProgress: () => { this.save.reset(); },
      click: () => { this.audio.unlock(); this.audio.click(); },
      logoIn: () => this.audio.logoSting(),
      district: () => { void this.changeStart(); },
    });
    this.ui.showFps = opts.fps;
    // a console's browser on a television (0.12.0): a bigger interface kept inside the screen's safe area, a
    // picture of at most 1080 lines, and a tip about the controller. `?tv` forces it for testing.
    this.tv = !!opts.tv || /Xbox/i.test(navigator.userAgent);
    if (this.tv) {
      this.renderer.maxLines = 1080;
      this.renderer.setQuality(this.renderer.quality);
      this.ui.setTv(true);
      this.guardBack();
    }

    this.wireEvents();
    this.applySettings();

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => this.resize());
    if ('ResizeObserver' in window) new ResizeObserver(() => this.resize()).observe(host);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    window.addEventListener('blur', () => this.pause());
    // Enter starts or restarts from the keyboard
    window.addEventListener('keydown', e => {
      if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
      // (an Enter that has just kept the initials on the leaderboard is already dealt with)
      if (e.defaultPrevented || this.input.captureKey || this.input.typing || this.ui.panelOpen || this.input.padJustActed) return;
      if (this.state === 'menu' || this.state === 'gameover') { e.preventDefault(); this.audio.unlock(); this.startRun(); }
      else if (this.state === 'paused') { e.preventDefault(); this.resume(); }
    });
  }

  /** Build templates, load any Blender models, then show the menu. */
  async boot(): Promise<void> {
    this.resize();
    // the Blender models load first (they are inside the page, so this is quick): the street is built from them
    this.road.kit = name => this.assets.baked('LDN_Kit_Street', name)?.geometry ?? null;
    await this.assets.preload();
    // the painted art sheets go over the code-drawn street before it is built (`?noart` leaves the code-drawn one)
    const art = this.opts.art === false ? null : await loadSheetArt();
    if (art) this.renderer.applyArt(art);
    // the district the ride starts in: its pictures are loaded before its street is built
    const start = this.startDistrict;
    await this.director.hold(start);
    this.road.prewarm(start);
    this.world.reset(this.opts.seed ?? 7, 'attract', start);
    this.entities.rebuild();
    this.applyBike();
    // the rider's 3D model replaces the code-made placeholder as soon as its picture has loaded
    const rider = this.assets.model('LDN_Character_Rider');
    if (rider) void this.assets.loadTexture('LDN_Character_Rider').then(tex => { this.cyclist.setModel(rider, tex); this.cyclist.useModel = this.assets.useModels; });
    this.cyclist.useModel = this.assets.useModels;
    // and so does the friend on the back pegs (home screen only), when that model is in the build
    const passenger = this.assets.model('LDN_Character_Passenger');
    if (passenger) void this.assets.loadTexture('LDN_Character_Passenger').then(tex => { this.cyclist.setPassenger(passenger, tex); });
    // the coins' polished gold finish, as soon as its picture has loaded
    void this.assets.goldMatcap().then(tex => { if (tex) this.entities.polishCoins(tex); });
    // the music: it loops after 64 bars at 140 beats a minute, counted from the first beat
    fetchBytes(musicUrl).then(bytes => this.audio.setTrack(bytes, 64 * 4 * 60 / 140)).catch(() => { /* the fallback beat plays instead */ });
    this.state = 'menu';
    this.camera.menuMode = true;
    this.ui.show('menu');
    this.lastTime = performance.now();
    requestAnimationFrame(now => this.loop(now));
    if (this.opts.autostart) this.startRun();
  }

  /** The district a ride starts in: the one chosen on the home screen (or `?district=` when testing). */
  get startDistrict(): DistrictId {
    const forced = this.opts.district as DistrictId | undefined;
    if (forced && DISTRICT_ORDER.includes(forced)) return forced;
    return this.save.startDistrict as DistrictId;
  }

  /** Another district was chosen on the home screen: fetch its pictures, then put the title street there. */
  private async changeStart(): Promise<void> {
    const start = this.startDistrict;
    await this.director.hold(start);
    if (this.state === 'menu' && this.startDistrict === start) this.world.reset(this.opts.seed ?? 7, 'attract', start);
  }

  // ------------------------------------------------------------------ states
  startRun(): void {
    this.runs++;
    this.runSeed = this.opts.seed ?? ((Date.now() ^ (this.runs * 7919)) >>> 0) % 1000000 + 1;
    this.world.reset(this.runSeed, 'run', this.startDistrict);
    this.effects.clearMarks(); this.markOn = false;
    this.anim.reset();
    this.camera.menuMode = false;
    this.input.clear();
    this.input.enabled = true;
    this.warned = false; this.zoneAnnounced = false;
    this.state = 'playing';
    this.ui.startRun();
    this.ui.show('playing');
    this.audio.resume();
    this.audio.bell();
  }

  pause(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.ui.show('paused');
    this.audio.suspend();
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.input.clear();
    this.input.enabled = true;
    this.ui.show('playing');
    this.audio.resume();
    this.lastTime = performance.now();
  }

  togglePause(): void {
    if (this.ui.panelOpen) { this.ui.closePanel(); return; }
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  toMenu(): void {
    this.input.enabled = false;
    this.world.reset(this.opts.seed ?? 7, 'attract', this.startDistrict);
    this.anim.reset();
    this.camera.menuMode = true;
    this.state = 'menu';
    this.ui.show('menu');
    this.audio.resume();
  }

  private endRun(): void {
    const sc = this.world.score;
    const result = { score: Math.floor(sc.score), distance: Math.floor(sc.distance), coins: sc.coins, tricks: sc.tricks, multiplier: sc.bestMultiplier, topSpeed: sc.topSpeed, smashes: sc.smashes };
    // the leaderboard (0.13.0): a run that makes the top ten goes on at once, under the initials used last time,
    // so that it is kept even if the page is closed; the game over screen then lets the player change them
    const rank = this.save.rankFor(result.score);
    const entry = rank ? this.save.addScore(this.save.data.settings.name || 'AAA', result) : null;
    const records = this.save.recordRun(result);
    this.input.enabled = false;
    this.state = 'gameover';
    this.ui.gameOver(result, records, entry ? { rank, entry } : null);
    this.ui.show('gameover');
    if (rank || (records.newBestScore && this.save.data.totals.runs > 1)) this.audio.newBest();
  }

  applySettings(): void {
    const s = this.save.data.settings;
    this.audio.setEnabled(s.sound);
    this.audio.musicOn = s.music;
    this.audio.musicQuiet = s.musicQuiet;
    this.effects.streaksOn = s.speedFx;
    this.camera.tremble = s.speedFx;
    this.ui.setSpeedFx(s.speedFx);
    this.input.bindings = s.bindings;
    this.input.swipeSensitivity = s.swipe;
    const mobile = matchMedia('(pointer: coarse)').matches;
    // the Xbox One generation is far weaker than its browser's name suggests: Auto starts it on Low
    const old = /Xbox One/i.test(navigator.userAgent);
    const q: Quality = this.opts.quality ?? (s.quality === 'auto' ? (old ? 'low' : mobile && !this.tv ? 'medium' : 'high') : s.quality);
    if (q !== this.renderer.quality) this.renderer.setQuality(q);
    this.effects.enabled = true;
    const models = this.opts.models ?? s.models;
    if (models !== this.assets.useModels) { this.assets.useModels = models; this.entities.rebuild(); this.road.rebuild(); this.road.prewarm(this.director.district); this.applyBike(); }
    this.cyclist.useModel = models;
  }

  /** Put the Blender BMX under the rider (or the code-made one when models are off or it did not load). */
  private applyBike(): void {
    const part = (n: string) => this.assets.baked('LDN_Vehicle_BMX', `LDN_Vehicle_BMX_${n}`)?.geometry;
    const frame = part('frame'), steer = part('steer'), crank = part('crank'), wheel = part('wheel');
    this.cyclist.setBike(frame && steer && crank && wheel ? { frame, steer, crank, wheel } : null);
  }

  private resize(): void {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.renderer.resize(w, h);
  }

  // ------------------------------------------------------------------ events
  private wireEvents(): void {
    const ev = this.events, a = this.audio, fx = this.effects, w = this.world;
    const at = (s: number, x: number, y: number) => w.path.pose(s, x, y, pose);
    const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

    ev.on('coin', e => { a.coin(e.streak); at(e.s, e.x, e.y); fx.burst(pose.x, pose.y, pose.z, 0xffd24a, 5, 2.2, 2.4, 0.4); });
    ev.on('jump', e => { a.jump(e.ramp); if (e.ramp) a.flip(); this.ui.noteAction('jump'); });
    ev.on('land', e => {
      a.land(e.hard);
      const p = w.player; at(p.s, p.x, 0.1);
      fx.burst(pose.x, pose.y, pose.z, 0xc9d6e2, e.hard ? 12 : 6, 2.4, 1.6, 0.45);
      if (e.hard) this.camera.jolt(0.18);
    });
    ev.on('laneChange', () => { a.lane(); this.ui.noteAction('lane'); });
    ev.on('crouch', () => { a.crouch(); this.ui.noteAction('crouch'); });
    ev.on('hit', e => {
      a.hit(); this.camera.jolt(0.35); this.ui.hurt(); buzz(70);
      const p = w.player; at(p.s + 0.8, p.x, 0.9);
      fx.burst(pose.x, pose.y, pose.z, 0xffffff, 16, 5, 3.5, 0.5);
      if (e.hearts > 0) this.ui.popup(e.hearts === 1 ? 'Last chance!' : 'Ouch!', 'bad');
    });
    ev.on('crash', () => { a.crash(); this.camera.jolt(0.5); buzz(180); });
    ev.on('trick', e => a.trick(e.points));
    ev.on('trickFail', () => { a.trickFail(); this.ui.popup('Trick missed', 'bad'); });
    ev.on('nearMiss', () => a.nearMiss());
    ev.on('cleanHop', () => a.cleanHop());
    ev.on('combo', e => { if (e.multiplier > 1) a.combo(e.multiplier); });
    ev.on('comboLost', () => a.comboLost());
    ev.on('soak', e => {
      // a sheet of water off the front wheel, over the kerb and onto the queue, and drips off each of them
      a.soak(e.count);
      at(e.s, e.x, 1.1);
      const tx = pose.x, ty = pose.y, tz = pose.z, T = CFG.busStops.wave * 0.62;
      const n = 6;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        at(lerp(e.from + 0.8, e.s - 3, t), -CFG.road.laneWidth - 0.7, 0.15);
        fx.water(pose.x, pose.y, pose.z, tx, ty, tz, T * (1 - t * 0.45), 8, 0.9, 0.17);
        fx.burst(pose.x, pose.y + 0.3, pose.z, 0xbfe3ff, 8, 3, 3.6, 0.7);
      }
      for (let i = 0; i < e.count; i++) { at(e.s - (e.count - 1) * 0.5 + i, e.x, 1.7); fx.burst(pose.x, pose.y, pose.z, 0xd9f0ff, 10, 1.8, 1.4, 1.0); }
      this.camera.jolt(0.08);
      // the game carries on at full speed (0.13.0): only the camera looks across for a moment
      this.camera.glance(-1, CFG.busStops.glance + CFG.busStops.slowTime);
      this.slow = CFG.busStops.slowTime;
    });
    ev.on('splash', e => {
      a.splash(); at(e.s, e.x, 0.1); fx.burst(pose.x, pose.y, pose.z, 0xbfe3ff, 18, 3.4, 3.6, 0.55);
      // a few solid drops thrown out to each side
      const px = pose.x, py = pose.y, pz = pose.z;
      for (const side of [-1, 1]) { at(e.s + 2.2, e.x + side * 1.5, 0.05); fx.water(px, py, pz, pose.x, pose.y, pose.z, 0.42, 5, 0.5, 0.11); }
    });
    ev.on('popup', e => this.ui.popup(e.text, e.tone));
    ev.on('powerup', e => {
      a.powerup(e.kind); buzz(40);
      this.camera.jolt(e.kind === 'rush' ? 0.3 : 0.12);
      const p = w.player; at(p.s, p.x, p.y + 1);
      fx.burst(pose.x, pose.y, pose.z, POWERUPS[e.kind as PowerUpId].colour, 22, 5, 4, 0.6);
    });
    ev.on('powerupEnd', e => a.powerupEnd(e.kind));
    ev.on('smash', e => {
      a.smash(); this.camera.jolt(0.32); buzz(50);
      at(e.s, e.x, e.y);
      fx.burst(pose.x, pose.y, pose.z, 0xffb060, 28, 10, 7, 0.75);
      fx.burst(pose.x, pose.y, pose.z, 0xffffff, 10, 6, 5, 0.4);
    });
    ev.on('shieldBreak', () => {
      a.shieldBreak(); this.camera.jolt(0.3); buzz(60);
      const p = w.player; at(p.s, p.x, p.y + 1);
      fx.burst(pose.x, pose.y, pose.z, POWERUPS.shield.colour, 30, 7, 5, 0.6);
    });
    ev.on('angry', e => a.angry(e.kind === 'bus' || e.kind === 'van'));
    ev.on('pedShout', e => a.shout(e.count));
    ev.on('whoosh', e => a.whoosh(e.big));
    ev.on('runEnd', () => this.endRun());
    // ---- districts (0.15.0)
    ev.on('district', e => {
      const def = DISTRICTS[e.id as DistrictId];
      const fresh = this.save.unlockDistrict(e.id);
      this.ui.banner(def.name, def.tagline, fresh);
      this.ui.popup(`${def.name}  +${e.points}`, 'good');
      a.arrive();
    });
    ev.on('bridgeJump', () => { a.whoosh(true); this.camera.jolt(0.12); });
    ev.on('flock', e => {
      a.flutter();
      at(e.s, e.x, 0.6);
      fx.burst(pose.x, pose.y, pose.z, 0xdfe3ea, 14, 3.2, 3.4, 0.8);
    });
    ev.on('courier', () => a.bell());
  }

  // ------------------------------------------------------------------ loop
  private loop(now: number): void {
    requestAnimationFrame(t => this.loop(t));
    try { this.tick(now); }
    catch (err) {
      // never let one bad frame freeze the game silently
      const msg = String((err as Error)?.stack ?? err);
      if (msg !== this.lastError) { this.lastError = msg; console.error(err); }
    }
  }

  /**
   * In Edge on Xbox the B button means "back" until the player chooses "Use game controls", and going back would
   * leave the game. One extra history entry absorbs it: the page stays, and B closes a panel or pauses instead.
   */
  /**
   * A phone's Back button or gesture, passed on by the Android app shell (0.13.1). Returns true when the game
   * used it (paused the run, closed a panel, left a screen), false on the home screen with nothing open, where
   * the shell lets the app drop into the background.
   */
  back(): boolean {
    if (this.state === 'boot') return false;
    if (this.state === 'playing') { this.pause(); return true; }
    if (this.state === 'menu' && !this.ui.panelOpen) return false;
    this.ui.padNav('back');
    return true;
  }

  private guardBack(): void {
    try {
      history.pushState({ rushHour: 1 }, '');
      window.addEventListener('popstate', () => {
        try { history.pushState({ rushHour: 1 }, ''); } catch { /* not allowed here: nothing to guard */ }
        if (this.state === 'playing') this.pause(); else this.ui.padNav('back');
      });
    } catch { /* a sandboxed page cannot touch history */ }
  }

  private tick(now: number): void {
    this.input.pollPad(now);
    const real = clamp((now - this.lastTime) / 1000, 0, 0.1);
    this.lastTime = now;
    this.clock += real;
    const w = this.world, p = w.player;

    if (this.state !== 'paused' && this.state !== 'boot') {
      // slow motion when a bus queue is soaked, if `CFG.busStops.slowTime` asks for any (none since 0.13.0)
      let pace1 = 1;
      if (this.slow > 0) { this.slow -= real; pace1 = lerp(1, CFG.busStops.slowScale, clamp(this.slow / 0.2, 0, 1)); }
      if (this.state !== 'playing') this.slow = 0;
      const steps = Math.max(1, Math.ceil(real / MAX_STEP));
      const dt = real / steps * pace1;
      for (let i = 0; i < steps; i++) {
        let inp: InputFrame = EMPTY_INPUT;
        if (this.state === 'playing') {
          inp = this.input.frame(this.frameInput);
          if (this.opts.bot) inp = botInput(w, this.frameInput);
        }
        w.step(dt, inp);
      }
      if (this.state === 'playing') this.announce();

      // ---- views follow the simulation
      this.director.update(w);
      this.entities.limitS = this.director.limitS;
      this.road.sync(w);
      this.entities.sync(w, this.clock);
      w.path.pose(p.s, p.x, p.y, pose);
      this.cyclist.root.position.set(pose.x, pose.y, pose.z);
      this.cyclist.root.rotation.y = -pose.heading;
      this.anim.update(real, p, this.clock);
      this.cyclist.update(p, w.bike, this.anim, this.camera.menuMode, this.clock, real);
      this.focus.set(pose.x, 0, pose.z);
      // ---- the feeling of pace: speed lines that thicken as the bike gets faster, and blaze during a rush
      const riding = this.state === 'playing' && p.alive;
      const rush = riding && w.powerups.has('rush');
      const pace = clamp((p.speed - CFG.speed.start) / (CFG.speed.max - CFG.speed.start), 0, 1);
      this.effects.rushAmount = damp(this.effects.rushAmount, riding && p.speed > 10 ? 0.2 + pace * 0.65 + (rush ? 0.6 : 0) : 0, 5, real);
      this.effects.rushHeat = damp(this.effects.rushHeat, rush ? 1 : 0, 6, real);
      this.skidTrail(real);
      if (rush) {
        // a hot trail off the back wheel
        w.path.pose(p.s - 0.6, p.x, p.y + 0.3, pose2);
        this.effects.burst(pose2.x, pose2.y, pose2.z, 0xff7a1a, 2, 1.4, 0.9, 0.4);
      }
      this.effects.update(real, this.focus, Math.sin(pose.heading), -Math.cos(pose.heading), p.speed);
      this.camera.update(real, w, this.clock);
      this.renderer.update(this.clock, this.focus);
      if (this.state === 'playing' || this.state === 'gameover') this.ui.update(w);
      const speedT = clamp((p.speed - 6) / (CFG.speed.max - 6), 0, 1);
      this.audio.update(speedT, p.grounded, riding, rush);
    }

    this.renderer.render();
    this.frames++;
    this.perf.frame(real);
    if (this.opts.fps && this.frames % 20 === 0) {
      this.ui.setFps(`${this.perf.fps} fps  ${this.perf.frameMs.toFixed(1)} ms\n${this.perf.drawCalls} calls  ${(this.perf.triangles / 1000).toFixed(0)}k tris  x${this.renderer.pixelRatio.toFixed(2)}`);
    }
  }

  /** Smoke, a dark line on the road and the squeal while the back tyre is skidding. */
  private skidTrail(dt: number): void {
    const w = this.world, p = w.player, bike = w.bike;
    const on = (this.state === 'playing' || this.state === 'gameover' || this.state === 'menu') && bike.skid > 0.2 && p.grounded;
    this.audio.setSkid(on && this.state !== 'menu' ? bike.skid : 0, clamp(p.speed / CFG.speed.max, 0, 1));
    if (!on) { this.markOn = false; return; }
    // the back wheel, swung out about the front one
    const wb = 0.97;
    w.path.pose(p.s + 0.5 - wb * Math.cos(bike.slide), p.x - wb * Math.sin(bike.slide), p.y + 0.04, pose2);
    if (this.markOn) this.effects.skidMark(this.markX, this.markZ, pose2.x, pose2.z, pose2.y);
    this.markX = pose2.x; this.markZ = pose2.z; this.markOn = true;
    this.smoke += dt * (p.alive ? 34 : 50) * bike.skid;
    while (this.smoke >= 1) {
      this.smoke -= 1;
      this.effects.burst(pose2.x, pose2.y + 0.08, pose2.z, p.alive ? 0x9aa3ad : 0xb9b2a6, 1, 1.3, 1.1, 0.5);
      if (!p.alive && p.speed > 4) this.effects.burst(pose2.x, pose2.y + 0.1, pose2.z, 0xffb060, 1, 2.6, 1.6, 0.25);    // the frame scraping the road
    }
  }

  /** Spoken-style warnings for oncoming traffic. */
  private announce(): void {
    const w = this.world, p = w.player;
    const inZone = w.traffic.oncomingLaneReserved(p.s + 90);
    if (inZone && !this.zoneAnnounced) { this.ui.popup('Oncoming traffic: keep out of the right lane', 'info'); }
    this.zoneAnnounced = inZone;
    const close = p.alive && w.traffic.timeToNearest(p.s, p.speed) < 2.4;
    if (close && !this.warned) {
      let big = false;
      for (const v of w.traffic.vehicles) if (v.kind === 'bus' || v.kind === 'van') big = true;
      this.audio.horn(big);
    }
    this.warned = close;
  }
}
