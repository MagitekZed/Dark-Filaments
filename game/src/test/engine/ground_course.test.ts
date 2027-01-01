// Where the ground stands in the course of the game, and which music a universe and a visit get (sound/ground/course.ts).

import { describe, expect, it } from 'vitest';
import { UPGRADES } from '../../engine';
import { deserializeState, serializeState } from '../../engine/save';
import { colorOf, courseOf, musicOf } from '../../sound/ground/course';
import { compose } from '../../sound/ground/score';
import { applyTierUp, consolidationThresholdForTier, freshEngineState, prepareReInit } from '../../workers/engineCore';

const RANGES: Record<number, [number, number]> = { 1: [0, 0.8], 2: [1, 1.8], 3: [2, 2.8], 4: [3, 3.8], 5: [4, 4.9], 6: [5.5, 5.9] };
/** Buys everything of a tier that fills its line, one level at a time, the cheapest first, as far as each has come. */
function* fills(state: ReturnType<typeof freshEngineState>) {
  const cards = UPGRADES.filter((u) => u.tier === state.currentTier && u.consolidation > 0).sort((a, b) => a.initCost - b.initCost);
  const left = () => cards.find((u) => (state.levels[u.name] ?? 0) < u.maxLevels && (u.after ?? []).every((name) => state.levels[name] === UPGRADES.find((x) => x.name === name)!.maxLevels));
  for (let u = left(); u; u = left()) {
    state.levels[u.name]++;
    state.consolidation += u.consolidation;
    yield u.name;
  }
}

describe('the course', () => {
  it('begins each tier at its first number, moves with every purchase that fills the line, and ends at its last one', () => {
    const state = freshEngineState(1);
    for (let tier = 1; tier <= 6; tier++) {
      const [begins, full] = RANGES[tier], way = [courseOf(state)];
      expect(state.currentTier).toBe(tier);
      expect(way[0]).toBe(begins);
      for (const name of fills(state)) {
        if (name === 'Andromeda') expect(way.at(-1)).toBeCloseTo(full, 9);
        way.push(courseOf(state));
      }
      expect(way.at(-1)).toBeCloseTo(tier === 6 ? 6 : full, 9);
      for (let i = 1; i < way.length; i++) if (way[i - 1] < 6) expect(way[i]).toBeGreaterThan(way[i - 1]);
      if (tier < 6) expect(applyTierUp(state).ok).toBe(true);
    }
  });

  it('does not move with what does not fill the line', () => {
    const state = freshEngineState(1);
    for (const u of UPGRADES) if (u.tier === 1 && !u.consolidation) state.levels[u.name] = u.maxLevels;
    expect(courseOf(state)).toBe(0);
  });

  it('is at the high point from Andromeda on, and in the tiers after it', () => {
    const at6 = { currentTier: 6, consolidation: 27.65625, consolidationThreshold: consolidationThresholdForTier(6) };
    expect(courseOf({ ...at6, levels: { Andromeda: 0 } })).toBe(5.9);
    expect(courseOf({ ...at6, levels: { Andromeda: 1 } })).toBe(6);
    expect(courseOf({ currentTier: 7, consolidation: 0, consolidationThreshold: consolidationThresholdForTier(7), levels: {} })).toBe(6);
  });

  it('can be read from any save, also from one that lacks something', () => {
    const state = { ...freshEngineState(1), currentTier: 4, consolidation: 7.8125, consolidationThreshold: 15.625 };
    const kept = deserializeState(JSON.parse(JSON.stringify(serializeState(state))));
    expect(kept && 'game' in kept && courseOf(kept.game)).toBe(courseOf(state));
    const bare = deserializeState({ version: 5, game: { currentTier: 3 } });
    expect(bare && 'game' in bare && courseOf(bare.game)).toBe(2);
    // Changed by hand. With a course that is no number the score would look for its first tone for ever.
    const wrong = deserializeState({ version: 5, game: { currentTier: 3, consolidation: 'much', consolidationThreshold: 5 } });
    expect(wrong && 'game' in wrong && courseOf(wrong.game)).toBe(2);
  });

  it('is told in the dev panel by the tier it sounds like, and the high point is there only from Andromeda on', () => {
    expect(colorOf(3.4)).toEqual({ tier: 4, share: expect.closeTo(0.5, 9) });
    expect(colorOf(4.9)).toEqual({ tier: 5, share: 1 });
    expect(colorOf(5.9).tier).toBe(6);
    expect(colorOf(5.9).share).toBeLessThan(0.95);
    expect(colorOf(6)).toEqual({ tier: 6, share: 1 });
  });
});

describe('which music', () => {
  it('keeps the melody of a universe, through a save and a save code, and gives each visit another place', () => {
    const state = { ...freshEngineState(1767052800000), tickCount: 5000 }, before = musicOf(state);
    const kept = deserializeState(JSON.parse(JSON.stringify(serializeState(state))));
    const after = kept && 'game' in kept ? musicOf(prepareReInit(kept.game, 3600).state) : null;
    expect(before).toEqual({ seed: '1767052800000', visit: 5000 });
    expect(after).toEqual({ seed: '1767052800000', visit: 8600 });

    const melody = ({ seed, visit }: { seed: string; visit: number }) => compose(seed, 3, { visit }).inside().germ;
    expect(melody(after!)).toEqual(melody(before));
  });

  it('is another one a second later, and always the same for the same second', () => {
    const music = (sessionStart: number, tickCount: number) => {
      const { seed, visit } = musicOf({ sessionStart, tickCount }), score = compose(seed, 3, { visit });
      score.jump(3, 0, 1);
      return score.until(300).tones.map((e) => `${e.pitch} ${e.at.toFixed(2)}`).join();
    };
    expect(music(1767052800000, 5000)).toBe(music(1767052800000, 5000));
    expect(new Set([5000, 5001, 5002, 5003].map((age) => music(1767052800000, age))).size).toBe(4);
    expect(music(1767052800001, 5000)).not.toBe(music(1767052800000, 5000));
  });
});
