// When the page opens again by itself, because there is no other way to the scene of a tier, and how often
// (store/openAgainWhen.ts).
import { afterEach, describe, expect, it } from 'vitest';
import type { EngineSnapshot } from '../../engine';
import { storeApi } from '../../store';
import { struckOut, tierToOpenFor, triedOn, withTry, type Around } from '../../store/openAgainWhen';

const HALF_A_MINUTE = 30_000;
/** For which tier, if somebody is there and has just touched something, but for what is said here. */
const opensFor = (around: Partial<Around> = {}) => tierToOpenFor(storeApi.getState(), { hidden: false, untouched: 0, held: false, underWay: false, ...around });
const at = (currentTier: number, consolidationReady: boolean, tiersLost: number[]) =>
  storeApi.setState({ snapshot: { currentTier, consolidationReady } as EngineSnapshot, tiersLost });
afterEach(() => storeApi.setState(storeApi.getInitialState()));

describe('the page opens again', () => {
  it('never while every scene that is needed can still be had', () => {
    at(3, true, []);
    expect(opensFor({ hidden: true, untouched: HALF_A_MINUTE })).toBe(null);
    // One the dev panel has shown.
    at(3, true, [6]);
    expect(opensFor({ hidden: true, untouched: HALF_A_MINUTE })).toBe(null);
  });

  it('at once if it is the scene one is in', () => {
    at(3, false, [4, 3]);
    expect(opensFor()).toBe(3);
  });

  it('for the next one while nobody looks', () => {
    at(3, false, [4]);
    expect(opensFor({ untouched: 10 * HALF_A_MINUTE })).toBe(null);
    expect(opensFor({ hidden: true })).toBe(4);
  });

  it('and also after half a minute without a touch once the line is full, but not while the list is open', () => {
    at(3, true, [4]);
    expect(opensFor({ untouched: HALF_A_MINUTE - 1 })).toBe(null);
    expect(opensFor({ untouched: HALF_A_MINUTE })).toBe(4);
    storeApi.setState({ menuOpen: true });
    expect(opensFor({ untouched: HALF_A_MINUTE })).toBe(null);
    expect(opensFor({ hidden: true })).toBe(4);
  });

  it('not while Settings are open, a line is spoken or the view is under way', () => {
    at(3, true, [3, 4]);
    for (const busy of [{ activeModal: 'settings' as const }, { speaking: 'Subhalo' }]) {
      storeApi.setState(busy);
      expect(opensFor({ hidden: true })).toBe(null);
      storeApi.setState({ activeModal: null, speaking: '' });
    }
    expect(opensFor({ hidden: true, underWay: true })).toBe(null);
  });

  it('leaves a dev tool that runs the clock alone until the line is full', () => {
    at(3, false, [4]);
    expect(opensFor({ hidden: true, held: true })).toBe(null);
    at(3, true, [4]);
    expect(opensFor({ hidden: true, held: true })).toBe(4);
  });
});

describe('what the tab remembers', () => {
  it('is one time for each tier and each version of the game', () => {
    expect(triedOn(null, 2, 'a.js')).toBe(false);
    const kept = withTry(null, 2, 'a.js');
    expect(triedOn(kept, 2, 'a.js')).toBe(true);
    // A newer version is online by now, or it is another tier.
    expect(triedOn(kept, 2, 'b.js')).toBe(false);
    expect(triedOn(kept, 3, 'a.js')).toBe(false);
    const both = withTry(kept, 2, 'b.js');
    expect([triedOn(both, 2, 'a.js'), triedOn(both, 2, 'b.js')]).toEqual([true, true]);
  });

  it('forgets a tier once its scene has come, and no other', () => {
    const kept = struckOut(withTry(withTry(null, 2, 'a.js'), 3, 'a.js'), [1, 2]);
    expect(triedOn(kept, 2, 'a.js')).toBe(false);
    expect(triedOn(kept, 3, 'a.js')).toBe(true);
  });
});
