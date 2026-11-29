// The leaderboard (0.13.0): the rules of the table, with no browser.

import { beforeEach, describe, expect, it } from 'vitest';
import { BOARD_SIZE, HOUSE_SCORES, SaveSystem, cleanName } from '../src/core/SaveSystem';

const run = (score: number, distance = 100) => ({ score, distance, coins: 0, tricks: 0, multiplier: 1 });

/** A stand-in for the browser's storage. */
function storage(initial?: unknown): Record<string, string> {
  const box: Record<string, string> = {};
  if (initial !== undefined) box['ldnrush.save.v1'] = JSON.stringify(initial);
  (globalThis as any).localStorage = { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => { box[k] = v; } };
  return box;
}

describe('leaderboard', () => {
  beforeEach(() => { storage(); });

  it('starts as ten house scores, best first, the lowest within reach of a first run', () => {
    const s = new SaveSystem();
    const t = s.leaderboard();
    expect(t).toHaveLength(BOARD_SIZE);
    expect(t.every(e => e.house)).toBe(true);
    for (let i = 1; i < t.length; i++) expect(t[i].score).toBeLessThan(t[i - 1].score);
    expect(t[t.length - 1].score).toBeLessThanOrEqual(1000);
    expect(new Set(HOUSE_SCORES.map(e => e.name)).size).toBe(HOUSE_SCORES.length);
  });

  it('ranks a score before it is added, and the line lands where it said', () => {
    const s = new SaveSystem();
    expect(s.rankFor(0)).toBe(0);
    expect(s.rankFor(999)).toBe(0);
    expect(s.rankFor(1000)).toBe(10);          // level with a house score: the player goes above it
    expect(s.rankFor(13370)).toBe(5);
    expect(s.rankFor(999999)).toBe(1);
    const rank = s.rankFor(13370);
    const e = s.addScore('phl', run(13370, 842));
    expect(e.name).toBe('PHL');
    expect(s.leaderboard()[rank - 1]).toBe(e);
    expect(s.leaderboard()).toHaveLength(BOARD_SIZE);
  });

  it('an equal score goes below the earlier run of the same score', () => {
    const s = new SaveSystem();
    const first = s.addScore('AAA', run(9000));
    const rank = s.rankFor(9000);
    const second = s.addScore('BBB', run(9000));
    const t = s.leaderboard();
    expect(t.indexOf(first)).toBeLessThan(t.indexOf(second));
    expect(t[rank - 1]).toBe(second);
  });

  it('keeps ten of the player\'s lines at most, and the house scores drop off the bottom', () => {
    const s = new SaveSystem();
    for (let i = 1; i <= 14; i++) s.addScore('PHL', run(60000 + i * 100));
    expect(s.data.board).toHaveLength(BOARD_SIZE);
    expect(s.leaderboard().some(e => e.house)).toBe(false);
    expect(s.leaderboard()[0].score).toBe(61400);
    expect(s.rankFor(60400)).toBe(0);           // the tenth is 60,500
    expect(s.rankFor(60500)).toBe(0);           // level with the player's own tenth is not enough
    expect(s.rankFor(60501)).toBe(10);
  });

  it('initials are three capitals or digits', () => {
    expect(cleanName('phl')).toBe('PHL');
    expect(cleanName('a')).toBe('AAA');
    expect(cleanName('<b>x9')).toBe('BX9');
    expect(cleanName('')).toBe('AAA');
    expect(cleanName(undefined)).toBe('AAA');
    expect(cleanName('LONGER')).toBe('LON');
  });

  it('is saved and loaded again, and bad lines are dropped', () => {
    const box = storage();
    const a = new SaveSystem();
    a.addScore('PHL', run(13370, 842));
    const raw = JSON.parse(box['ldnrush.save.v1']);
    raw.board.push({ name: 'x', score: 'lots' }, null, { name: 'zz', score: 4000.9, distance: 12 });
    storage(raw);
    const b = new SaveSystem(); b.load();
    expect(b.data.board.map(e => [e.name, e.score])).toEqual([['PHL', 13370], ['ZZA', 4000]]);
  });

  it('a save from before the leaderboard puts its best run on the table', () => {
    storage({ version: 1, best: { score: 7777, distance: 400, coins: 3, multiplier: 2 } });
    const s = new SaveSystem(); s.load();
    expect(s.data.board).toEqual([{ name: 'YOU', score: 7777, distance: 400, at: 0 }]);
    expect(s.leaderboard()[6].name).toBe('YOU');
    storage({ version: 1 });
    const fresh = new SaveSystem(); fresh.load();
    expect(fresh.data.board).toEqual([]);
  });

  it('Reset progress clears the table but remembers the initials', () => {
    const s = new SaveSystem();
    s.addScore('PHL', run(13370));
    s.data.settings.name = 'PHL';
    s.reset();
    expect(s.data.board).toEqual([]);
    expect(s.data.settings.name).toBe('PHL');
    expect(s.leaderboard().every(e => e.house)).toBe(true);
  });
});
