// The rule for when a named one-shot plays its fresh-purchase fade-in.
import { describe, it, expect } from 'vitest';
import { levelsAtFirstLook, ONE_SHOT_NAMES, reconcileOneShots, type OneShotLedger } from '../../scene/hooks/oneShotReconcile';
import { UPGRADES } from '../../engine/data';

const run = (...looks: string[][]) =>
  looks.reduce<OneShotLedger[]>((acc, owned) => [...acc, reconcileOneShots(acc.at(-1) ?? null, owned)], [])
    .map((m) => Object.fromEntries(m ?? []));

describe('reconcileOneShots', () => {
  it('structures already owned at first look are not fresh', () => {
    expect(run(['Orphan Stream', 'Draco Dwarf'])).toEqual([{ 'Orphan Stream': false, 'Draco Dwarf': false }]);
  });

  it('a structure bought while watching is fresh', () => {
    expect(run([], ['Orphan Stream'])[1]).toEqual({ 'Orphan Stream': true });
  });

  it('stays fresh when something else is bought mid-fade', () => {
    const looks = run([], ['Orphan Stream'], ['Orphan Stream'], ['Orphan Stream', 'Sculptor Dwarf']);
    expect(looks[2]).toEqual({ 'Orphan Stream': true });
    expect(looks[3]).toEqual({ 'Orphan Stream': true, 'Sculptor Dwarf': true });
  });

  it('is fresh again after being lost and rebought', () => {
    expect(run(['Orphan Stream'], [], ['Orphan Stream'])[2]).toEqual({ 'Orphan Stream': true });
  });
});

describe('levelsAtFirstLook', () => {
  const look = (...owned: Record<string, number>[]) => owned.reduce<Record<string, number> | null>(levelsAtFirstLook, null);

  it('is what was owned at first look, whatever is bought after', () => {
    expect(look({ Subhalo: 2, 'RR Lyrae': 0 }, { Subhalo: 5, 'RR Lyrae': 1 })).toEqual({ Subhalo: 2, 'RR Lyrae': 0 });
  });

  it('forgets what is lost, so that it arrives again when it is bought again', () => {
    expect(look({ Subhalo: 2, 'RR Lyrae': 3 }, { Subhalo: 0, 'RR Lyrae': 3 }, { Subhalo: 4, 'RR Lyrae': 3 })).toEqual({ Subhalo: 0, 'RR Lyrae': 3 });
  });
});

describe('ONE_SHOT_NAMES', () => {
  // A name the scene does not know is a purchase that never appears.
  it('lists exactly the engine one-shots of every built tier, in slate order', () => {
    // Bought once, or bought in levels that each fill the consolidation gate
    // (Galactic Bulge). Everything else is a stackable.
    const isOneShot = (u: (typeof UPGRADES)[number]) => u.maxLevels === 1 || u.consolidation > 0;
    const fromEngine: Record<number, string[]> = {};
    for (const u of UPGRADES.filter(isOneShot)) (fromEngine[u.tier ?? 1] ??= []).push(u.name);
    expect(ONE_SHOT_NAMES).toEqual(fromEngine);
  });
});
