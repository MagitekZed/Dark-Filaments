// src/test/engine/ground_passage.test.ts — the player of one passage (sound/ground/passage.ts): when it is fetched and decoded, what is heard
// at which second and how loud, that nothing jumps and that nothing is kept. The audio clock is turned by hand (audioClock.ts).

// Only for the names of the browser's audio types; these tests run without a browser.
/// <reference lib="dom" />

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { Clock, Gain, type Node } from './audioClock';
import { PIECES } from '../../sound/ground/harmony';
import { PASSAGES, type Moment } from '../../sound/ground/moments';
import { BEGINS, Passages, type Files } from '../../sound/ground/passage';
import { compose, type Passage } from '../../sound/ground/score';

/** The clock, and it notes all that is played. */
class Listening extends Clock {
  state = 'running';
  played: Array<{ buffer: { moment: Moment } | null; second: number; begins: number; ends: number; into: Node | null }> = [];
  override createBufferSource() {
    const source = super.createBufferSource();
    this.played.push(source as never);
    return source;
  }
  /** What is heard now: which, how loud, and at which second of its piece. */
  sounds() {
    const t = this.currentTime;
    return this.played.filter(({ buffer, begins, ends }) => buffer && begins <= t && t < ends).map(({ buffer, begins, second, into }) => {
      let loud = 1, node = into;
      for (; node && node !== this.destination; node = node.into) if (node instanceof Gain) loud *= node.gain.value;
      return { moment: buffer!.moment, loud: node ? loud : 0, second: second + t - begins + BEGINS[buffer!.moment] };
    });
  }
  /** So many of them are kept in memory. */
  get kept() { return this.played.filter(({ buffer }) => buffer).length; }
}

let clock: Listening, passages: Passages;
/** Everything that was fetched and decoded, in order, and how many are being decoded. */
let done: string[], decoding: number;
/** What the net, and the decoder, do with the next ones. Without this they bring them at once. */
let net: Array<Promise<void>>, decoder: Array<Promise<void>>;
/** What ready() has said. */
let said: Array<[Moment, boolean]>;
beforeEach(() => {
  clock = new Listening();
  done = [];
  said = [];
  net = [];
  decoder = [];
  decoding = 0;
  const files: Files = {
    async fetch(moment, signal) {
      done.push(`fetch ${moment}`);
      signal.addEventListener('abort', () => done.push(`forget ${moment}`));
      await Promise.race([net.shift(), new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('aborted'))))]);
      return moment as unknown as ArrayBuffer;
    },
    async decode(bytes) {
      done.push(`decode ${bytes as unknown as Moment}`);
      expect(++decoding).toBe(1);
      await decoder.shift();
      decoding--;
      return { moment: bytes } as unknown as AudioBuffer;
    },
  };
  passages = new Passages(clock as unknown as BaseAudioContext, clock.destination as unknown as AudioNode, files);
});
const offline = () => {
  const no = Promise.reject(new Error('offline'));
  no.catch(() => {});
  return no;
};
const slow = () => {
  let bring = () => {};
  net.push(new Promise((resolve) => (bring = resolve)));
  return () => bring();
};
/** As the ground asks for it: it begins `lead` seconds after it is here. */
function comes(moment: Moment, lead = 1, within = 8): Passage {
  const { piece, ...where } = PASSAGES[moment], passage = compose('u', 0).piece(piece, 0, { ...where, lead })!;
  passages.ready(moment, within, (here) => {
    said.push([moment, here]);
    if (here) passages.play(moment, passage, clock.currentTime);
  });
  return passage;
}

describe('a passage', () => {
  it('is fetched ahead, decoded only when its moment has come, played once from its door, and let go of', async () => {
    passages.want('T3');
    passages.want('T3');
    await clock.run(500);
    expect(done).toEqual(['fetch T3']);
    expect(passages.says()).toEqual({ moment: 'T3', doing: 'ahead' });
    comes('T3');
    expect(passages.says()).toEqual({ moment: 'T3', doing: 'comes' });
    await clock.run(0.9);
    expect(done).toEqual(['fetch T3', 'decode T3']);
    expect(clock.sounds()).toEqual([]);
    expect([passages.sounds, passages.says()]).toEqual([false, { moment: 'T3', doing: 'comes' }]);
    await clock.run(1.1);
    expect([passages.sounds, passages.says()]).toEqual([true, { moment: 'T3', doing: 'sounds' }]);
    expect(passages.now).toEqual({ moment: 'T3', from: 501, ends: expect.closeTo(580.1, 6) });
    expect(clock.sounds()).toEqual([{ moment: 'T3', loud: 1, second: expect.closeTo(159.5, 6) }]);
    await clock.run(73);
    expect(clock.sounds()[0].second).toBeCloseTo(232.5, 6);
    // On its way out, as the score says.
    expect(clock.sounds()[0].loud).toBeGreaterThan(0.4);
    expect(clock.sounds()[0].loud).toBeLessThan(0.8);
    await clock.run(5.05);
    expect(clock.sounds()[0].loud).toBeLessThan(0.02);
    await clock.run(0.1);
    expect([clock.sounds(), clock.kept, passages.sounds, passages.says()]).toEqual([[], 0, false, null]);
    expect(said).toEqual([['T3', true]]);
    await clock.run(1000);
    expect(done).toEqual(['fetch T3', 'decode T3']);
  });

  it('follows the levels of the score all the way', async () => {
    const { levels, start, stop } = comes('Andromeda', 0);
    await clock.run(0);
    const from = clock.currentTime;
    for (let t = 0.5; t < stop - start; t += 0.5) {
      await clock.run(0.5);
      const now = clock.currentTime - from, i = levels.findIndex(([at]) => at > now), [a, x] = levels[(i < 0 ? levels.length : i) - 1], [b, y] = levels[i] ?? [a + 1, x];
      expect(clock.sounds()[0].loud).toBeCloseTo(x + ((y - x) * (now - a)) / (b - a), 2);
    }
  });

  it('goes from any place in the time it is given, evenly, and is let go of', async () => {
    for (const second of [0.3, 1.01, 3, 40, 74]) {
      comes('Andromeda', 1);
      await clock.run(second);
      const [before] = clock.sounds();
      passages.fadeOut(2);
      let last = before?.loud ?? 0;
      for (let t = 0; t < 2.1; t += 0.01) {
        await clock.run(0.01);
        const loud = clock.sounds()[0]?.loud ?? 0;
        expect(Math.abs(loud - last)).toBeLessThan(0.012);
        last = loud;
      }
      expect([last, clock.kept, passages.sounds]).toEqual([0, 0, false]);
      await clock.run(300);
      expect(clock.sounds()).toEqual([]);
    }
  });

  it('gives way to another: the first has gone when the second begins, and never are two decoded at once', async () => {
    comes('T2');
    await clock.run(30);
    comes('T3', 5);
    await clock.run(2.5);
    expect(clock.sounds()).toEqual([{ moment: 'T2', loud: expect.closeTo(0.5, 1), second: expect.closeTo(108.8, 6) }]);
    expect(clock.kept).toBe(2);
    await clock.run(2.6);
    expect(clock.sounds().map(({ moment }) => moment)).toEqual(['T3']);
    expect(clock.kept).toBe(1);
    // Asked for in one breath: only the last one comes.
    comes('T4');
    comes('T5');
    comes('T6', 5);
    await clock.run(6);
    expect(clock.sounds()).toEqual([{ moment: 'T6', loud: 1, second: expect.closeTo(1, 6) }]);
    expect(said).toEqual([['T2', true], ['T3', true], ['T6', true]]);
  });

  it('waits while the clock stands still, and so does the patience for it', async () => {
    const bring = slow();
    comes('T2');
    await clock.run(7);
    // Hidden: nothing of this passes on the clock.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(said).toEqual([]);
    bring();
    await clock.run(2);
    expect(clock.sounds()[0].second).toBeCloseTo(78.3, 6);
    expect(said).toEqual([['T2', true]]);
  });

  it('that is only planned lies ready again when it is to come sooner, and is neither fetched nor decoded once more', async () => {
    expect(passages.takeBack()).toBeNull();
    const passage = comes('Andromeda', 16);
    await clock.run(5);
    expect(passages.now).toMatchObject({ moment: 'Andromeda', from: 16 });
    expect(passages.takeBack()).toBe('Andromeda');
    expect([passages.here, passages.now, clock.kept]).toEqual(['Andromeda', null, 0]);
    passages.play('Andromeda', { ...passage, start: 0, stop: passage.stop - passage.start, levels: passage.levels.map(([at, level]) => [at - passage.start, level]) }, clock.currentTime);
    await clock.run(6);
    expect(clock.sounds()).toEqual([{ moment: 'Andromeda', loud: 1, second: expect.closeTo(89.7 + 6, 1) }]);
    expect(done).toEqual(['fetch Andromeda', 'decode Andromeda']);
    // One that sounds stays as it is.
    expect(passages.takeBack()).toBeNull();
    await clock.run(20);
    expect(clock.sounds()).toHaveLength(1);
  });

  it('comes in where it would be if the page was busy', async () => {
    passages.want('T2');
    const passage = compose('u', 0).piece('space', 0, PASSAGES.T2)!;
    passages.ready('T2', 8, () => {});
    await clock.run(10);
    passages.play('T2', passage, 3);
    await clock.run(0.1);
    expect(clock.sounds()).toEqual([{ moment: 'T2', loud: 1, second: expect.closeTo(77.3 + 10.1 - 4, 6) }]);
    await clock.run(passage.stop + 3 - clock.currentTime + 0.001);
    expect(clock.sounds()).toEqual([]);
  });

  it('comes in as loud as it would be by then, evenly and within a few hundredths of a second, also where it swells', async () => {
    const passage = compose('u', 0).piece('minor', 0, { ...PASSAGES.Andromeda, lead: 0 })!, { levels } = passage;
    for (const late of [0.01, 0.3, 1.9, 3.14, 4.99, 5.2, 60]) {
      passages.ready('Andromeda', 8, () => {});
      await clock.run(0.1);
      // After its swell there is no level ahead any more: this passage ends with its file.
      const zero = clock.currentTime - late, past = levels.filter(([at]) => at <= late + 0.04), [a, x] = past.at(-1)!, [b, y] = levels[past.length] ?? [a + 1, x];
      passages.play('Andromeda', passage, zero);
      await clock.run(0.02);
      let last = 0;
      for (let t = 0; t < 0.02; t += 0.001) {
        await clock.run(0.001);
        expect(Math.abs(clock.sounds()[0].loud - last), `${late} s late`).toBeLessThan(0.06);
        last = clock.sounds()[0].loud;
      }
      await clock.run(0.001);
      expect(clock.sounds()[0].loud, `${late} s late`).toBeCloseTo(x + ((y - x) * (clock.currentTime - zero - a)) / (b - a), 2);
      passages.off();
      await clock.run(1);
    }
  });
});

describe('a passage that cannot be had', () => {
  it('is tried once more at its moment', async () => {
    net.push(offline());
    passages.want('T4');
    await clock.run(100);
    comes('T4');
    await clock.run(2);
    expect(clock.sounds()[0].moment).toBe('T4');
    expect(done.filter((what) => what.startsWith('fetch'))).toHaveLength(2);
  });

  it('says so once, and nothing is kept', async () => {
    net.push(offline(), offline());
    comes('T4');
    await clock.run(100);
    expect(said).toEqual([['T4', false]]);
    expect([passages.sounds, passages.says(), clock.sounds()]).toEqual([false, null, []]);
    // The next one is not harmed by it.
    comes('T5');
    await clock.run(2);
    expect(clock.sounds()[0].moment).toBe('T5');
  });

  it('is not waited for longer than it is worth, whether the net hangs or the decoder', async () => {
    slow();
    comes('T4', 1, 8);
    await clock.run(7.9);
    expect(said).toEqual([]);
    await clock.run(0.2);
    expect(said).toEqual([['T4', false]]);
    expect(done.at(-1)).toBe('forget T4');
    let ready = () => {};
    decoder.push(new Promise((resolve) => (ready = resolve)));
    comes('T5');
    await clock.run(9);
    expect(said).toEqual([['T4', false], ['T5', false]]);
    // It is here after all, and nobody wants it any more. The next one waits until the decoder is free.
    comes('T6');
    await clock.run(1);
    expect(done.at(-1)).toBe('fetch T6');
    ready();
    await clock.run(2);
    expect(clock.sounds()[0].moment).toBe('T6');
    expect(clock.kept).toBe(1);
  });

  it('by one ground is not decoded while another still does it: each has its own player', async () => {
    let ready = () => {};
    decoder.push(new Promise((resolve) => (ready = resolve)));
    comes('T2');
    await clock.run(1);
    passages.off();
    passages = new Passages(clock as unknown as BaseAudioContext, clock.destination as unknown as AudioNode, passages['files']);
    comes('T2');
    await clock.run(1);
    expect(done.filter((what) => what === 'decode T2')).toHaveLength(1);
    ready();
    await clock.run(2);
    expect(clock.sounds().map(({ moment }) => moment)).toEqual(['T2']);
  });

  it('if its file is broken', async () => {
    decoder.push(offline());
    comes('T2');
    await clock.run(1);
    expect(said).toEqual([['T2', false]]);
  });
});

describe('what is not needed any more', () => {
  it('is given up while it is being fetched, but not once its moment has come', async () => {
    slow();
    passages.want('T2');
    passages.want('T3');
    passages.want(null);
    await clock.run(1);
    expect(done).toEqual(['fetch T2', 'forget T2', 'fetch T3', 'forget T3']);
    expect(passages.says()).toBeNull();
    slow();
    comes('T4', 1, 1000);
    passages.want(null);
    passages.want('T5');
    expect(passages.says()).toEqual({ moment: 'T4', doing: 'comes' });
  });

  it('is not heard for a moment if it goes before it has begun, whatever its door', async () => {
    for (const moment of ['T2', 'Andromeda'] as const) for (const go of [() => passages.fadeOut(5), () => passages.off()]) {
      comes(moment, 4);
      await clock.run(3);
      go();
      for (let t = 0; t < 10; t += 0.1) {
        await clock.run(0.1);
        expect(clock.sounds()).toEqual([]);
      }
      expect([clock.kept, passages.says()]).toEqual([0, null]);
    }
  });

  it('is let go of as sound as soon as it is over: nobody here holds on to it', async () => {
    comes('T5');
    await clock.run(20);
    const all = (of: unknown, seen = new Set<unknown>()): Set<unknown> => {
      if (typeof of !== 'object' || of === null || seen.has(of) || of === clock) return seen;
      seen.add(of);
      for (const one of of instanceof Map ? of.values() : of instanceof Set ? of : Object.values(of)) all(one, seen);
      return seen;
    };
    const sound = () => [...all(passages)].some((one) => (one as { moment?: unknown; length?: unknown }).moment === 'T5');
    expect(sound()).toBe(true);
    await clock.run(200);
    expect(sound()).toBe(false);
    expect(await Passages['decoded']).toBeUndefined(); // A promise shows nothing of what it holds.
  });

  it('goes at once with off(), also if the clock stands still, and nobody is told', async () => {
    comes('T2');
    await clock.run(20);
    slow();
    comes('T3');
    passages.off();
    await clock.run(0.2);
    expect([clock.sounds(), clock.kept, passages.says(), said]).toEqual([[], 0, null, [['T2', true]]]);
    expect(done.at(-1)).toBe('forget T3');
    comes('T4');
    await clock.run(20);
    clock.state = 'suspended';
    passages.off();
    expect(clock.kept).toBe(0);
  });
});

describe('the files', () => {
  const FOLDER = join(dirname(fileURLToPath(import.meta.url)), '../../sound/ground/passages');
  it.each(Object.keys(PASSAGES) as Moment[])('%s holds all of its passage, and a little more at both ends', (moment) => {
    const file = readFileSync(join(FOLDER, `${moment}.mp3`)), { piece, ...where } = PASSAGES[moment], { offset, start, stop } = compose('u', 0).piece(piece, 0, where)!;
    // Layer III at 24000 Hz, two channels: 576 numbers in each frame. The first one is a table of contents.
    const KBITS = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    let frames = 0;
    for (let at = 0; at < file.length; frames++) {
      expect([file[at], file[at + 1], (file[at + 2] >> 2) & 3]).toEqual([0xff, 0xf3, 1]);
      at += Math.floor((72_000 * KBITS[file[at + 2] >> 4]) / 24000) + ((file[at + 2] >> 1) & 1);
    }
    const seconds = ((frames - 1) * 576 - 529) / 24000, ends = offset + stop - start, all = PIECES[piece].length;
    // Some browsers leave out a little more of the beginning. It may be off by a twentieth of a second, where there is something before.
    expect(BEGINS[moment]).toBeLessThanOrEqual(offset ? offset - 0.1 : 0);
    expect(BEGINS[moment] + seconds).toBeGreaterThanOrEqual(Math.min(ends + 0.1, all - 0.05));
    expect(BEGINS[moment] + seconds).toBeLessThan(ends + 0.7);
    expect(file.length / seconds).toBeLessThan(17_000);
  });

  /** The frames of an mp3, without the first one, a table of contents. */
  function framesOf(file: Buffer): Buffer[] {
    const all: Buffer[] = [], KBITS = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    for (let at = 0; at < file.length; at += all.at(-1)!.length) all.push(file.subarray(at, at + Math.floor((72_000 * KBITS[file[at + 2] >> 4]) / 24000) + ((file[at + 2] >> 1) & 1)));
    return all.slice(1);
  }
  const PIECE = { space: 'weightless-space', minor: 'weightless-minor' };
  it.each(Object.keys(PASSAGES) as Moment[])('%s begins at the second that BEGINS says: its frames stand there in the whole piece, byte for byte', (moment) => {
    const cut = framesOf(readFileSync(join(FOLDER, `${moment}.mp3`))), whole = framesOf(readFileSync(join(FOLDER, '../../music', `${PIECE[PASSAGES[moment].piece]}.mp3`)));
    // The first frame may be a silent one that only lends bytes to the next.
    const found = whole.findIndex((frame) => frame.equals(cut[1]));
    expect(found).toBeGreaterThan(-1);
    cut.slice(1).forEach((frame, i) => expect(frame.equals(whole[found + i]), `frame ${i}`).toBe(true));
    // 576 numbers in each frame. Of the whole piece a browser leaves out the first 1105, as its table of contents says. That of a cut one
    // says nothing, and only the 529 go that a decoder itself puts before them.
    expect(BEGINS[moment]).toBeCloseTo((found * 576 - 1105 - (576 - 529)) / 24000, 9);
  });
});
