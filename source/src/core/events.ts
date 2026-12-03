// Tiny typed event bus. Gameplay systems emit; audio, UI and effects listen.
// Gameplay code never touches the DOM, Web Audio or Three.js directly.

export interface GameEvents {
  coin: { streak: number; s: number; x: number; y: number };
  jump: { ramp: boolean };
  land: { hard: boolean };
  crouch: {};
  laneChange: { dir: number };
  hit: { hearts: number; kind: string };
  crash: { kind: string };
  trick: { id: string; label: string; points: number };
  trickFail: {};
  nearMiss: { points: number };
  cleanHop: { points: number };
  combo: { combo: number; multiplier: number };
  comboLost: {};
  splash: { s: number; x: number };
  popup: { text: string; tone: 'good' | 'bad' | 'info' };
  runStart: {};
  runEnd: { score: number; distance: number; coins: number };
  vehicleSpawn: { kind: string };
  powerup: { kind: string; label: string };
  powerupEnd: { kind: string };
  smash: { s: number; x: number; y: number };
  shieldBreak: {};
  angry: { kind: string };
  whoosh: { big: boolean };
  pedShout: { s: number; count: number };
  crossing: { s: number; people: number; gaveWay: boolean };
  /** The rider has come out of a tunnel into the next district (0.15.0). `lap` is how many districts into the ride. */
  district: { id: string; lap: number; points: number };
  /** Over the gap of the lifting bridge. */
  bridgeJump: { points: number };
  /** Pigeons on the road have gone up in front of the bike. */
  flock: { s: number; x: number };
  /** A bus queue has been soaked from the puddle at their stop. `x` is where they stand. */
  soak: { s: number; x: number; count: number; from: number; kind?: string };
  /** A courier has been left behind (the City). */
  courier: { points: number };
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private handlers = new Map<string, Handler<any>[]>();

  on<K extends keyof GameEvents>(type: K, fn: Handler<GameEvents[K]>): void {
    const list = this.handlers.get(type) ?? [];
    list.push(fn);
    this.handlers.set(type, list);
  }

  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    const list = this.handlers.get(type);
    if (!list) return;
    for (let i = 0; i < list.length; i++) list[i](payload);
  }
}
