// a.js: instruments A, "made by the browser". Against the interface of score.md. No sound file: everything is calculated in ready() (a-tables.js).
//
// A tone is one or two rings of calculated sound (a-tables.js) that are read at its height, each from a place of its own, never quite in tune and
// never staying where it is, and that come, move and go each in its own way:
//   deep   floor (the tone itself, in the middle) + body (overtones 2 to 15 around 370 Hz: what a small loudspeaker hears of it)
//   chord  hum (round, nearly only the tone) + bow (overtones like strings far back; comes later, wanders, leaves first)
//          When it gets cold, one voice after the other is glass instead of hum, and the bow gets thin.
//   air    many voices without a line in them, hardly more than wind that has a height
//   far    glass + the overtone that the game's glasses have, which goes first
//   song   glass + bow, which goes first: like something struck softly
// Everything stands in one room (room.js), a little longer and wider than that of b.js.
import { bends, dice, heardAt } from './tools.js';
import { createStage, warm } from './stage.js';
import { ringOf } from './voice.js';
import { levelAt } from './score.js';
import { LIST, heard, makeRing } from './a-tables.js';

export const name = 'made by the browser';

/** The room. `near` and `far`: what of a tone is heard directly and what goes into the echo. */
const ROOM = { near: [0.97, 0.25], far: [0.16, 0.98], slow: 0.84, fast: 1.15, turn: 1100, light: 1150, deep: 110, cross: 0.25 };
/** The game's glass has the same overtone above each note (tones.ts), so that the far tones and the taps are of one family. */
const SHINE = { C: 19, D: 17, Eb: 14, F: 14, G: 17, Ab: 14, Bb: 14 };

/** dB. So that the whole is as loud as with the plain set. */
const TRIM = -0.7;

const mix = (a, b, x) => a + (b - a) * x;
const cents = (c) => 2 ** (c / 1200);

/** All that has to be calculated once: in a Worker, or here if there is none. */
function calculate() {
  const here = async () => { const rings = []; for (const ring of LIST) { rings.push(makeRing(ring)); await new Promise((go) => setTimeout(go)); } return rings; };
  if (typeof Worker === 'undefined') return here();
  return new Promise((done) => {
    const rings = []; let worker, left = LIST.length;
    const fail = () => { worker?.terminate(); done(here()); };
    try { worker = new Worker(new URL('./a-worker.js', import.meta.url), { type: 'module' }); } catch { return fail(); }
    worker.onerror = fail;
    worker.onmessage = ({ data }) => { rings[data.index] = data.sides; if (--left === 0) { worker.terminate(); done(rings); } };
    worker.postMessage(null);
  });
}

// ─── How a part moves inside its tone: points in time, straight lines between them ───

const CURVES = {
  /** Comes after the tone, wanders, and leaves before it. */
  over(e, roll) {
    const from = e.at + 0.3 * e.swell, to = e.ends - 0.28 * e.fade, up = e.at + e.swell + 0.25 * e.stand, down = Math.max(up + 0.1, e.ends - 0.9 * e.fade), p = [[e.at, 0], [from, 0], [mix(from, up, 0.6), 0.45], [up, mix(0.8, 1.35, roll())]];
    for (let t = up + 2 + 3 * roll(); t < down - 1; t += 2.2 + 3.5 * roll()) p.push([t, mix(0.5, 1.4, roll())]);
    p.push([mix(Math.max(p.at(-1)[0], down), to, 0.5), 0.4], [to, 0]); return p.slice(1);
  },
  /** There from the beginning, and gone first. */
  first(e, roll) {
    const top = e.at + 0.8 * e.swell, goes = mix(0.9, 1.7, roll()), p = [[e.at, 0.7], [top, 1]];
    for (const k of [0.25, 0.5, 0.8, 1.2, 1.7, 2.3, 3, 4, 5]) p.push([top + k * goes, k === 5 ? 0 : Math.exp(-k)]);
    return p;
  },
  /** Air is never even. */
  gusts(e, roll) {
    const p = [[e.at, 0.6]]; for (let t = e.at + 1 + 2 * roll(); t < e.ends; t += 1.5 + 3 * roll()) p.push([t, mix(0.45, 1.5, roll())]);
    p.push([e.ends, 0.6]); return p;
  },
};
const valueAt = (points, t) => {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) if (t <= points[i][0]) { const [t0, v0] = points[i - 1], [t1, v1] = points[i]; return t1 > t0 ? v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) : v1; }
  return points.at(-1)[1];
};
/** The coming and going of a tone (levelAt of the score) times the curve of a part, as points, from where the curve begins to where it ends. */
function points(e, curve, loud) {
  const times = bends(e);
  for (const [t] of curve ?? []) times.push(t);
  const from = curve ? curve[0][0] : e.at, to = Math.min(e.ends, curve ? curve.at(-1)[0] : e.ends);
  times.sort((a, b) => a - b);
  return times.filter((t, i) => t >= from && t <= to && (i === 0 || t > times[i - 1] + 1e-3)).map((t) => [t, loud * levelAt(e, t) * (curve ? valueAt(curve, t) : 1)]);
}

export async function ready(ctx) {
  const [sound] = await Promise.all([calculate(), warm()]), rings = {};
  LIST.forEach((ring, i) => {
    (rings[ring.kind] ??= []).push({ ...ring, sound: ringOf(sound[i], ring.rate) });
  });
  const nearest = (kind, hz) => rings[kind].reduce((a, b) => (Math.abs(Math.log(hz / b.hz)) < Math.abs(Math.log(hz / a.hz)) ? b : a));
  /** The strength of a ring at a height, as the ear weighs it. */
  const strength = (ring, hz) => ring.parts.reduce((s, p) => s + p.loud ** 2 * heard((p.hz * hz) / ring.hz), 0);

  /** Which rings a tone is made of. `loud`: on the average while it stands. `apart` and `drift`: how
   *  far from its height it stands, and how far it wanders from there, in cents. What wanders in an echo also swells and sinks. */
  function recipe({ layer, hz, bright, cold, pitch }, roll) {
    const open = bright ** 1.2 * (1 - 0.7 * cold);
    if (layer === 'deep') return [{ kind: 'floor', loud: 1, apart: 1, drift: 1 }, { kind: 'body', loud: 0.16 + 0.42 * open, apart: 2, drift: 1.5, curve: 'over' }];
    if (layer === 'air') return [{ kind: 'air', loud: 1, apart: 6, drift: 10, curve: 'gusts' }];
    if (layer === 'chord') return [
      roll() < cold ? { kind: 'glass', loud: 1, apart: 1.5, drift: 0.7 } : { kind: 'hum', loud: 1, apart: 2, drift: 1.3 },
      { kind: 'bow', loud: (0.1 + 0.8 * open) * mix(0.55, 1.45, roll()), apart: 2.5, drift: 2.2, curve: 'over' },
    ];
    const shine = hz * 2 ** ((SHINE[pitch.replace(/\d/, '')] + (hz < 200 ? 12 : 0)) / 12), glass = { kind: 'glass', loud: 1, apart: 1.5, drift: 0.5 };
    if (layer === 'song') return [glass, { kind: 'bow', loud: 0.25 + 0.6 * open, apart: 2, drift: 1.5, curve: 'first' }];
    return shine > 3000 ? [glass] : [glass, { kind: 'glass', hz: shine, loud: (0.05 + 0.1 * open) * Math.min(1, 600 / hz), apart: 2, drift: 0.5, curve: 'first' }];
  }

  return {
    name,
    /** How much louder than asked, in dB, a tone gets that hangs on frame() in tools.js. */
    louder({ far }) { const { dry, wet } = heardAt(ROOM, far); return 10 * Math.log10(dry * dry + wet * wet); },
    makeRoom: (ctx, out) => createStage(ctx, out, ROOM),

    play(ctx, stage, e) {
      const roll = dice(e.grain), parts = recipe(e, roll).map((p) => { const hz = p.hz ?? e.hz, ring = nearest(p.kind, hz); return { ...p, hz, ring, loud: p.loud * (ring.one ? Math.SQRT2 : 1) }; });
      // How loud all of it is together with its echo, by calculation. What only comes with the beginning does not count.
      const share = heardAt(stage.room, e.layer === 'deep' ? 0.3 * e.far : e.far ** 1.3), all = parts.reduce((s, p) => s + (p.curve === 'first' ? 0 : (p.loud ** 2 * strength(p.ring, p.hz)) / (p.ring.one ? 2 : 1)), 0) * (share.dry ** 2 + share.wet ** 2);
      // The higher, the softer, by a trifle: in the owner's pieces everything lies deeper than in the score.
      const lean = e.layer === 'air' ? 0.9 : Math.min(e.layer === 'far' ? 0 : 0.6, Math.max(-0.7, (60 - e.midi) / 12)), peak = 10 ** ((e.db + 0.691 + lean + TRIM) / 20) / Math.sqrt(all);
      const lines = parts.map((p) => {
        const base = p.hz / p.ring.hz, stands = p.apart * (2 * roll() - 1), off = () => base * cents(stands + p.drift * (2 * roll() - 1)), pitch = [[e.at, off()]];
        // Never quite in tune, and never staying where it is.
        for (let t = e.at + 1 + 3 * roll(); t < e.ends; t += 2.5 + 4 * roll()) pitch.push([t, off()]);
        const level = points(e, p.curve && CURVES[p.curve](e, roll), peak * p.loud * (p.ring.one ? Math.SQRT1_2 : 1));
        return { ring: p.ring.sound, pitch, level, at: roll(), from: level[0][0], to: level.at(-1)[0], stands };
      });
      // The two ears hear a tone a little differently, the higher the more (a-tables.js), and the room gets the middle of both: a little less.
      const { line, apart } = parts[0].ring.parts[0], alike = Math.cos((apart * Math.PI) / 4);
      // The deep stays nearly out of the echo, where it would only be mud (above: 0.3).
      const { dry, wet } = stage.room.send({ hz: e.hz * cents(lines[0].stands), pan: e.pan, ...share, breath: e.layer === 'air', line });
      return stage.play({ from: e.at, to: e.ends, level: 1, pan: e.pan, dry, wet: wet.map((v) => v / alike), filter: null, parts: lines, joins: e.joins });
    },
  };
}
