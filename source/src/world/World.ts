// The simulation. Owns every gameplay system and advances them one step at a
// time. It has no dependency on the browser, Three.js or audio, so the whole
// game can be run headless in tests (see tests/sim.test.ts) and by the bot.

import { CFG } from '../core/config';
import { EventBus } from '../core/events';
import type { InputFrame } from '../core/types';
import { BicycleController } from './BicycleController';
import { CollectableManager } from './CollectableManager';
import { CollisionSystem } from './CollisionSystem';
import { DifficultyManager } from './DifficultyManager';
import { ObstacleManager } from './ObstacleManager';
import { PedestrianManager } from './PedestrianManager';
import { PlayerController } from './PlayerController';
import { PowerUpManager } from './PowerUpManager';
import { RoadGenerator } from './RoadGenerator';
import { RoadPath } from './RoadPath';
import { ScoreSystem } from './ScoreSystem';
import { TrafficManager } from './TrafficManager';

export type WorldMode = 'attract' | 'run' | 'over';

/** How fast the street goes by behind the title screen, m/s. */
const ATTRACT_SPEED = 10;

export class World {
  readonly events: EventBus;
  readonly path = new RoadPath();
  readonly road = new RoadGenerator(this.path);
  readonly difficulty = new DifficultyManager();
  readonly coins: CollectableManager;
  readonly traffic: TrafficManager;
  readonly pedestrians: PedestrianManager;
  readonly obstacles: ObstacleManager;
  readonly collisions = new CollisionSystem();
  readonly player: PlayerController;
  readonly bike = new BicycleController();
  readonly score: ScoreSystem;
  readonly powerups: PowerUpManager;

  mode: WorldMode = 'attract';
  time = 0;
  seed = 1;
  /** Bumped whenever the road is rebuilt from scratch, so views know to refresh. */
  generation = 0;

  constructor(events = new EventBus()) {
    this.events = events;
    this.coins = new CollectableManager(events);
    this.traffic = new TrafficManager(events, this.difficulty);
    this.powerups = new PowerUpManager(events);
    this.pedestrians = new PedestrianManager(events);
    this.obstacles = new ObstacleManager(this.path, this.difficulty, this.traffic, this.coins, this.powerups);
    this.player = new PlayerController(events, this.obstacles);
    this.score = new ScoreSystem(events);

    events.on('trick', e => {
      const gained = this.score.addTrick(e.points);
      const second = this.player.tricksThisAir > 1 ? ' x' + this.player.tricksThisAir : '';
      events.emit('popup', { text: `${e.label}${second}  +${Math.round(gained)}`, tone: 'good' });
    });
    events.on('hit', () => this.score.dropCombo());
    events.on('crash', () => this.score.dropCombo());
    events.on('crossing', e => {
      // braking through a busy zebra crossing is the one polite thing a rider can do
      if (!e.gaveWay || this.mode !== 'run') return;
      const gained = this.score.addGiveWay();
      events.emit('popup', { text: `Gave way  +${gained}`, tone: 'good' });
    });
    events.on('soak', e => {
      const gained = this.score.addSoak(e.count);
      events.emit('popup', { text: `Soaked ${e.count}!  +${gained}`, tone: 'good' });
    });
    events.on('powerup', e => events.emit('popup', { text: e.label, tone: 'good' }));
    events.on('powerupEnd', e => {
      // a moment of protection as the rush runs out, so it never ends inside a bus
      if (e.kind === 'rush') this.player.invulnerable = Math.max(this.player.invulnerable, CFG.powerups.rushGrace);
    });
  }

  /** Bus stops go where the street generator left a kerbside puddle for them, except on a zebra crossing. */
  private placeStops(): void {
    for (const s of this.obstacles.takeStops()) {
      if (this.path.chunkAt(s).feature === 'zebra' || this.path.chunkAt(s + CFG.busStops.ahead + 2).feature === 'zebra') continue;     // the puddle stays; it is just a puddle there
      this.pedestrians.addBusStop(s);
    }
  }

  /** Start a fresh street. `attract` = the quiet ride shown behind the menu. */
  reset(seed: number, mode: WorldMode = 'run'): void {
    this.seed = seed;
    this.mode = mode;
    this.time = 0;
    this.generation++;
    this.road.reset(seed);
    this.coins.reset();
    this.pedestrians.reset(seed);
    this.pedestrians.enabled = mode === 'run';
    this.traffic.reset(seed);
    this.traffic.enabled = mode === 'run';
    this.road.ensure(CFG.spawn.ahead + 2 * CFG.road.chunkLength);
    this.traffic.ensureZones(CFG.spawn.ahead);
    this.powerups.reset(seed);
    this.powerups.enabled = mode === 'run';
    this.obstacles.reset(seed);
    if (mode === 'run') { this.obstacles.generate(CFG.spawn.ahead); this.placeStops(); }
    else this.coins.reset();
    this.player.reset(mode === 'run' ? CFG.speed.start * 0.6 : ATTRACT_SPEED);
    this.bike.reset();
    // the title screen: the rider holds a skid with the traffic on his tail
    this.bike.showOff = mode === 'attract';
    if (mode === 'attract') this.traffic.addChasers(this.player.s);
    this.score.reset();
    if (mode === 'run') this.events.emit('runStart', {});
  }

  step(dt: number, input: InputFrame): void {
    this.time += dt;
    const p = this.player;
    const before = p.s;

    const rush = this.powerups.has('rush') && p.alive;
    p.boosting = rush;
    const cruise = this.mode === 'attract' ? ATTRACT_SPEED : this.difficulty.cruiseSpeed(this.score.distance) * (rush ? CFG.powerups.rushSpeed : 1);
    p.step(dt, input, cruise);
    this.bike.update(dt, p);

    // keep the street generated ahead and tidy behind
    const ahead = p.s + CFG.spawn.ahead;
    this.road.ensure(ahead + 2 * CFG.road.chunkLength);
    // the title screen looks back down the road past the traffic on the rider's tail, so it keeps more road behind
    const behind = p.s - CFG.road.chunkLength * (this.mode === 'attract' ? 4 : CFG.road.chunksBehind) - 8;
    this.path.trim(behind);

    if (this.mode === 'attract') { this.traffic.follow(p.s, this.time); return; }

    this.traffic.ensureZones(ahead);
    this.obstacles.generate(ahead);
    this.placeStops();
    this.obstacles.trim(p.s - 25);
    this.traffic.update(dt, p.s, this.score.distance);
    this.pedestrians.update(dt, p, this.path, this.traffic.vehicles);

    if (this.mode === 'run') {
      if (p.alive) this.powerups.update(dt, p.s, p.x);
      this.score.bonus = this.powerups.has('double') ? 2 : 1;
      this.score.update(dt, (p.s - before) * (p.sprinting && p.grounded ? CFG.score.pedalBonus : 1), p.s - before);
      if (p.speed > this.score.topSpeed) this.score.topSpeed = p.speed;

      const reach = this.powerups.has('magnet') && p.alive ? CFG.powerups.magnetReach : 0;
      const got = this.coins.update(dt, p.s, p.x, p.y, p.s - 12, reach);
      for (let i = 0; i < got; i++) this.score.addCoin();

      this.checkPassed();
      this.checkDrivers();

      const hit = this.collisions.test(p, this.obstacles.active, this.traffic.vehicles);
      if (hit && p.alive && this.powerups.has('rush')) {
        // rush: anything in the way is knocked aside for points
        if (hit.obstacle) { hit.obstacle.hit = true; hit.obstacle.smashed = true; }
        if (hit.vehicle) { hit.vehicle.hit = true; hit.vehicle.bumped = true; }
        const gained = this.score.addSmash();
        this.events.emit('smash', { s: p.s + 1.2, x: hit.obstacle ? hit.obstacle.x : hit.vehicle!.x, y: 0.9 });
        this.events.emit('popup', { text: `Smash  +${gained}`, tone: 'good' });
      } else if (hit && p.invulnerable <= 0 && p.alive) {
        if (hit.obstacle) hit.obstacle.hit = true;
        if (hit.vehicle) hit.vehicle.hit = true;
        if (this.powerups.has('shield')) {
          // the shield takes the knock instead of a heart
          this.powerups.end('shield');
          p.invulnerable = CFG.powerups.rushGrace;
          this.events.emit('shieldBreak', {});
          this.events.emit('popup', { text: 'Shield saved you', tone: 'info' });
        } else {
          p.hurt(hit.kind);
        }
      }

      if (!p.alive && p.crashTime > 1.5) {
        this.mode = 'over';
        this.events.emit('runEnd', { score: Math.floor(this.score.score), distance: Math.floor(this.score.distance), coins: this.score.coins });
      }
    }
  }

  /** Oncoming drivers lose their temper as the rider gets close. */
  private checkDrivers(): void {
    const p = this.player;
    for (const v of this.traffic.vehicles) {
      if (v.shouted) continue;
      const gap = v.s - v.length / 2 - p.s;
      if (gap < 34 && gap > 0) { v.shouted = true; this.events.emit('angry', { kind: v.kind }); }
    }
    // stopped traffic: the rider is squeezing past their wing mirror
    for (const ob of this.obstacles.active) {
      if (!ob.angry || ob.shouted || ob.smashed) continue;
      const gap = ob.sStart - p.s;
      if (gap > 24) break;
      if (gap > 0) { ob.shouted = true; this.events.emit('angry', { kind: ob.def.id }); }
    }
  }

  /** Bonuses for things the rider has just got past cleanly. */
  private checkPassed(): void {
    const p = this.player;
    if (!p.alive) return;
    const tail = p.s - CFG.player.halfLength;
    for (const ob of this.obstacles.active) {
      if (ob.passed || ob.sEnd > tail) continue;
      ob.passed = true;
      if (ob.hit) continue;
      // big solid things rushing by in the next lane
      if (ob.def.response === 'avoid' && ob.def.yMax > 1.2 && Math.abs(p.x - ob.x) < CFG.road.laneWidth * 1.3) this.events.emit('whoosh', { big: ob.def.length > 5 });
      const sameLane = Math.abs(p.x - ob.x) < ob.def.width / 2 + 0.2;
      if (!sameLane) continue;
      if (ob.def.response === 'none') {
        if (p.y < 0.3) this.events.emit('splash', { s: p.s, x: p.x });
        continue;
      }
      if (p.invulnerable > 0) continue;
      if (ob.def.response === 'jump' || ob.def.response === 'duck') {
        const gained = this.score.addCleanHop();
        this.events.emit('cleanHop', { points: gained });
        this.events.emit('popup', { text: ob.def.response === 'duck' ? `Ducked it  +${gained}` : `Clean hop  +${gained}`, tone: 'good' });
      } else if (ob.def.response === 'avoid' && p.y > 0.5) {
        const gained = this.score.addCleanHop();
        this.events.emit('popup', { text: `Cleared the ${ob.def.label.toLowerCase()}  +${gained}`, tone: 'good' });
      }
    }
    for (const v of this.traffic.vehicles) {
      if (v.passed || v.s + v.length / 2 > tail) continue;
      v.passed = true;
      if (!v.hit) this.events.emit('whoosh', { big: v.kind === 'bus' || v.kind === 'van' });
      if (v.hit || p.invulnerable > 0) continue;
      // a close call: the vehicle went by in the next lane
      if (Math.abs(p.x - v.x) < CFG.road.laneWidth * 1.3) {
        const gained = this.score.addNearMiss();
        this.events.emit('nearMiss', { points: gained });
        this.events.emit('popup', { text: `Close call  +${gained}`, tone: 'good' });
      }
    }
  }
}
