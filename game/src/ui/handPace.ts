// ui/handPace.ts — how fast the hand has tapped lately. The first number at the top left (MassReadout.tsx)
// rises by that many taps a second. PURE: it is told the time. Its clock is useHandPace.ts.
// Unit-tested in src/test/engine/hand_pace.test.ts.
//
// Every tap stands for the time since the one before it, and the pace is the average of that over the last
// seconds. So it is exact as soon as somebody taps evenly, and it does not go up and down between their
// taps, as a plain count of the last seconds would. It goes up at once. When the next tap is overdue it
// sinks, fast at first and then slower, until nothing is left.
//
// It counts taps and not mass, so that a purchase shows at once in all of the number.

import type { GameStore } from '../store';

/** So much longer than those before it a tap may take until it is overdue, and so many seconds more, for a
 *  phone that is busy. */
const PATIENCE = 1.2, BUSY = 0.1;
/** A finger is no clock. The pace is a round one, and another one only if it is so far off, both in taps a
 *  second, or in seconds for one tap where that is slower. */
const ROUND = 0.1, OFF = 0.07;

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
  /** At the last tap it was so high, and goes down to its pace if that is lower. */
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
    this.high = Math.max(before, this.pace);
    this.overdue = to + (PATIENCE * (to - from)) / count + BUSY * second;
  }

  /** Taps a second, as shown. */
  at(now: number, lately: number): number {
    const last = this.stretches.at(-1);
    if (!last) return 0;
    const left = (since: number, t: number) => (1 - Math.min(1, Math.max(0, t - since) / lately)) ** 2;
    const on = this.pace + (this.high - this.pace) * left(last.to, Math.min(now, this.overdue));
    return on * left(this.overdue, now);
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

/** What it hears of the store. The engine says which taps really got what only the hand gives. */
export type Heard = Pick<GameStore, 'tapsSent' | 'snapshot' | 'liveSpeed'>;

export class HandMeter {
  private readonly taps = new Pace();
  private readonly first = new Pace();
  private sent: number;
  private counted: number;
  /** Of the first ones, those shown before the engine has said so. */
  private ahead = 0;
  private lastTap = -Infinity;
  private lastFirst = -Infinity;
  /** Seconds of the game that have passed at `heard`. */
  private passed = 0;
  private heard = 0;
  private speed: number;
  private readonly seconds: number;

  /** `seconds`: so long a tap counts as one of the last. Taps from before do not count. All times given to
   *  it and by it are the player's own, in seconds. */
  constructor(seconds: number, { tapsSent, snapshot, liveSpeed }: Heard) {
    this.seconds = seconds;
    this.sent = tapsSent;
    this.counted = snapshot?.handCounted ?? 0;
    this.speed = liveSpeed;
  }

  private inGame(now: number): number {
    return this.passed + (now - this.heard) * this.speed;
  }
  private get lately(): number {
    return this.seconds * this.speed;
  }

  /** Whether there is something new. */
  hear({ tapsSent, snapshot, liveSpeed }: Heard, at: number): boolean {
    const now = this.inGame(at);
    this.passed = now;
    this.heard = at;
    this.speed = liveSpeed;
    const add = (pace: Pace, taps: number) => pace.add(taps, this.lastTap, this.lately, liveSpeed);

    const taps = tapsSent - this.sent, told = snapshot?.handCounted ?? 0;
    let first = 0;
    if (taps > 0) {
      this.lastTap = now;
      add(this.taps, taps);
      // The engine will count it so: it said that the next one gets it, or a second has passed.
      if ((snapshot?.handFree && !this.ahead) || now - this.lastFirst >= 1) {
        first = 1;
        this.ahead++;
      }
    }
    const news = Math.max(0, told - this.counted), known = Math.min(news, this.ahead);
    this.ahead = snapshot?.tapsCounted === tapsSent ? 0 : this.ahead - known;
    first += news - known;
    this.sent = tapsSent;
    this.counted = told;
    if (first > 0) {
      add(this.first, first);
      this.lastFirst = this.lastTap;
    }
    return taps > 0 || first > 0;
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
