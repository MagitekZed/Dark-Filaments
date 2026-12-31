// What the sound makes of a browser and a player that are not as one would like (sound/play.ts): a context that says it runs
// and stands still, a net that fails, a finger that only scrolls, and a move whose time goes back. The page and its context
// are made up here; the tones are only noted.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineSnapshot } from '../../engine';
import { Clock, Gain, LONG } from './audioClock';

/** What the page calls. The file itself is built for a browser, and the types here have none. */
interface Play {
  getReady(): void;
  tapped(): void;
  letMusicBeHeard(): void;
  goSilent(seconds: number): void;
  soundAgain(seconds: number): void;
}
const PLAY = '../../sound/play';

const glass = vi.hoisted(() => ({ tap: vi.fn(), answers: vi.fn(), goOn: vi.fn(), hush: vi.fn() }));
vi.mock('../../sound/glass', () => ({ createGlass: () => glass }));

class Context extends Clock {
  state = 'suspended';
  readonly sampleRate: number;
  constructor(sampleRate = loudspeaker) {
    super();
    this.sampleRate = sampleRate;
  }
  /** It says that it runs and stands still, until it has been suspended. */
  lies = false;
  onstatechange: (() => void) | null = null;
  resume() { return this.turn('running'); }
  suspend() {
    this.lies = false;
    return this.turn('suspended');
  }
  close() { return this.turn('closed'); }
  private async turn(state: string) {
    if (state === this.state) return;
    this.state = state;
    this.onstatechange?.();
  }
}

let ctx: Context, play: Play, game: typeof import('../../store'), moves: typeof import('../../scene/moves/moveState');
let page: { visibilityState: string; changed: () => void };
let online: boolean, fetched: number;
/** How many numbers a second the loudspeaker takes, and every context the game has made. */
let loudspeaker = 48000, made: Context[];

/** So many seconds pass, for the page and for its context. */
async function pass(seconds: number) {
  for (let left = seconds; left > 1e-6; left -= 0.05) {
    if (ctx.state === 'running' && !ctx.lies) await ctx.run(0.05);
    await vi.advanceTimersByTimeAsync(50);
  }
}
const show = (visibilityState: 'hidden' | 'visible') => {
  page.visibilityState = visibilityState;
  page.changed();
};

beforeEach(async () => {
  vi.useFakeTimers();
  online = true;
  fetched = 0;
  made = [];
  page = { visibilityState: 'visible', changed: () => {} };
  vi.stubGlobal('document', Object.assign(page, { addEventListener: (_: string, changed: () => void) => (page.changed = changed) }));
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('requestAnimationFrame', (frame: () => void) => setTimeout(frame, 16));
  vi.stubGlobal('AudioContext', function (options?: { sampleRate: number }) {
    made.push((ctx = new Context(options?.sampleRate)));
    return ctx;
  });
  vi.stubGlobal('OfflineAudioContext', class { decodeAudioData = async (piece: string) => ({ piece }); });
  vi.stubGlobal('fetch', async (url: string) => {
    fetched++;
    if (!online) throw new Error('offline');
    return { ok: true, arrayBuffer: async () => (url.includes('minor') ? 'minor' : 'space') };
  });
  // Each test opens the page anew.
  vi.resetModules();
  vi.clearAllMocks();
  game = await import('../../store');
  moves = await import('../../scene/moves/moveState');
  play = (await import(/* @vite-ignore */ PLAY)) as Play;
  game.storeApi.setState({ snapshot: { currentTier: 6 } as EngineSnapshot });
  play.getReady();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe.each([[44100, 44100], [48000, 48000], [96000, 48000], [192000, 48000]])('a loudspeaker at %i', (its, ours) => {
  // Before the page opens.
  beforeAll(() => void (loudspeaker = its));
  afterAll(() => void (loudspeaker = 48000));

  it(`has its tones calculated at ${ours}`, async () => {
    play.tapped();
    await pass(1);
    expect(ctx.sampleRate).toBe(ours);
    expect(ctx.state).toBe('running');
    // Nothing is left behind that still runs.
    expect(made.filter(({ state }) => state !== 'closed')).toEqual([ctx]);
  });
});

describe('a context that says it runs and stands still', () => {
  const comeBack = async () => {
    play.tapped();
    await pass(2);
    show('hidden');
    await pass(1);
    show('visible');
    ctx.lies = true;
  };

  it('is woken half a second after the player is back', async () => {
    await comeBack();
    await pass(1);
    expect(ctx.lies).toBe(false);
    expect(ctx.state).toBe('running');
  });

  it.each([0.1, 0.25, 0.4])('also if somebody taps every %s seconds', async (every) => {
    await comeBack();
    for (let t = 0; t < 1.2; t += every) {
      play.tapped();
      await pass(every);
    }
    expect(ctx.lies).toBe(false);
    expect(ctx.state).toBe('running');
  });

  it('is left alone while it runs, however one taps', async () => {
    const suspend = vi.spyOn(Context.prototype, 'suspend');
    play.tapped();
    for (let i = 0; i < 40; i++) {
      play.tapped();
      await pass([0.05, 0.6][i % 2]);
    }
    expect(suspend).not.toHaveBeenCalled();
    suspend.mockRestore();
  });
});

describe('music that could not be fetched', () => {
  beforeEach(async () => {
    online = false;
    play.tapped();
    await pass(130);
    expect(fetched).toBe(2);
    online = true;
    await pass(130);
    expect(ctx.heard()).toBeNull();
  });

  it('comes when the player is back', async () => {
    show('hidden');
    await pass(5);
    show('visible');
    await pass(1);
    expect(ctx.heard()?.piece).toBe('minor');
    expect(fetched).toBe(3);
  });

  it('comes when the slider is let go', async () => {
    play.letMusicBeHeard();
    await pass(1);
    expect(ctx.heard()?.piece).toBe('minor');
  });
});

describe('a page that was about to open again, and stays', () => {
  /** How loud the music is once it has gone through all that stands before the loudspeaker. */
  const loud = () => {
    let left = 1;
    for (let node = ctx.sources.find(({ buffer }) => buffer)?.into; node instanceof Gain; node = node.into) left *= node.gain.value;
    return ctx.state === 'running' ? left : 0;
  };

  it.each([false, true])('sounds as before (hidden in between: %s)', async (left) => {
    play.tapped();
    await pass(20);
    const before = loud();
    expect(before).toBeGreaterThan(0.05);
    play.goSilent(0.65);
    await pass(0.7);
    expect(loud()).toBeLessThan(0.001);
    if (left) {
      show('hidden');
      await pass(5);
      show('visible');
    }
    play.soundAgain(0.65);
    await pass(3);
    expect(loud()).toBeCloseTo(before, 1);
  });
});

describe('the slider of the music', () => {
  it('ends the rest only when it is let go: a finger that scrolls has moved it too', async () => {
    play.tapped();
    await pass(1);
    await ctx.run(LONG + 5);
    game.storeApi.setState({ musicVolume: 0.3 });
    await pass(1);
    expect(ctx.heard()).toBeNull();
    play.letMusicBeHeard();
    await pass(1);
    expect(ctx.heard()?.second).toBeCloseTo(1, 1);
    // What already sounds goes on.
    play.letMusicBeHeard();
    await pass(1);
    expect(ctx.heard()?.second).toBeCloseTo(2, 1);
    expect(ctx.heard()?.loud).toBe(1);
  });

  it('does not end the silence of a move', async () => {
    play.tapped();
    moves.begin('crossing');
    await pass(10);
    play.letMusicBeHeard();
    await pass(1);
    expect(ctx.heard()).toBeNull();
  });
});

describe('the tones of a move', () => {
  const upTo = () => glass.goOn.mock.lastCall!.slice(2) as [from: number, to: number];

  it('follow its time, and begin where the first tap comes', async () => {
    moves.begin('arrival');
    moves.goOn(4);
    await pass(0.1);
    expect(glass.goOn).not.toHaveBeenCalled();
    play.tapped();
    await pass(0.1);
    expect(glass.goOn.mock.calls[0]).toEqual(['arrival', false, 0, 4]);
    moves.goOn(0.5);
    await pass(0.1);
    expect(glass.goOn.mock.calls.flatMap(([, , from, to]) => (to > from ? [[from, to]] : []))).toEqual([[0, 4], [4, 4.5]]);
  });

  it('go back with it, when the still picture waits for its line once more', async () => {
    play.tapped();
    moves.begin('arrival');
    moves.onTheWay.still = true;
    moves.onTheWay.t = 10;
    await pass(0.1);
    expect(upTo()[1]).toBe(10);
    show('hidden');
    await pass(1);
    moves.onTheWay.t = 3.4; // ui/narrator.ts
    show('visible');
    moves.onTheWay.t = 3.5;
    glass.goOn.mockClear();
    await pass(0.1);
    moves.onTheWay.t = 6;
    await pass(0.1);
    expect(upTo()[1]).toBe(6);
    expect(glass.goOn.mock.calls[0][2]).toBeLessThan(3.6);
  });
});
