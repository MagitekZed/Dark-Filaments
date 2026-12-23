// How numbers read, from one sun to the whole causal horizon.
import { describe, it, expect } from 'vitest';
import { fmtAps, fmtCost, fmtMass, fmtRate } from '../../ui/format';
import { DEFAULT_PARAMS, UPGRADES } from '../../engine/data';

describe('number formatting', () => {
  it('reads cleanly at every tier scale', () => {
    expect([0, 0.5, 12.34, 999.94, 1234, 6e6, 1e10, 2.4e11, 5e14, 5e22].map(fmtMass)).toEqual([
      '0.000 M☉', '0.500 M☉', '12.3 M☉', '999.9 M☉', '1.23k M☉', '6.00M M☉', '10.00B M☉', '240.00B M☉', '500.00T M☉', '5.00×10²² M☉',
    ]);
  });

  it('rolls over to the next unit instead of showing a thousand of the last', () => {
    expect(fmtMass(0.9996)).toBe('1.00 M☉');
    expect([9.996, 999.96, 999_999, 999_999_999, 9.99999e14, 9.99999e17].map(fmtMass)).toEqual([
      '10.0 M☉', '1.00k M☉', '1.00M M☉', '1.00B M☉', '1.00×10¹⁵ M☉', '1.00×10¹⁸ M☉',
    ]);
  });

  it('never shows computer notation, for any cost in the game or any rate', () => {
    const shown = [
      ...UPGRADES.map((u) => fmtCost(u.initCost)),
      ...[0, 1e-9, 1.3e-4, 0.0012, 0.5, 80, 31800, 5e7, 3e18].flatMap((r) => [fmtRate(r, '/s'), fmtAps(r)]),
    ];
    expect(shown.filter((t) => /e[+-]?\d/.test(t))).toEqual([]);
  });

  it('keeps small T1 rates readable', () => {
    expect([1.3e-4, 0.0012, 0.01, 0.0148, 0].map((r) => fmtRate(r, '/s'))).toEqual([
      '0.00013 M☉/s', '0.0012 M☉/s', '0.01 M☉/s', '0.0148 M☉/s', '0 M☉/s',
    ]);
    // Roche Lobe Overflow's first level.
    expect([0.000667, 0.004669, 6, 0].map(fmtAps)).toEqual(['0.000667', '0.00467', '6.00', '0']);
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
