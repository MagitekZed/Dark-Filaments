// ui/handPace.ts — how fast the hand has tapped lately. The first number at the top left (MassReadout.tsx)
// rises by that many taps a second. PURE: it is told the time. Its clock is useHandPace.ts.
// Unit-tested in src/test/engine/hand_pace.test.ts.
//
// Every tap stands for the time since the one before it, and the pace is the average of that over the last
// seconds. So it is exact as soon as somebody taps evenly, and it does not go up and down between their
// taps, as a plain count of the last seconds would. It goes up at once. When the next tap is overdue it
// sinks, softly at both ends, until nothing is left.
//
// It counts taps and not mass, so that a purchase shows at once in all of the number.

import type { GameStore } from '../store';

/** So much longer than those before it a tap may take until it is overdue, and so many seconds more, for a
 *  phone that is busy. */
const PATIENCE = 1.2, BUSY = 0.1;
/** A finger is no clock. The pace is a round one, and another one only if it is so far off, both in taps a
 *  second, or in seconds for one tap where that is slower. */
const ROUND = 0.1, OFF = 0.1;
/** A step down of less than this part is taken at once. Sinking, it would keep the last digits running. */
const STEP = 0.05;

const fromOne = (pace: number) => (pace >= 1 ? pace - 1 : 1 - 1 / pace);
const toPace = (off: number) => (off >= 0 ? 1 + off : 1 / (1 - off));

/** The time that one tap, or a few at once, stand for. */
interface Stretch {
  from: number;
  to: number;
  taps: number;
}

/** All times in seconds of the game. `second` is so long as a second of the player: the dev panel can make
 *  the game run faster. */
class Pace {
  private stretches: Stretch[] = [];
  /** At the last tap it was so high, and goes down to its pace from there. */
  private high = 0;
  private pace = 0;
  private overdue = 0;

  /** Nobody knows yet how fast the next tap comes: the first one counts as one a second. */
  add(taps: number, now: number, lately: number, second: number): void {
    const before = this.at(now, lately), last = this.stretches.at(-1);
    const begins = !last || now - last.to >= lately;
    if (begins) this.stretches = [{ from: now - second, to: now, taps }];
    else if (now <= last.to) last.taps += taps;
    else this.stretches.push({ from: last.to, to: now, taps });
    const { to } = this.stretches.at(-1)!, from = Math.max(this.stretches[0].from, to - lately);
    this.stretches = this.stretches.filter((s) => s.to > from);
    let sum = 0, count = 0;
    for (const s of this.stretches) {
      const share = (s.to - Math.max(s.from, from)) / (s.to - s.from);
      sum += share * s.taps;
      count += share;
    }
    const is = fromOne(sum / (to - from));
    if (begins || Math.abs(is - fromOne(this.pace)) > OFF) this.pace = toPace(Math.round(is / ROUND) * ROUND);
    this.high = before * (1 - STEP) > this.pace ? before : this.pace;
    this.overdue = to + (PATIENCE * (to - from)) / count + BUSY * second;
  }

  /** Taps a second, as shown. */
  at(now: number, lately: number): number {
    const last = this.stretches.at(-1);
    if (!last) return 0;
    const gone = (since: number, t: number) => Math.min(1, Math.max(0, t - since) / lately);
    const on = this.pace + (this.high - this.pace) * (1 - gone(last.to, Math.min(now, this.overdue))) ** 2;
    // A tap that is only a little late is hardly seen to be.
    const late = gone(this.overdue, now);
    return on * (1 - late) ** 3 * (1 + 3 * late);
  }

  /** From when on it changes, if nobody taps. */
  changes(now: number, lately: number): number {
    const last = this.stretches.at(-1);
    if (!last || now >= this.overdue + lately) return Infinity;
    return now >= this.overdue || (this.high > this.pace && now < last.to + lately) ? now : this.overdue;
  }
}

/** Taps a second, and how many of them get what only the hand gives (one a second at most). */
export interface HandPace {
  taps: number;
  first: number;
}
export const AT_REST: HandPace = { taps: 0, first: 0 };

/** What it hears of the store. */
export type Heard = Pick<GameStore, 'tapsSent' | 'liveSpeed'>;

export class HandMeter {
  private readonly taps = new Pace();
  private readonly first = new Pace();
  private sent: number;
  private lastTap = -Infinity;
  /** The engine's own rule (engine.worker.ts), without its ticks: of what only the hand gives, a tap gets as
   *  much as seconds have passed unused, one at most, and one of them is kept for a later tap. */
  private unused = 1;
  /** Seconds of the game that have passed at `heard`. */
  private passed = 0;
  private heard = 0;
  private speed: number;
  private readonly seconds: number;

  /** `seconds`: so long a tap counts as one of the last. Taps from before do not count. All times given to
   *  it and by it are the player's own, in seconds. */
  constructor(seconds: number, { tapsSent, liveSpeed }: Heard) {
    this.seconds = seconds;
    this.sent = tapsSent;
    this.speed = liveSpeed;
  }

  private inGame(now: number): number {
    return this.passed + (now - this.heard) * this.speed;
  }
  private get lately(): number {
    return this.seconds * this.speed;
  }

  /** Whether there is something new. */
  hear({ tapsSent, liveSpeed }: Heard, at: number): boolean {
    const now = this.inGame(at), taps = tapsSent - this.sent;
    this.passed = now;
    this.heard = at;
    this.speed = liveSpeed;
    this.sent = tapsSent;
    if (taps <= 0) return false;
    const free = this.unused + now - this.lastTap, first = Math.min(taps, free);
    this.unused = Math.min(1, free - first);
    this.lastTap = now;
    this.taps.add(taps, now, this.lately, liveSpeed);
    this.first.add(first, now, this.lately, liveSpeed);
    return true;
  }

  at(at: number): HandPace {
    const now = this.inGame(at);
    return { taps: this.taps.at(now, this.lately), first: Math.min(1, this.first.at(now, this.lately)) };
  }

  /** From when on `at` changes, if nobody taps. */
  changes(at: number): number {
    const now = this.inGame(at), next = Math.min(this.taps.changes(now, this.lately), this.first.changes(now, this.lately));
    return at + (next - now) / this.speed;
  }
}
