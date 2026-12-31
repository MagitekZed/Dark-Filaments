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
// Everything stands in one echo of 8 seconds (makeEcho).
import { dice } from './tools.js';
import { levelAt } from '../score.js';
import { LIST, RATE, heard, makeRing, makeEcho } from './a-tables.js';

export const name = 'made by the browser';

/** What of a tone is heard directly and what goes into the echo, near and far. */
const NEAR = [0.97, 0.25], FAR = [0.16, 0.98];
/** A tone stands at one of so many distances: then it needs no node of its own for it. */
const PLACES = 7;
/** The echo comes so many seconds late, and is drawn back and forth by so many, once in 16 to 21 and once in 7 to 9 seconds. */
const LATE = 0.02, SWAYS = [0.0032, 0.0009], SPEEDS = [[0.047, 0.131], [0.061, 0.109]];
/** The game's glass has the same overtone above each note (tones.ts), so that the far tones and the taps are of one family. */
const SHINE = { C: 19, D: 17, Eb: 14, F: 14, G: 17, Ab: 14, Bb: 14 };

/** dB. So that the whole is as loud as with the plain set. */
const TRIM = -0.7;

const mix = (a, b, x) => a + (b - a) * x;
const cents = (c) => 2 ** (c / 1200);
const at = (far) => { const c = Math.cos((far * Math.PI) / 2), s = Math.sin((far * Math.PI) / 2); return { dry: c * NEAR[0] + s * FAR[0], wet: c * NEAR[1] + s * FAR[1] }; };

/** All that has to be calculated once: in a Worker, or here if there is none. */
function calculate(options) {
  const here = async () => { const rings = []; for (const ring of LIST) { rings.push(makeRing(ring)); await new Promise((go) => setTimeout(go)); } return { rings, echo: makeEcho(options) }; };
  if (typeof Worker === 'undefined') return here();
  return new Promise((done) => {
    const rings = []; let worker;
    const fail = () => { worker?.terminate(); done(here()); };
    try { worker = new Worker(new URL('./a-worker.js', import.meta.url), { type: 'module' }); } catch { return fail(); }
    worker.onerror = fail;
    worker.onmessage = ({ data }) => { if (data.echo) { worker.terminate(); done({ rings, echo: data.echo }); } else rings[data.index] = data.sides; };
    worker.postMessage(options);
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
  const times = [e.at];
  for (let k = 1; k <= 10; k++) times.push(e.at + (e.swell * k) / 10);
  if (e.stand > 0) times.push(e.at + e.swell + e.stand);
  for (let k = 1; k <= 12; k++) times.push(e.ends - e.fade * (1 - k / 12));
  for (const [t] of curve ?? []) times.push(t);
  const from = curve ? curve[0][0] : e.at, to = Math.min(e.ends, curve ? curve.at(-1)[0] : e.ends);
  times.sort((a, b) => a - b);
  return times.filter((t, i) => t >= from && t <= to && (i === 0 || t > times[i - 1] + 1e-3)).map((t) => [t, loud * levelAt(e, t) * (curve ? valueAt(curve, t) : 1)]);
}

export async function ready(ctx) {
  const { rings: sound, echo } = await calculate({ late: LATE, sways: SWAYS }), rings = {};
  LIST.forEach((ring, i) => {
    const buffer = ctx.createBuffer(sound[i].length, ring.size, ring.rate); sound[i].forEach((one, side) => buffer.copyToChannel(one, side));
    (rings[ring.kind] ??= []).push({ ...ring, buffer });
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
    /** How much louder than asked, in dB, a tone gets in this room that hangs on its near and far end as frame() in tools.js does it. */
    louder({ midi, far, layer }) { const { dry, wet } = at(far); return 10 * Math.log10(dry * dry + wet * wet * echo.answers[midi] + 2 * dry * wet * echo.meets[midi] * (layer === 'air' ? 0 : 0.8)); },
    makeRoom(ctx, out) {
      const gain = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((x) => g.connect(x)); return g; };
      const step = RATE / ctx.sampleRate, n = Math.floor((echo.sides[0].length - 1) / step), answer = ctx.createBuffer(2, n, ctx.sampleRate);
      echo.sides.forEach((one, side) => { const to = answer.getChannelData(side); for (let i = 0; i < n; i++) { const x = i * step, j = Math.floor(x); to[i] = step * (one[j] + (one[j + 1] - one[j]) * (x - j)); } });
      const convolver = ctx.createConvolver(); convolver.normalize = false; convolver.buffer = answer; convolver.connect(out);
      // On the way into the echo each side is drawn back and forth, very slowly: so the echo is never in step with the tone for long.
      const enter = gain(1), split = ctx.createChannelSplitter(2), join = ctx.createChannelMerger(2);
      enter.channelCount = 2; enter.channelCountMode = 'explicit'; enter.connect(split); join.connect(convolver);
      SPEEDS.forEach((speeds, side) => {
        const late = ctx.createDelay(0.05); late.delayTime.value = LATE; split.connect(late, side); late.connect(join, 0, side);
        speeds.forEach((hz, k) => { const slow = ctx.createOscillator(); slow.frequency.value = hz; slow.connect(gain(SWAYS[k], late.delayTime)); slow.start(); });
      });
      const places = Array.from({ length: PLACES }, (_, i) => { const { dry, wet } = at(i / (PLACES - 1)); return gain(1, gain(dry, out), gain(wet, enter)); });
      return { places, near: places[0], far: places.at(-1), echo: convolver };
    },

    play(ctx, room, e) {
      const roll = dice(e.grain), parts = recipe(e, roll).map((p) => { const hz = p.hz ?? e.hz, ring = nearest(p.kind, hz); return { ...p, hz, ring, loud: p.loud * (ring.one ? Math.SQRT2 : 1) }; });
      // The deep stays out of the echo, where it would only be mud. A held tone and its echo, equally loud, would take each other away now and then.
      const place = Math.round((e.layer === 'deep' ? 0.3 * e.far : e.far ** 1.3) * (PLACES - 1)), { dry, wet } = at(place / (PLACES - 1));
      // How loud all of it is together with its echo, by calculation. What only comes with the beginning does not count.
      const all = parts.reduce((s, p) => s + (p.curve === 'first' ? 0 : (p.loud ** 2 * strength(p.ring, p.hz)) / (p.ring.one ? 2 : 1)), 0);
      const here = dry * dry + wet * wet * echo.answers[e.midi] + 2 * dry * wet * echo.meets[e.midi] * (e.layer === 'air' ? 0 : 0.8);
      // The higher, the softer, by a trifle: in the owner's pieces everything lies deeper than in the score.
      const lean = e.layer === 'air' ? 0.9 : Math.min(e.layer === 'far' ? 0 : 0.6, Math.max(-0.7, (60 - e.midi) / 12)), peak = 10 ** ((e.db + 0.691 + lean + TRIM) / 20) / Math.sqrt(all * here);

      const side = ctx.createStereoPanner(), playing = []; side.pan.value = e.pan; side.connect(room.places[place]);
      let left = parts.length;
      /** Lets go of one part, and with the last one of the whole tone. */
      const done = (one) => { if (one.done) return; one.done = true; one.source.onended = null; one.source.disconnect(); one.level.disconnect(); if (--left === 0) side.disconnect(); };
      for (const p of parts) {
        const source = ctx.createBufferSource(), level = ctx.createGain(), base = p.hz / p.ring.hz, pitch = source.playbackRate, stands = p.apart * (2 * roll() - 1), off = () => base * cents(stands + p.drift * (2 * roll() - 1));
        source.buffer = p.ring.buffer; source.loop = true;
        // Never quite in tune, and never staying where it is.
        pitch.value = base; pitch.setValueAtTime(off(), e.at);
        for (let t = e.at + 1 + 3 * roll(); t < e.ends; t += 2.5 + 4 * roll()) pitch.linearRampToValueAtTime(off(), t);
        const line = points(e, p.curve && CURVES[p.curve](e, roll), peak * p.loud), from = line[0][0], to = line.at(-1)[0]; level.gain.value = 0;
        line.forEach(([t, v], i) => (i ? level.gain.linearRampToValueAtTime(v, t) : level.gain.setValueAtTime(v, t)));
        source.connect(level).connect(side); source.start(from, roll() * p.ring.buffer.duration); source.stop(to + 0.02);
        const one = { source, level, line, from, to, done: false }; source.onended = () => done(one); playing.push(one);
      }
      const voice = {
        ends: e.ends,
        fade(from, seconds) {
          const s = Math.max(0.02, seconds);
          if (left === 0 || from + s >= voice.ends) return;
          voice.ends = from <= e.at ? from : from + s;
          for (const one of playing) {
            if (one.done || one.to <= from + s) continue; // Is gone before that by itself.
            if (one.from >= from) { one.source.stop(); done(one); continue; } // It had not begun, and does not come any more.
            const is = valueAt(one.line, from), g = one.level.gain;
            const goes = [[from, is]]; for (let k = 1; k <= 8; k++) goes.push([from + (s * k) / 8, is * (1 - k / 8) ** 2]);
            one.line = [...one.line.filter(([t]) => t < from), ...goes];
            g.cancelScheduledValues(from); goes.forEach(([t, v]) => g.linearRampToValueAtTime(v, t)); // The first one ends the old line where it is, so not one sample is wrong.
            one.to = from + s; one.source.stop(one.to + 0.02);
          }
        },
      };
      return voice;
    },
  };
}
