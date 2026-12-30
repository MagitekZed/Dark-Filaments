// The game's own src/sound/music.ts, without its types. Made by page-work/compile.mjs, not to be changed here.
const pieceOf = (tier) => tier < 6 ? "space" : "minor";
const restOf = (chance) => 60 + 60 * chance;
const gainOf = (volume) => volume * volume;
const FADES = 6, OF_NEW_TIER = 12;
const AFTER = { arrival: 1.5, crossing: 16 };
const AT_ONCE = 0.1;
function turnOf(before, now) {
  const was = before.loud && !!before.piece, same = was && before.piece === now.piece;
  if (!now.loud || !now.piece) return was ? "off" : null;
  if (now.move) return same && before.move ? null : { begin: null };
  if (!was) return { begin: 0 };
  if (!same) return { begin: OF_NEW_TIER };
  return before.move ? { begin: now.cut ? OF_NEW_TIER : AFTER[before.move] } : null;
}
function alarm(ctx, at, ring) {
  const clock = ctx.createConstantSource();
  const off = () => {
    clock.onended = null;
    clock.disconnect();
  };
  clock.offset.value = 0;
  clock.connect(ctx.destination);
  clock.onended = () => {
    off();
    ring();
  };
  clock.start();
  clock.stop(at);
  return off;
}
class Slope {
  node;
  ctx;
  way;
  constructor(ctx, value, into) {
    this.ctx = ctx;
    this.node = ctx.createGain();
    this.node.gain.value = value;
    this.node.connect(into);
    this.way = { from: value, to: value, start: 0, end: 0 };
  }
  get value() {
    const { from, to, start, end } = this.way, at = this.ctx.currentTime;
    return at >= end ? to : from + (to - from) * (at - start) / (end - start);
  }
  to(value, seconds, from = this.value) {
    const start = this.ctx.currentTime, end = start + seconds, { gain } = this.node;
    gain.cancelScheduledValues(start);
    gain.setValueAtTime(from, start);
    gain.linearRampToValueAtTime(value, end);
    this.way = { from, to: value, start, end };
  }
}
class Music {
  ctx;
  out;
  files;
  chance;
  piece = null;
  /** `piece`, decoded. */
  held = null;
  /** It is being fetched or decoded. Whoever finds another one here has come too late. */
  getting = null;
  /** When it is to begin. null: not until somebody says so. */
  at = null;
  /** It sounds, or will from this time on. */
  on = null;
  /** There is room for a piece in memory: the last one has faded, and none is being decoded. */
  room = Promise.resolve();
  /** When the last one to fade has gone. */
  goneAt = 0;
  failures = 0;
  callOff = null;
  constructor(ctx, out, files, chance = Math.random) {
    this.ctx = ctx;
    this.out = out;
    this.files = files;
    this.chance = chance;
  }
  /** Nothing sounds but perhaps the end of a fade. */
  get silent() {
    return !this.on || this.ctx.currentTime < this.on.from;
  }
  /** What sounds fades. This piece comes from its start in so many seconds, but not before that has gone.
   *  null: it is only got ready. */
  begin(piece, after) {
    this.fadeOut(FADES);
    if (piece !== this.piece) {
      this.off();
      this.piece = piece;
    }
    this.failures = 0;
    this.at = after === null ? null : this.ctx.currentTime + after;
    if (this.held) this.play();
    else if (!this.getting) void this.get();
  }
  /** If the last try has failed, the next one is now. */
  again() {
    if (this.failures) this.begin(this.piece, this.at === null ? null : 0);
  }
  /** What sounds goes in so many seconds, and nothing comes until begin(). */
  fadeOut(seconds) {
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
        on.source.buffer = null;
        gone();
      };
    });
    on.source.stop(this.goneAt);
  }
  /** It stops, and nothing is kept or fetched. */
  off() {
    this.fadeOut(AT_ONCE);
    this.getting?.abort();
    this.piece = this.held = this.getting = null;
    this.failures = 0;
  }
  async get() {
    const mine = this.getting = new AbortController(), piece = this.piece;
    const late = () => this.getting !== mine;
    try {
      const bytes = await this.files.fetch(piece, mine.signal);
      await this.room;
      if (late()) return;
      const decoding = this.files.decode(bytes);
      this.room = decoding.then(() => void 0, () => void 0);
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
  play() {
    if (!this.held || this.at === null) return;
    const { ctx } = this, source = ctx.createBufferSource(), level = new Slope(ctx, 1, this.out), from = Math.max(this.at, this.goneAt, ctx.currentTime);
    source.buffer = this.held;
    source.connect(level.node);
    source.onended = () => {
      level.node.disconnect();
      this.on = null;
      this.at = ctx.currentTime + restOf(this.chance());
      this.play();
    };
    source.start(from);
    this.on = { source, level, from };
  }
}
export {
  AT_ONCE,
  Music,
  Slope,
  alarm,
  gainOf,
  pieceOf,
  restOf,
  turnOf
};
