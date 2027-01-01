// sound/ground/passage.ts — plays one passage out of the owner's two finished pieces at a great moment (moments.ts), beside the ground.
//
//   want('T3')                     it is fetched, so that it is there when its moment comes (about 1 MB, Andromeda 3).
//   ready('T3', 8, (here) => ...)  its moment has come: it is decoded, and `here` says whether it can be had. Asked once, answered once.
//   play('T3', passage, zero)      from here on it goes by the audio clock, with the levels that the score gives (piece() in score.ts).
//
//   Files    Cut out of the two pieces without encoding them anew (experiments/ground/make/passages.mjs), each half a second longer at both
//            ends. BEGINS says which second of its piece a file begins with. Chrome and Firefox agree on that to the very number. One
//            that leaves out more or less of an mp3's beginning is off by less than a twentieth of a second. At the doors of Space it is
//            quiet for longer than that, and where Minor is not, it swells.
//   Memory   A passage takes 11 to 16 MB decoded, 30 in T5 and 39 after Andromeda. It is decoded only when its moment has come, and let go
//            of as soon as it is over. There are never two, but for the seconds in which one gives way to the next, and never are
//            two decoded at once.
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
/** One that sounds, or will at second `from` of the clock. */
interface Sounding { moment: Moment; from: number; level: Slope; stop(at: number): void; letGo(): void }

export class Passages {
  private readonly ctx: BaseAudioContext;
  private readonly out: AudioNode;
  private readonly files: Files;
  private coming: Coming | null = null;
  private on: Sounding | null = null;
  /** Those that are fading. */
  private going = new Set<Sounding>();
  /** The last one that began to be decoded has been. Nothing can stop that once it has begun. */
  private decoded: Promise<unknown> = Promise.resolve();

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
    // Whatever of its way lies behind it already is drawn together into one short line.
    shape.gain.value = 0;
    shape.gain.setValueAtTime(0, at);
    for (const [t, value] of levels) if (t > start) shape.gain.linearRampToValueAtTime(value, Math.max(t + zero, at + SOON));
    const one: Sounding = {
      moment, from: at, level,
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
  /** The moment of one that play() was told of and that has not begun yet. */
  get planned(): Moment | null {
    return this.on && !this.sounds ? this.on.moment : null;
  }

  /** For the dev panel. `comes`: it is being fetched, lies ready, or is planned. null: there is none. */
  says(): { moment: Moment; doing: 'comes' | 'sounds' | 'goes' } | null {
    const { on, coming, going } = this, [last] = [...going].slice(-1);
    return on ? { moment: on.moment, doing: this.sounds ? 'sounds' : 'comes' } : last ? { moment: last.moment, doing: 'goes' } : coming ? { moment: coming.moment, doing: 'comes' } : null;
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
      await this.decoded;
      if (late()) return false;
      const decoding = this.files.decode(bytes);
      this.decoded = decoding.catch(() => null);
      mine.sound = await decoding;
      return true;
    } catch {
      return false;
    }
  }
}
