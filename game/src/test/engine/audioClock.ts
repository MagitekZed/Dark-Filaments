// The audio clock of a browser, turned by hand: whatever is planned on it begins and ends in its turn, and a gain says what
// it is at any time, as the browser's own would. For music.test.ts, and by way of soundPage.ts for whoever tests play.ts.

import { expect } from 'vitest';
import type { Piece } from '../../sound/music';

/** Seconds of a piece. */
export const LONG = 300;

class Param {
  private readonly ctx: Clock;
  private events: Array<{ at: number; value: number; ramp: boolean }> = [];
  private first = 1;
  constructor(ctx: Clock) { this.ctx = ctx; }
  set value(value: number) { this.first = value; }
  get value(): number {
    const now = this.ctx.currentTime, next = this.events.findIndex((e) => e.at > now), before = this.events[(next < 0 ? this.events.length : next) - 1];
    const from = before?.value ?? this.first, to = this.events[next];
    return to?.ramp ? from + ((to.value - from) * (now - (before?.at ?? 0))) / (to.at - (before?.at ?? 0)) : from;
  }
  cancelScheduledValues(from: number) { this.events = this.events.filter((e) => e.at < from); }
  setValueAtTime(value: number, at: number) { this.events.push({ at, value, ramp: false }); }
  linearRampToValueAtTime(value: number, at: number) { this.events.push({ at, value, ramp: true }); }
}
/** What has to be there to be plugged in, and does nothing. `into`: where it was plugged in last. */
export class Node {
  into: Node | null = null;
  readonly frequency = { value: 0 };
  connect(into: Node) { return (this.into = into); }
  disconnect() { this.into = null; }
}
export class Gain extends Node {
  readonly gain: Param;
  constructor(ctx: Clock) { super(); this.gain = new Param(ctx); }
}
class Source extends Node {
  readonly offset: Param;
  buffer: { piece: Piece } | null = null;
  onended: (() => void) | null = null;
  begins = Infinity;
  ends = Infinity;
  constructor(ctx: Clock) { super(); this.offset = new Param(ctx); }
  start(at = 0) { this.begins = at; if (this.buffer) this.ends = Math.min(this.ends, at + LONG); }
  stop(at = 0) { this.ends = Math.min(this.ends, at); }
}

/** Whatever was promised and is there has arrived. */
const settled = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

/** The audio clock. */
export class Clock {
  currentTime = 0;
  readonly destination = new Node();
  sources: Source[] = [];
  createGain() { return new Gain(this); }
  createBiquadFilter() { return Object.assign(new Node(), { gain: { value: 0 } }); }
  createChannelSplitter() { return new Node(); }
  createChannelMerger() { return new Node(); }
  createWaveShaper() { return new Node(); }
  createBufferSource() { return this.add(); }
  createConstantSource() { return this.add(); }
  private add() { const source = new Source(this); this.sources.push(source); return source; }

  /** So many seconds pass. Whatever ends says so in its turn. */
  async run(seconds: number) {
    const until = this.currentTime + seconds;
    await settled();
    for (;;) {
      const next = this.sources.filter((s) => s.begins < Infinity && s.ends <= until).sort((a, b) => a.ends - b.ends)[0];
      if (!next) break;
      this.currentTime = Math.max(this.currentTime, next.ends);
      this.sources.splice(this.sources.indexOf(next), 1);
      next.onended?.();
      await settled();
    }
    this.currentTime = until;
  }
  /** What is heard now: which piece, how loud, and at which second of it. */
  heard(): { piece: Piece; loud: number; second: number } | null {
    const all = this.sources.filter((s) => s.buffer && s.into?.into && s.begins <= this.currentTime && this.currentTime < s.ends);
    expect(all.length).toBeLessThan(2);
    return all[0] ? { piece: all[0].buffer!.piece, loud: (all[0].into as Gain).gain.value, second: this.currentTime - all[0].begins } : null;
  }
}
