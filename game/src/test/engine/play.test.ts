// What the sound makes of a browser and a player that are not as one would like (sound/play.ts): a context that says it runs
// and stands still, a net that fails, a finger that only scrolls, and a move whose time goes back. The page and its context
// are made up here; the tones are only noted.
// This is today's music, the finished pieces: they come if the ground cannot be had. The ground: play_ground.test.ts.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Gain, LONG } from './audioClock';
import { closePage, Context, openPage, page, pass, show } from './soundPage';

const glass = vi.hoisted(() => ({ tap: vi.fn(), answers: vi.fn(), goOn: vi.fn(), hush: vi.fn() }));
vi.mock('../../sound/glass', () => ({ createGlass: () => glass }));

let ctx: Context, play: typeof page.play, game: typeof page.game, moves: typeof page.moves;

// Each test opens the page anew.
beforeEach(async () => {
  await openPage('pieces', { currentTier: 6 });
  ({ ctx, play, game, moves } = page);
});
afterEach(closePage);

describe.each([[44100, 44100], [48000, 48000], [96000, 48000], [192000, 48000]])('a loudspeaker at %i', (its, ours) => {
  // Before the page opens.
  beforeAll(() => void (page.loudspeaker = its));
  afterAll(() => void (page.loudspeaker = 48000));

  it(`has its tones calculated at ${ours}`, async () => {
    play.tapped();
    await pass(1);
    expect(ctx.sampleRate).toBe(ours);
    expect(ctx.state).toBe('running');
    // Nothing is left behind that still runs.
    expect(page.made.filter(({ state }) => state !== 'closed')).toEqual([ctx]);
  });
});

describe('the ceiling before the loudspeaker', () => {
  it('changes nothing below three quarters, and rounds off what is above, up to twice as much as there is room for', async () => {
    play.tapped();
    await pass(1);
    let node = ctx.sources.find(({ buffer }) => buffer)!.into!, before = node;
    while (!('curve' in node)) [before, node] = [node, node.into!];
    expect(node.into).toBe(ctx.destination);
    // As a browser reads it: from -1 to 1, in straight lines between the points.
    const curve = node.curve as Float32Array, half = (before as Gain).gain.value, out = (x: number) => {
      const at = ((Math.max(-1, Math.min(1, half * x)) + 1) / 2) * (curve.length - 1), i = Math.min(curve.length - 2, Math.floor(at));
      return curve[i] + (at - i) * (curve[i + 1] - curve[i]);
    };
    for (let x = -0.75; x <= 0.75; x += 0.01) expect(out(x)).toBeCloseTo(x, 6);
    for (let x = 0.75; x < 2; x += 0.01) {
      const step = (out(x + 0.01) - out(x)) / 0.01, last = (out(x) - out(x - 0.01)) / 0.01;
      expect(step).toBeGreaterThanOrEqual(0);
      expect(last - step).toBeLessThan(0.05); // No corner: that is what crackles.
      expect(out(x + 0.01)).toBeLessThan(0.96);
      expect(out(-x)).toBeCloseTo(-out(x), 6);
    }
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
    page.online = false;
    play.tapped();
    await pass(130);
    expect(page.fetched).toBe(2);
    page.online = true;
    await pass(130);
    expect(ctx.heard()).toBeNull();
  });

  it('comes when the player is back', async () => {
    show('hidden');
    await pass(5);
    show('visible');
    await pass(1);
    expect(ctx.heard()?.piece).toBe('minor');
    expect(page.fetched).toBe(3);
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
