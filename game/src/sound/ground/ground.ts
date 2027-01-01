// sound/ground/ground.ts — plays the ground: asks the score which tones come, has their sound calculated, and lets all of it
// begin, follow the game, sink and come back. When it is to do what: sound/play.ts.
//
//   the score ── tones ── stage.ts ─┬─ direct ────────┬─ loudness ─ warmth ─ width ─┬─ sinks, comes back ─ the volume of the music
//       │                           └─ echo ─ room ───┘                             │
//       └─ makes room for a passage ── passage.ts ──────────────────────────────────┘
//
//   Beginning  Every time it begins, the score is written anew from there on: the same universe, at another place of its
//              music. So it never has to wait for what has been planned already, 8 seconds ahead (stage.ts), and it begins
//              with two tones, whatever was before.
//   The game   A purchase that fills the progress line changes what comes from then on, in about half a minute. A tier-up does
//              so during its move. Whoever is somewhere else altogether (a jump in the dev panel, another universe) hears the
//              one go and the other come.
//   Passages   At a great moment (moments.ts) a passage out of the owner's pieces comes beside the tones. With an arrival it comes into
//              the music that is there. At the first touch, after a move of T6, and if there is no music yet, it is the first thing of a
//              new one, and does not wait for the tones. If it cannot be had, all goes on as if there were none.
//   Sinking    For the two moves of T6. Nothing more is composed then, and the Worker finds nothing to calculate. For the flight to a
//              black hole only the volume sinks, and comes back with the view: the music goes on underneath, and so does a passage.
//   Loudness   loudness.ts. Of the tones only: a passage is as loud as the owner's piece.
//   Clock      Everything hangs on the audio clock. If that stands still (hidden), nothing is asked for, nothing is
//              calculated, and it goes on where it was.
//   Failing    Too few tones, no Worker, one that dies, a fault in here: givenUp is called, and whoever hears of it calls
//              end(). What is ready is still heard. But a passage needs none of this. As long as one sounds or is about to, nobody is
//              told, and the tones are tried again: another music would begin over it, or cut it off.
//
// It was tried out in experiments/ground (page/sound/engine.js). Tested in src/test/engine/play_ground.test.ts.

import type { EngineState } from '../../engine';
import { alarm, AT_ONCE, Slope } from '../music';
import { courseOf, musicOf, type Standing } from './course';
import { dBAt, LOUDNESS } from './loudness';
import { PASSAGES, type Moment } from './moments';
import { Passages } from './passage';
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
/** Seconds that a great moment waits for its passage. Long, for one that is not waited for is lost for good: that of T5 takes 21 over a line
 *  of 1.6 Mbit/s if Consolidate is the first thing one touches, for the tones come at the same time. */
const PATIENCE = 30;
/** Seconds after which the tones are tried again if they have failed while a passage needs none. */
const TRIES_AGAIN = 10;
/** The share of the way in to a black hole in which it sinks. */
const ON_THE_WAY = 0.75;
/** Seconds in which it gets louder or softer, with a purchase hardly, and if the dev panel says so. */
const LOUDER = 1;
/** LUFS by the plan. Below this there is nothing by which to judge how loud it is. */
const QUIET = -42;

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
  const into = gain(power((0.5 - warm) * 4.6 - Math.max(0, room - 0.5) * 7 + Math.max(0, 0.5 - room) * 1.2));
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
  /** The finished pieces, at the great moments. */
  readonly passages: Passages;
  private readonly calling = new AbortController();
  private kit: Kit | null = null;
  private stage: Stage | null = null;
  /** What the tones go through, made once, and the dB it stands at. */
  private way: { loud: Slope; echo: number } | null = null;
  private loudness = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private over = false;

  private universe: Universe | null = null;
  /** When it is to begin. null: not until somebody says so, or it has begun. */
  private at: number | null = null;
  /** The moment whose passage it waits for. If it is to begin, then with that. */
  private with: Moment | null = null;
  /** That passage was broken off, and its door was at this second of the clock. */
  private since: number | null = null;
  /** The view flies to a black hole, or is there. */
  private under = false;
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
    this.passages = new Passages(ctx, this.duck.node);
  }

  /** It begins in so many seconds, or as soon as its first tones are here. If it is sinking, not before it has gone; anything
   *  else that sounds gives way to it. null: it sinks, and is only got ready. `moment`: it begins with the passage of that, and `since`:
   *  which is to go on where it would be if its door had been at this second of the clock. */
  begin(universe: Universe, after: number | null, moment: Moment | null = null, since: number | null = null): void {
    this.universe = universe;
    if (after === null) this.sink();
    this.at = after === null ? null : this.ctx.currentTime + after;
    this.since = since;
    this.with = moment;
    if (moment) this.send(moment, after ?? 0);
    else this.safely(() => this.start());
    // The file of the very first passage has the line for itself. For a minute nothing else is needed.
    if (moment !== 'T1') void this.load();
  }

  /** The game has gone on. `moment`: a new tier is there, and its passage comes. */
  follow(universe: Universe, moment: Moment | null = null): void {
    this.safely(() => this.goOn(universe));
    if (!moment) return;
    this.with = moment;
    this.since = null; // That was the door of one that it does not wait for any more.
    this.send(moment, 0);
  }

  /** The passage of this moment is sent for, which is not to come before `after` seconds have passed. */
  private send(moment: Moment, after: number): void {
    this.passages.ready(moment, after + PATIENCE, (here) => this.safely(() => {
      if (this.over || this.with !== moment) return; // A move has come in between, or another universe.
      if (!here) this.with = null;
      if (here && this.at === null) this.bring(moment);
      else this.start();
      void this.load();
    }));
  }
  /** Into the music that is there. */
  private bring(moment: Moment): void {
    const { score, zero } = this, its = PASSAGES[moment], passage = score?.piece(its.piece, this.ctx.currentTime - zero, its);
    this.with = null;
    if (!passage) return;
    this.passages.play(moment, passage, zero);
    if (this.stage) this.ask(); // Of what the score has handed out already most has to go.
  }

  /** The view sets out to a black hole, and it sinks on the way in those seconds. Or the view goes back, and it comes back with it.
   *  Meanwhile its music does not rest, so that there is something to come back. */
  dip(under: boolean, seconds: number): void {
    if (under === this.under) return;
    this.under = under;
    if (this.upFrom < Infinity) this.duck.to(under ? 0 : 1, under ? ON_THE_WAY * seconds : seconds); // Or else it has sunk for a move, and comes from there.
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

  /** Something is to be heard now. If nothing is, a tone is struck, and it begins under it. A passage that was only to come in a while
   *  comes now instead. */
  beHeard(): void {
    if (this.passages.sounds || (this.kit && !this.silent)) return;
    this.with = this.passages.takeBack() ?? this.with;
    this.at = this.ctx.currentTime;
    this.safely(() => this.start(true));
  }

  /** For good: it goes in so many seconds, and nothing is kept or fetched any more. Sooner if less lies ready of its tones, which is
   *  about three seconds if its Worker was missed only after a while. Of a passage all lies ready. */
  end(seconds: number): void {
    if (this.over) return;
    this.over = true;
    this.calling.abort();
    this.notAgain?.();
    clearInterval(this.timer);
    const { ctx, kit, duck, passages } = this, letGo = () => {
      kit?.end();
      passages.off();
      duck.node.disconnect();
    };
    if (!passages.isHeard) passages.off(); // One that was only to come does not any more.
    const goes = passages.isHeard ? seconds : Math.min(seconds, this.stage?.ready ?? 0);
    if (!goes || ctx.state !== 'running') return letGo(); // A clock that stands still would never ring.
    duck.to(0, goes);
    alarm(ctx, ctx.currentTime + goes + 0.05, letGo);
  }

  /** The passage it waits for, or else the one that sounds or is planned. `from`: the second of its door. null: nothing of it has been
   *  heard yet. `ends`: when it would be over. */
  get passage(): { moment: Moment; from: number | null; ends: number } | null {
    const { passages, with: moment, since, ctx } = this;
    if (!moment) return passages.now;
    return { moment, from: since, ends: (since ?? ctx.currentTime) + PASSAGES[moment].to - PASSAGES[moment].from };
  }

  /** Its tones are here, so it can begin. */
  get isHere(): boolean {
    return !!this.kit;
  }

  /** Nothing is to be heard of its tones, now and in the next second. */
  get silent(): boolean {
    const t = this.ctx.currentTime;
    return !this.score || [0, 0.5, 1].every((later) => this.loudAt(t + later) < QUIET);
  }

  /** For the dev panel. `course`: where it stands (course.ts). `breaks`: how often its sound has come too late. */
  says(): { doing: 'comes' | 'sounds' | 'silent' | 'sinks' | 'waits'; course: number; breaks: number; passage: ReturnType<Passages['says']> } {
    const { ctx: { currentTime: t }, kit, score, universe, goneAt, passages } = this;
    return {
      doing: this.under ? 'waits' : !score ? (!kit ? 'comes' : t < goneAt ? 'sinks' : 'waits') : passages.isHeard || !this.silent ? 'sounds' : !kit || passages.now || t < this.began + SWELLS ? 'comes' : 'silent',
      course: score ? score.look(Math.max(0, t - this.zero)).course : universe ? courseOf(universe) : 0,
      breaks: this.brokenBefore + (this.stage?.breaks ?? 0), passage: passages.says(),
    };
  }

  // ─── What it is made of ───

  private loading = false;
  /** Calls off that its tones are tried again in a while. */
  private notAgain: (() => void) | null = null;
  private brokenBefore = 0;
  /** Its tones are fetched, unless they are here or on their way. */
  private async load(): Promise<void> {
    if (this.over || this.kit || this.loading) return;
    const { ctx, calling } = this;
    this.notAgain?.();
    this.loading = true;
    try {
      const kit: Kit = await ready(ctx, { signal: calling.signal, broken: () => { if (this.kit === kit) this.fail(); } });
      if (this.over) return kit.end();
      if (!this.way) {
        const { into, echo } = furnish(ctx, this.duck.node);
        this.loudness = dBAt(courseOf(this.universe!));
        this.way = { loud: new Slope(ctx, power(this.loudness), into), echo };
      }
      this.kit = kit;
      this.stage = kit.makeRoom(ctx, this.way.loud.node);
      this.stage.echo.gain.value = this.way.echo;
      this.timer = setInterval(() => this.safely(() => this.look()), LOOKS_EVERY);
      this.start(); // If a passage has begun without them, look() hands the tones on.
    } catch (e) {
      this.fail(e);
    } finally {
      this.loading = false;
    }
  }
  private fail(why?: unknown): void {
    if (this.over) return;
    if (import.meta.env.DEV && why) console.error('[ground]', why);
    const { ctx, kit, stage, passages: { now } } = this;
    if (!this.with && !now) return this.givenUp(!!kit);
    if (kit) {
      // What lies ready is still heard.
      alarm(ctx, ctx.currentTime + stage!.ready + 0.05, () => kit.end());
      this.brokenBefore += stage!.breaks;
      clearInterval(this.timer);
      this.notes.clear();
      this.going.clear();
      this.kit = this.stage = null;
    }
    this.notAgain?.();
    this.notAgain = alarm(ctx, Math.min(ctx.currentTime + TRIES_AGAIN, (now?.ends ?? Infinity) + 0.1), () => void this.load());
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
    return this.loudness + 10 * Math.log10(sum);
  }

  /** If it is to begin, and all is here that it begins with: its tones, or a passage, and then they may come later. */
  private start(struck = false): void {
    const { ctx, stage, at, universe, passages, since, with: moment } = this;
    if (at === null || (moment ? passages.here !== moment : !stage)) return;
    const now = ctx.currentTime, from = Math.max(at, this.goneAt, now + (stage?.delay ?? AT_ONCE)), { seed, visit } = musicOf(universe!);
    const course = (this.course = courseOf(universe!)), score = compose(seed, course, { visit, swells: LOUDNESS.swells });
    const passage = moment && score.piece(PASSAGES[moment].piece, 0, { ...PASSAGES[moment], lead: 0 });
    if (!passage) score.jump(course, 0, 1);
    const tones = passage ? [] : score.until(AHEAD).tones, first = passage ? 0 : Math.min(...tones.map((e) => e.at));
    this.leave(now, (old) => (tones.some((e) => e.at < first + GIVES_WAY && e.midi !== old.midi && !friends(e.midi, old.midi)) ? RUBS : GIVES_WAY));
    if (from < this.upFrom) this.duck.to(1, 0, undefined, (this.upFrom = from));
    this.at = this.with = this.since = null;
    this.score = score;
    this.zero = (passage && since) ?? from - first; // The first tone is there at once.
    this.began = from;
    if (passage) passages.play(moment, passage, this.zero);
    else passages.fadeOut(GIVES_WAY);
    if (!stage) return;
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
    this.passages.fadeOut(SINKS);
    if (!this.score) return;
    this.goneAt = this.ctx.currentTime + SINKS;
    this.upFrom = Infinity;
    this.duck.to(0, SINKS);
    this.leave(this.goneAt - LAST, () => LAST);
  }

  private look(): void {
    const loudness = dBAt(this.course);
    if (loudness !== this.loudness) this.way!.loud.to(power((this.loudness = loudness)), LOUDER);
    this.score?.swell(LOUDNESS.swells);
    if (this.ctx.currentTime !== this.asked) this.ask(); // Or else the clock stands still.
  }
  /** Twice a second or more. */
  private ask(): void {
    const { ctx, score, zero, notes, going } = this, t = (this.asked = ctx.currentTime);
    if (score) {
      if (this.under) score.goOn();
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
