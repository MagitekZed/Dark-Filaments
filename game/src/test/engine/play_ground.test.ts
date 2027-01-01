// When the ground plays and when not (sound/play.ts, sound/ground/ground.ts): the first touch, a hidden page, the two moves of
// T6, the volume, the dev panel's switch, another tier, another universe, and what happens if it cannot be had. The score is the
// real one; its sound is only noted (soundPage.ts), and how loud it would be is reckoned from the plan.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineSnapshot } from '../../engine';
import { colorOf } from '../../sound/ground/course';
import { friends } from '../../sound/ground/score';
import { closePage, ground, loudness, madeUpStage, openPage, page, pass, show, throughTo } from './soundPage';

const glass = vi.hoisted(() => ({ tap: vi.fn(), answers: vi.fn(), goOn: vi.fn(), hush: vi.fn() }));
vi.mock('../../sound/glass', () => ({ createGlass: () => glass }));
vi.mock('../../sound/ground/stage', () => ({ AHEAD: 8, ready: (...all: Parameters<typeof madeUpStage.ready>) => madeUpStage.ready(...all) }));

/** LUFS at the volume a player begins with, which takes 9 dB. Above the first one hears something, below the second nothing. */
const HEARD = -52, NOTHING = -70;

const universe = (currentTier: number, more: Partial<EngineSnapshot> = {}): Partial<EngineSnapshot> =>
  ({ currentTier, consolidation: 0, consolidationThreshold: 1, levels: {}, sessionStart: 1_790_000_000_000, tickCount: 7200, ...more });
/** The engine speaks. */
const now = (snapshot: Partial<EngineSnapshot>) => page.game.storeApi.setState({ snapshot: snapshot as EngineSnapshot });
/** Seconds until this is so, looked at every tenth of a second. */
async function until(is: () => boolean, atMost: number): Promise<number> {
  const from = page.ctx.currentTime;
  while (!is()) {
    expect(page.ctx.currentTime - from, 'seconds').toBeLessThan(atMost);
    await pass(0.1);
  }
  return page.ctx.currentTime - from;
}
/** Seconds of the coming `seconds` in which something is heard. */
async function heardIn(seconds: number): Promise<number> {
  let heard = 0;
  for (let t = 0; t < seconds; t += 0.5) {
    await pass(0.5);
    if (loudness() > HEARD) heard += 0.5;
  }
  return heard;
}
const kit = () => ground.kits.at(-1)!;
/** The tones handed to the last kit that begin from this second on, or did not come after all. */
const sung = (from = 0) => kit().sung.filter(({ tone, ends }) => tone.at >= from && ends > tone.at).map(({ tone }) => tone);
const begin = async (tier = 3) => {
  now(universe(tier));
  page.play.tapped();
  await pass(12);
};

beforeEach(async () => {
  await openPage('ground', universe(3));
});
afterEach(closePage);

describe('the first touch', () => {
  it('fetches nothing before, and is answered within five seconds', async () => {
    await pass(5);
    expect(ground.wanted).toBe(0);
    page.play.tapped();
    expect(await until(() => loudness() > HEARD, 5)).toBeGreaterThan(0.5);
    await pass(60);
    expect(ground.wanted).toBe(1);
    expect(page.fetched).toBe(0);
  });

  it.each([1, 2, 3, 4, 5, 6])('also in T%i, and in each visit', async (tier) => {
    now(universe(tier, { tickCount: 100_000 * tier }));
    page.play.tapped();
    await until(() => loudness() > HEARD, 5);
  });

  it('waits for the tones, however long they take, and no piece comes instead', async () => {
    ground.comes = () => new Promise((here) => setTimeout(here, 40_000));
    page.play.tapped();
    await pass(39);
    expect(page.play.says().doing).toBe('comes');
    expect(page.fetched).toBe(0);
    await until(() => loudness() > HEARD, 6);
  });

  it('waits for the engine to say which universe this is', async () => {
    page.game.storeApi.setState({ snapshot: null });
    page.play.tapped();
    await pass(3);
    expect(ground.wanted).toBe(0);
    now(universe(2));
    await until(() => loudness() > HEARD, 5);
  });

  it('brings the same music at the same age of the same universe, and another at another', async () => {
    const pitches = async (more: Partial<EngineSnapshot>) => {
      closePage();
      await openPage('ground', universe(3, more));
      page.play.tapped();
      await pass(12);
      return sung().map(({ pitch }) => pitch).join(' ');
    };
    const one = await pitches({}), same = await pitches({}), older = await pitches({ tickCount: 9000 }), other = await pitches({ sessionStart: 2 });
    expect(same).toBe(one);
    expect(new Set([one, older, other]).size).toBe(3);
  });
});

describe('a page that is hidden', () => {
  it('is silent, asks for nothing, and goes on where it was', async () => {
    await begin();
    show('hidden');
    await pass(1);
    expect(page.ctx.state).toBe('suspended');
    const { sung: all, asked } = kit(), { length } = all, stood = page.ctx.currentTime;
    await pass(3600);
    expect(all).toHaveLength(length);
    expect(kit().asked).toBe(asked);
    show('visible');
    await pass(3);
    expect(page.ctx.currentTime).toBeCloseTo(stood + 3, 1);
    expect(loudness()).toBeGreaterThan(HEARD);
    // The tones that were there still are, and it was not begun anew.
    expect(ground.wanted).toBe(1);
    expect(all.some(({ tone, ends, gone }) => tone.at < stood && ends > stood + 3 && !gone)).toBe(true);
  });

  it('is still silent for a moment when it is back, and only then comes up', async () => {
    await begin();
    show('hidden');
    await pass(5);
    show('visible');
    for (let t = 0; t < 0.58; t += 0.05) {
      await pass(0.05);
      expect(throughTo(kit().out)).toBeLessThan(1e-6);
    }
    await pass(0.5);
    expect(throughTo(kit().out)).toBeGreaterThan(0);
    await pass(1.7);
    expect(loudness()).toBeGreaterThan(HEARD);
  });

  it('sounds as before if it was about to open again and stays', async () => {
    await begin();
    page.play.goSilent(0.65);
    await pass(0.7);
    expect(loudness()).toBeLessThan(NOTHING);
    page.play.soundAgain(0.65);
    await pass(1);
    expect(loudness()).toBeGreaterThan(HEARD);
  });
});

describe('the two moves of T6', () => {
  /** So many seconds of the move. */
  async function goOn(seconds: number) {
    for (let t = 0; t < seconds; t += 0.25) {
      await pass(0.25);
      page.moves.goOn(0.25);
    }
  }

  it.each([['arrival', 1.5], ['crossing', 16]] as const)('it has gone six seconds into the %s, and is back %s seconds after it', async (name, after) => {
    await begin(6);
    const began = page.ctx.currentTime, before = loudness();
    page.moves.begin(name);
    page.moves.onTheWay.t = page.moves.overAt(name) - 20;
    await goOn(3);
    expect(page.play.says().doing).toBe('sinks');
    expect(loudness()).toBeGreaterThan(NOTHING);
    // Evenly, and not all at once in the end.
    await goOn(2.5);
    expect(loudness()).toBeLessThan(before - 12);
    await goOn(0.75);
    expect(loudness()).toBeLessThan(NOTHING);
    expect(page.play.says().doing).toBe('waits');
    const { length } = kit().sung;
    await goOn(13.5);
    // Nothing more was composed for as long as it lasted.
    expect(kit().sung).toHaveLength(length);
    expect(sung(began + 6)).toEqual([]);
    await goOn(0.25);
    expect(page.moves.useMove.getState().move).toBeNull();
    const over = page.ctx.currentTime;
    if (after > 2) {
      await pass(after - 1);
      expect(loudness()).toBeLessThan(NOTHING);
    }
    await until(() => loudness() > HEARD, 6);
    expect(Math.min(...sung(began + 7).map(({ at }) => at)) - over).toBeCloseTo(after, 0);
    expect(ground.wanted).toBe(1);
  });

  it('it does not hurry back when one is cut off, and sinks again if it begins once more', async () => {
    await begin(6);
    page.moves.begin('arrival');
    await pass(1);
    page.moves.end();
    await pass(11);
    expect(loudness()).toBeLessThan(NOTHING);
    await until(() => loudness() > HEARD, 6);
    page.moves.begin('arrival');
    await pass(6.2);
    expect(loudness()).toBeLessThan(NOTHING);
  });

  it('it has sunk before it comes back, however short the move', async () => {
    await begin(6);
    const began = page.ctx.currentTime;
    page.moves.begin('arrival');
    page.moves.onTheWay.t = page.moves.overAt('arrival') - 2;
    await goOn(2);
    await pass(12);
    expect(Math.min(...kit().sung.filter(({ at, gone }) => at > began + 3.4 && !gone).map(({ at }) => at)) - began).toBeGreaterThan(5.9);
    // Nothing of what was there before is left by then, or one would hear it once more for a moment.
    expect(Math.max(...kit().sung.filter(({ at }) => at < began + 5.9).map(({ ends }) => ends)) - began).toBeLessThanOrEqual(6.001);
    expect(loudness()).toBeGreaterThan(HEARD);
  });

  it('a first tap in the middle of one only gets it ready', async () => {
    now(universe(6));
    page.moves.begin('arrival');
    page.play.tapped();
    await pass(20);
    expect(ground.wanted).toBe(1);
    expect(kit().sung).toEqual([]);
    page.moves.end();
    await until(() => loudness() > HEARD, 20);
  });
});

describe('the volume', () => {
  const volume = (musicVolume: number) => page.game.storeApi.setState({ musicVolume });

  it('at zero there is no calculation, and nothing is asked for; from there it begins again', async () => {
    await begin();
    volume(0);
    await pass(0.5);
    expect(kit().ended).toBe(true);
    await pass(60);
    expect(ground.wanted).toBe(1);
    expect(page.play.says().doing).toBe('off');
    volume(0.4);
    await until(() => loudness() > HEARD, 5);
    expect(ground.wanted).toBe(2);
    expect(ground.kits.filter(({ ended }) => !ended)).toHaveLength(1);
  });

  it('at zero from the beginning, nothing is ever fetched', async () => {
    volume(0);
    page.play.tapped();
    await pass(30);
    expect([ground.wanted, page.fetched]).toEqual([0, 0]);
  });

  it('gone to zero while the tones are on their way, they are called off', async () => {
    ground.comes = () => new Promise((here) => setTimeout(here, 5000));
    page.play.tapped();
    await pass(1);
    volume(0);
    await pass(10);
    expect(ground.kits).toEqual([]);
    expect(page.fetched).toBe(0);
    volume(0.5);
    await until(() => loudness() > HEARD, 10);
  });

  it('gone to zero in the moment in which the tones are here: nothing of it stays', async () => {
    let here = () => {};
    ground.comes = () => new Promise((go) => (here = go));
    page.play.tapped();
    await pass(1);
    here();
    volume(0);
    await pass(1);
    expect(ground.kits.map(({ ended }) => ended)).toEqual([true]);
  });

  it('both at zero, the clock stands still', async () => {
    await begin();
    page.game.storeApi.setState({ musicVolume: 0, tapVolume: 0 });
    await pass(1);
    expect(page.ctx.state).toBe('suspended');
    expect(kit().ended).toBe(true);
  });
});

describe('the slider of the music, let go', () => {
  it('ends a silence at once, and leaves music alone', async () => {
    await begin(1);
    const { length } = kit().sung;
    page.play.letMusicBeHeard();
    expect(kit().sung).toHaveLength(length);
    await until(() => page.play.says().doing === 'silent' && loudness() < HEARD, 900);
    const from = page.ctx.currentTime;
    page.play.letMusicBeHeard();
    expect(await until(() => loudness() > HEARD + 10, 1)).toBeLessThan(0.6);
    // The tone that was struck stands under none that rubs against it, and the music goes on.
    expect(sung(from).length).toBeGreaterThan(2);
    expect(await heardIn(20)).toBeGreaterThan(18);
  });

  it('does not end the silence of a move', async () => {
    await begin(6);
    page.moves.begin('crossing');
    await pass(8);
    page.play.letMusicBeHeard();
    await pass(3);
    expect(loudness()).toBeLessThan(NOTHING);
  });

  it('is not left waiting after the crossing', async () => {
    await begin(6);
    page.moves.begin('crossing');
    await pass(8);
    page.moves.onTheWay.t = page.moves.overAt('crossing');
    page.moves.end();
    await pass(2);
    page.play.letMusicBeHeard();
    await until(() => loudness() > HEARD, 1);
    await pass(20);
    expect(await heardIn(10)).toBeGreaterThan(5);
  });
});

describe('the switch in the dev panel', () => {
  const choose = (musicKind: 'ground' | 'pieces') => page.game.storeApi.setState({ musicKind });

  it('changes softly from the one to the other, there and back', async () => {
    await begin(6);
    choose('pieces');
    await pass(2);
    // For a moment there are both: the one goes, the other comes.
    expect(page.ctx.heard()?.piece).toBe('minor');
    expect(loudness()).toBeGreaterThan(NOTHING);
    await pass(4);
    expect(kit().ended).toBe(true);
    expect(page.play.says()).toMatchObject({ kind: 'pieces', doing: 'sounds' });

    choose('ground');
    await pass(2.5);
    expect(page.ctx.heard()!.loud).toBeLessThan(0.7);
    await until(() => loudness() > HEARD, 4);
    await pass(5);
    expect(page.ctx.heard()).toBeNull();
    expect(page.play.says()).toMatchObject({ kind: 'ground', without: false });
  });

  it('in a move it is the other one that comes afterwards', async () => {
    await begin(6);
    page.moves.begin('crossing');
    await pass(8);
    choose('pieces');
    await pass(8);
    expect(page.ctx.heard()).toBeNull();
    page.moves.onTheWay.t = page.moves.overAt('crossing');
    page.moves.end();
    await pass(15);
    expect(page.ctx.heard()?.loud ?? 0).toBe(0);
    await pass(2);
    expect(page.ctx.heard()?.piece).toBe('minor');
  });

  it('while the music is turned off it changes nothing that one hears', async () => {
    page.game.storeApi.setState({ musicVolume: 0 });
    await begin();
    choose('pieces');
    await pass(3);
    choose('ground');
    await pass(3);
    expect([ground.wanted, page.fetched]).toEqual([0, 0]);
  });
});

describe('if the ground cannot be had', () => {
  // On the dev server it says why.
  beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => void vi.restoreAllMocks());

  it('a piece plays, by the rules of before, and in T6 the other', async () => {
    ground.comes = () => Promise.reject(new Error('offline'));
    page.play.tapped();
    await pass(1);
    expect(page.ctx.heard()?.piece).toBe('space');
    expect(page.play.says()).toMatchObject({ kind: 'pieces', without: true });
    now(universe(6));
    await pass(13);
    expect(page.ctx.heard()?.piece).toBe('minor');
    expect(ground.wanted).toBe(1);
  });

  it('and neither can a piece, the dev panel says so', async () => {
    ground.comes = () => Promise.reject(new Error('offline'));
    page.online = false;
    page.play.tapped();
    await pass(3);
    expect(page.play.says()).toMatchObject({ doing: 'fails', without: true });
  });

  it('because its Worker has died, what is ready goes, and then a piece comes', async () => {
    await begin();
    kit().dies();
    await pass(1);
    expect(loudness()).toBeGreaterThan(NOTHING);
    expect(page.ctx.heard()?.loud ?? 0).toBe(0);
    await pass(9);
    expect(kit().ended).toBe(true);
    expect(page.ctx.heard()?.piece).toBe('space');
    // A second one dies unheard.
    kit().dies();
    await pass(1);
    expect(page.ctx.heard()?.piece).toBe('space');
  });

  it('because its Worker was missed only after a while, it goes as fast as what is ready ends', async () => {
    await begin();
    const before = throughTo(kit().out);
    kit().ready = 3;
    kit().dies();
    await pass(1.5);
    expect(throughTo(kit().out) / before).toBeCloseTo(0.5, 1);
    await pass(1.45);
    expect(throughTo(kit().out) / before).toBeLessThan(0.05);
  });

  it('because its Worker has died while the page was hidden, nothing of it waits for a clock that stands still', async () => {
    await begin();
    show('hidden');
    await pass(1);
    kit().dies();
    await pass(0.1);
    expect(kit().ended).toBe(true);
    show('visible');
    await pass(9);
    expect(page.ctx.heard()?.piece).toBe('space');
  });

  describe('it is tried again when the player comes back', () => {
    const comeBack = async () => {
      show('hidden');
      await pass(5);
      show('visible');
    };
    beforeEach(async () => {
      ground.comes = () => Promise.reject(new Error('offline'));
      page.play.tapped();
      await pass(20);
      expect(ground.wanted).toBe(1);
    });

    it('in vain: the piece goes on where it was', async () => {
      const { second } = page.ctx.heard()!;
      await comeBack();
      await pass(5);
      expect(ground.wanted).toBe(2);
      expect(page.ctx.heard()?.second).toBeCloseTo(second + 5.3, 0);
      expect(page.ctx.heard()?.loud).toBe(1);
      expect(page.fetched).toBe(1);
      expect(page.play.says()).toMatchObject({ kind: 'pieces', doing: 'sounds', without: true });
      await comeBack();
      await pass(1);
      expect(ground.wanted).toBe(3);
    });

    it('and with a line again: the piece goes on until the ground is here, and gives way to it', async () => {
      ground.comes = () => new Promise((here) => setTimeout(here, 4000));
      await comeBack();
      await pass(3.5);
      now(universe(3));
      expect(page.ctx.heard()?.loud).toBe(1);
      expect(page.play.says()).toMatchObject({ kind: 'pieces', doing: 'sounds', without: true });
      await pass(1);
      now(universe(3));
      await until(() => loudness() > HEARD, 6);
      await pass(5);
      expect(page.ctx.heard()).toBeNull();
      expect(page.play.says()).toMatchObject({ kind: 'ground', without: false });
      expect(ground.wanted).toBe(2);
    });

    it('but not if the dev panel chooses the pieces meanwhile', async () => {
      ground.comes = async () => {};
      await comeBack();
      await pass(1);
      page.game.storeApi.setState({ musicKind: 'pieces' });
      await pass(3);
      expect(ground.kits.map(({ ended }) => ended)).toEqual([true]);
      expect(page.ctx.heard()?.loud).toBe(1);
    });
  });

  it('it is tried again if the dev panel asks for it by hand', async () => {
    ground.comes = () => Promise.reject(new Error('offline'));
    page.play.tapped();
    await pass(3);
    ground.comes = async () => {};
    page.game.storeApi.setState({ musicKind: 'pieces' });
    await pass(1);
    page.game.storeApi.setState({ musicKind: 'ground' });
    await until(() => loudness() > HEARD, 8);
    expect(page.play.says()).toMatchObject({ kind: 'ground', without: false });
  });
});

describe('the game goes on', () => {
  const color = () => colorOf(page.play.says().course!);

  it('a purchase moves the music on in about half a minute, and lets go of nothing', async () => {
    await begin(3);
    const { sung: all } = kit(), letGo = () => all.filter(({ gone }) => gone).length, before = letGo();
    expect(color()).toEqual({ tier: 3, share: 0 });
    now(universe(3, { consolidation: 0.5 }));
    await pass(10);
    expect(color().share).toBeGreaterThan(0);
    expect(color().share).toBeLessThan(0.4);
    await pass(20);
    expect(color().share).toBeCloseTo(0.5, 5);
    expect(letGo()).toBe(before);
    expect(ground.wanted).toBe(1);
  });

  it('at a tier-up it goes on, and has the color of the new tier within the move', async () => {
    now(universe(3, { consolidation: 1 }));
    page.play.tapped();
    await pass(20);
    expect(color()).toEqual({ tier: 3, share: 1 });
    const { sung: all } = kit(), before = all.filter(({ gone }) => gone).length;
    now(universe(4));
    await pass(9);
    expect(color()).toEqual({ tier: 4, share: 0 });
    expect(all.filter(({ gone }) => gone).length).toBe(before);
    expect(page.fetched).toBe(0);
  });

  it.each([['a jump to another tier', universe(5)], ['a jump back', universe(1)], ['another universe', universe(3, { sessionStart: 5, tickCount: 0 })]])('%s: the one goes and the other comes', async (_, next) => {
    await begin(3);
    const t = page.ctx.currentTime, before = [...kit().sung];
    now(next);
    expect(color().tier).toBe(next.currentTier);
    // What had not begun yet never does, and what sounds has gone within five seconds: sooner if it would rub against the new beginning.
    const first = sung(t).filter(({ at }) => at < t + 5), rubs = (midi: number) => first.some((e) => e.midi !== midi && !friends(e.midi, midi));
    expect(before.every(({ tone, ends }) => ends <= t + (tone.at > t ? 0.2 : rubs(tone.midi) ? 1.7 : 5.2))).toBe(true);
    await pass(5);
    expect(loudness()).toBeGreaterThan(HEARD);
    expect(sung(t).length).toBeGreaterThan(1);
    expect(ground.wanted).toBe(1);
  });

  it('the dev panel can show a tier the universe is not in', async () => {
    await begin(3);
    page.game.storeApi.setState({ forcedTier: 6 });
    expect(color()).toEqual({ tier: 6, share: 0 });
    page.game.storeApi.setState({ forcedTier: null });
    expect(color()).toEqual({ tier: 3, share: 0 });
  });

  it('it keeps no tone that is over', async () => {
    page.play.tapped();
    await pass(0.1);
    const { Ground } = await import('../../sound/ground/ground'), one = new Ground(page.ctx as unknown as BaseAudioContext, page.ctx.destination as unknown as AudioNode, () => {});
    let most = 0;
    one.begin(universe(6) as EngineSnapshot, 0);
    for (let t = 0; t < 600; t += 10) {
      await pass(10);
      if (t === 300) one.begin(universe(6) as EngineSnapshot, 0); // What was there has to go as well.
      most = Math.max(most, one['notes'].size + one['going'].size);
    }
    expect(kit().sung.length).toBeGreaterThan(150);
    expect(most).toBeLessThan(40);
  }, 30_000);

  it('over an hour it is never silent for long, and keeps nothing', async () => {
    await begin(4);
    let silent = 0, longest = 0;
    for (let t = 0; t < 3600; t++) {
      await pass(1);
      silent = loudness() > HEARD ? 0 : silent + 1;
      longest = Math.max(longest, silent);
    }
    expect(longest).toBeGreaterThan(5);
    expect(longest).toBeLessThan(90);
    expect(page.ctx.currentTime).toBeGreaterThan(3600);
    expect(kit().sung.length).toBeGreaterThan(500);
    expect(page.ctx.sources.length).toBeLessThan(5);
  }, 60_000);
});

describe('how often it has broken off, for the dev panel', () => {
  const breaks = () => page.play.says().breaks;

  it('is what the ground and the browser have counted, also after a ground has ended', async () => {
    await begin();
    expect([breaks(), page.play.says().counted]).toEqual([0, false]);
    Object.assign(page.ctx, { playbackStats: { underrunEvents: 3 } });
    expect([breaks(), page.play.says().counted]).toEqual([3, true]);
    kit().breaks = 2;
    expect(breaks()).toBe(5);
    page.game.storeApi.setState({ musicKind: 'pieces' });
    await pass(8);
    expect(breaks()).toBe(5);
  });

  it('counts a long one as one', async () => {
    const { broke, watchSound } = await import('../../dev/soundBreaks'), { startSound } = await import('../../sound/start');
    vi.stubGlobal('addEventListener', (_: string, on: (e: { isTrusted: boolean }) => void) => (touch = () => on({ isTrusted: true })));
    let touch = () => {};
    startSound();
    touch();
    await pass(12);
    const stop = watchSound();
    await pass(2);
    expect(broke.times).toBe(0);
    Object.assign(page.ctx, { playbackStats: { underrunEvents: 65 } });
    await pass(5);
    expect(broke.times).toBe(1);
    Object.assign(page.ctx, { playbackStats: { underrunEvents: 68 } });
    await pass(5);
    expect(broke.times).toBe(2);
    stop();
  });
});
