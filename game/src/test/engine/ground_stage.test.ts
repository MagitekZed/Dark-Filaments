// src/test/engine/ground_stage.test.ts — the page's side of the ground's sound (sound/ground/stage.ts) with a Worker beside
// it that calculates the real thing: what is heard is the same as if all had been known from the beginning and calculated in
// one go, whatever comes when, and nothing clicks where that cannot be.

/// <reference lib="dom" />
/// <reference types="vite/client" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RawLoop } from '../../sound/ground/calculate';
import { AHEAD, ready, type Kit, type Stage, type Voice } from '../../sound/ground/stage';
import { fetchTones } from '../../sound/ground/tones';
import { atLeisure, Beside, Ears, net, settled, toneAt, type Told } from './groundAudio';

/** Twice twelve thousand: all of the calculation is needed, and it is soon done. */
const RATE = 24000;
/** The clock goes on by a hundredth of a second, and every quarter the score is asked. */
const STEP = RATE / 100, TICK = 25;

let ctx: Ears, worker: Beside, kit: Kit, stage: Stage, loops: RawLoop[], broken: number;
/** All tones, in the order of their beginnings, and what has been told of them. */
let score: Array<Told & { voice?: Voice }>, steps: number;

beforeEach(async () => {
  vi.stubGlobal('Worker', Beside);
  vi.stubGlobal('fetch', net.fetch);
  vi.stubGlobal('OfflineAudioContext', net.Decoder);
  net.comes = () => true;
  Beside.all = [];
  Beside.speed = Infinity;
  loops = [];
  await fetchTones((loop) => loops.push(loop), new AbortController().signal);
  ctx = new Ears(RATE);
  score = [];
  steps = broken = 0;
  kit = await ready(ctx as unknown as BaseAudioContext, { broken: () => broken++ });
  for (let i = 0; i < 30; i++) await settled(); // All the others are here, too.
  worker = Beside.all[0];
  stage = kit.makeRoom(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode);
});
afterEach(() => vi.unstubAllGlobals());

function ask(): void {
  const known = ctx.currentTime + AHEAD;
  for (const one of score) if (!one.voice && one.tone.at < known) one.voice = kit.play(ctx as unknown as BaseAudioContext, stage, one.tone);
  stage.tick(known);
}
/** So many seconds pass. `held`: the page stands still, and only what is planned goes on. */
async function pass(seconds: number, held = false): Promise<void> {
  for (let i = Math.round(seconds * 100); i > 0; i--) {
    if (!held && steps % TICK === 0) ask();
    await settled();
    worker.work(0.01);
    if (!held) worker.deliver();
    ctx.run(STEP);
    steps++;
  }
}
/** This tone goes now, as soon as can be. */
function cut(one: Told & { voice?: Voice }, seconds: number): void {
  one.cut = { at: ctx.currentTime + stage.delay, seconds };
  one.voice!.fade(ctx.currentTime, seconds);
}
/** The strongest difference between what was heard and what it should be, against the strongest of all. Between two seconds. */
function off(from = 0, to = Infinity): number {
  const should = atLeisure(RATE, loops, score, ctx.heard.length);
  let most = 0, worst = 0;
  should.forEach((v, n) => {
    most = Math.max(most, Math.abs(v));
    if (n >= from * RATE && n < to * RATE) worst = Math.max(worst, Math.abs(v - ctx.heard[n]));
  });
  expect(most).toBeGreaterThan(0.01);
  return worst / most;
}
/** The sharpest bend in the wave. A click is far sharper than any tone. */
const sharpest = (x: ArrayLike<number>) => Array.from(x).reduce((most, v, i) => Math.max(most, i < 3 ? 0 : Math.abs(v - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3])), 0);
const clicks = () => sharpest(ctx.heard) / sharpest(atLeisure(RATE, loops, score.map(({ tone }) => ({ tone })), ctx.heard.length));

const SOME = [toneAt(0.4, { midi: 48, stand: 9 }), toneAt(1.1, { midi: 63, pan: -0.5 }), toneAt(3, { midi: 67, layer: 'far', rings: true, swell: 0.1, stand: 0, fade: 6 }), toneAt(6, { midi: 55 }), toneAt(7.5, { midi: 72, pan: 0.6 }), toneAt(11, { midi: 60, stand: 6 })];

describe('what is heard', () => {
  beforeEach(() => void (score = SOME.map((tone) => ({ tone }))));

  it('is what was calculated, without a seam', async () => {
    await pass(9);
    expect(off()).toBeLessThan(1e-6);
    expect(stage.breaks).toBe(0);
    expect(stage.ready).toBeGreaterThan(AHEAD - 1);
  });

  it('goes on while the page is held for five seconds', async () => {
    await pass(2);
    await pass(5, true);
    expect(stage.ready).toBeGreaterThan(1.5);
    await pass(3);
    expect(off()).toBeLessThan(1e-6);
    expect(stage.breaks).toBe(0);
  });

  it('sinks if the page is held for too long, comes back softly, and counts it once', async () => {
    await pass(2);
    await pass(9.7, true);
    expect(stage.ready).toBe(0);
    expect(ctx.heard.slice(-RATE / 10).every((v) => v === 0)).toBe(true);
    await pass(3);
    expect(stage.breaks).toBe(1);
    expect(ctx.heard.slice(-RATE).some((v) => Math.abs(v) > 0.005)).toBe(true);
    expect(clicks()).toBeLessThan(1.2);
  });

  it('is not a break if nothing would have sounded', async () => {
    score = [{ tone: toneAt(0.5, { stand: 0, fade: 1 }) }, { tone: toneAt(40) }];
    await pass(20);
    await pass(10, true);
    await pass(12);
    expect(stage.breaks).toBe(0);
    expect(ctx.heard.slice(-RATE / 4).some((v) => Math.abs(v) > 0.005)).toBe(true);
  });
});

describe('a change', () => {
  beforeEach(() => void (score = SOME.map((tone) => ({ tone }))));

  it('of a tone that sounds is heard within a fifth of a second, and changes nothing before', async () => {
    await pass(3);
    cut(score[0], 0.5);
    expect(stage.delay).toBeLessThan(0.2);
    expect(score[0].voice!.ends).toBeCloseTo(3 + stage.delay + 0.5, 6);
    await pass(5);
    expect(off()).toBeLessThan(1e-6);
    expect(stage.breaks).toBe(0);
  });

  it('can come many times in a moment, and while the last one is still being calculated', async () => {
    Beside.speed = 400;
    await pass(2.5);
    cut(score[0], 0.5);
    await pass(0.03);
    cut(score[1], 1);
    await pass(0.01);
    cut(score[2], 0.3);
    await pass(5);
    expect(off()).toBeLessThan(1e-6);
  });

  it('is never planned for a time that a slow loudspeaker has already asked for', async () => {
    ctx.baseLatency = 0.2;
    await pass(3);
    cut(score[0], 0.5);
    await pass(1);
    expect(ctx.ahead).toBeGreaterThan(0.2);
    expect(stage.breaks).toBe(0);
  });

  it('keeps a tone that has not begun from sounding at all', async () => {
    await pass(4);
    score[4].voice!.fade(ctx.currentTime, 1);
    expect(score[4].voice!.ends).toBeLessThan(score[4].tone.at);
    score.splice(4, 1);
    await pass(6);
    expect(off()).toBeLessThan(1e-6);
  });

  it('never makes a tone longer', async () => {
    await pass(1);
    const { voice, tone } = score[0];
    voice!.fade(tone.ends - 1, 5);
    expect(voice!.ends).toBe(tone.ends);
    await pass(3);
    expect(off()).toBeLessThan(1e-6);
  });

  it('can be a new tone: it begins as soon as anything can', async () => {
    await pass(3);
    const answer: Told & { voice?: Voice } = { tone: toneAt(ctx.currentTime, { midi: 75, layer: 'far', rings: true, swell: 0.3, stand: 0, fade: 5 }) }, late = stage.delay;
    answer.voice = kit.play(ctx as unknown as BaseAudioContext, stage, answer.tone);
    expect(answer.voice.ends).toBeCloseTo(answer.tone.ends + late, 6);
    answer.tone = { ...answer.tone, at: answer.tone.at + late, ends: answer.tone.ends + late };
    score.push(answer);
    await pass(5);
    // The Worker was told of it last, and the order in which tones are added up is worth a rounding.
    expect(off()).toBeLessThan(1e-6);
  });

  it('does not click where the Worker is as slow as an old phone, and is put off until it can be ready', async () => {
    Beside.speed = 50; // A third of a second for all that lies ahead.
    await pass(3);
    const before = stage.delay;
    score[0].voice!.fade(ctx.currentTime, 0.3);
    await pass(2);
    expect(stage.delay).toBeGreaterThan(before + 0.1);
    cut(score[3], 0.4); // Nothing of it before second 6: it never sounds.
    await pass(1);
    score[1].voice!.fade(ctx.currentTime, 0.3);
    await pass(3);
    expect(clicks()).toBeLessThan(1.2);
    expect(stage.breaks).toBe(0);
  });

  it('may be anything at any time', async () => {
    let seed = 7;
    const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    score = Array.from({ length: 24 }, (_, i) => ({ tone: toneAt(0.4 + i * 0.9, { midi: 45 + Math.floor(roll() * 30), swell: 0.2 + roll(), stand: 5 * roll(), fade: 0.5 + 3 * roll(), grain: roll(), pan: roll() - 0.5 }) }));
    Beside.speed = 1000;
    while (ctx.currentTime < 20) {
      // Held, but not before what was changed last has come.
      await pass(roll() < 0.4 ? 0.02 : stage.delay);
      if (steps % 3 === 0) await pass(stage.delay).then(() => pass(1.5 * roll(), true));
      const sounding = score.filter((one) => one.voice && !one.cut && one.tone.at < ctx.currentTime && one.voice.ends > ctx.currentTime + 1);
      if (sounding.length && roll() < 0.7) cut(sounding[Math.floor(roll() * sounding.length)], 0.1 + 0.8 * roll());
    }
    await pass(1);
    expect(off()).toBeLessThan(1e-5);
    expect(stage.breaks).toBe(0);
  });
});

describe('the clock', () => {
  it('stands still: nothing runs ahead, and it goes on where it was', async () => {
    score = SOME.map((tone) => ({ tone }));
    await pass(2);
    ask();
    await settled();
    worker.work(1);
    worker.deliver();
    const { made } = worker, { ready } = stage;
    for (let i = 0; i < 400; i++) {
      ask();
      await settled();
      worker.work(1);
      worker.deliver();
    }
    expect(worker.made).toBe(made);
    expect(stage.ready).toBe(ready);
    await pass(4);
    expect(off()).toBeLessThan(1e-6);
  });

  it('settled() waits for all that was said', async () => {
    kit.play(ctx as unknown as BaseAudioContext, stage, toneAt(1));
    stage.tick(4);
    let is = false;
    void stage.settled().then(() => (is = true));
    await settled();
    expect(is).toBe(false);
    worker.work(1);
    worker.deliver();
    await settled();
    expect(is).toBe(true);
    expect(stage.ready).toBeGreaterThan(3);
  });
});

describe('the Worker', () => {
  it('tells once that it has died, and what is ready is still heard', async () => {
    score = SOME.map((tone) => ({ tone }));
    await pass(1);
    worker.onerror!(new Error('out of memory'));
    worker.onerror!(new Error('again'));
    expect(broken).toBe(1);
    expect(worker.ended).toBe(true);
    await pass(12);
    expect(off(0, 7)).toBeLessThan(1e-6);
    expect(clicks()).toBeLessThan(1.2);
    expect(broken).toBe(1);
  });

  it('is missed if it says nothing any more', async () => {
    score = SOME.map((tone) => ({ tone }));
    await pass(1);
    worker.gone = true;
    await pass(4);
    expect(broken).toBe(0);
    for (let i = 0; i < 40 && !broken; i++) await pass(0.1);
    expect(broken).toBe(1);
    // So long it can go, and no longer (ground.ts).
    expect(stage.ready).toBeGreaterThan(1.5);
    expect(stage.ready).toBeLessThan(4);
  });

  it('is not missed while the page is held, or while the clock stands still', async () => {
    score = SOME.map((tone) => ({ tone }));
    await pass(1);
    await pass(15, true);
    for (let i = 0; i < 40; i++) {
      ask();
      await settled();
    }
    await pass(1);
    expect(broken).toBe(0);
  });

  it('ends for good', async () => {
    score = SOME.map((tone) => ({ tone }));
    await pass(3);
    kit.end();
    expect(worker.ended).toBe(true);
    ctx.run(RATE / 10);
    expect(ctx.sources.size).toBe(0);
    await pass(1);
    expect(ctx.heard.slice(-RATE).every((v) => v === 0)).toBe(true);
    expect(broken).toBe(0);
  });

  it('ends, and the loops that are still to come are not fetched any more', async () => {
    net.asked = [];
    let here = () => {};
    vi.stubGlobal('fetch', async (url: string) => {
      const answer = net.fetch(url);
      if (net.asked.length > 9) await new Promise<void>((go) => (here = go));
      return answer;
    });
    const other = await ready(ctx as unknown as BaseAudioContext);
    for (let i = 0; i < 30; i++) await settled();
    expect(net.asked).toHaveLength(10);
    other.end();
    here();
    for (let i = 0; i < 30; i++) await settled();
    expect(net.asked).toHaveLength(10);
  });

  it('may not be there at all', async () => {
    vi.stubGlobal('Worker', class { constructor() { throw new Error('not here'); } });
    await expect(ready(ctx as unknown as BaseAudioContext)).rejects.toThrow('not here');
  });

  it('may fail before the loops are here', async () => {
    net.comes = (name) => name !== 'Eb4';
    const waits = ready(ctx as unknown as BaseAudioContext), its = Beside.all.at(-1)!;
    its.onerror!(new Error('no such file'));
    await expect(waits).rejects.toThrow('no such file');
    expect(its.ended).toBe(true);
  });
});
