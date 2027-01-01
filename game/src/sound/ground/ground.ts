// sound/ground/ground.ts — plays the ground: asks the score which tones come, has their sound calculated, and lets all of it
// begin, follow the game, sink and come back. When it is to do what: sound/play.ts.
//
//   the score ── tones ── stage.ts ─┬─ direct ────────┬─ warmth ─ width ─ sinks, comes back ─ the volume of the music
//                                   └─ echo ─ room ───┘
//
//   Beginning  Every time it begins, the score is written anew from there on: the same universe, at another place of its
//              music. So it never has to wait for what has been planned already, 8 seconds ahead (stage.ts), and it begins
//              with two tones, whatever was before.
//   The game   A purchase that fills the progress line changes what comes from then on, in about half a minute. A tier-up does
//              so during its move. Whoever is somewhere else altogether (a jump in the dev panel, another universe) hears the
//              one go and the other come.
//   Sinking    For the two moves of T6. Nothing more is composed then, and the Worker finds nothing to calculate.
//   Clock      Everything hangs on the audio clock. If that stands still (hidden), nothing is asked for, nothing is
//              calculated, and it goes on where it was.
//   Failing    Too few tones, no Worker, one that dies, a fault in here: givenUp is called, and whoever hears of it calls
//              end(). What is ready is still heard.
//
// It was tried out in experiments/ground (page/sound/engine.js). Tested in src/test/engine/play_ground.test.ts.

import type { EngineState } from '../../engine';
import { alarm, Slope } from '../music';
import { courseOf, musicOf, type Standing } from './course';
import { compose, friends, levelAt, OWNERS_TASTE, type Score, type Tone } from './score';
import { AHEAD, ready, type Kit, type Stage, type Voice } from './stage';
import { bend } from './ways';

/** What is needed of a universe. */
export type Universe = Standing & Pick<EngineState, 'sessionStart' | 'tickCount'>;

/** ms from one look at the score to the next. */
const LOOKS_EVERY = 400;
/** Seconds in which it sinks for a move, and in which what sounds gives way to another beginning. */
const SINKS = 6, GIVES_WAY = 5;
/** Its tones end within the last seconds of the sinking, so many. If it comes back at once, neither they nor their echo are there any more. */
const LAST = 1;
/** Seconds in which a tone goes that would rub against the new beginning. */
const RUBS = 1.5;
/** Seconds in which it takes on the color of a new tier. */
const TIER_UP = 8;
/** Seconds after which its first tones are to be heard. */
const SWELLS = 4;
/** LUFS by the plan. Below this there is nothing by which to judge how loud it is. */
const QUIET = -42;
/** dB against what the score asks: the same tone is as loud as on the page where the owner heard it. On the average of many visits it is
 *  about 2 dB below their pieces in T6, 4 in T4 and 7 in T1, for it grows with the course of the game. One visit of a quarter of an hour
 *  easily lies 2 dB higher or lower, by its weather. At the high point there is no room above it: the ceiling in play.ts would work often. */
const LOUD = 2;

/** One that sounds, or will. Its times are seconds of the audio clock. */
interface Note {
  tone: Tone;
  voice: Voice;
  gone: { at: number; seconds: number } | null;
}
/** How much of it is there, 0 to 1. One that goes sooner goes as voice.ts lets it. */
const shareOf = ({ tone, gone }: Note, t: number): number => levelAt(tone, t) * (gone && t > gone.at ? Math.max(0, 1 - (t - gone.at) / gone.seconds) ** 2 : 1);

const power = (dB: number) => 10 ** (dB / 20);

/** The warmth, the width and the room of the owner's taste: everything goes in at `into`, and the echo gets `echo` times as loud.
 *  It stays as loud as it would be with all three in the middle, for whatever is louder seems better. */
function furnish(ctx: BaseAudioContext, out: AudioNode): { into: AudioNode; echo: number } {
  const { warm, room } = OWNERS_TASTE, gain = (value: number) => {
    const node = ctx.createGain();
    node.gain.value = value;
    return node;
  };
  const shelf = (type: BiquadFilterType, hz: number, dB: number) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.gain.value = dB;
    return node;
  };
  const into = gain(power(LOUD + (0.5 - warm) * 4.6 - Math.max(0, room - 0.5) * 7 + Math.max(0, 0.5 - room) * 1.2));
  // Two sides even where nothing sounds, or all of it would come from the left.
  into.channelCount = 2;
  into.channelCountMode = 'explicit';
  // Above 1 the two sides move apart: from each a little of the other one is taken away.
  const wide = bend(room, 0.25, 1.3), split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
  into.connect(shelf('lowshelf', 260, (warm - 0.5) * 6)).connect(shelf('highshelf', 650, (0.5 - warm) * 14)).connect(split);
  for (const side of [0, 1]) {
    const own = gain((1 + wide) / 2), other = gain((1 - wide) / 2);
    split.connect(other, side);
    other.connect(merge, 0, 1 - side);
    split.connect(own, side);
    own.connect(merge, 0, side);
  }
  merge.connect(out);
  return { into, echo: power((room - 0.5) * (room < 0.5 ? 24 : 10)) };
}

export class Ground {
  private readonly ctx: BaseAudioContext;
  /** `sounded`: there may still be something to be heard of it. */
  private readonly givenUp: (sounded: boolean) => void;
  private readonly duck: Slope;
  private readonly calling = new AbortController();
  private kit: Kit | null = null;
  private stage: Stage | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private over = false;

  private universe: Universe | null = null;
  /** When it is to begin. null: not until somebody says so, or it has begun. */
  private at: number | null = null;
  /** null: nothing more is composed. Its second 0 is second `zero` of the clock, and it has been told of `course`. */
  private score: Score | null = null;
  private zero = 0;
  private course = 0;
  /** Its first tone comes at this second. */
  private began = 0;
  /** By the numbers the score gave them. Those of a score that has been left are in `going`. */
  private notes = new Map<number, Note>();
  private going = new Set<Note>();
  /** The second at which it has sunk, and the one from which on it is to be heard. */
  private goneAt = 0;
  private upFrom = 0;
  /** The clock when the score was asked last. */
  private asked = -1;

  constructor(ctx: BaseAudioContext, out: AudioNode, givenUp: (sounded: boolean) => void) {
    this.ctx = ctx;
    this.givenUp = givenUp;
    this.duck = new Slope(ctx, 1, out);
  }

  /** It begins in so many seconds, or as soon as its first tones are here. If it is sinking, not before it has gone; anything
   *  else that sounds gives way to it. null: it sinks, and is only got ready. */
  begin(universe: Universe, after: number | null): void {
    this.universe = universe;
    if (after === null) this.sink();
    this.at = after === null ? null : this.ctx.currentTime + after;
    if (this.kit) this.safely(() => this.start());
    else if (!this.loading) void this.load();
  }

  /** The game has gone on. */
  follow(universe: Universe): void {
    this.safely(() => this.goOn(universe));
  }
  private goOn(universe: Universe): void {
    const was = this.universe, tiers = universe.currentTier - (was?.currentTier ?? 0);
    this.universe = universe;
    if (!this.score || !was) return;
    if (universe.sessionStart !== was.sessionStart || tiers < 0 || tiers > 1) return this.begin(universe, 0);
    const course = courseOf(universe);
    if (course === this.course) return;
    this.course = course;
    this.score.course(course, Math.max(0, this.ctx.currentTime - this.zero), tiers ? TIER_UP : undefined);
  }

  /** Something is to be heard now. If nothing is, a tone is struck, and it begins under it. */
  beHeard(): void {
    if (this.kit && !this.silent) return;
    this.at = this.ctx.currentTime;
    if (this.kit) this.safely(() => this.start(true));
  }

  /** For good: it goes in so many seconds, and nothing is kept or fetched any more. Sooner if less lies ready, which is about
   *  three seconds if its Worker was missed only after a while. */
  end(seconds: number): void {
    if (this.over) return;
    this.over = true;
    this.calling.abort();
    clearInterval(this.timer);
    const { ctx, kit, duck } = this, letGo = () => {
      kit?.end();
      duck.node.disconnect();
    };
    if (!kit || ctx.state !== 'running') return letGo(); // A clock that stands still would never ring.
    const goes = Math.min(seconds, this.stage?.ready ?? 0);
    duck.to(0, goes);
    alarm(ctx, ctx.currentTime + goes + 0.05, letGo);
  }

  /** Its tones are here, so it can begin. */
  get isHere(): boolean {
    return !!this.kit;
  }

  /** Nothing is to be heard of it, now and in the next second. */
  get silent(): boolean {
    const t = this.ctx.currentTime;
    return !this.score || [0, 0.5, 1].every((later) => this.loudAt(t + later) < QUIET);
  }

  /** For the dev panel. `course`: where it stands (course.ts). `breaks`: how often its sound has come too late. */
  says(): { doing: 'comes' | 'sounds' | 'silent' | 'sinks' | 'waits'; course: number; breaks: number } {
    const { ctx: { currentTime: t }, score, universe, goneAt } = this;
    return {
      doing: !this.kit ? 'comes' : !score ? (t < goneAt ? 'sinks' : 'waits') : !this.silent ? 'sounds' : t < this.began + SWELLS ? 'comes' : 'silent',
      course: score ? score.look(Math.max(0, t - this.zero)).course : universe ? courseOf(universe) : 0,
      breaks: this.stage?.breaks ?? 0,
    };
  }

  // ─── What it is made of ───

  private loading = false;
  private async load(): Promise<void> {
    const { ctx, calling } = this;
    this.loading = true;
    try {
      const kit = await ready(ctx, { signal: calling.signal, broken: () => this.fail() });
      if (this.over) return kit.end();
      const { into, echo } = furnish(ctx, this.duck.node);
      this.kit = kit;
      this.stage = kit.makeRoom(ctx, into);
      this.stage.echo.gain.value = echo;
      this.timer = setInterval(() => this.safely(() => this.look()), LOOKS_EVERY);
      this.start();
    } catch (e) {
      this.fail(e);
    } finally {
      this.loading = false;
    }
  }
  private fail(why?: unknown): void {
    if (this.over) return;
    if (import.meta.env.DEV && why) console.error('[ground]', why);
    this.givenUp(!!this.kit);
  }
  private safely(what: () => void): void {
    try {
      what();
    } catch (e) {
      this.fail(e);
    }
  }

  // ─── What sounds ───

  /** LUFS by the plan, without the last of the echo and without the breaths, by which nobody can judge anything. */
  private loudAt(t: number): number {
    let sum = 1e-9;
    for (const note of [...this.notes.values(), ...this.going]) if (note.tone.layer !== 'air') sum += 10 ** (note.tone.db / 10) * shareOf(note, t) ** 2;
    return LOUD + 10 * Math.log10(sum);
  }

  private start(struck = false): void {
    const { ctx, stage, at, universe } = this;
    if (at === null) return;
    const now = ctx.currentTime, from = Math.max(at, this.goneAt, now + stage!.delay), { seed, visit } = musicOf(universe!);
    const course = (this.course = courseOf(universe!)), score = compose(seed, course, { visit });
    score.jump(course, 0, 1);
    const { tones } = score.until(AHEAD), first = Math.min(...tones.map((e) => e.at));
    this.leave(now, (old) => (tones.some((e) => e.at < first + GIVES_WAY && e.midi !== old.midi && !friends(e.midi, old.midi)) ? RUBS : GIVES_WAY));
    if (from < this.upFrom) this.duck.to(1, 0, undefined, (this.upFrom = from));
    this.at = null;
    this.score = score;
    this.zero = from - first; // The first tone is there at once.
    this.began = from;
    this.play(tones);
    if (struck) this.strike(tones, from);
    this.ask();
  }
  /** One tone at once: the one in the middle of those that come first. So it stands in their harmony, for they were chosen to. */
  private strike(tones: readonly Tone[], at: number): void {
    const [one] = tones.filter((e) => e.layer !== 'air').sort((a, b) => Math.abs(a.midi - 64) - Math.abs(b.midi - 64)), swell = 0.4, stand = 0.3, fade = 7;
    if (one) this.hand({ ...one, layer: 'far', at, swell, stand, fade, ends: at + swell + stand + fade, rings: true, db: -25, bright: 0.55, far: 0.5 }, -1);
  }

  /** What sounds goes from second `at` on, each tone in as many seconds as `inSeconds` says. What has not begun by then never does. */
  private leave(at: number, inSeconds: (tone: Tone) => number): void {
    for (const note of this.notes.values()) this.going.add(note);
    this.notes.clear();
    this.score = null;
    for (const note of this.going) this.fade(note, at, inSeconds(note.tone));
  }
  private sink(): void {
    if (!this.score) return;
    this.goneAt = this.ctx.currentTime + SINKS;
    this.upFrom = Infinity;
    this.duck.to(0, SINKS);
    this.leave(this.goneAt - LAST, () => LAST);
  }

  private look(): void {
    if (this.ctx.currentTime !== this.asked) this.ask(); // Or else the clock stands still.
  }
  /** Twice a second or more. */
  private ask(): void {
    const { ctx, score, zero, notes, going } = this, t = (this.asked = ctx.currentTime);
    if (score) {
      const { tones, releases } = score.until(t - zero + AHEAD);
      this.play(tones);
      for (const { id, at, seconds } of releases) {
        const note = notes.get(id);
        if (note) this.fade(note, at + zero, seconds);
      }
    }
    this.stage!.tick(t + AHEAD);
    for (const [id, { voice }] of notes) if (voice.ends < t) notes.delete(id);
    for (const note of going) if (note.voice.ends < t) going.delete(note);
  }
  /** Tones of the score, with its times. */
  private play(tones: readonly Tone[]): void {
    const { zero } = this, soon = this.ctx.currentTime + this.stage!.delay;
    for (const e of tones) {
      // If the page has slept, some should have begun already. They end when the score says so, for it counts on that; one that
      // would hardly be there does not come.
      const at = Math.max(e.at + zero, soon), stand = Math.max(0, e.stand - (at - e.at - zero));
      if (at + 3 <= e.ends + zero) this.hand({ ...e, at, stand, ends: at + e.swell + stand + e.fade }, e.id);
    }
  }
  private hand(tone: Tone, id: number): void {
    this.notes.set(id, { tone, voice: this.kit!.play(this.ctx, this.stage!, tone), gone: null });
  }
  private fade(note: Note, at: number, seconds: number): void {
    note.voice.fade(at, seconds);
    if (at <= note.tone.at) note.gone = { at, seconds: 0 }; // It never comes.
    else if (!note.gone || at + seconds < note.gone.at + note.gone.seconds) note.gone = { at, seconds };
  }
}
