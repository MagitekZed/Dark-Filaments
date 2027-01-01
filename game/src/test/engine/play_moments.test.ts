// The great moments of T1 to T6 (sound/play.ts, sound/ground): when a passage out of the owner's finished pieces comes and when it does
// not, what becomes of the ground meanwhile, and the flight to the black hole. The score, the player of the passages and the moments are the
// real ones, the sound is only noted (soundPage.ts). What a passage is by itself: ground_passage.test.ts.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineSnapshot } from '../../engine';
import type { Moment } from '../../sound/ground/moments';
import { closePage, files, ground, kept, loudness, madeUpStage, now, openPage, page, pass, show, throughTo, universe } from './soundPage';

const glass = vi.hoisted(() => ({ tap: vi.fn(), answers: vi.fn(), goOn: vi.fn(), hush: vi.fn(), rub: vi.fn() }));
vi.mock('../../sound/glass', () => ({ createGlass: () => glass }));
vi.mock('../../sound/ground/stage', () => ({ AHEAD: 8, ready: (...all: Parameters<typeof madeUpStage.ready>) => madeUpStage.ready(...all) }));

/** LUFS at the volume a player begins with. Above the first one hears something, below the second nothing. */
const HEARD = -52, NOTHING = -70;
/** How loud a passage is at that volume. */
const FULL = 0.36;
const NEW = universe(1, { mass: 0, tickCount: 0 });
/** The tier-up as the engine tells of it: in one snapshot. */
const upTo = (tier: number, more: Partial<EngineSnapshot> = {}) => universe(tier, { recentTierUp: { fromTier: tier - 1, toTier: tier }, ...more });
const ANDROMEDA = { levels: { Andromeda: 1 } };
const offline = async () => { throw new Error('offline'); };

/** A visit has begun in this universe a while ago. */
async function visit(before: Partial<EngineSnapshot>, seconds = 20): Promise<void> {
  now(before);
  page.play.tapped();
  await pass(seconds);
}
/** What plays beside the ground, by name. */
const names = () => files().map(({ piece }) => piece);
/** Seconds until one plays, looked at twenty times a second. Infinity: none does. */
async function comes(atMost = 30): Promise<number> {
  const from = page.ctx.currentTime;
  while (!files().length) {
    if (page.ctx.currentTime - from > atMost) return Infinity;
    await pass(0.05);
  }
  return page.ctx.currentTime - from;
}
/** Everything that plays in the coming seconds, each once, and never two at full strength. */
async function playsIn(seconds: number): Promise<string[]> {
  const all = new Set<string>();
  for (let t = 0; t < seconds; t += 0.5) {
    await pass(0.5);
    const loud = files();
    loud.forEach(({ piece }) => all.add(piece));
    expect(loud.reduce((sum, one) => sum + one.loud, 0)).toBeLessThan(1.35 * FULL);
  }
  return [...all];
}
/** The move as scene/moves plays it, from this second of it on, to its end or for so many seconds. */
async function move(name: 'arrival' | 'crossing', { from = 0, seconds = Infinity } = {}): Promise<void> {
  page.moves.begin(name);
  page.moves.onTheWay.t = from;
  for (let t = 0; t < seconds && page.moves.useMove.getState().move; t += 0.25) {
    await pass(0.25);
    page.moves.goOn(0.25);
  }
}

/** On the dev server the sound says what has failed in it. Only the net may. */
let faults: unknown[];
beforeEach(async () => {
  faults = [];
  vi.spyOn(console, 'error').mockImplementation((_, e) => void (['offline', 'called off'].includes((e as Error)?.message) || faults.push(e)));
  await openPage('ground', universe(3));
});
afterEach(() => {
  closePage();
  vi.restoreAllMocks();
  expect(faults).toEqual([]);
});

describe('the first touch of a universe', () => {
  it('begins with the beginning of Space, at once. Nothing is fetched before, and the tones come only after it', async () => {
    now(NEW);
    await pass(5);
    expect([page.passages, ground.wanted]).toEqual([[], 0]);
    page.passageComes = async () => { expect(ground.wanted).toBe(0); };
    page.play.tapped();
    expect(await comes()).toBeLessThan(0.3);
    expect(files()).toEqual([{ piece: 'T1', loud: expect.closeTo(FULL, 2), second: expect.closeTo(0, 0) }]);
    expect(page.play.says()).toMatchObject({ doing: 'sounds', passage: { moment: 'T1', doing: 'sounds' } });
    now(universe(1)); // The first tap has given mass.
    await pass(60);
    expect(files()[0].second).toBeCloseTo(60.2, 0);
    // The ground stands under its last chord, and goes on. It does not come again.
    await pass(16.5);
    expect(loudness()).toBeGreaterThan(HEARD);
    await pass(1);
    expect(await playsIn(300)).toEqual([]);
    expect([page.passages, page.fetched, ground.wanted, kept()]).toEqual([['T1'], 0, 1, 0]);
  });

  it('waits for it on a slow line, for nothing else could be heard', async () => {
    page.passageComes = () => new Promise((here) => setTimeout(here, 20_000));
    now(NEW);
    page.play.tapped();
    await pass(1);
    now(universe(1));
    expect(ground.wanted).toBe(0);
    expect(await comes()).toBeCloseTo(19, 0);
    await pass(1);
    expect(ground.wanted).toBe(1);
  });

  it.each<[string, () => void, number]>([
    ['cannot be had', () => { page.passageComes = offline; }, 6],
    ['hangs', () => { page.passageComes = () => new Promise(() => {}); }, 36],
  ])('if it %s, the ground begins', async (_, what, within) => {
    what();
    now(NEW);
    page.play.tapped();
    await pass(within);
    expect(names()).toEqual([]);
    expect(loudness()).toBeGreaterThan(HEARD);
  });

  it('was one also if the sound itself was not here yet, and some mass has been gathered by now', async () => {
    now(universe(1, { mass: 0.02 }));
    page.play.tapped(NEW as EngineSnapshot);
    expect(await comes(3)).toBeLessThan(0.3);
    expect(names()).toEqual(['T1']);
  });

  it.each<[string, Partial<EngineSnapshot>]>([
    ['has bought something', universe(1, { levels: { 'Solar Wind': 1 } })], ['is in another tier', universe(4)], ['is another one', universe(1, { sessionStart: 9 })],
  ])('is long over if the sound comes only when the universe %s', async (_, later) => {
    now(later);
    page.play.tapped(NEW as EngineSnapshot);
    expect(await playsIn(20)).toEqual([]);
  });

  it.each([1, 2, 3, 4, 5, 6])('none at the first touch of a visit in T%i that has gathered something', async (tier) => {
    now(universe(tier));
    page.play.tapped();
    expect(await playsIn(60)).toEqual([]);
    expect(page.passages).toEqual([]);
  });
});

describe('an arrival', () => {
  it.each<[Moment, number, number, number]>([['T2', 1, 77.3, 81.1], ['T3', 2, 158.5, 79.1], ['T4', 3, 237.7, 61.8], ['T5', 4, 77.3, 160.3]])('in %s: its passage begins a second after it, and the ground takes over', async (moment, before, door, long) => {
    await visit(universe(before, { consolidation: 0.9 }));
    now(universe(before, { consolidation: 1, consolidationReady: true }));
    await pass(3);
    expect([page.passages, page.decoded, page.play.says().passage]).toEqual([[moment], [], { moment, doing: 'ahead' }]);
    now(upTo(before + 1));
    now(universe(before + 1));
    const after = await comes();
    expect(after).toBeGreaterThan(0.95);
    expect(after).toBeLessThan(1.3);
    expect(files()).toEqual([{ piece: moment, loud: expect.closeTo(FULL, 2), second: expect.closeTo(door, 0) }]);
    // What was there goes, and under it there is only a little.
    await pass(7);
    expect(loudness()).toBeLessThan(-35);
    await pass(long - 7.5);
    expect(names()).toEqual([moment]);
    expect(loudness()).toBeGreaterThan(HEARD);
    await pass(1);
    expect([names(), kept()]).toEqual([[], 0]);
    expect(await playsIn(120)).toEqual([]);
    expect([page.passages, page.decoded, ground.wanted]).toEqual([[moment], [moment], 1]);
  });

  it('in the first seconds of a visit, before the tones are here: the passage comes all the same, and they come under it', async () => {
    for (const late of [1, 3, 12]) {
      ground.comes = () => new Promise((here) => setTimeout(here, late * 1000));
      now(universe(2, { consolidation: 1, consolidationReady: true }));
      page.play.tapped();
      await pass(0.5);
      now(upTo(3));
      expect(await comes(3), `tones after ${late} s`).toBeLessThan(1.4);
      expect(files()[0].second).toBeCloseTo(158.5, 0);
      await pass(81);
      expect(names()).toEqual([]);
      expect(loudness()).toBeGreaterThan(HEARD);
      closePage();
      await openPage('ground', universe(3));
    }
  });

  it('without its passage is as quiet as ever: the ground goes on', async () => {
    page.passageComes = offline;
    await visit(universe(2));
    const { sung } = ground.kits[0], letGo = () => sung.filter(({ gone }) => gone).length, before = letGo();
    now(upTo(3));
    await pass(10);
    expect([letGo(), names(), ground.wanted]).toEqual([before, [], 1]);
  });

  it.each<[string, () => void]>([
    ['at a jump over several tiers', () => now(universe(5))],
    ['at a jump to the end of the next tier', () => now(universe(4, { consolidation: 1, consolidationReady: true }))],
    ['in another universe', () => now(upTo(4, { sessionStart: 3 }))],
    ['in a tier that the dev panel only shows', () => page.game.storeApi.setState({ forcedTier: 4 })],
    ['while the dev panel shows another tier', () => {
      page.game.storeApi.setState({ forcedTier: 2 });
      now(upTo(4));
    }],
    ['while the music is off, nor when it is turned on again', () => {
      page.game.storeApi.setState({ musicVolume: 0 });
      now(upTo(4));
      now(universe(4));
      setTimeout(() => page.game.storeApi.setState({ musicVolume: 0.6 }), 5000);
    }],
  ])('none %s', async (_, what) => {
    await visit(universe(3));
    what();
    expect(await playsIn(30)).toEqual([]);
    expect(page.decoded).toEqual([]);
  });

  it('none if today\'s pieces were chosen', async () => {
    closePage();
    await openPage('pieces', NEW);
    page.play.tapped();
    await pass(20);
    now(upTo(2));
    expect(await playsIn(20)).toEqual(['space']);
    expect(page.passages).toEqual([]);
  });

  it('while its passage was still on its way: another universe does not hear it', async () => {
    await visit(universe(2));
    page.passageComes = () => new Promise((here) => setTimeout(here, 4000));
    now(upTo(3));
    await pass(1);
    now(universe(3, { sessionStart: 9 }));
    expect(await playsIn(20)).toEqual([]);
  });

  it('while another passage still plays: that one goes, and the new one begins within six seconds', async () => {
    await visit(universe(2));
    now(upTo(3));
    await pass(30);
    now(upTo(4));
    await pass(2.5);
    expect(files()).toEqual([{ piece: 'T3', loud: expect.closeTo(FULL / 2, 1), second: expect.anything() }]);
    await pass(3);
    expect(files()).toEqual([{ piece: 'T4', loud: expect.closeTo(FULL, 2), second: expect.closeTo(238, 0) }]);
    expect(kept()).toBe(1);
  });

  it.each<[string, Partial<EngineSnapshot>]>([['another universe', universe(3, { sessionStart: 9 })], ['a jump over several tiers', universe(6)], ['a jump back', universe(1)]])('its passage goes within five seconds with %s', async (_, other) => {
    await visit(universe(2));
    now(upTo(3));
    await pass(20);
    now(other);
    await pass(1);
    expect(page.play.says().passage).toEqual({ moment: 'T3', doing: 'goes' });
    await pass(4.2);
    expect([names(), kept()]).toEqual([[], 0]);
    expect(loudness()).toBeGreaterThan(HEARD);
  });

  it('on a slow line, as the first thing one does: its passage is waited for, and the tones come meanwhile', async () => {
    page.passageComes = () => new Promise((here) => setTimeout(here, 21_000));
    ground.comes = () => new Promise((here) => setTimeout(here, 9000));
    now(universe(4, { consolidation: 1, consolidationReady: true }));
    page.play.tapped();
    await pass(0.3);
    now(upTo(5));
    expect(await comes()).toBeCloseTo(21, 0);
    expect(files()).toEqual([{ piece: 'T5', loud: expect.any(Number), second: expect.closeTo(77.3, 0) }]);
    expect(page.passages).toEqual(['T5']);
  });

  it('is not waited for longer than half a minute', async () => {
    page.passageComes = () => new Promise(() => {});
    await visit(universe(2));
    now(upTo(3));
    await pass(29);
    expect(page.passages).toEqual(['T3']);
    await pass(2);
    expect([page.passages, page.play.says().passage]).toEqual([['T3', 'not T3'], null]);
  });

  it('is fetched ahead only when the first tones are here, for they share the line', async () => {
    ground.comes = () => new Promise((here) => setTimeout(here, 5000));
    now(universe(2, { consolidation: 1, consolidationReady: true }));
    page.play.tapped();
    const word = setInterval(() => now(universe(2, { consolidation: 1, consolidationReady: true })), 250);
    await pass(4.9);
    expect(page.passages).toEqual([]);
    await pass(0.5);
    expect(page.passages).toEqual(['T3']);
    clearInterval(word);
  });

  it('waits while the page is hidden, and goes on where it was', async () => {
    await visit(universe(2));
    now(upTo(3));
    await pass(20);
    const [{ second }] = files();
    show('hidden');
    await pass(3600);
    show('visible');
    await pass(3);
    expect(files()).toEqual([{ piece: 'T3', loud: expect.closeTo(FULL, 1), second: expect.closeTo(second + 3.3, 0) }]);
  });
});

describe('a move of T6', () => {
  it('the arrival: fetched once, at Consolidate, and begun when the view has come to rest', async () => {
    await visit(universe(5));
    now(universe(5, { consolidation: 1, consolidationReady: true }));
    await pass(5);
    now(upTo(6));
    now(universe(6));
    await pass(0.3); // Its scene is coming in.
    await move('arrival');
    expect([page.passages, page.decoded, names()]).toEqual([['T6'], [], []]);
    expect(await comes()).toBeCloseTo(1.5, 0);
    expect(files()[0].second).toBeCloseTo(0, 0);
    expect(loudness()).toBeLessThan(NOTHING);
    await pass(87.5);
    expect(loudness()).toBeGreaterThan(HEARD);
    expect(await playsIn(60)).toEqual([]);
  });

  it('the crossing: fetched once, however often Andromeda comes within reach and is not bought, and begun 16 seconds after it', async () => {
    await visit(universe(6));
    for (let i = 0; i < 3; i++) for (const affordable of [['Andromeda'], []]) {
      now(universe(6, { affordable }));
      await pass(1);
    }
    now(universe(6, ANDROMEDA));
    await move('crossing');
    expect([page.passages, names()]).toEqual([['Andromeda'], []]);
    await pass(15.5);
    expect([names(), loudness() < NOTHING, page.play.says().passage]).toEqual([[], true, { moment: 'Andromeda', doing: 'comes' }]);
    expect(await comes()).toBeLessThan(1);
    await pass(5);
    expect(files()).toEqual([{ piece: 'Andromeda', loud: expect.closeTo(FULL, 2), second: expect.closeTo(94.9, 0) }]);
  });

  it('that is cut off brings none, and one that begins again and comes to its end does', async () => {
    await visit(universe(6));
    await move('arrival', { seconds: 10 });
    page.moves.end();
    expect(await playsIn(14)).toEqual([]);
    expect(loudness()).toBeGreaterThan(HEARD);
    await move('arrival', { from: 30 });
    expect(await comes()).toBeCloseTo(1.5, 0);
    expect(names()).toEqual(['T6']);
  });

  it('makes a passage go that still plays', async () => {
    await visit(universe(4));
    now(upTo(5));
    await pass(20);
    now(upTo(6));
    page.moves.begin('arrival');
    await pass(3);
    expect(files()[0].loud).toBeLessThan(0.3 * FULL);
    await pass(3.2);
    expect([names(), kept()]).toEqual([[], 0]);
  });

  it.each<['arrival' | 'crossing', Moment, Partial<EngineSnapshot>]>([['arrival', 'T6', {}], ['crossing', 'Andromeda', ANDROMEDA]])('the %s, begun again on a later visit and only watched: its passage comes with the first touch after it, once', async (name, moment, more) => {
    now(universe(6, more));
    await move(name);
    await pass(40);
    expect(page.passages).toEqual([]);
    page.play.tapped();
    expect(await comes(3)).toBeLessThan(0.4);
    expect(names()).toEqual([moment]);
    await pass(400);
    page.game.storeApi.setState({ musicVolume: 0 });
    await pass(1);
    page.game.storeApi.setState({ musicVolume: 0.6 });
    expect(await playsIn(20)).toEqual([]);
  });

  it('that was watched with the sound turned off brings none when that is turned on', async () => {
    page.game.storeApi.setState({ musicVolume: 0, tapVolume: 0 });
    now(universe(6));
    await move('arrival');
    page.play.tapped();
    await pass(30);
    page.game.storeApi.setState({ musicVolume: 0.6 });
    expect(await playsIn(20)).toEqual([]);
  });

  it('that was cut off while nobody had touched anything brings none', async () => {
    now(universe(6));
    await move('arrival', { seconds: 10 });
    page.moves.end();
    page.play.tapped();
    expect(await playsIn(20)).toEqual([]);
  });

  it('has its passage also if the first touch comes in the middle of it', async () => {
    now(universe(6));
    await move('arrival', { seconds: 10 });
    page.play.tapped();
    await move('arrival', { from: 10 });
    expect(await comes()).toBeCloseTo(1.5, 0);
  });

  describe('the slider of the music, let go in the seconds after the crossing', () => {
    beforeEach(async () => {
      await visit(universe(6, ANDROMEDA));
      await move('crossing', { from: 15 });
      await pass(5);
      page.passageComes = offline; // The line is gone, and that does not matter any more.
    });
    it('brings the passage that lies ready at once, which is neither fetched nor decoded again', async () => {
      page.play.letMusicBeHeard();
      expect(await comes(3)).toBeLessThan(0.3);
      expect(files()[0].second).toBeCloseTo(89.7, 0);
      expect([page.passages, page.decoded, kept()]).toEqual([['Andromeda'], ['Andromeda'], 1]);
      await pass(6);
      page.play.letMusicBeHeard(); // And not once more.
      await pass(10);
      expect(files()).toEqual([{ piece: 'Andromeda', loud: expect.closeTo(FULL, 2), second: expect.closeTo(106, 0) }]);
    });
  });
});

describe('the music turned off in a passage, and on again', () => {
  const volume = (musicVolume: number) => page.game.storeApi.setState({ musicVolume });
  beforeEach(async () => {
    now(NEW);
    page.play.tapped();
    await pass(10);
    now(universe(1));
  });

  it('it goes on where it would be by now, and the ground with it', async () => {
    volume(0);
    await pass(0.3);
    expect([names(), kept()]).toEqual([[], 0]);
    await pass(3);
    volume(0.6);
    expect(await comes(3)).toBeLessThan(0.4);
    expect(files()[0].second).toBeCloseTo(13.5, 0);
    await pass(63.5);
    expect(loudness()).toBeGreaterThan(HEARD);
    await pass(1);
    expect(names()).toEqual([]);
  });

  it('also if that happens again before it is back, and never are two decoded at once', async () => {
    let decoding = 0;
    const Real = OfflineAudioContext;
    vi.stubGlobal('OfflineAudioContext', class {
      async decodeAudioData(bytes: ArrayBuffer) {
        expect(++decoding).toBe(1);
        await new Promise((ready) => setTimeout(ready, 500));
        decoding--;
        return new Real(1, 1, 24000).decodeAudioData(bytes);
      }
    });
    for (let i = 0; i < 4; i++) {
      volume(0);
      await pass(0.1);
      volume(0.6);
      await pass(0.1);
    }
    expect(await comes(3)).toBeLessThan(1);
    await pass(1);
    expect(files()).toEqual([{ piece: 'T1', loud: expect.closeTo(FULL, 1), second: expect.closeTo(page.ctx.currentTime, 0) }]);
  });

  it.each<[string, Partial<EngineSnapshot>, Partial<EngineSnapshot>, Moment, number]>([
    ['the first touch', NEW, universe(1), 'T1', 0], ['an arrival', upTo(3), universe(3), 'T3', 158.5],
  ])('or if it was still on its way at %s: then it comes all the same, and from its beginning', async (_, moment, after, name, door) => {
    closePage();
    await openPage('ground', universe(2));
    if (name !== 'T1') await visit(universe(2));
    page.passageComes = () => new Promise((here) => setTimeout(here, 5000));
    now(moment);
    page.play.tapped();
    await pass(2);
    now(after);
    volume(0);
    await pass(0.5);
    volume(0.6);
    await comes(8);
    expect(files()).toEqual([{ piece: name, loud: expect.any(Number), second: expect.closeTo(door, 0) }]);
  });

  it('a newer one that was already on its way comes instead of it, from its beginning', async () => {
    now(universe(1, { consolidation: 1 }));
    page.passageComes = () => new Promise((here) => setTimeout(here, 3000));
    now(upTo(2));
    await pass(1);
    now(universe(2));
    volume(0);
    await pass(0.5);
    volume(0.6);
    expect(await comes()).toBeCloseTo(3, 0);
    expect(files()).toEqual([{ piece: 'T2', loud: expect.any(Number), second: expect.closeTo(77.3, 0) }]);
  });

  it('a new tier is reached before it is back: the passage of that comes, and from its beginning', async () => {
    page.passageComes = () => new Promise((here) => setTimeout(here, 3000));
    volume(0);
    await pass(0.5);
    volume(0.6);
    await pass(1);
    now(upTo(2));
    expect(await comes()).toBeCloseTo(3, 0);
    expect(files()).toEqual([{ piece: 'T2', loud: expect.any(Number), second: expect.closeTo(77.3, 0) }]);
  });

  it('if it cannot be had any more, the ground begins as ever, and not in the middle', async () => {
    volume(0);
    await pass(20);
    page.passageComes = offline;
    volume(0.6);
    await pass(8);
    expect([names(), loudness() > HEARD]).toEqual([[], true]);
    // In the middle there would be several that should have begun long ago, and all of them in the same instant.
    const begins = ground.kits.at(-1)!.sung.map(({ tone }) => tone.at);
    expect(new Set(begins).size).toBe(begins.length);
  });

  it.each<[string, () => Promise<void>]>([
    ['it would be over', () => pass(70)],
    ['it would be all but over', () => pass(55)],
    ['the game has gone on to another tier', async () => now(upTo(2))],
    ['another universe is here', async () => now(universe(1, { sessionStart: 9 }))],
  ])('not if %s by then', async (_, what) => {
    volume(0);
    await what();
    volume(0.6);
    expect(await playsIn(10)).toEqual([]);
    expect(loudness()).toBeGreaterThan(HEARD);
  });
});

describe('if the tones fail while a passage plays', () => {
  it('it is not cut off, no other music begins over it, and the tones are tried again until they are here', async () => {
    let tries = 0;
    ground.comes = async () => { if (++tries < 4) throw new Error('offline'); };
    now(NEW);
    page.play.tapped();
    await pass(1);
    now(universe(1));
    expect(await playsIn(70)).toEqual(['T1']);
    expect(ground.wanted).toBe(4);
    await pass(8);
    expect([names(), page.fetched]).toEqual([[], 0]);
    expect(loudness()).toBeGreaterThan(HEARD);
    expect(page.play.says()).toMatchObject({ kind: 'ground', without: false });
  });

  it('and do not come at all: it plays to its end, and only then a piece begins', async () => {
    ground.comes = offline;
    now(NEW);
    page.play.tapped();
    expect(await playsIn(77)).toEqual(['T1']);
    expect([page.fetched, page.play.says().without]).toEqual([0, false]);
    await pass(2);
    expect(names()).toEqual(['space']);
    expect(page.play.says()).toMatchObject({ kind: 'pieces', without: true });
  });

  it('because their Worker has died: what lies ready is heard, another Worker comes, and the ground stands under the end', async () => {
    await visit(universe(2));
    now(upTo(3));
    await pass(20);
    ground.kits[0].breaks = 2;
    ground.kits[0].dies();
    await pass(1);
    expect([names(), ground.kits[0].ended, ground.wanted, page.play.says().breaks]).toEqual([['T3'], false, 1, 2]);
    await pass(10);
    expect([names(), ground.kits[0].ended, ground.wanted]).toEqual([['T3'], true, 2]);
    await pass(48.5);
    expect(names()).toEqual(['T3']);
    expect(loudness([ground.kits[1]])).toBeGreaterThan(HEARD);
    expect(page.fetched).toBe(0);
  });

  it('coming back to the page then begins no other music over it', async () => {
    ground.comes = offline;
    now(NEW);
    page.play.tapped();
    await pass(15);
    show('hidden');
    await pass(5);
    show('visible');
    await pass(3);
    expect(files()).toEqual([{ piece: 'T1', loud: expect.closeTo(FULL, 1), second: expect.closeTo(18.2, 0) }]);
    expect(await playsIn(40)).toEqual(['T1']);
  });

  it('the dev panel can still change to today\'s music: the passage goes softly and not at once', async () => {
    ground.comes = offline;
    now(NEW);
    page.play.tapped();
    await pass(20);
    page.game.storeApi.setState({ musicKind: 'pieces' });
    await pass(2.5);
    expect(files().find(({ piece }) => piece === 'T1')!.loud).toBeCloseTo(FULL / 2, 1);
    await pass(4);
    expect(names()).toEqual(['space']);
  });
});

describe('the flight to the black hole', () => {
  const fly = (stage: 'in' | 'there' | 'out' | null, lasts = 0) => page.flight.useFlight.setState({ stage, ...(lasts && { lasts }) });
  /** How much of the ground gets to the loudspeaker, 1 as ever. */
  const share = () => throughTo(ground.kits.at(-1)!.out) / whole;
  let whole = 1;
  beforeEach(async () => {
    await visit(universe(5));
    whole = throughTo(ground.kits[0].out);
  });

  it('the ground sinks on the way in, one deep glass stands before the hole, and it grows back with the view', async () => {
    fly('in', 13);
    await pass(5);
    expect(share()).toBeCloseTo(0.5, 1);
    expect(page.play.says().doing).toBe('waits');
    await pass(5);
    expect(share()).toBeCloseTo(0, 5);
    expect(glass.rub).not.toHaveBeenCalled();
    await pass(1.4);
    fly('there');
    expect(glass.rub.mock.calls).toEqual([[expect.objectContaining({ pitch: 'C3' })]]);
    await pass(6.6);
    expect(share()).toBeCloseTo(0, 5);
    fly('out', 9);
    await pass(4.5);
    expect(share()).toBeCloseTo(0.5, 1);
    fly(null);
    await pass(4.6);
    expect(share()).toBeCloseTo(1, 5);
    expect(glass.rub).toHaveBeenCalledTimes(1);
    expect(ground.wanted).toBe(1);
  });

  it('comes back in the time the view takes if a tap turns it round, also before it was there, and then there was no glass', async () => {
    fly('in', 13);
    await pass(4);
    const before = share();
    fly('out', 3);
    await pass(1.5);
    expect(share()).toBeCloseTo((1 + before) / 2, 1);
    fly(null);
    await pass(1.6);
    expect(share()).toBeCloseTo(1, 5);
    expect(glass.rub).not.toHaveBeenCalled();
  });

  it('with less movement it does the same in less time', async () => {
    fly('in', 1.8);
    await pass(1.45);
    expect(share()).toBeCloseTo(0, 5);
    fly('there');
    fly('out', 1.8);
    await pass(1.9);
    expect(share()).toBeCloseTo(1, 5);
    expect(glass.rub).toHaveBeenCalledTimes(1);
  });

  it('comes back also if the flight is over all at once', async () => {
    for (const stage of ['in', 'there'] as const) {
      fly(stage, 13);
      await pass(12);
      fly(null);
      await pass(2.1);
      expect(share()).toBeCloseTo(1, 5);
    }
  });

  it('that is over all at once because a move of T6 begins: the music stays away', async () => {
    fly('in', 13);
    await pass(3);
    now(upTo(6));
    page.moves.begin('arrival');
    await pass(0.1);
    fly(null);
    await pass(2.5);
    expect(share()).toBeLessThan(0.5);
    await pass(4);
    expect(loudness()).toBeLessThan(NOTHING);
  });

  it('there is no glass while the page is hidden, nor while the pieces play because the tones cannot be had', async () => {
    fly('in', 13);
    show('hidden');
    await pass(1);
    fly('there');
    fly(null);
    show('visible');
    await pass(3);
    ground.comes = offline;
    ground.kits[0].dies();
    await pass(20);
    expect(page.play.says().without).toBe(true);
    show('hidden');
    await pass(1);
    ground.comes = () => new Promise(() => {});
    show('visible');
    await pass(0.5); // And now they are tried again.
    fly('in', 13);
    fly('there');
    expect(glass.rub).not.toHaveBeenCalled();
  });

  it('is music again after it, for meanwhile it does not rest', async () => {
    for (let i = 0; i < 60; i++) {
      await pass(21);
      fly('in', 13);
      await pass(13);
      fly('there');
      await pass(5);
      fly('out', 9);
      await pass(9.5);
      fly(null);
      // At most it is just between two breaths.
      let silent = 0;
      for (; loudness() < HEARD; silent += 0.5) await pass(0.5);
      expect(silent).toBeLessThanOrEqual(1);
    }
  });

  it('hidden on the way, it stands still and goes on from there', async () => {
    fly('in', 13);
    await pass(4);
    const before = share();
    show('hidden');
    await pass(600);
    show('visible');
    await pass(3.5);
    expect(share()).toBeCloseTo(before - 3.8 / 9.75, 1);
    await pass(3);
    expect(share()).toBeCloseTo(0, 5);
  });

  it('a passage sinks and comes back with it', async () => {
    now(upTo(5, { currentTier: 5 }));
    await visit(universe(4), 1);
    now(upTo(5));
    await pass(20);
    fly('in', 13);
    await pass(10);
    expect(files()).toEqual([]);
    fly('there');
    await pass(5);
    fly('out', 9);
    await pass(9.1);
    expect(files()).toEqual([{ piece: 'T5', loud: expect.closeTo(FULL, 2), second: expect.closeTo(77.3 + 43, 0) }]);
  });

  it('begun again on a later visit, and the first touch comes on the way: the ground is there only with the way back', async () => {
    closePage();
    await openPage('ground', universe(5));
    fly('in', 13);
    page.play.tapped();
    await pass(8);
    expect(loudness()).toBeLessThan(NOTHING);
    fly('there');
    expect(glass.rub).toHaveBeenCalledTimes(1);
    fly('out', 9);
    await pass(9.1);
    expect(loudness()).toBeGreaterThan(HEARD);
  });

  it('with today\'s music nothing changes', async () => {
    page.game.storeApi.setState({ musicKind: 'pieces' });
    await pass(10);
    fly('in', 13);
    await pass(12);
    fly('there');
    await pass(2);
    expect(files()).toEqual([{ piece: 'space', loud: expect.closeTo(FULL, 2), second: expect.anything() }]);
    expect(glass.rub).not.toHaveBeenCalled();
  });
});

describe('how loud the ground is, with the sliders of the dev panel', () => {
  it('changes within two seconds on what sounds, and never a passage', async () => {
    await visit(universe(1));
    const { LOUDNESS } = await import('../../sound/ground/loudness'), before = throughTo(ground.kits[0].out), dB = () => 20 * Math.log10(throughTo(ground.kits[0].out) / before);
    LOUDNESS.t1 = 8;
    await pass(1.5);
    expect(dB()).toBeCloseTo(3, 5);
    LOUDNESS.t1 = 0;
    await pass(1.5);
    expect(dB()).toBeCloseTo(-5, 5);
    now(upTo(2));
    await pass(5);
    expect(files()).toEqual([{ piece: 'T2', loud: expect.closeTo(FULL, 2), second: expect.anything() }]);
  });

  it('a swell is heard in the tones that come from then on', async () => {
    const tones = async (swells: number) => {
      closePage();
      await openPage('ground', universe(4));
      const { LOUDNESS } = await import('../../sound/ground/loudness');
      page.play.tapped();
      await pass(20);
      const from = page.ctx.currentTime;
      LOUDNESS.swells = swells;
      await pass(60);
      return ground.kits[0].sung.map(({ tone }) => ({ at: tone.at - from, db: tone.db }));
    };
    const none = await tones(0), usual = await tones(1.4), strong = await tones(4);
    strong.forEach(({ at, db }, i) => {
      // What had been handed on already, 8 seconds ahead, stays as it was.
      if (at < 7) expect(db).toBe(usual[i].db);
      else if (at > 9) expect((db - none[i].db) / (usual[i].db - none[i].db)).toBeCloseTo(4 / 1.4, 6);
    });
    expect(strong.filter(({ at }) => at > 9).length).toBeGreaterThan(5);
  });
});
