// Which purchases the narrator speaks of, with which words, in what order, and for how long.
import { describe, it, expect } from 'vitest';
import { UPGRADES } from '../../engine/data';
import type { DueLine } from '../../engine';
import { addLine, ARRIVAL, breathsOf, heardMs, staysMs, waveMs, wordsOf } from '../../ui/narratorQueue';
import { TIER_UP_LINES } from '../../ui/narratorLines';

const get = (name: string) => UPGRADES.find((u) => u.name === name)!;
const ALL = [
  ...UPGRADES.flatMap((u) => u.descByLevel?.map((_, i) => ({ of: u.name, level: i + 1 })) ?? { of: u.name, level: 1 }),
  ...Object.keys(TIER_UP_LINES).map((tier) => ({ of: ARRIVAL, level: +tier })),
];

describe('wordsOf', () => {
  it('has words for the first purchase and none after it', () => {
    expect(wordsOf({ of: 'Solar Wind', level: 1 })).toBe(get('Solar Wind').desc);
    expect(wordsOf({ of: 'Solar Wind', level: 6 })).toBe('');
  });

  it('gives each Galactic Bulge level its own line', () => {
    const lines = [1, 2, 3, 4, 5, 6, 7].map((level) => wordsOf({ of: 'Galactic Bulge', level }));
    expect(lines).toEqual(get('Galactic Bulge').descByLevel);
    expect(new Set(lines).size).toBe(7);
  });

  it('has a line for every upgrade in T1-T6, and none for what it does not know', () => {
    expect(ALL.filter((line) => !wordsOf(line))).toEqual([]);
    expect(wordsOf({ of: 'Nothing', level: 1 })).toBe('');
    expect(wordsOf({ of: ARRIVAL, level: 11 })).toBe('');
  });

  it('never uses an exclamation point or addresses the player', () => {
    expect(ALL.map(wordsOf).filter((text) => /!|\b(you|your)\b/i.test(text))).toEqual([]);
  });
});

describe('breaths', () => {
  it('are two for the arrival in T6, which waits for Andromeda, and one for every other line', () => {
    expect(breathsOf(wordsOf({ of: ARRIVAL, level: 6 })).at(-1)).toBe('There is the other.');
    expect(ALL.filter((line) => breathsOf(wordsOf(line)).length > 1)).toEqual([{ of: ARRIVAL, level: 6 }]);
  });

  it('take as long as the same words in one', () => {
    for (const time of [waveMs, staysMs, heardMs]) expect(time('One, two.\nAnd three.')).toBe(time('One, two. And three.'));
  });
});

describe('how long', () => {
  it('lets every line be read twice at a calm 240 words a minute, and stay at least 8 seconds', () => {
    for (const text of ALL.map(wordsOf)) {
      const twice = (2 * text.split(' ').length * 60_000) / 240;
      expect(staysMs(text)).toBeGreaterThanOrEqual(Math.max(8000, twice));
    }
  });

  it('lights up twenty words in two to three seconds, and counts them as heard while they stand', () => {
    const twenty = Array(20).fill('light').join(' ');
    expect(waveMs(twenty)).toBeGreaterThan(2000);
    expect(waveMs(twenty)).toBeLessThan(3000);
    for (const text of ALL.map(wordsOf)) expect(heardMs(text)).toBeLessThan(waveMs(text) + staysMs(text));
  });
});

describe('addLine', () => {
  const order = (...lines: DueLine[]) => lines.reduce<DueLine[]>(addLine, []).map((l) => `${l.of} ${l.level}`);
  const first = (of: string): DueLine => ({ of, level: 1 });

  it('lets named things speak before the others, each in the order bought', () => {
    expect(order(first('Dust Lane Density'), first('Sagittarius B2'), first('HII Region'), first('Active Nucleus'))).toEqual([
      'Sagittarius B2 1', 'Active Nucleus 1', 'Dust Lane Density 1', 'HII Region 1',
    ]);
  });

  it('keeps all seven lines of Galactic Bulge, in order', () => {
    expect(order(...[1, 2, 3, 4, 5, 6, 7].map((level) => ({ of: 'Galactic Bulge', level })))).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `Galactic Bulge ${n}`));
  });

  it('puts an arrival first, and drops nothing but an older arrival', () => {
    expect(order(first('Dust Lane Density'), { of: ARRIVAL, level: 4 }, first('Active Nucleus'), { of: ARRIVAL, level: 5 })).toEqual([
      'arrival 5', 'Active Nucleus 1', 'Dust Lane Density 1',
    ]);
  });

  it('takes no line twice', () => {
    expect(order(first('Subhalo'), first('Subhalo'))).toEqual(['Subhalo 1']);
  });
});
