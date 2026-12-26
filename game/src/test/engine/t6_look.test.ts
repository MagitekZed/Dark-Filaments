// T6: what is owned decides how much there is of everything (scene/components/localGroup/groupLook.ts),
// and on the way from T5 the picture begins as T5's own.
import { describe, expect, it } from 'vitest';
import { UPGRADES } from '../../engine/data';
import { CARDS, groupLook, GroupShown, onArrival, ORDER, type Card, type Levels } from '../../scene/components/localGroup/groupLook';

const everything: Levels = { ...CARDS };

describe('groupLook', () => {
  it('has the cards of T6 with as many levels as the engine sells', () => {
    const sold = UPGRADES.filter((u) => u.tier === 6);
    if (sold.length) expect(sold.map((u) => [u.name, u.maxLevels])).toEqual(Object.entries(CARDS));
  });

  it('changes something with every level of every card, but for Andromeda, which moves the view', () => {
    for (const card of ORDER) {
      for (let level = 1; level <= CARDS[card]; level++) {
        const before = groupLook({ ...everything, [card]: level - 1 }), after = groupLook({ ...everything, [card]: level });
        expect(JSON.stringify(before) !== JSON.stringify(after), `${card} ${level}`).toBe(card !== 'Andromeda');
      }
    }
  });

  it('brings a layer of gas to Andromeda and to ours in turn', () => {
    expect(groupLook({ 'Circumgalactic Medium': 1 }).gas).toEqual({ andromeda: 1, ours: 0 });
    expect(groupLook({ 'Circumgalactic Medium': 2.5 }).gas).toEqual({ andromeda: 1.5, ours: 1 });
    expect(groupLook(everything).gas).toEqual({ andromeda: 6, ours: 6 });
  });

  it('counts no level nobody sells, and does without a save that knows T6', () => {
    expect(groupLook({ 'Dwarf Galaxies': 100 }).dwarfs).toEqual(Array(8).fill(1));
    expect(groupLook({}).tidal).toEqual(Array(9).fill(0));
  });
});

describe('GroupShown', () => {
  const run = (shown: GroupShown, owned: Levels, seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) shown.step(owned, 1 / 60);
  };

  it('has what a save brought along from the first frame, and greets none of it', () => {
    const shown = new GroupShown();
    expect(shown.step({ 'Dwarf Galaxies': 3, Triangulum: 1 }, 0.016)).toEqual([]);
    expect(shown.levels).toMatchObject({ 'Dwarf Galaxies': 3, Triangulum: 1, 'NGC 604': 0 });
  });

  it('lets come what is bought, softly, and says once that it is new', () => {
    const shown = new GroupShown(), at = () => shown.levels.Triangulum;
    shown.step({}, 0.016);
    expect(shown.step({ Triangulum: 1 }, 1 / 60)).toEqual([{ card: 'Triangulum', level: 1 }]);
    expect(at()).toBeLessThan(0.001);
    let fastest = 0;
    for (let before = at(), i = 0; i < 9 * 60; i++) {
      expect(shown.step({ Triangulum: 1 }, 1 / 60)).toEqual([]);
      expect(at()).toBeGreaterThanOrEqual(before);
      fastest = Math.max(fastest, at() - before);
      before = at();
    }
    expect(fastest).toBeLessThan(0.01);
    expect(at()).toBeGreaterThan(0.98);
  });

  it('forgets what is lost at once', () => {
    const shown = new GroupShown();
    run(shown, everything, 0.1);
    run(shown, {}, 0.05);
    for (const card of ORDER) expect(shown.levels[card as Card], card).toBe(0);
  });
});

describe('onArrival', () => {
  it('begins as T5 and ends with all of T6, long before the view does', () => {
    expect(onArrival(0)).toEqual({ onlyT5: 1, slid: 0, onlyT6: 0 });
    expect(onArrival(13)).toEqual({ onlyT5: 0, slid: 1, onlyT6: 1 });
  });
  it("has T5's small galaxies gone over into T6's before they set out", () => {
    for (let t = 0; t < 14; t += 0.05) if (onArrival(t).slid > 0.02) expect(onArrival(t).onlyT5).toBeLessThan(0.1);
  });
});
