// The dev tools' engine side (workers/engineCore.ts) and the mass the player sees
// (store/selectors.ts): what a tap, a purchase and a jump must leave behind.

import { describe, expect, it } from 'vitest';
import {
  activeUpgradesFor, applyAutoStep, applyBuy, applyClick, applyTick, applyTimeSkip, deriveSnapshot,
  finishTier, freshEngineState, playToTier,
} from '../../workers/engineCore';
import { DEFAULT_PARAMS } from '../../engine/data';
import { UPGRADES, type EngineState } from '../../engine';
import { selectMass } from '../../store/selectors';
import type { GameStore } from '../../store';

const PLAYER = { cpm: 60, allowPurchases: true, mode: 'completion' as const, saveVpcThreshold: 1.5 };
const ownsAllOf = (s: EngineState, tier: number) =>
  UPGRADES.filter((u) => u.tier === tier && (u.maxLevels === 1 || u.completionist)).every((u) => s.levels[u.name] > 0);
const shown = (s: EngineState, tapsCounted: number, tapsSent: number) =>
  selectMass({
    snapshot: deriveSnapshot(s, activeUpgradesFor(s.currentTier), DEFAULT_PARAMS, 1, false, null, null, null, tapsCounted),
    tapsSent,
  } as GameStore);

describe('the mass counter', () => {
  const t1 = activeUpgradesFor(1);

  it('shows a tap before the engine has counted it, and once only', () => {
    const s = freshEngineState(0);
    applyClick(s, t1, DEFAULT_PARAMS, 10);
    const ten = shown(s, 10, 10);
    const eleven = shown(s, 10, 11);
    expect(eleven).toBeCloseTo(ten * 1.1, 12);
    applyClick(s, t1, DEFAULT_PARAMS, 1);
    expect(shown(s, 11, 11)).toBeCloseTo(eleven, 12);
  });

  it('comes down when mass is spent, however much was tapped', () => {
    const s = freshEngineState(0);
    applyClick(s, t1, DEFAULT_PARAMS, 500);
    expect(applyBuy(s, t1, 'Orbital Resonance').ok).toBe(true);
    expect(shown(s, 500, 500)).toBe(s.mass);
    expect(s.mass).toBeCloseTo(500 * DEFAULT_PARAMS.baseMpc - 0.4, 12);
  });

  it('affords Solar Wind on the tenth tap, not the eleventh, and never goes below nothing', () => {
    const s = freshEngineState(0);
    const lit = () => deriveSnapshot(s, t1, DEFAULT_PARAMS, 1, false, null, null, null, 0).affordable;
    for (let i = 0; i < 9; i++) applyClick(s, t1, DEFAULT_PARAMS, 1);
    expect(lit()).toEqual([]);
    applyClick(s, t1, DEFAULT_PARAMS, 1);
    expect(lit()).toEqual(['Solar Wind']);
    expect(applyBuy(s, t1, 'Solar Wind').ok).toBe(true);
    expect(s.mass).toBe(0);
  });
});

describe('dev jumps', () => {
  const jump = playToTier(freshEngineState(0), 3)!;

  it('arrives in a tier as a player would: everything before it bought, able to go on', () => {
    expect(jump.continued).toBe(true);
    expect(jump.state.currentTier).toBe(3);
    expect(jump.state.consolidation).toBe(0);
    expect(ownsAllOf(jump.state, 1) && ownsAllOf(jump.state, 2)).toBe(true);
    const later = applyTimeSkip(jump.state, 3600, PLAYER);
    expect(later.bought).toBe(true);
  });

  it('starts over for a tier already reached, and for a universe that is stuck', () => {
    const back = playToTier(jump.state, 2)!;
    expect([back.continued, back.state.currentTier]).toEqual([false, 2]);
    expect(playToTier(jump.state, 1)!.state.mass).toBe(0);

    // Tier 3 with nothing owned: what a tap earns there never buys anything.
    const stuck = { ...freshEngineState(0), currentTier: 3, consolidationThreshold: 6.25 };
    const rescued = finishTier(stuck)!;
    expect(rescued.currentTier).toBe(3);
    expect(ownsAllOf(rescued, 3)).toBe(true);
  }, 30_000);

  it('finishes a tier at its open gate, and leaves a finished one alone', () => {
    const done = finishTier(freshEngineState(0))!;
    expect(done.currentTier).toBe(1);
    expect(done.consolidation).toBeGreaterThanOrEqual(done.consolidationThreshold - 1e-9);
    expect(ownsAllOf(done, 1)).toBe(true);
    expect(finishTier(done)).toEqual(done);
  });

  it('refuses a tier that has nothing to play', () => {
    expect(playToTier(freshEngineState(0), 6)).toBeNull();
    expect(playToTier(freshEngineState(0), 0)).toBeNull();
  });

  it('puts tiers reached in a skip on the universe clock', () => {
    const begun = applyTimeSkip(freshEngineState(0), 300, PLAYER).state;
    const split = applyTimeSkip(begun, 1500, PLAYER).state;
    const whole = applyTimeSkip(freshEngineState(0), 1800, PLAYER).state;
    expect(split.tierSnapshots.map((t) => [t.startMs, t.endMs])).toEqual(whole.tierSnapshots.map((t) => [t.startMs, t.endMs]));
    expect(split.tierSnapshots[1].startMs).toBe(split.tierSnapshots[0].endMs);
  });

  it('live auto-buy reports what it bought', () => {
    const s = freshEngineState(0);
    const params = { ...DEFAULT_PARAMS, autoBuyOn: true, autoclickerOn: true, autoCpm: 60 };
    let bought;
    for (let i = 0; i < 60 && !bought; i++) {
      applyTick(s, activeUpgradesFor(1), params);
      applyClick(s, activeUpgradesFor(1), params, 1);
      bought = applyAutoStep(s, activeUpgradesFor(1), params).bought;
    }
    expect(bought).toEqual({ name: 'Solar Wind', level: 1 });
  });
});
