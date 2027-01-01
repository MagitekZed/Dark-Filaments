// sound/ground/passage.ts — plays one passage out of the owner's two finished pieces at a great moment (moments.ts), beside the ground.
//
//   want('T3')                     it is fetched, so that it is there when its moment comes (about 1 MB, Andromeda 3).
//   ready('T3', 30, (here) => ...) its moment has come: it is decoded, and `here` says whether it can be had. Asked once, answered once.
//   play('T3', passage, zero)      from here on it goes by the audio clock, with the levels that the score gives (piece() in score.ts).
//
//   Files    Cut out of the two pieces without encoding them anew (experiments/ground/make/passages.mjs), each half a second longer at both
//            ends. BEGINS says which second of its piece a file begins with. Chrome and Firefox agree on that to the very number. Safari
//            may leave out up to an eighth of a second more (sound-plan §9, step 5). At the doors of Space the strike comes about so long
//            after the door, and where Minor is loud already, it swells.
//   Memory   A passage takes 11 to 16 MB decoded, 30 in T5 and 39 after Andromeda. It is decoded only when its moment has come, and let go
//            of as soon as it is over. There are never two, but for the seconds in which one gives way to the next, and never are
//            two decoded at once. What was fetched ahead, 1 to 3 MB, is kept until its moment comes or another is wanted.
//   Hidden   Everything hangs on the audio clock. If that stands still, a passage waits, and so does the patience of ready().
//   Failing  What could not be fetched ahead is tried once more at its moment. If that fails, too, or takes too long, ready() says so,
//            once, and nothing is kept. Then the ground simply goes on.
//
// Unit-tested in src/test/engine/ground_passage.test.ts, with a clock turned by hand.

import { alarm, AT_ONCE, Slope } from '../music';
import type { Moment } from './moments';
import type { Passage } from './score';

/** The second of its piece with which each file begins, as passages.mjs prints it. */
export const BEGINS: Readonly<Record<Moment, number>> = { T1: -0.024, T2: 76.776, T3: 157.992, T4: 237.192, T5: 76.776, T6: -0.024, Andromeda: 89.184 };
const URLS = import.meta.glob<string>('./passages/*.mp3', { query: '?url', import: 'default', eager: true });

/** The files hold no more, and it halves the memory. */
const SAMPLE_RATE = 24000;
/** Seconds in which one goes at most when the next one begins. */
const GIVES_WAY = 5;
/** Nothing can be planned for sooner than this: the sound goes on while the page thinks. */
const SOON = 0.02;

/** Where a passage comes from. */
export interface Files {
  fetch(moment: Moment, signal: AbortSignal): Promise<ArrayBuffer>;
  decode(bytes: ArrayBuffer): Promise<AudioBuffer>;
}
const OURS: Files = {
  async fetch(moment, signal) {
    const answer = await fetch(URLS[`./passages/${moment}.mp3`], { signal });
    if (!answer.ok) throw new Error(answer.statusText);
    return answer.arrayBuffer();
  },
  decode: (bytes) => new OfflineAudioContext(2, 1, SAMPLE_RATE).decodeAudioData(bytes),
};

/** One that is on its way, or here and not begun yet. */
interface Coming {
  moment: Moment;
  calling: AbortController;
  /** null: it could not be fetched. */
  bytes: Promise<ArrayBuffer | null>;
  sound: AudioBuffer | null;
  /** Whether it could be decoded. null: nobody has asked for that yet. */
  here: Promise<boolean> | null;
  /** Its moment has come and somebody waits for it: calls off the end of that patience. */
  patience: (() => void) | null;
}
/** One that sounds, or will. At second `from` of the clock its door is, and at second `ends` it is over. */
interface Sounding { moment: Moment; from: number; ends: number; sound: AudioBuffer; level: Slope; stop(at: number): void; letGo(): void }

export class Passages {
  private readonly ctx: BaseAudioContext;
  private readonly out: AudioNode;
  private readonly files: Files;
  private coming: Coming | null = null;
  private on: Sounding | null = null;
  /** Those that are fading. */
  private going = new Set<Sounding>();
  /** The last one that began to be decoded has been, for whichever ground: each has its own player. Nothing can stop that once it has begun.
   *  It does not hold on to what came of it. */
  private static decoded: Promise<void> = Promise.resolve();

  constructor(ctx: BaseAudioContext, out: AudioNode, files: Files = OURS) {
    this.ctx = ctx;
    this.out = out;
    this.files = files;
  }

  /** This one may be needed soon, and any other that has not begun is not. null: none is. One whose moment has come is not given up for
   *  that. */
  want(moment: Moment | null): void {
    if (this.coming?.patience || this.coming?.moment === moment) return;
    this.forget();
    if (moment) this.get(moment);
  }

  /** Its moment has come. `answer` is told once whether it is here and can be played, after so many seconds of the clock at the latest. It
   *  is told nothing if somebody asks again before that, for this one or another, or off() comes. */
  ready(moment: Moment, within: number, answer: (here: boolean) => void): void {
    if (this.coming?.moment !== moment) {
      this.forget();
      this.get(moment);
    }
    const { ctx } = this, mine = this.coming!, patience = alarm(ctx, ctx.currentTime + within, () => tell(false)), tell = (here: boolean) => {
      if (this.coming !== mine || mine.patience !== patience) return;
      patience();
      mine.patience = null;
      if (!here) this.forget();
      answer(here);
    };
    mine.patience?.();
    mine.patience = patience;
    void (mine.here ??= this.decode(mine)).then(tell);
  }

  /** From second `zero` of the clock on the times of `passage` count. One that still sounds has gone by then, or soon after. If the page was
   *  busy and it should have begun already, it comes in where it would be: the ground keeps to its chords. */
  play(moment: Moment, { offset, start, stop, levels }: Passage, zero: number): void {
    const { ctx, coming } = this;
    if (coming?.moment !== moment || !coming.sound) return;
    const now = ctx.currentTime + SOON, at = Math.max(start + zero, now), late = at - zero - start, ends = stop + zero;
    this.fadeOut(Math.min(GIVES_WAY, Math.max(AT_ONCE, at - now)));
    const source = ctx.createBufferSource(), shape = ctx.createGain(), level = new Slope(ctx, 1, this.out);
    source.buffer = coming.sound;
    source.connect(shape).connect(level.node);
    this.coming = null;
    // One short line leads to where it is by then, and on from there. Several that ended in the same instant would be a step.
    const then = at + SOON - zero, past = levels.filter(([t]) => t <= then), ahead = levels.slice(past.length), [t0, v0] = past.at(-1)!, [t1, v1] = ahead[0] ?? [Infinity, v0];
    shape.gain.value = 0;
    shape.gain.setValueAtTime(0, at);
    shape.gain.linearRampToValueAtTime(v0 + ((v1 - v0) * (then - t0)) / (t1 - t0), at + SOON);
    for (const [t, value] of ahead) shape.gain.linearRampToValueAtTime(value, t + zero);
    const one: Sounding = {
      moment, from: start + zero, ends, sound: coming.sound, level,
      stop: (second) => source.stop(second),
      letGo: () => {
        source.onended = null;
        source.disconnect();
        level.node.disconnect();
        source.buffer = null; // The memory is free now, and not some time later.
        this.going.delete(one);
        if (this.on === one) this.on = null;
      },
    };
    source.onended = one.letGo;
    source.start(at, offset + late - BEGINS[moment]);
    source.stop(Math.max(ends, at + SOON));
    this.on = one;
  }

  /** The one that want() or ready() was told of last, and that has not been played. */
  get ahead(): Moment | null {
    return this.coming?.moment ?? null;
  }
  /** The one that is decoded, so that play() can be told of it. */
  get here(): Moment | null {
    return this.coming?.sound ? this.coming.moment : null;
  }

  /** One that is planned and has not begun lies ready again, to be played sooner. Says which. */
  takeBack(): Moment | null {
    const { on } = this;
    if (!on || this.sounds) return null;
    this.forget();
    this.fadeOut(0);
    this.coming = { moment: on.moment, calling: new AbortController(), bytes: Promise.resolve(null), sound: on.sound, here: Promise.resolve(true), patience: null };
    return on.moment;
  }

  /** What sounds goes in so many seconds, from any place. What is on its way still comes. */
  fadeOut(seconds: number): void {
    const { ctx, on } = this;
    if (!on) return;
    this.on = null;
    if (ctx.currentTime < on.from) {
      on.stop(0);
      return on.letGo();
    }
    this.going.add(on);
    on.level.to(0, seconds);
    on.stop(ctx.currentTime + Math.max(seconds, 2 * SOON) + SOON);
  }

  /** Nothing sounds any more, nothing is fetched and nothing is kept. */
  off(): void {
    this.forget();
    this.fadeOut(AT_ONCE);
    // A clock that stands still would never come to the end.
    if ((this.ctx as AudioContext).state !== 'running') for (const one of [...this.going]) {
      one.stop(0);
      one.letGo();
    }
  }

  /** One has begun, and is neither over nor fading. */
  get sounds(): boolean {
    return !!this.on && this.ctx.currentTime >= this.on.from;
  }
  /** Something of one is to be heard, be it that it is fading. */
  get isHeard(): boolean {
    return this.sounds || this.going.size > 0;
  }
  /** The one that sounds or is planned: at which second of the clock its door is, and when it is over. */
  get now(): { moment: Moment; from: number; ends: number } | null {
    return this.on && { moment: this.on.moment, from: this.on.from, ends: this.on.ends };
  }

  /** For the dev panel. `ahead`: it is being fetched or lies ready, and its moment has not come yet. `comes`: it has. null: there is none. */
  says(): { moment: Moment; doing: 'ahead' | 'comes' | 'sounds' | 'goes' } | null {
    const { on, coming, going } = this, [last] = [...going].slice(-1);
    if (on) return { moment: on.moment, doing: this.sounds ? 'sounds' : 'comes' };
    if (coming?.patience) return { moment: coming.moment, doing: 'comes' };
    return last ? { moment: last.moment, doing: 'goes' } : coming && { moment: coming.moment, doing: 'ahead' };
  }

  private forget(): void {
    this.coming?.patience?.();
    this.coming?.calling.abort();
    this.coming = null;
  }
  private get(moment: Moment): void {
    const calling = new AbortController();
    this.coming = { moment, calling, bytes: this.files.fetch(moment, calling.signal).catch(() => null), sound: null, here: null, patience: null };
  }
  private async decode(mine: Coming): Promise<boolean> {
    const late = () => this.coming !== mine;
    try {
      let bytes = await mine.bytes;
      if (late()) return false;
      bytes ??= await this.files.fetch(mine.moment, mine.calling.signal);
      await Passages.decoded;
      if (late()) return false;
      const decoding = this.files.decode(bytes);
      Passages.decoded = decoding.then(() => undefined, () => undefined);
      mine.sound = await decoding;
      return true;
    } catch {
      return false;
    }
  }
}
