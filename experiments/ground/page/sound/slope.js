// slope.js: a gain that goes evenly to where it should be, like Slope in the game's music.ts, and as easy to use. Two things are different, and both
// are there so that nothing clicks. If it is told to go somewhere else on its way, its old line is drawn to that very moment and the new one goes on
// from there: if the old one is only taken away and a value set instead, rounding can let one single sample stand at the old loudness. And it
// begins a moment from now: the sound goes on while the page thinks, and a line that began in the past would be a step.
const SOON = 0.02;
export class Slope {
  constructor(ctx, value, into) { this.ctx = ctx; this.node = ctx.createGain(); this.node.gain.value = value; this.node.connect(into); this.way = null; this.rest = value; }
  at(time) {
    if (!this.way) return this.rest;
    const { from, to, start, end } = this.way;
    return time >= end ? to : time <= start ? from : from + ((to - from) * (time - start)) / (end - start);
  }
  get value() { return this.at(this.ctx.currentTime); }
  to(value, seconds) {
    // Told again before the last line has begun: the new one begins where that one would have.
    const start = Math.max(this.ctx.currentTime + SOON, this.way?.start ?? 0), from = this.at(start), end = start + Math.max(0.02, seconds), { gain } = this.node;
    if (this.way) { gain.cancelScheduledValues(start); gain.linearRampToValueAtTime(from, start); } else gain.setValueAtTime(from, start);
    gain.linearRampToValueAtTime(value, end);
    this.way = { from, to: value, start, end };
  }
}
