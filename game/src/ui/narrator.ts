// ui/narrator.ts — when the narrator speaks. No React and no window: NarratorSurface.tsx
// shows what is said here, and says whether anybody is looking. Unit-tested in
// src/test/engine/narrator.test.ts.
//
//   One line at a time, with a pause after each. What is due waits in the store and is saved
//   with the universe, until it has stood long enough to be read. So a line that a tier-up,
//   a hidden page or the end of a visit cuts short comes again. One that was cut short three
//   times lets the others speak first.
//   An arrival belongs to the move that is playing, so it does not wait: the line on screen
//   makes way for it. A line nobody asked for makes way for a purchase, too.
//   On the two moves of T6 (scene/moves) only the move's own line is spoken, at its second of
//   the move. The narrator asks for these moves, because each is still to come for as long as its
//   line is owed. It also counts how often they, and the first flight in T5, were tried: after three
//   times the line is spoken where the view rests.
//   While a visit opens and the picture is not there yet, nothing is said, and nothing that is
//   awaited is given up.
//   After a quiet minute, with the hands still, one of the lines for that (quietLines.ts), at
//   most once per visit.

import { storeApi, type GameStore } from '../store';
import type { DueLine, NarratorMemory } from '../engine';
import { shellAwaited } from '../scene/components/solar/shellAwaited';
import { firstToCome } from '../scene/flight/first';
import { atTheHole, CENTER, useFlight, wanted, type FlightState } from '../scene/flight/flightState';
import { askFor, COMES_WITHIN_MS, onTheWay, paceOf, useMove, type MoveName, type MoveState } from '../scene/moves/moveState';
import { timesOf } from '../scene/moves/moveTimes';
import { askForOwed, inTierOfMoves, moveOf, owed, putRight, restingPlace, toCome } from '../scene/moves/owed';
import { isUnderWay } from '../scene/moves/underWay';
import { comingUp } from '../scene/stage/drawing';
import { stillTrue } from './cards';
import { addLine, ARRIVAL, breathsOf, givesWay, heardMs, inTurn, sameLine, staysMs, waveMs, wordsOf } from './narratorQueue';
import { QUIET_LINES, quietAfter, RETURN_LINES } from './quietLines';
import { NEW_VISIT_AFTER_MS } from './visit';

export interface Said {
  text: string;
  /** What it speaks of: an upgrade, an arrival, or nothing in particular (UNASKED). */
  of: string;
  /** If it was owed: which level of that, or of an arrival which tier. */
  level?: number;
  /** How many of its breaths have come, if it has more than one (narratorQueue.ts). */
  breaths?: number;
  /** The move of T6 it belongs to: then its place in the picture is made for it (linePlace.ts). */
  move?: MoveName;
  /** It was begun so often that no card waits for it any more. */
  givesWay?: boolean;
  /** Set once it goes: how long that takes, in ms. */
  leaves?: number;
}
/** What cards may wait for while this is on the screen (cards.ts). */
export const holdsBack = (said: Said | null): string => (said && !said.givesWay ? said.of : '');

const FADE_MS = 4000, MAKES_WAY_MS = 500;
const PAUSE_MS = 1200, FIRST_PAUSE_MS = 2500;
/** An arrival's line begins this long after the tier-up, when the new scene is there and it
 *  is known where there is room in it. */
const ARRIVES_MS = 600;
/** Magnetosphere speaks of the shell around the Earth, which rises once the Earth is in the
 *  picture. Its line waits for that, but not for ever. */
const OF_THE_EARTH = 'Magnetosphere', LOOK_AGAIN_MS = 250, WAIT_AT_MOST_MS = 30_000;
/** How soon at the earliest a move is asked again how far it has come: a slow one stands a while. */
const A_FRAME_MS = 16;

const MINUTE = 60_000;
/** A quiet minute has no purchase, tier-up or line in it, and at its end nobody is tapping,
 *  but somebody was not long ago. */
const QUIET_FOR = MINUTE, HANDS_STILL_FOR = 20_000, SEEN_WITHIN = 3 * MINUTE;
const GREETING = 'greeting', QUIET = 'quiet', UNASKED = [GREETING, QUIET];
const soon = (ms: number) => Math.min(LOOK_AGAIN_MS, Math.max(A_FRAME_MS, ms));
const AWAY_SEC = 60, LONG_AWAY_SEC = 12 * 60 * 60;

export class Narrator {
  private readonly show: (said: Said | null) => void;
  private readonly quietLines: typeof QUIET_LINES;
  private readonly unsubscribe: () => void;
  private readonly stopFollowing: Array<() => void>;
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
  /** Since when a move of T6 is awaited, asked for or beginning with the tier-up. 0 once it is there. */
  private moveDueSince = 0;

  private leftAt = 0;
  private lastEvent = Date.now();
  private lastTouch = Date.now();
  private spokeUnasked = false;
  /** Which of the lines for the quiet minute is on the screen. */
  private quietOne = '';

  constructor(show: (said: Said | null) => void, quietLines = QUIET_LINES) {
    this.show = show;
    this.quietLines = quietLines;
    this.unsubscribe = storeApi.subscribe(this.listen);
    this.stopFollowing = [useFlight.subscribe(this.follow), useMove.subscribe(this.goAlong)];
    this.opened();
    if (Object.keys(quietLines).length > 0) this.quietCheck = setInterval(this.breakSilence, 5000);
    this.later(FIRST_PAUSE_MS, this.next);
  }

  stop(): void {
    this.unsubscribe();
    for (const stop of this.stopFollowing) stop();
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
      // Whoever was away while the line of the arrival stood gets it where it belongs.
      if (this.moveDueSince || askForOwed(true)) this.moveDueSince = Date.now();
      const { move } = useMove.getState();
      // A move has waited. Its still picture waits for all of its line, too.
      if (move && onTheWay.still && owed(move)) onTheWay.t = Math.min(onTheWay.t, timesOf(move, true).line[0]);
      // On the way the line comes sooner, or there would be no time left to read it.
      this.later(move ? ARRIVES_MS : FIRST_PAUSE_MS, this.next);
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
      // Another tab has played on to T6. Its lines came before its tier, so the move has not been asked for.
      const late = !up && now.currentTier !== before.snapshot?.currentTier && askForOwed(true);
      if (late) this.moveDueSince = Date.now();
      // A quiet line can have stopped being true with a jump of the dev panel.
      if (this.said && !this.said.leaves && (late || (this.said.of === QUIET && quietAfter(this.quietOne, now.levels)))) this.leave(MAKES_WAY_MS, PAUSE_MS);
    }
    // Another universe has taken this one's place.
    if (narrator !== before.narrator && narrator !== this.kept) {
      this.opened();
      this.clear();
      this.end();
      // By then it is known whether its picture has to come up first.
      if (this.present) this.later(ARRIVES_MS, this.next);
    }
  };

  private opened(): void {
    this.flightDueSince = firstToCome() ? Date.now() : 0;
    putRight();
    this.moveDueSince = askForOwed(true) ? Date.now() : 0;
  }

  private owe(line: DueLine): void {
    this.lastEvent = Date.now();
    if (!wordsOf(line)) return;
    const move = moveOf(line), { move: now, left } = useMove.getState();
    // The dev panel may have shown it before. Now it is real: it has all its tries, and whoever waits
    // for it to be owed (flight/first.ts) is to hear of it.
    this.keep(({ due }) => ({ due: due.filter((d) => !sameLine(d, line)) }));
    this.keep(({ due }) => ({ due: addLine(due, line) }));
    if (move) this.moveDueSince = Date.now();
    if (move === 'crossing' && !now) {
      // It sets out from beside Andromeda.
      if (left === 'P2') putRight();
      askFor(move);
    }
    if (!this.present) return;
    if (this.said && this.makesWay(this.said, line)) this.leave(MAKES_WAY_MS, ARRIVES_MS - MAKES_WAY_MS);
    else if (line.of === ARRIVAL) this.pause(ARRIVES_MS);
    // Whether the view flies to what it speaks of is known in a moment.
    else if (!this.busy && line.of === CENTER) this.later(LOOK_AGAIN_MS, this.next);
    else if (!this.busy) this.next();
  }

  private makesWay(said: Said, line: DueLine): boolean {
    // On the arrival its line stays, whatever is bought meanwhile.
    if (line.of === ARRIVAL || (said.move !== 'arrival' && !this.isTrue(said))) return true;
    return UNASKED.includes(said.of) && said.leaves !== MAKES_WAY_MS && !this.mustWait(line);
  }

  private isTrue(line: Pick<Said, 'of' | 'level'>): boolean {
    return stillTrue(line, storeApi.getState().snapshot?.levels ?? {});
  }

  /** Whether it is still to be said. A save can hold lines this version has no words for, and one can have
   *  stopped being true. The arrival's stays for as long as the arrival is still to be seen. */
  private readonly holds = (line: DueLine): boolean =>
    !!wordsOf(line) && (this.isTrue(line) || (moveOf(line) === 'arrival' && (useMove.getState().move === 'arrival' || toCome('arrival'))));

  private readonly next = (): void => {
    this.clear();
    this.end();
    if (comingUp.now) {
      // What is awaited cannot come before there is a picture. On a slow phone that can take a while.
      if (this.moveDueSince) this.moveDueSince = Date.now();
      if (this.flightDueSince) this.flightDueSince = Date.now();
      this.later(LOOK_AGAIN_MS, this.next);
      return;
    }
    if (!storeApi.getState().narrator.due.every(this.holds)) this.keep(({ due }) => ({ due: due.filter(this.holds) }));
    const { narrator } = storeApi.getState();
    if (!narrator.due.some((d) => d.of === OF_THE_EARTH)) this.waitsSince = 0;
    const greeting = isUnderWay() || this.moveComes() ? '' : this.greeting;
    const line = greeting ? undefined : inTurn(narrator.due).find((d) => !this.mustWait(d));
    if (greeting) {
      this.greeting = '';
      this.speak({ text: greeting, of: GREETING });
    } else if (line) this.speakOwed(line);
    else if (narrator.due.length > 0 || this.greeting) this.later(this.untilItsLine(), this.next);
  };

  private speakOwed(line: DueLine): void {
    const move = moveOf(line), now = useMove.getState();
    // The crossing's line may come, and may stay, after the view has settled beyond Andromeda.
    const place = move && (now.move === move || (move === 'crossing' && inTierOfMoves() && restingPlace() === 'P2')) ? move : undefined;
    const begun = { ...line, begun: (line.begun ?? 0) + 1 };
    this.keep(({ due }) => ({ due: due.map((d) => (d === line ? begun : d)) }));
    this.speak({ text: wordsOf(line), of: line.of, level: line.level, move: place, ...(givesWay(begun) && { givesWay: true }) }, ({ due }) => {
      // Its move has not come and need not any more.
      if (move && !now.move && this.moveDueSince) putRight();
      if (move) this.moveDueSince = 0;
      // It may have been counted as tried meanwhile.
      return { due: due.filter((d) => !sameLine(d, line)) };
    });
  }

  /** `heard`: what is remembered once all of it has stood long enough. On a move of T6 its
   *  breaths come and it goes at their seconds of the move, elsewhere each breath comes when the
   *  one before can have been read. */
  private speak(line: Said, heard?: (memory: NarratorMemory) => Partial<NarratorMemory>): void {
    this.busy = true;
    const { text, move } = line;
    const breaths = breathsOf(text), times = useMove.getState().move && move ? timesOf(move, onTheWay.still) : undefined;
    const breathe = (n: number): void => {
      this.show((this.said = { ...line, ...(breaths.length > 1 && { breaths: n }) }));
      const breath = breaths[n - 1], goes = times?.goes;
      if (n < breaths.length) {
        this.later(heardMs(breath), () => this.atSecond(times?.line[n], () => breathe(n + 1)));
        return;
      }
      if (heard) this.later(heardMs(breath), () => this.keep(heard));
      if (goes) this.later(heardMs(breath), () => this.atSecond(goes.at, () => this.leave(1000 * goes.seconds, PAUSE_MS)));
      else this.later(waveMs(breath) + staysMs(text), () => this.leave(FADE_MS, PAUSE_MS));
    };
    breathe(1);
  }

  /** As soon as the move has come to this second, however fast it goes. Without one at once. */
  private atSecond(second: number | undefined, then: () => void): void {
    const ms = second === undefined ? 0 : this.untilSecond(second);
    if (ms <= 0) then();
    else this.later(soon(ms), () => this.atSecond(second, then));
  }

  /** In ms, if the move goes on as it does. */
  private untilSecond(second: number): number {
    const { move } = useMove.getState();
    return move ? (1000 * (second - onTheWay.t)) / paceOf(move) : 0;
  }

  /** How soon to look again whether something may be said. */
  private untilItsLine(): number {
    const { move } = useMove.getState(), ms = move ? this.untilSecond(timesOf(move, onTheWay.still).line[0]) : 0;
    return ms > 0 ? soon(ms) : LOOK_AGAIN_MS;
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
  private readonly follow = ({ stage, tried }: FlightState, before: FlightState): void => {
    const { said } = this;
    if (tried && !before.tried) this.count(({ of }) => of === CENTER);
    if (stage) this.flightDueSince = 0;
    if (stage === 'in' && said && !said.leaves) this.leave(MAKES_WAY_MS, 0);
    if (stage === 'there' && !said && this.present) this.next();
    if (stage === 'out' && said?.of === CENTER && !said.leaves) this.leave(1200, PAUSE_MS);
  };

  /** One of the two moves of T6 begins, and what is on the screen makes way. Or it is over. */
  private readonly goAlong = ({ move, tried }: MoveState, before: MoveState): void => {
    const { said } = this;
    if (tried && !before.tried) this.count((line) => moveOf(line) === move);
    if (move === before.move) return;
    if (move) {
      this.moveDueSince = 0;
      if (said) {
        if (said.leaves !== MAKES_WAY_MS) this.leave(MAKES_WAY_MS, 0);
      } else if (this.present) this.next();
      return;
    }
    // The quiet minute is counted from here.
    this.lastEvent = Date.now();
    // Cut off on the way: its line does not outlive it.
    if (said?.move === 'arrival' && !said.leaves) this.leave(MAKES_WAY_MS, PAUSE_MS);
    // Andromeda was bought on the way to it.
    if (askForOwed(false)) this.moveDueSince = Date.now();
  };

  /** The view has been seen to set out to where this line belongs. */
  private count(is: (line: DueLine) => boolean): void {
    this.keep(({ due }) => ({ due: due.map((d) => (is(d) ? { ...d, tries: (d.tries ?? 0) + 1 } : d)) }));
  }

  private moveComes(): boolean {
    return Date.now() - this.moveDueSince < COMES_WITHIN_MS && inTierOfMoves();
  }

  /** The line of a move waits for its second, or until the view rests again, if it could no longer be
   *  read before it has to go. */
  private canBeRead(line: DueLine, move: MoveName): boolean {
    const times = timesOf(move, onTheWay.still), pace = paceOf(move) / 1000;
    let { t } = onTheWay;
    if (t < times.line[0]) return false;
    breathsOf(wordsOf(line)).forEach((breath, n) => { t = Math.max(t, times.line[n] ?? 0) + pace * heardMs(breath); });
    return !times.goes || t <= times.goes.at;
  }

  private mustWait(line: DueLine): boolean {
    const { stage } = useFlight.getState(), { move } = useMove.getState();
    // On a move of T6, and for a moment before it, only what belongs to it is said.
    if (move) return moveOf(line) !== move || !this.canBeRead(line, move);
    if (this.moveComes()) return true;
    // The arrival's line, once Andromeda is bought: only the arrival can still show what it says.
    if (!this.isTrue(line)) return true;
    if (wanted.flight && line.of === CENTER) return true;
    if (stage) return stage !== 'there' || line.of !== CENTER || 1000 * atTheHole.stays < heardMs(wordsOf(line));
    if (line.of === CENTER && (storeApi.getState().snapshot?.currentTier ?? 5) === 5 && Date.now() - this.flightDueSince < WAIT_AT_MOST_MS) return true;
    if (line.of !== OF_THE_EARTH || !shellAwaited()) return false;
    this.waitsSince ||= Date.now();
    return Date.now() - this.waitsSince < WAIT_AT_MOST_MS;
  }

  private readonly breakSilence = (): void => {
    const now = Date.now(), { narrator, snapshot } = storeApi.getState();
    if (this.busy || !this.present || comingUp.now || this.spokeUnasked || narrator.due.length > 0 || isUnderWay() || this.moveComes()) return;
    const still = now - this.lastTouch;
    if (now - this.lastEvent < QUIET_FOR || still < HANDS_STILL_FOR || still > SEEN_WITHIN) return;
    const tier = snapshot?.currentTier ?? 0, lines = this.quietLines[tier] ?? [];
    const numbers = lines.map((_, i) => `${tier}.${i + 1}`), next = numbers.findIndex((n) => !narrator.quiet.includes(n) && !quietAfter(n, snapshot?.levels ?? {}));
    if (next < 0) return;
    this.spokeUnasked = true;
    this.quietOne = numbers[next];
    this.speak({ text: lines[next], of: QUIET }, ({ quiet }) => ({ quiet: [...quiet, numbers[next]] }));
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
