// How numbers read, from one sun to the whole causal horizon.
import { describe, it, expect } from 'vitest';
import { fmtAps, fmtCost, fmtLiving, fmtMass, fmtRate } from '../../ui/format';
import { DEFAULT_PARAMS, UPGRADES } from '../../engine/data';

describe('number formatting', () => {
  it('reads cleanly at every tier scale: digits up to 999,999, then words', () => {
    expect([0, 0.5, 12.34, 999.94, 1234, 46_400, 999_999].map(fmtMass)).toEqual([
      '0.000 M☉', '0.500 M☉', '12.3 M☉', '999.9 M☉', '1,234 M☉', '46,400 M☉', '999,999 M☉',
    ]);
    expect([3.4312e6, 1e10, 2.4e11, 5e14, 1.2e16, 7e19, 5e22].map(fmtMass)).toEqual([
      '3.43 million M☉', '10.00 billion M☉', '240.00 billion M☉', '500.00 trillion M☉',
      '12.00 quadrillion M☉', '70.00 quintillion M☉', '50.00 sextillion M☉',
    ]);
    // Far beyond the last tier there are no new words, and still no computer notation.
    expect(fmtMass(1.5e28)).toBe('15,000.00 septillion M☉');
  });

  it('goes on to the next word instead of showing a thousand of the last', () => {
    expect(fmtMass(0.9996)).toBe('1.00 M☉');
    expect([9.996, 999.96, 999_999.6, 999_999_999, 9.99999e14, 9.99999e17].map(fmtMass)).toEqual([
      '10.0 M☉', '1,000 M☉', '1.00 million M☉', '1.00 billion M☉', '1.00 quadrillion M☉', '1.00 quintillion M☉',
    ]);
  });

  it('writes costs short: no zeros at the end, three figures before a word', () => {
    expect([0.012, 0.4, 1, 2.3, 950, 1750, 46_400].map(fmtCost)).toEqual([
      '0.012 M☉', '0.4 M☉', '1 M☉', '2.3 M☉', '950 M☉', '1,750 M☉', '46,400 M☉',
    ]);
    expect([6e6, 3.43e9, 1e11, 232.84e6, 999.7e6].map(fmtCost)).toEqual([
      '6 million M☉', '3.43 billion M☉', '100 billion M☉', '233 million M☉', '1 billion M☉',
    ]);
  });

  it('never shows computer notation, for any cost in the game or any rate', () => {
    const shown = [
      ...UPGRADES.map((u) => fmtCost(u.initCost)),
      ...[0, 1e-9, 1.3e-4, 0.0012, 0.5, 80, 31800, 5e7, 3e18].flatMap((r) => [fmtRate(r, 's'), fmtAps(r)]),
    ];
    expect(shown.filter((t) => /e[+-]?\d/.test(t))).toEqual([]);
  });

  it('keeps small T1 rates readable', () => {
    expect([1.3e-4, 0.0012, 0.01, 0.0148, 0].map((r) => fmtRate(r, 's'))).toEqual([
      '0.00013 M☉/s', '0.0012 M☉/s', '0.01 M☉/s', '0.0148 M☉/s', '0 M☉/s',
    ]);
    // Roche Lobe Overflow's first level.
    expect([0.000667, 0.004669, 6, 0].map(fmtAps)).toEqual(['0.000667 taps/s', '0.00467 taps/s', '6.00 taps/s', '0 taps/s']);
    expect(fmtRate(3.43e6, 'tap')).toBe('3.43 million M☉/tap');
  });

  it('keeps the length of a small rate while it rises and sinks with the taps', () => {
    const DOWN = [1, 0.75, 0.5, 0.25, 0.1, 0.02, 0];
    const written = (floor: number, tap: number) => DOWN.map((pace) => fmtLiving(floor + pace * tap, floor, tap));
    expect(written(0, 0.0012)).toEqual(['0.0012 M☉/s', '0.0009 M☉/s', '0.0006 M☉/s', '0.0003 M☉/s', '0.0001 M☉/s', '0.0000 M☉/s', '0.0000 M☉/s']);
    expect(written(0.000667, 0.0012)).toEqual([
      '0.001867 M☉/s', '0.001567 M☉/s', '0.001267 M☉/s', '0.000967 M☉/s', '0.000787 M☉/s', '0.000691 M☉/s', '0.000667 M☉/s',
    ]);
    // From 1 on it is written as every rate, and at rest as well.
    expect(written(0.95, 0.12)).toEqual(['1.07 M☉/s', '1.04 M☉/s', '1.01 M☉/s', '0.98 M☉/s', '0.96 M☉/s', '0.95 M☉/s', '0.95 M☉/s']);
    expect([0.994, 0.996, 1.004].map((n) => fmtLiving(n, 0.95, 0.02))).toEqual(['0.99 M☉/s', '1.00 M☉/s', '1.00 M☉/s']);
    for (const n of [0.0035, 3.2, 46_400, 2.4e8]) expect(fmtLiving(n, n, 0.0012)).toBe(fmtRate(n, 's'));
    expect(fmtLiving(2.4e8, 2.35e8, 5e6)).toBe('240.00 million M☉/s');
  });

  it('moves the counter on every tap of a new universe', () => {
    const shown = Array.from({ length: 200 }, (_, taps) => fmtMass(taps * DEFAULT_PARAMS.baseMpc));
    expect(new Set(shown).size).toBe(200);
  });

  it('shows Solar Wind\'s cost apart from a counter that cannot pay it', () => {
    const cost = UPGRADES[0].initCost;
    expect(fmtMass(cost - DEFAULT_PARAMS.baseMpc)).not.toBe(fmtCost(cost));
  });
});
