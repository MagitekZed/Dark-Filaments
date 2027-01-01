// What comes before the first touch of a universe is heard: how it was at that touch, if the sound itself comes later (sound/start.ts), and
// the button of the dev panel that leads there (dev/devActions.ts) without losing the universe one came from. The browser and the engine's
// Worker are made up.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineSnapshot, SavePayloadV5 } from '../../engine';
import { serializeState } from '../../engine/save';
import { freshEngineState } from '../../workers/engineCore';

const play = vi.hoisted(() => ({ getReady: vi.fn(), tapped: vi.fn(), goSilent: vi.fn() }));
/** What the net does with the sound: it is here when this is. */
const net = vi.hoisted(() => ({ comes: Promise.resolve() }));
vi.mock('../../sound/play', async () => {
  await net.comes;
  return play;
});
/** The universe as the Worker has it, and who hears of it. */
const engine = vi.hoisted(() => ({ has: null as unknown, tell: (_: unknown) => {} }));
vi.mock('../../workers/engineClient', async (real) => ({
  ...Object.fromEntries(Object.keys(await real<object>()).map((name) => [name, () => {}])),
  onSave: (hears: (save: unknown) => void) => void (engine.tell = hears),
  sendRequestSave: () => engine.tell(engine.has),
}));

/** They are built for a browser, and the types here have none. */
const START = '../../sound/start', ACTIONS = '../../dev/devActions', PERSISTENCE = '../../store/persistence';

let hears: Record<string, (e: { isTrusted: boolean }) => void>, kept: Map<string, string>;
const reload = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  hears = {};
  kept = new Map();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('addEventListener', (kind: string, heard: () => void) => void (hears[kind] = heard));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {} }));
  vi.stubGlobal('location', { reload });
  vi.stubGlobal('document', { visibilityState: 'visible', hasFocus: () => true, addEventListener: () => {} });
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) });
  vi.resetModules();
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('the sound, if it comes only after some taps, hears how the universe was at the first of them, and once', async () => {
  let bring = () => {};
  net.comes = new Promise((here) => (bring = here));
  const { storeApi } = await import('../../store'), { startSound } = (await import(/* @vite-ignore */ START)) as { startSound(): void };
  const tap = (mass: number) => {
    storeApi.setState({ snapshot: { mass } as EngineSnapshot });
    hears.pointerup({ isTrusted: true });
  };
  startSound();
  tap(0);
  tap(0.02);
  tap(0.04);
  expect(play.tapped).not.toHaveBeenCalled();
  bring();
  await vi.waitFor(() => expect(play.tapped.mock.calls).toEqual([[{ mass: 0 }]]));
  tap(0.06);
  expect(play.tapped.mock.calls).toEqual([[{ mass: 0 }], []]);
});

describe('the dev panel\'s way to the first touch', () => {
  const universe = (currentTier: number, mass: number): SavePayloadV5 => serializeState({ ...freshEngineState(), currentTier, mass, totalClicks: 9 });
  const stored = (key: string) => {
    const save = JSON.parse(kept.get(key) ?? 'null') as SavePayloadV5 | null;
    return save && [save.game.currentTier, save.game.mass];
  };
  /** The page opens on what is kept, the universe goes on to this, and then the button is pressed. Returns what is kept after that: the
   *  universe the page opens with next, and the one put aside. */
  async function press(tier: number, mass: number) {
    vi.resetModules();
    const { boot } = (await import(/* @vite-ignore */ PERSISTENCE)) as { boot(): void }, { storeApi } = await import('../../store');
    const { devToFirstTouch } = (await import(/* @vite-ignore */ ACTIONS)) as { devToFirstTouch(): Promise<string> };
    boot();
    storeApi.setState({ appView: 'game' });
    engine.has = universe(tier, mass);
    expect(await devToFirstTouch()).toBe('done');
    await vi.advanceTimersByTimeAsync(1000);
    expect(reload).toHaveBeenCalledOnce();
    reload.mockClear();
    return [stored('dark-filaments:save:v1'), stored('dark-filaments:save:aside')];
  }

  it('puts aside the universe one came from, as it is now, and it stays there however often one listens', async () => {
    kept.set('dark-filaments:save:v1', JSON.stringify(universe(3, 700)));
    expect(await press(3, 800)).toEqual([[1, 0], [3, 800]]);
    for (const mass of [5, 6, 7]) expect(await press(1, mass)).toEqual([[1, 0], [3, 800]]);
  });

  it('puts aside one in T1, too, if there is no other, and a later one in any case', async () => {
    expect(await press(1, 5)).toEqual([[1, 0], [1, 5]]);
    expect(await press(4, 9000)).toEqual([[1, 0], [4, 9000]]);
  });
});
