// tools.js — what both sets of instruments need, so that a tone comes, goes and is let go in the same way in both.
// Nobody has to use it. Whoever does not has to keep what score.md says about play().

import { levelAt, hzOf, midiOf } from '../score.js';

/** What one tone hangs on. Connect sound to `input`: it is then as loud, as long, as far and as far to the side as the event says.
 *  Give every source to `use(source, offset)`: it is started and stopped, and when the last has ended everything is let go.
 *  `peak`: amplitude at which the sound at `input` is as loud as event.db (measure it with `render.mjs --levels`). */
export function frame(ctx, room, e, peak = 1) {
  const input = ctx.createGain(), hold = ctx.createGain(), side = ctx.createStereoPanner(), near = ctx.createGain(), far = ctx.createGain(), sources = [];
  const loud = peak * 10 ** (e.db / 20), level = input.gain;
  // As levelAt says, in short straight lines, which every browser draws alike.
  level.value = 0; level.setValueAtTime(0, e.at);
  for (let k = 1; k <= 10; k++) level.linearRampToValueAtTime(loud * levelAt(e, e.at + (e.swell * k) / 10 - (k === 10 ? 1e-6 : 0)), e.at + (e.swell * k) / 10);
  if (e.stand > 0) level.setValueAtTime(loud, e.at + e.swell + e.stand);
  for (let k = 1; k <= 12; k++) level.linearRampToValueAtTime(k === 12 ? 0 : loud * levelAt(e, e.ends - e.fade * (1 - k / 12)), e.ends - e.fade * (1 - k / 12));
  side.pan.value = e.pan; near.gain.value = Math.cos((e.far * Math.PI) / 2); far.gain.value = Math.sin((e.far * Math.PI) / 2);
  input.connect(hold); hold.connect(side); side.connect(near); side.connect(far); near.connect(room.near); far.connect(room.far);
  let left = 0, fading = null, gone = false;
  const letGo = () => { if (gone) return; gone = true; for (const n of [input, hold, side, near, far]) n.disconnect(); for (const s of sources) s.onended = null; };
  const holdAt = (t) => (!fading || t <= fading.at ? 1 : fading.from * Math.max(0, 1 - (t - fading.at) / fading.seconds) ** 2);
  const voice = {
    ends: e.ends,
    fade(at, seconds) {
      const s = Math.max(0.02, seconds);
      if (gone || at + s >= voice.ends) return;
      voice.ends = Math.max(at + s, at);
      if (at <= e.at) { for (const source of sources) try { source.stop(); } catch { /* it had not begun */ } letGo(); voice.ends = at; return; }
      const from = holdAt(at), g = hold.gain;
      if (fading) g.cancelScheduledValues(at); if (fading && fading.at < at) g.linearRampToValueAtTime(from, at); else g.setValueAtTime(from, at); // The old line goes on to where the new one begins.
      for (let k = 1; k <= 8; k++) g.linearRampToValueAtTime(from * (1 - k / 8) ** 2, at + (s * k) / 8);
      fading = { at, seconds: s, from };
      for (const source of sources) source.stop(at + s + 0.02);
    },
  };
  return {
    input, voice,
    use(source, offset) {
      sources.push(source); left++;
      source.onended = () => { source.disconnect(); if (--left === 0) letGo(); };
      if (offset === undefined) source.start(e.at); else source.start(e.at, offset);
      source.stop(e.ends + 0.02);
      return source;
    },
  };
}

/** Numbers from 0 to 1, always the same for one start value. */
export function dice(seed) {
  let s = Math.floor(seed * 2147483645) + 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

/** The echo itself, one row of numbers for each side: chance that dies away and loses its light first. An echo made of chance answers some
 *  tones up to 8 dB more than others, and a held tone and its own echo add up or take from one another as chance will have it. So for each of
 *  `tones` (Hz) a little of that tone is added, so that its echo comes back with the mean strength and a quarter of a wave later: then a held tone
 *  is as loud in this room as any other, and stands still. `wide`: 0 mono, 1 as wide as can be. A tone of the strength 1 comes back with the strength 1. */
export function echoOf({ seconds, loses, light, seed, wide, tones }, RATE = 24000) {
  const n = Math.floor(RATE * seconds), next = dice(seed), fades = Math.exp(-loses / RATE), darkens = Math.exp(-0.8 / RATE), shape = new Float32Array(n);
  for (let i = 0, level = 1; i < n; i++, level *= fades) { const t = i / RATE, edge = t < 0.08 ? t / 0.08 : t > seconds - 3 ? (seconds - t) / 3 : 1; shape[i] = level * edge * edge * (3 - 2 * edge); }
  const [middle, side] = [0, 1].map(() => {
    const one = new Float32Array(n); let bright = 0, deep = 0, open = light;
    for (let i = 0; i < n; i++) { bright += (2 * next() - 1 - bright) * (open + 0.04); deep += (bright - deep) * 0.02; one[i] = (bright - deep) * shape[i]; open *= darkens; }
    return one;
  });
  const sum = shape.reduce((s, v) => s + v, 0);
  return [1, -1].map((s) => {
    const x = middle.map((v, i) => v + s * wide * side[i]), found = tones.map((hz) => answer(x, hz, RATE)), mean = Math.sqrt(found.reduce((p, h) => p + h.re ** 2 + h.im ** 2, 0) / found.length);
    tones.forEach((hz, k) => {
      const { re, im } = found[k], w = (2 * Math.PI * hz) / RATE, c = Math.cos(w), d = Math.sin(w), a = (-2 * re) / sum, b = (2 * im - 2 * mean * (k % 2 ? 1 : -1)) / sum;
      for (let i = 0, p = 1, q = 0; i < n; i++) { x[i] += shape[i] * (a * p + b * q); const r = p * c - q * d; q = p * d + q * c; p = r; }
    });
    return x.map((v) => v / mean);
  });
}
/** What comes back of a tone. */
export function answer(x, hz, RATE) {
  const w = (2 * Math.PI * hz) / RATE, c = Math.cos(w), d = Math.sin(w); let p = 1, q = 0, re = 0, im = 0;
  for (let i = 0; i < x.length; i++) { re += x[i] * p; im -= x[i] * q; const r = p * c - q * d; q = p * d + q * c; p = r; }
  return { re, im };
}
/** The tones that the score uses. */
export const TONES = ['F1', 'Ab1', 'Bb1', 'C2', 'Eb2', 'F2', 'G2', 'Ab2', 'Bb2', 'C3', 'Eb3', 'F3', 'G3', 'Ab3', 'Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'Bb4', 'C5', 'D5', 'Eb5', 'F5', 'G5', 'Bb5', 'C6', 'Eb6', 'F6', 'G6'].map((p) => hzOf(midiOf(p)));

/** A room by calculation. `near` is heard directly with a little echo, `far` nearly only as echo; the same tone is about equally loud in both. */
export function calculatedRoom(ctx, out, { seconds = 7, loses = 1, light = 0.5, seed = 0.1487, wide = 0.4, tones = TONES, near: [nd, ns] = [0.9, 0.44], far: [fd, fs] = [0.35, 0.94] } = {}) {
  const RATE = 24000, sides = echoOf({ seconds, loses, light, seed, wide, tones }, RATE), echo = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate), step = RATE / ctx.sampleRate;
  sides.forEach((one, side) => { const to = echo.getChannelData(side); for (let i = 0; i < to.length; i++) { const x = i * step, j = Math.floor(x); to[i] = step * (one[j] + ((one[j + 1] ?? 0) - one[j]) * (x - j)); } });
  const convolver = ctx.createConvolver(); convolver.normalize = false; convolver.buffer = echo; convolver.connect(out);
  const gain = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((x) => g.connect(x)); return g; };
  return { near: gain(1, gain(nd, out), gain(ns, convolver)), far: gain(1, gain(fd, out), gain(fs, convolver)), echo: convolver };
}
