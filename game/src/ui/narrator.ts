// ui/narrator.ts — when the narrator speaks. No React and no window: NarratorSurface.tsx
// shows what is said here, and says whether anybody is looking. Unit-tested in
// src/test/engine/narrator.test.ts.
//
//   One line at a time, with a pause after each. What is due waits in the store and is saved
//   with the universe, until it has stood long enough to be read. So a line that a tier-up,
//   a hidden page or the end of a visit cuts short comes again.
//   An arrival belongs to the move that is playing, so it does not wait: the line on screen
//   makes way for it. A line nobody asked for makes way for a purchase, too.
//   After a quiet minute, with the hands still, one of the lines for that (quietLines.ts), at
//   most once per visit.

import { storeApi, type GameStore } from '../store';
import type { DueLine, NarratorMemory } from '../engine';
import { shellAwaited } from '../scene/components/solar/solarNow';
import { firstToCome } from '../scene/flight/first';
import { atTheHole, CENTER, useFlight, wanted } from '../scene/flight/flightState';
import { stillTrue } from './cards';
import { addLine, ARRIVAL, heardMs, staysMs, waveMs, wordsOf } from './narratorQueue';
import { QUIET_LINES, quietAfter, RETURN_LINES } from './quietLines';
import { NEW_VISIT_AFTER_MS } from './visit';

export interface Said {
  text: string;
  /** What it speaks of: an upgrade, an arrival, or nothing in particular (UNASKED). */
  of: string;
  /** Set once it goes: how long that takes, in ms. */
  leaves?: number;
}

const FADE_MS = 4000, MAKES_WAY_MS = 500;
const PAUSE_MS = 1200, FIRST_PAUSE_MS = 2500;
/** An arrival's line begins this long after the tier-up, when the new scene is there and it
 *  is known where there is room in it. */
const ARRIVES_MS = 600;
/** Magnetosphere speaks of the shell around the Earth, which rises once the Earth is in the
 *  picture. Its line waits for that, but not for ever. */
const OF_THE_EARTH = 'Magnetosphere', LOOK_AGAIN_MS = 250, WAIT_AT_MOST_MS = 30_000;

const MINUTE = 60_000;
/** A quiet minute has no purchase, tier-up or line in it, and at its end nobody is tapping,
 *  but somebody was not long ago. */
const QUIET_FOR = MINUTE, HANDS_STILL_FOR = 20_000, SEEN_WITHIN = 3 * MINUTE;
const GREETING = 'greeting', QUIET = 'quiet', UNASKED = [GREETING, QUIET];
const AWAY_SEC = 60, LONG_AWAY_SEC = 12 * 60 * 60;

export class Narrator {
  private readonly show: (said: Said | null) => void;
  private readonly quietLines: typeof QUIET_LINES;
  private readonly unsubscribe: () => void;
  private readonly stopFollowing: () => void;
  private readonly quietCheck: ReturnType<typeof setInterval> | undefined;
  private timers: ReturnType<typeof setTimeout>[] = [];

  /** What this narrator itself last put into the store. */
  private kept: NarratorMemory | null = null;
  /** The line on screen. */
  private said: Said | null = null;
  /** Speaking, or pausing between two lines. */
  private busy = false;
  private present = true;
  private greeting = '';
  private waitsSince = 0;
  /** When the universe was opened with the line of Sagittarius A* still owed: then the view
   *  flies there as soon as T5 is on stage (scene/flight/first.ts). 0 once it does. */
  private flightDueSince = 0;

  private leftAt = 0;
  private lastEvent = Date.now();
  private lastTouch = Date.now();
  private spokeUnasked = false;

  constructor(show: (said: Said | null) => void, quietLines = QUIET_LINES) {
    this.show = show;
    this.quietLines = quietLines;
    this.unsubscribe = storeApi.subscribe(this.listen);
    this.stopFollowing = useFlight.subscribe(this.follow);
    this.opened();
    if (Object.keys(quietLines).length > 0) this.quietCheck = setInterval(this.breakSilence, 5000);
    this.later(FIRST_PAUSE_MS, this.next);
  }

  stop(): void {
    this.unsubscribe();
    this.stopFollowing();
    clearInterval(this.quietCheck);
    this.clear();
  }

  /** Whether the player can see the page. */
  setPresent(present: boolean): void {
    if (present === this.present) return;
    this.present = present;
    if (present) {
      this.lastTouch = this.lastEvent = Date.now();
      if (Date.now() - this.leftAt >= NEW_VISIT_AFTER_MS) this.spokeUnasked = false;
      this.later(FIRST_PAUSE_MS, this.next);
    } else {
      this.leftAt = Date.now();
      this.clear();
      this.end();
    }
  }

  touched(): void {
    this.lastTouch = Date.now();
  }

  private readonly listen = ({ snapshot: now, narrator }: GameStore, before: GameStore): void => {
    if (now && now !== before.snapshot) {
      const { recentPurchase: bought, recentTierUp: up, offlineReturn: back } = now;
      if (bought) this.owe({ of: bought.name, level: bought.level });
      if (up) this.owe({ of: ARRIVAL, level: up.toTier });
      if (back && back.elapsedSec >= AWAY_SEC) this.greeting = back.elapsedSec >= LONG_AWAY_SEC ? RETURN_LINES.long : RETURN_LINES.short;
    }
    // Another universe has taken this one's place.
    if (narrator !== before.narrator && narrator !== this.kept) {
      this.opened();
      if (this.present) this.next();
    }
  };

  private opened(): void {
    this.flightDueSince = firstToCome() ? Date.now() : 0;
  }

  private owe(line: DueLine): void {
    this.lastEvent = Date.now();
    if (!wordsOf(line)) return;
    this.keep(({ due }) => ({ due: addLine(due, line) }));
    if (!this.present) return;
    if (this.said && this.makesWay(this.said, line)) this.leave(MAKES_WAY_MS, ARRIVES_MS - MAKES_WAY_MS);
    else if (line.of === ARRIVAL) this.pause(ARRIVES_MS);
    // Whether the view flies to what it speaks of is known in a moment.
    else if (!this.busy && line.of === CENTER) this.later(LOOK_AGAIN_MS, this.next);
    else if (!this.busy) this.next();
  }

  private makesWay(said: Said, line: DueLine): boolean {
    if (line.of === ARRIVAL || !stillTrue(said.of, storeApi.getState().snapshot?.levels ?? {})) return true;
    return UNASKED.includes(said.of) && said.leaves !== MAKES_WAY_MS && !this.mustWait(line);
  }

  private readonly next = (): void => {
    this.clear();
    this.end();
    // A save can hold lines this version has no words for, and one can have stopped being true.
    const { levels } = storeApi.getState().snapshot ?? {}, holds = (d: DueLine) => wordsOf(d) && stillTrue(d.of, levels ?? {});
    if (!storeApi.getState().narrator.due.every(holds)) this.keep(({ due }) => ({ due: due.filter(holds) }));
    const { narrator } = storeApi.getState();
    if (!narrator.due.some((d) => d.of === OF_THE_EARTH)) this.waitsSince = 0;
    const line = this.greeting ? undefined : narrator.due.find((d) => !this.mustWait(d));
    if (this.greeting) this.speak(this.greeting, GREETING);
    else if (line) this.speak(wordsOf(line), line.of, ({ due }) => ({ due: due.filter((d) => d !== line) }));
    else if (narrator.due.length > 0) this.later(LOOK_AGAIN_MS, this.next);
    this.greeting = '';
  };

  /** `heard`: what is remembered once it has stood long enough. */
  private speak(text: string, of: string, heard?: (memory: NarratorMemory) => Partial<NarratorMemory>): void {
    this.busy = true;
    this.show((this.said = { text, of }));
    if (heard) this.later(heardMs(text), () => this.keep(heard));
    this.later(waveMs(text) + staysMs(text), () => this.leave(FADE_MS, PAUSE_MS));
  }

  private leave(ms: number, pause: number): void {
    this.clear();
    this.show((this.said = { ...this.said!, leaves: ms }));
    this.later(ms, () => {
      this.end();
      this.pause(pause);
    });
  }

  /** Nothing is on screen any more. */
  private end(): void {
    if (this.said) {
      this.lastEvent = Date.now();
      this.show((this.said = null));
    }
    this.busy = false;
  }

  private pause(ms: number): void {
    this.clear();
    this.busy = true;
    this.later(ms, this.next);
  }

  /** On the flight to the center of T5 nothing is said on the way in, and there only the line
   *  about it, if it can still be read before the view leaves. As that leaves it goes, before
   *  the light of the galaxy's middle comes up behind it. If it cannot have been read by then,
   *  it is spoken in T5. */
  private readonly follow = ({ stage }: { stage: string | null }): void => {
    const { said } = this;
    if (stage) this.flightDueSince = 0;
    if (stage === 'in' && said && !said.leaves) this.leave(MAKES_WAY_MS, 0);
    if (stage === 'there' && !said && this.present) this.next();
    if (stage === 'out' && said?.of === CENTER && !said.leaves) this.leave(1200, PAUSE_MS);
  };

  private mustWait(line: DueLine): boolean {
    const { stage } = useFlight.getState();
    if (wanted.flight && line.of === CENTER) return true;
    if (stage) return stage !== 'there' || line.of !== CENTER || 1000 * atTheHole.stays < heardMs(wordsOf(line));
    if (line.of === CENTER && (storeApi.getState().snapshot?.currentTier ?? 5) === 5 && Date.now() - this.flightDueSince < WAIT_AT_MOST_MS) return true;
    if (line.of !== OF_THE_EARTH || !shellAwaited()) return false;
    this.waitsSince ||= Date.now();
    return Date.now() - this.waitsSince < WAIT_AT_MOST_MS;
  }

  private readonly breakSilence = (): void => {
    const now = Date.now(), { narrator, snapshot } = storeApi.getState();
    if (this.busy || !this.present || this.spokeUnasked || narrator.due.length > 0 || useFlight.getState().stage) return;
    const still = now - this.lastTouch;
    if (now - this.lastEvent < QUIET_FOR || still < HANDS_STILL_FOR || still > SEEN_WITHIN) return;
    const tier = snapshot?.currentTier ?? 0, lines = this.quietLines[tier] ?? [];
    const numbers = lines.map((_, i) => `${tier}.${i + 1}`), next = numbers.findIndex((n) => !narrator.quiet.includes(n) && !quietAfter(n, snapshot?.levels ?? {}));
    if (next < 0) return;
    this.spokeUnasked = true;
    this.speak(lines[next], QUIET, ({ quiet }) => ({ quiet: [...quiet, numbers[next]] }));
  };

  private keep(change: (memory: NarratorMemory) => Partial<NarratorMemory>): void {
    const { narrator } = storeApi.getState();
    storeApi.setState({ narrator: (this.kept = { ...narrator, ...change(narrator) }) });
  }

  private later(ms: number, then: () => void): void {
    this.timers.push(setTimeout(then, ms));
  }

  private clear(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
  }
}
