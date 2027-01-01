// sound/music.ts — the music, one piece at a time: it comes, ends, rests for one to two minutes and comes again.
//
//   Which    One piece belongs to T1 to T5, another to T6 (pieceOf). turnOf says what happens when the tier, a
//            move of T6 or the volume changes. PURE.
//   When     All of it goes by the audio clock, which stands still while the page is hidden. So a piece, a fade
//            and a rest go on afterwards where they were, and no timer of the page has a say in it.
//   Memory   A piece lies decoded in memory, about 58 MB. So there is only one: the one before has faded and is
//            let go before the next is decoded, and never are two decoded at once. An <audio> element would need
//            less, but on Android it stops the music somebody is listening to, and shows itself among the
//            notifications.
//   Failing  What cannot be fetched or decoded is tried once more after a rest, and then whenever a piece is to
//            begin or the player comes back to the page (again). Until then it is silent.
//
// Unit-tested in src/test/engine/music.test.ts, with a clock turned by hand.

import type { MoveName } from '../scene/moves/moveState';

export type Piece = 'space' | 'minor';
export const pieceOf = (tier: number): Piece => (tier < 6 ? 'space' : 'minor');

/** Seconds of silence after a piece. `chance`: 0 to 1. */
export const restOf = (chance: number): number => 60 + 60 * chance;
/** How loud a volume from Settings is. Evenly for the ear. */
export const gainOf = (volume: number): number => volume * volume;

/** Seconds in which a piece goes, and after which that of another tier begins, or one after a move that was cut off. */
const FADES = 6, OF_NEW_TIER = 12;
/** Seconds from the end of a move to the music. The line of the crossing still stands then (moveTimes.ts). */
const AFTER: Record<MoveName, number> = { arrival: 1.5, crossing: 16 };
/** Nothing clicks if it stops in this time. */
export const AT_ONCE = 0.1;
/** A piece comes in within this time: a file need not begin at zero, and Weightless Space does not. */
const COMES_IN = 0.03;

/** What the music hangs on. */
export interface Around {
  /** The one that belongs to the tier, or the ground (ground/ground.ts), which belongs to all of them. null: the engine has not
   *  said which tier it is. */
  piece: Piece | 'ground' | null;
  move: MoveName | null;
  /** The last move did not come to its end. The game may begin it again in a moment, so the music does not hurry. */
  cut?: boolean;
  /** The player wants to hear it. */
  loud: boolean;
}

/** What is to happen to the music now. null: nothing, it goes on. 'off': it stops, and nothing is kept.
 *  Otherwise what sounds fades, and the piece comes from its start in `begin` seconds; null: it is only got
 *  ready, for the end of the move. */
export function turnOf(before: Around, now: Around): { begin: number | null } | 'off' | null {
  const was = before.loud && !!before.piece, same = was && before.piece === now.piece;
  if (!now.loud || !now.piece) return was ? 'off' : null;
  if (now.move) return same && before.move ? null : { begin: null };
  if (!was) return { begin: 0 };
  if (!same) return { begin: OF_NEW_TIER };
  return before.move ? { begin: now.cut ? OF_NEW_TIER : AFTER[before.move] } : null;
}

/** Rings at a time of the audio clock. Returns how to call it off. */
export function alarm(ctx: BaseAudioContext, at: number, ring: () => void): () => void {
  const clock = ctx.createConstantSource();
  const off = () => {
    clock.onended = null;
    clock.disconnect();
  };
  clock.offset.value = 0;
  clock.connect(ctx.destination); // One that leads nowhere might never end.
  clock.onended = () => {
    off();
    ring();
  };
  clock.start();
  clock.stop(at);
  return off;
}

/** A line begins so much from now: the sound goes on while the page thinks, and one that begins in the past is a step. */
const SOON = 0.02;
/** A gain that goes evenly to where it should be. It works out by itself how far it has come, because not every
 *  browser says so. Told to go elsewhere on its way, it draws its old line up to the place where the new one begins: if
 *  that is only taken away and a value set instead, rounding can leave a single sample as loud as it once was. */
export class Slope {
  readonly node: GainNode;
  private readonly ctx: BaseAudioContext;
  private way: { from: number; to: number; start: number; end: number };
  private moved = false;

  constructor(ctx: BaseAudioContext, value: number, into: AudioNode) {
    this.ctx = ctx;
    this.node = ctx.createGain();
    this.node.gain.value = value;
    this.node.connect(into);
    this.way = { from: value, to: value, start: 0, end: 0 };
  }

  private at(time: number): number {
    const { from, to, start, end } = this.way;
    return time >= end ? to : time <= start ? from : from + ((to - from) * (time - start)) / (end - start);
  }

  /** It is there in so many seconds. from: it jumps there first, wherever it is. when: it does not set out before. */
  to(value: number, seconds: number, from?: number, when = 0): void {
    const now = this.ctx.currentTime, start = Math.max(now + SOON, when), end = Math.max(start + SOON, Math.max(now, when) + seconds), here = from ?? this.at(start), { gain } = this.node;
    if (from !== undefined) {
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(from, now);
      gain.setValueAtTime(from, start);
    } else if (this.moved) {
      gain.cancelScheduledValues(start);
      gain.linearRampToValueAtTime(here, start);
    } else gain.setValueAtTime(here, start);
    gain.linearRampToValueAtTime(value, end);
    this.way = { from: here, to: value, start, end };
    this.moved = true;
  }
}

/** Where a piece comes from. */
export interface Files {
  fetch(piece: Piece, signal: AbortSignal): Promise<ArrayBuffer>;
  decode(bytes: ArrayBuffer): Promise<AudioBuffer>;
}

export class Music {
  private readonly ctx: BaseAudioContext;
  private readonly out: AudioNode;
  private readonly files: Files;
  private readonly chance: () => number;

  private piece: Piece | null = null;
  /** `piece`, decoded. */
  private held: AudioBuffer | null = null;
  /** It is being fetched or decoded. Whoever finds another one here has come too late. */
  private getting: AbortController | null = null;
  /** When it is to begin. null: not until somebody says so. */
  private at: number | null = null;
  /** It sounds, or will from this time on. */
  private on: { source: AudioBufferSourceNode; level: Slope; from: number } | null = null;
  /** There is room for a piece in memory: the last one has faded, and none is being decoded. */
  private room: Promise<void> = Promise.resolve();
  /** When the last one to fade has gone. */
  private goneAt = 0;
  private failures = 0;
  /** A piece has come to its end, and the next is not due yet. */
  private rests = false;
  private callOff: (() => void) | null = null;

  constructor(ctx: BaseAudioContext, out: AudioNode, files: Files, chance: () => number = Math.random) {
    this.ctx = ctx;
    this.out = out;
    this.files = files;
    this.chance = chance;
  }

  /** Nothing sounds but perhaps the end of a fade. */
  get silent(): boolean {
    return !this.on || this.ctx.currentTime < this.on.from;
  }

  /** For the dev panel. 'fails': it could not be fetched, or not decoded. */
  get doing(): 'comes' | 'sounds' | 'silent' | 'fails' {
    return !this.silent ? 'sounds' : this.rests ? 'silent' : this.failures ? 'fails' : 'comes';
  }

  /** What sounds fades. This piece comes from its start in so many seconds, but not before that has gone.
   *  null: it is only got ready. */
  begin(piece: Piece, after: number | null): void {
    this.fadeOut(FADES);
    if (piece !== this.piece) {
      this.off();
      this.piece = piece;
    }
    this.failures = 0;
    this.rests = false;
    this.at = after === null ? null : this.ctx.currentTime + after;
    if (this.held) this.play();
    else if (!this.getting) void this.get();
  }

  /** If the last try has failed, the next one is now. */
  again(): void {
    if (this.failures) this.begin(this.piece!, this.at === null ? null : 0);
  }

  /** What sounds goes in so many seconds, and nothing comes until begin(). */
  fadeOut(seconds: number): void {
    const { on, ctx } = this;
    this.at = this.on = null;
    this.callOff?.();
    this.callOff = null;
    if (!on) return;
    if (ctx.currentTime < on.from) {
      on.source.onended = null;
      on.source.stop();
      on.level.node.disconnect();
      return;
    }
    on.level.to(0, seconds);
    this.goneAt = ctx.currentTime + seconds;
    this.room = new Promise((gone) => {
      on.source.onended = () => {
        on.level.node.disconnect();
        on.source.buffer = null; // The memory is free now, and not some time later.
        gone();
      };
    });
    on.source.stop(this.goneAt);
  }

  /** It stops, and nothing is kept or fetched. */
  off(): void {
    this.fadeOut(AT_ONCE);
    this.getting?.abort();
    this.piece = this.held = this.getting = null;
    this.failures = 0;
  }

  private async get(): Promise<void> {
    const mine = (this.getting = new AbortController()), piece = this.piece!;
    const late = () => this.getting !== mine;
    try {
      const bytes = await this.files.fetch(piece, mine.signal);
      await this.room;
      if (late()) return;
      // Nothing can stop it once it has begun.
      const decoding = this.files.decode(bytes);
      this.room = decoding.then(() => undefined, () => undefined);
      const buffer = await decoding;
      if (late()) return;
      this.held = buffer;
      this.failures = 0;
      this.play();
    } catch {
      if (!late() && ++this.failures === 1) this.callOff = alarm(this.ctx, this.ctx.currentTime + restOf(this.chance()), () => void this.get());
    } finally {
      if (!late()) this.getting = null;
    }
  }

  private play(): void {
    if (!this.held || this.at === null) return;
    const { ctx } = this, source = ctx.createBufferSource(), level = new Slope(ctx, 0, this.out), from = Math.max(this.at, this.goneAt, ctx.currentTime);
    source.buffer = this.held;
    source.connect(level.node);
    // Only at its own end: whoever stops it earlier replaces this.
    source.onended = () => {
      level.node.disconnect();
      this.on = null;
      this.rests = true;
      this.at = ctx.currentTime + restOf(this.chance());
      this.play();
    };
    level.to(1, COMES_IN, 0, from);
    source.start(from);
    this.on = { source, level, from };
  }
}
