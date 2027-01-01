// The files of the tiers are fetched one by one, and one that does not come is asked for again
// (scene/tiers/bring.ts, registry.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UPGRADES } from '../../engine';
import type { EngineSnapshot } from '../../engine';
import { bring } from '../../scene/tiers/bring';
import { hasScene, loadTier, tierHere } from '../../scene/tiers/registry';
import { storeApi } from '../../store';
import { selectConsolidation } from '../../store/selectors';
import { HEAVY_RUN_TIMEOUT_MS } from './parityHarness';

/** The site: whether it answers, and how often it was asked whether it does. Every question ends by itself at some time. */
const site = { up: true, asked: 0 };
beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(site, { up: true, asked: 0 });
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('location', { href: 'https://somewhere/' });
  vi.stubGlobal('fetch', (_: string, { signal }: RequestInit) => {
    expect(signal).toBeInstanceOf(AbortSignal);
    site.asked++;
    return site.up ? Promise.resolve({ ok: true }) : Promise.reject(new Error('offline'));
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('bring', () => {
  /** Fails so many times, then comes. */
  const file = (fails: number) => {
    const of = { asked: 0, get: () => (of.asked++ < fails ? Promise.reject(new Error('gone')) : Promise.resolve('here')) };
    return of;
  };
  const begin = (of: ReturnType<typeof file>, surely: boolean) => {
    const seen = { came: '', lost: 0 };
    void bring(of.get, surely, () => seen.lost++).then((it) => (seen.came = it));
    return seen;
  };

  it('asks for the first file of a visit at once, and for any other after a word with the site', async () => {
    const first = file(0), next = file(0), a = begin(first, true);
    expect([first.asked, site.asked]).toEqual([1, 0]);
    const b = begin(next, false);
    expect([next.asked, site.asked]).toEqual([0, 1]);
    await vi.advanceTimersByTimeAsync(0);
    expect([a, b]).toEqual([{ came: 'here', lost: 0 }, { came: 'here', lost: 0 }]);
  });

  it('does not ask for a file while the site cannot be reached, for Chrome would never ask again', async () => {
    site.up = false;
    const next = file(0), seen = begin(next, false);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect([next.asked, seen.lost]).toEqual([0, 0]);
    // Pauses that grow, up to a minute.
    expect(site.asked).toBeGreaterThan(10);
    expect(site.asked).toBeLessThan(20);
    site.up = true;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(seen).toEqual({ came: 'here', lost: 0 });
  });

  it('tries at once when the device is online again', async () => {
    site.up = false;
    const seen = begin(file(0), false);
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    site.up = true;
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(seen.came).toBe('here');
  });

  it('says so when the site is there and the file is not, and tries on', async () => {
    const next = file(3), seen = begin(next, false);
    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toEqual({ came: '', lost: 1 });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(seen).toEqual({ came: 'here', lost: 3 });
  });

  it('takes nothing for lost when the line broke', async () => {
    const next = { get: () => { site.up = false; return Promise.reject(new Error('cut')); } };
    let lost = 0;
    void bring(next.get, false, () => lost++);
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(lost).toBe(0);
  });
});

describe('the scenes of the tiers', () => {
  it('has one for every tier that can be played, and Consolidate waits for the next', async () => {
    vi.useRealTimers();
    const ready = (currentTier: number) => {
      storeApi.setState({ snapshot: { currentTier, consolidation: 1, consolidationThreshold: 1, consolidationReady: true } as EngineSnapshot });
      return selectConsolidation(storeApi.getState()).ready;
    };
    const tiers = new Set(UPGRADES.map((u) => u.tier)), last = Math.max(...tiers);
    for (const tier of tiers) {
      expect(hasScene(tier), `T${tier}`).toBe(true);
      expect(ready(tier - 1), `on to T${tier}`).toBe(false);
      expect(await loadTier(tier)).toBe(tierHere(tier));
      expect(ready(tier - 1), `on to T${tier}`).toBe(true);
      const { Scene, prewarm, places } = tierHere(tier);
      expect(Scene).toBeTypeOf('function');
      // From T4 on some of it takes long to build. Without this the tier-up would stand still for that long.
      expect(!!prewarm, `T${tier}`).toBe(tier >= 4);
      // What the narrator speaks of there is an upgrade of this tier, or its arrival.
      const names = ['arrival', ...UPGRADES.filter((u) => u.tier === tier).map((u) => u.name)];
      expect(Object.keys(places!.things).filter((of) => !names.includes(of))).toEqual([]);
    }
    expect(storeApi.getState().tiersLost).toEqual([]);
    // While the dev panel shows another tier, the button does not wait.
    expect(ready(last)).toBe(false);
    storeApi.setState({ forcedTier: 2 });
    expect(ready(last)).toBe(true);
    storeApi.setState({ forcedTier: null, snapshot: null });
    // A tier without a scene gets the quiet deep field.
    expect(hasScene(11)).toBe(false);
    expect((await loadTier(11)).Scene).toBeTypeOf('function');
    // The scenes of all tiers are loaded here one after the other, and how long that takes is not the question.
  }, HEAVY_RUN_TIMEOUT_MS);
});
