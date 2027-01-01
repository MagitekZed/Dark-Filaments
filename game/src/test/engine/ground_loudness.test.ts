// What the owner chooses in the dev panel for the loudness of the new music (dev/groundLoudness.ts): the line they send back, and that it stays
// when the page is opened again. What one hears of it: ground_taste.test.ts and play_moments.test.ts.

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BUILT_IN, dBAt, LOUDNESS } from '../../sound/ground/loudness';
import { isBuiltIn, loudnessLine, restoreLoudness, setLoudness } from '../../dev/groundLoudness';

let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value), removeItem: (key: string) => kept.delete(key) });
});
afterEach(() => {
  Object.assign(LOUDNESS, BUILT_IN);
  vi.unstubAllGlobals();
});

it('is one line in whole numbers', () => {
  expect(loudnessLine()).toBe('Ground: T1 5, T6 1, swells 14');
  setLoudness({ t6: -3 });
  setLoudness({ swells: 29 / 10 });
  expect(loudnessLine()).toBe('Ground: T1 5, T6 -3, swells 29');
});

it('stays when the page is opened again, until it is set back', () => {
  setLoudness({ t1: 8, swells: 0 });
  Object.assign(LOUDNESS, BUILT_IN); // The page opens.
  restoreLoudness();
  expect([LOUDNESS, isBuiltIn()]).toEqual([{ t1: 8, t6: 1, swells: 0 }, false]);
  setLoudness(BUILT_IN);
  expect([kept.size, isBuiltIn()]).toEqual([0, true]);
});

it('is as built in if nothing was kept, or something that is no number', () => {
  for (const text of [undefined, 'null', '{', '{"t1":"9","t6":null}']) {
    if (text) kept.set('dev-ground-loudness', text);
    restoreLoudness();
    expect(LOUDNESS).toEqual(BUILT_IN);
  }
  vi.stubGlobal('localStorage', undefined);
  restoreLoudness();
  setLoudness({ t1: 6 });
  expect(LOUDNESS.t1).toBe(6);
});

it('goes evenly on the way up, by tenths of a decibel from one purchase to the next', () => {
  for (let course = 0; course < 6; course += 0.05) {
    const step = dBAt(course + 0.05) - dBAt(course);
    expect(step).toBeLessThan(0);
    expect(step).toBeGreaterThan(-0.05);
  }
  expect([dBAt(0), dBAt(6), dBAt(8)]).toEqual([5, 1, 1]);
});
