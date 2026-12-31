// stage.js: plays the ground. The tones (voice.js) and the room (room.js) are calculated here, half a second at a time and about two seconds ahead, and
// handed to the browser as finished sound.
//
// WHY NOT WITH THE BROWSER'S OWN NODES. They work at the rate of the loudspeaker, 48000 numbers a second for each node, and in the very moment in which it is
// needed. The ground has next to nothing in it above 4500 Hz, so a quarter of the numbers do, and in simple rows they cost a small part of it. And it
// lies ready: if the computer has no time for a moment, the ground goes on.
//
//   tones ─┬───────────── dry ── out
//          └─ room ────── echo ─ out
//
//   When something changes (a tone goes sooner, an answer to a purchase), all from that moment on is calculated again. What is in the room at the beginning
//   of each piece is kept, so it goes on from there. A piece that is already playing is not broken off: what is different is added to it. And all that was
//   calculated again takes its place at one moment, for an old piece beside a new one would be a step in the wave.
import { createRoom, BLOCK } from './room.js';
import { createVoice, lineOf, ringOf } from './voice.js';

/** Numbers in one piece: half a second. */
const PIECE = 96 * BLOCK;
/** Seconds: so soon something can still be changed. How long a difference takes to come in. And if the page sleeps so long that nothing is ready any more: the going and the coming. */
const SOON = 0.02, SEAM = 0.005, GOES = 0.12, COMES = 0.3;
/** Seconds: where new and old meet, there must be so much time left to calculate the old again before one hears it. */
const NEAR = 0.3;
/** So many pieces are calculated at once, and the others in the next moments, so that the picture never waits. */
const AT_ONCE = 2;
/** From 12000 numbers to 24000, and from there to 48000: the number between two others, from the four or two on each side of it. Up to 3500 Hz nothing is lost, and
 *  the mirror image that a loudspeaker would get, above 8000 Hz, is 60 dB and more below for all that is loud. */
const [A, B, C, D] = [1225 / 2048, -245 / 2048, 49 / 2048, -5 / 2048], TAIL = 8;

/** What a browser does for the first time it does slowly. So while the page is loading a few tones are calculated that nobody hears, a little at a time. */
let warmed = null;
export const warm = () => (warmed ??= (async () => {
  const room = createRoom(12000), ring = ringOf([new Float32Array(600).map((_, i) => Math.sin((Math.PI * i) / 25))], 12000), rows = Array.from({ length: 8 }, () => new Float32Array(BLOCK));
  for (let k = 0; k < 24; k++) {
    await new Promise((go) => setTimeout(go));
    const hz = 80 * 1.12 ** k, { dry, wet } = room.send({ hz, pan: 0.3 * (k % 3) - 0.3, dry: 0.7, wet: 0.7 }), v = createVoice(12000, { from: 0, to: 9, level: [[0, 0], [1, 1], [9, 0]], pan: 0.1 * (k % 3), dry, wet, filter: { open: [[0, 500], [9, 900]], edge: -5 }, parts: [{ ring, pitch: 1.01, level: 1, at: 0 }, { ring, pitch: [[0, 0.99], [9, 1]], level: 0.4, pan: 0.5, at: 0.6 }] });
    for (let n = 0; n < 60; n++) { v.run(n * BLOCK, rows[0], rows[1], rows.slice(2, 6), 0); room.run(rows.slice(2, 6), rows[6], rows[7], 0); for (let i = 2; i < 6; i++) rows[i].fill(0); }
  }
})());

export function createStage(ctx, out, options) {
  let twice = 0; while (ctx.sampleRate / 2 ** (twice + 1) >= 10500) twice++;
  const times = 2 ** twice, rate = ctx.sampleRate / times, room = createRoom(rate, options), whole = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext, soon = SOON + (whole ? 0 : ctx.baseLatency || 0);
  const gain = (to) => { const g = ctx.createGain(); g.connect(to); return g; }, dry = gain(out), echo = gain(out), row = (n) => new Float32Array(n), rows = () => [row(PIECE), row(PIECE)];
  /** What is calculated: heard directly, left and right; at the doors of the room; and what comes out of it. */
  const direct = rows(), doors = [...rows(), ...rows()], answer = rows();
  /** For each side of both, and each time the numbers are doubled: the end of what was before. And places to work in. */
  const tails = row(4 * TAIL * Math.max(1, twice)), before = Array.from({ length: twice }, (_, j) => row(TAIL + PIECE * 2 ** j)), between = Array.from({ length: twice }, (_, j) => row(PIECE * 2 ** (j + 1)));
  const voices = new Set(), spare = [];
  /** The pieces that are playing or waiting, without a gap. `todo`: from this one on they have to be calculated again. */
  let pieces = [], todo = Infinity, later = 0, asked = false;
  /** Everything up to this second is known; the next piece that has never been made. */
  let known = 0, next = 0;
  const secondOf = (k) => (k * PIECE) / rate, pieceOf = (t) => Math.floor((t * rate) / PIECE);

  // ─── Calculating ───

  /** Twice as many numbers: `x` into `y`. */
  function finer(x, y, z, tail, first) {
    const n = x.length; z.set(tail); z.set(x, TAIL); tail.set(z.subarray(n));
    if (first) for (let i = 0, j = 0; i < n; i++, j += 2) { const m = z[i + 4]; y[j] = m; y[j + 1] = A * (m + z[i + 5]) + B * (z[i + 3] + z[i + 6]) + C * (z[i + 2] + z[i + 7]) + D * (z[i + 1] + z[i + 8]); }
    else for (let i = 0, j = 0; i < n; i++, j += 2) { const m = z[i + 2]; y[j] = m; y[j + 1] = 0.5625 * (m + z[i + 3]) - 0.0625 * (z[i + 1] + z[i + 4]); }
  }
  /** A pair as the browser wants it. Null: nothing sounds. */
  function finish(pair, side, sounds) {
    const old = tails.subarray(side * TAIL * twice, (side + 2) * TAIL * twice); if (!sounds && old.every((v) => v === 0)) return null;
    const buffer = ctx.createBuffer(2, PIECE * times, ctx.sampleRate);
    pair.forEach((x, i) => { const last = buffer.getChannelData(i); if (twice === 0) last.set(x); for (let j = 0, from = x; j < twice; j++) { const y = j === twice - 1 ? last : between[j]; finer(from, y, before[j], old.subarray((i * twice + j) * TAIL, (i * twice + j + 1) * TAIL), j === 0); from = y; } });
    return buffer;
  }
  /** Calculates piece `k` from what is in the room now: [heard directly, echo]. */
  function calculate(k) {
    const first = k * PIECE, mine = [...voices].filter((v) => v.from < first + PIECE && v.to > first); let sounds = false, echoes = false; for (const x of [...direct, ...doors]) x.fill(0);
    for (let at = 0; at < PIECE; at += BLOCK) {
      for (const v of mine) if (v.from < first + at + BLOCK && v.to > first + at) { v.run(first + at, direct[0], direct[1], doors, at); sounds = true; }
      echoes = room.run(doors, answer[0], answer[1], at) || echoes;
    }
    return [finish(direct, 0, sounds), finish(answer, 2, echoes)];
  }

  /** What there is before a piece: kept, so that it can be calculated again from here. */
  function keep(is) { is.room = room.keep(is.room); is.tails.set(tails); is.voices = [...voices].map((v) => [v, v.state.slice()]); return is; }
  function goBack(is) { room.back(is.room); tails.set(is.tails); for (const v of voices) v.reset(); for (const [v, state] of is.voices) v.state.set(state); }

  // ─── Playing ───

  /** Lets a buffer sound that begins at number `from` of piece `k`. */
  function sound(buffer, k, from, into) { const source = ctx.createBufferSource(); source.buffer = buffer; source.connect(into); source.onended = () => source.disconnect(); source.start((k * PIECE * times + from) / ctx.sampleRate); return source; }
  /** What is left of a buffer from number `from` on, less `was`, if there is one. It comes in softly. */
  function rest(is, was, from) {
    const buffer = ctx.createBuffer(2, PIECE * times - from, ctx.sampleRate), seam = Math.round(SEAM * ctx.sampleRate);
    for (const i of [0, 1]) { const y = buffer.getChannelData(i), x = is?.getChannelData(i), z = was?.getChannelData(i); for (let j = 0, n = from; j < y.length; j++, n++) y[j] = ((x ? x[n] : 0) - (z ? z[n] : 0)) * (j < seam ? j / seam : 1); }
    return buffer;
  }
  /** The first number that can still be changed, and how many of piece `k` lie before it. */
  const first = () => Math.ceil((ctx.currentTime + soon) * ctx.sampleRate), over = (k, at = first()) => Math.max(0, at - k * PIECE * times);
  const play = ({ k, pair }, from) => (from >= PIECE * times ? [] : pair.map((x, i) => x && sound(from ? rest(x, null, from) : x, k, from, i ? echo : dry)));

  function make(k) { const piece = { k, before: keep(spare.pop() ?? { tails: row(tails.length) }), pair: calculate(k), fresh: null, sources: null }; piece.sources = play(piece, over(k)); pieces.push(piece); }
  /** Calculates a piece again. One hears it from swap() on. */
  function again(piece) { keep(piece.before); piece.fresh = calculate(piece.k); }
  /** Puts all that was calculated again in the place of what was there before. */
  function swap() {
    const size = PIECE * times; let at = first(); if (size - (at % size) < SEAM * ctx.sampleRate) at += size - (at % size) + 1; // Too near the end of a piece to come in softly: just after the beginning of the next one.
    for (const piece of pieces) {
      const { k, pair: was, fresh } = piece, from = over(k, at); if (!fresh) continue;
      piece.pair = fresh; piece.fresh = null;
      if (from === 0) { for (const s of piece.sources) if (s) { s.onended = null; s.stop(); s.disconnect(); } piece.sources = play(piece, 0); }
      // It is already playing: what is different comes to it, and where the change begins the difference is nothing yet.
      else if (from < size) fresh.forEach((x, i) => { if (x || was[i]) sound(rest(x, was[i], from), k, from, i ? echo : dry); });
    }
  }

  /** Does what is to be done: first what has changed, then further on, as far as is known. At most `most` pieces now. */
  function work(most) {
    clearTimeout(later); let done = 0; const now = ctx.currentTime, wait = () => { later = setTimeout(work, 0, AT_ONCE); };
    if (todo !== Infinity) {
      const i = pieces.findIndex((p) => p.k >= todo);
      if (i >= 0) { goBack(pieces[i].before); for (let j = i; j < pieces.length; j++) { if (done++ >= most) { keep(pieces[j].before); todo = pieces[j].k; if (secondOf(todo) > ctx.currentTime + NEAR) swap(); return wait(); } again(pieces[j]); } }
      todo = Infinity; swap();
    }
    while (pieces.length && secondOf(pieces[0].k + 1) < now) { const { before: is } = pieces.shift(); if (spare.length < 3) spare.push(is); }
    const last = pieces.at(-1); let k = last ? last.k + 1 : pieceOf(now + soon), slept = false;
    if (!last && k > next) { slept = next > 0; if (secondOf(k - next) > 3) { room.empty(); tails.fill(0); } }
    for (const v of voices) if (v.to < (pieces[0]?.k ?? k) * PIECE) voices.delete(v);
    const begins = k; while (secondOf(k + 1) <= known) { if (done++ >= most) { wait(); break; } make(k++); }
    if (k > begins) { next = k; if (!whole) until(secondOf(k), slept ? ctx.currentTime + soon : 0); }
  }
  /** Something is different from second `t` on. */
  function changed(t) {
    if (!pieces.length || t >= secondOf(next)) return;
    todo = Math.min(todo, Math.max(pieceOf(Math.max(t, ctx.currentTime)), pieces[0].k));
    if (!asked) { asked = true; queueMicrotask(() => { asked = false; if (todo !== Infinity) work(whole ? Infinity : AT_ONCE); }); }
  }

  /** How far the way out is open, as a line, and the second at which it is all open. */
  let way = [[0, 1]], opens = 0;
  /** It sounds until second `t`. If by then nothing more has come, it sinks instead of breaking off; and it comes back in the same way, from second `comes` on. It is asked several
   *  times a second, also while it opens: so it goes on from where it is, and an opening that has begun stays as it is. */
  function until(t, comes) {
    const now = ctx.currentTime, is = lineOf(way)(now); if (comes) opens = comes + COMES; else if (is < 1 && opens <= now) opens = now + GOES;
    const open = Math.max(opens, now); way = [[now, is]]; if (comes) way.push([comes, is]); if (open > now) way.push([open, 1]);
    way.push([Math.max(t - GOES, open + 0.001), 1], [Math.max(t, open + GOES), 0]);
    for (const { gain: g } of [dry, echo]) { g.cancelScheduledValues(now); g.setValueAtTime(is, now); for (const [at, v] of way.slice(1)) g.linearRampToValueAtTime(v, at); }
  }

  /** Seconds. What is heard lies so far behind what is asked for, for the numbers between two others need the next ones, too (finer). */
  let lag = 0; for (let j = 0; j < twice; j++) lag += (j ? 6 : 4) / 2 ** j / rate;
  return {
    echo, dry, room, rate, lag,
    /** Everything up to second `t` is known: it is calculated. */
    tick(t) { known = t; work(whole || (pieces.length && secondOf(next) < ctx.currentTime + 1) ? Infinity : AT_ONCE); },
    /** A tone (see voice.js). `ends`: the second at which nothing of it is left. */
    play(tone) {
      const { joins } = tone, from = joins ? joins.at : tone.from, v = createVoice(rate, joins ? { ...tone, joins: { ...joins, behind: joins.behind - lag } } : tone); let ends = tone.to, hold = [[from, 1]];
      if (joins) { hold = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [from + (joins.over * k) / 8, 1 - (1 - k / 8) ** 2]); v.hold = hold; } // As evenly as the other one goes.
      voices.add(v); changed(from);
      return {
        get ends() { return ends; },
        /** Goes sooner, from any point. Before its beginning: never sounds. Never makes it longer. */
        fade(at, seconds) {
          const s = Math.max(0.02, seconds);
          if (!voices.has(v) || at + s >= ends) return;
          if (at <= from) { voices.delete(v); ends = at; changed(from); return; }
          const is = lineOf(hold)(at); hold = [...hold.filter(([t]) => t < at), [at, is]]; for (let k = 1; k <= 8; k++) hold.push([at + (s * k) / 8, is * (1 - k / 8) ** 2]);
          v.to = ends = at + s; v.hold = hold; changed(at);
        },
      };
    },
  };
}
