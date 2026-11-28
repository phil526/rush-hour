// Save and progression. Everything the player keeps between sessions lives in
// one versioned object in localStorage. Storage can be unavailable (private
// windows, embedded previews), so every access is guarded and the game runs
// fine without it.
//
// The unlock tables below are groundwork for Phase 4 (districts, characters,
// bikes). They are tracked now so coins earned in the prototype count later,
// but no unlock screens exist yet.

import { DEFAULT_BINDINGS, type Bindings } from '../input/InputManager';

const KEY = 'ldnrush.save.v1';

export type QualitySetting = 'auto' | 'low' | 'medium' | 'high';

export interface Settings {
  sound: boolean;
  quality: QualitySetting;
  swipe: number;            // swipe sensitivity multiplier
  bindings: Bindings;
  hintsShown: number;       // how many runs have shown the control hints
  models: boolean;          // use 3D models (the generated rider, Blender props) where they exist
  music: boolean;           // the music track (or the fallback beat)
  musicQuiet: boolean;      // play the music at under half level
  speedFx: boolean;         // speed lines, camera tremble and flickering screen edges (off = calmer picture)
}

export interface SaveData {
  version: 1;
  best: { score: number; distance: number; coins: number; multiplier: number };
  totals: { runs: number; coins: number; distance: number; tricks: number };
  wallet: number;           // coins available to spend (Phase 4)
  unlocked: { districts: string[]; characters: string[]; bikes: string[] };
  settings: Settings;
}

export const PROGRESSION = {
  districts: [
    { id: 'camden', name: 'Camden', coins: 0 },
    { id: 'brixton', name: 'Brixton', coins: 2500 },
    { id: 'shoreditch', name: 'Shoreditch', coins: 6000 },
    { id: 'southbank', name: 'South Bank', coins: 10000 },
    { id: 'westminster', name: 'Westminster', coins: 16000 },
    { id: 'estates', name: 'Housing estates', coins: 24000 },
  ],
  characters: [{ id: 'rider_01', name: 'Rider', coins: 0 }],
  bikes: [{ id: 'bmx_red', name: 'Red BMX', coins: 0 }],
};

function defaults(): SaveData {
  return {
    version: 1,
    best: { score: 0, distance: 0, coins: 0, multiplier: 1 },
    totals: { runs: 0, coins: 0, distance: 0, tricks: 0 },
    wallet: 0,
    unlocked: { districts: ['camden'], characters: ['rider_01'], bikes: ['bmx_red'] },
    settings: { sound: true, quality: 'auto', swipe: 1, bindings: structuredClone(DEFAULT_BINDINGS), hintsShown: 0, models: true, music: true, musicQuiet: false, speedFx: true },
  };
}

export interface RunResult { score: number; distance: number; coins: number; tricks: number; multiplier: number; topSpeed?: number; smashes?: number; }

export class SaveSystem {
  data: SaveData = defaults();
  available = true;

  load(): void {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const d = defaults();
      this.data = {
        ...d, ...parsed,
        best: { ...d.best, ...parsed.best },
        totals: { ...d.totals, ...parsed.totals },
        unlocked: { ...d.unlocked, ...parsed.unlocked },
        settings: { ...d.settings, ...parsed.settings, bindings: { ...d.settings.bindings, ...parsed.settings?.bindings } },
      };
    } catch {
      this.available = false;
    }
  }

  save(): void {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); }
    catch { this.available = false; }
  }

  /** Fold a finished run into the save. Returns which records were beaten. */
  recordRun(r: RunResult): { newBestScore: boolean; newBestDistance: boolean } {
    const b = this.data.best, t = this.data.totals;
    const newBestScore = r.score > b.score, newBestDistance = r.distance > b.distance;
    b.score = Math.max(b.score, r.score);
    b.distance = Math.max(b.distance, r.distance);
    b.coins = Math.max(b.coins, r.coins);
    b.multiplier = Math.max(b.multiplier, r.multiplier);
    t.runs++; t.coins += r.coins; t.distance += r.distance; t.tricks += r.tricks;
    this.data.wallet += r.coins;
    this.save();
    return { newBestScore, newBestDistance };
  }

  reset(): void {
    const settings = this.data.settings;
    this.data = defaults();
    this.data.settings = settings;
    this.save();
  }
}
