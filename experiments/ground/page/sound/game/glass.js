// The game's own src/sound/glass.ts, without its types. Made by page-work/compile.mjs, not to be changed here.
import { due } from "./cues.js";
import { bodyOf, createHand, hzOf, loudAt, shineOf } from "./tones.js";
const clamp = (x) => Math.min(1, Math.max(0, x));
const soft = (x) => x * x * (3 - 2 * x);
const panAt = (x) => 0.7 * (2 * clamp(x) - 1);
const MOST = 40;
const RINGS = 2.6, GOES = 0.35, LASTS = 4.4;
const BREATH = 8;
const RUBBED = 1.6;
const TOGETHER = 7;
function chance(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 10737418235e-1 - 1;
}
function makeEcho(ctx) {
  const RATE = 24e3, SECONDS = 4, length = RATE * SECONDS, next = chance(1496);
  const echo = ctx.createBuffer(2, Math.floor(ctx.sampleRate * SECONDS), ctx.sampleRate), one = new Float32Array(length + 2);
  const fades = Math.exp(-1.1 / RATE), darkens = Math.exp(-0.7 / RATE);
  for (const side of [0, 1]) {
    let light = 0, deep = 0, level = 1, open = 0.67;
    for (let i = 0; i < length; i++) {
      light += (next() - light) * (open + 0.107);
      deep += (light - deep) * 0.072;
      const t = i / RATE, edges = t < 0.06 ? soft(t / 0.06) : t > SECONDS - 2.5 ? soft((SECONDS - t) / 2.5) : 1;
      one[i] = (light - deep) * level * edges;
      level *= fades;
      open *= darkens;
    }
    const out = echo.getChannelData(side);
    for (let i = 0; i < out.length; i++) {
      const x = i * RATE / ctx.sampleRate, n = Math.floor(x);
      out[i] = one[n] + (one[n + 1] - one[n]) * (x - n);
    }
  }
  return echo;
}
function makeAir(ctx) {
  const air = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3), ctx.sampleRate), out = air.getChannelData(0), next = chance(1912);
  for (let i = 0; i < out.length; i++) out[i] = next();
  return air;
}
function createGlass(ctx, taps, moves) {
  const echo = makeEcho(ctx), breath = makeAir(ctx), hand = createHand();
  const waves = /* @__PURE__ */ new Map();
  const waveOf = (parts) => {
    const key = parts.join();
    let wave = waves.get(key);
    if (!wave) waves.set(key, wave = ctx.createPeriodicWave(new Float32Array(parts.length + 1), Float32Array.of(0, ...parts), { disableNormalization: true }));
    return wave;
  };
  const gain = (value, ...to) => {
    const node = ctx.createGain();
    node.gain.value = value;
    to.forEach((next) => node.connect(next));
    return node;
  };
  const tunedTo = (hz) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 4.5;
    return filter;
  };
  const makePlace = (out) => {
    const room = ctx.createConvolver();
    room.buffer = echo;
    room.connect(gain(0.9, out));
    return { near: gain(1, out, gain(0.5, room)), far: gain(0.6, out, gain(0.75, room)) };
  };
  const hands = makePlace(taps);
  let stage = null;
  const onStage = () => stage ??= makePlace(moves);
  setTimeout(onStage, 500);
  const touched = /* @__PURE__ */ new Set(), rubbed = /* @__PURE__ */ new Set();
  let breaths = 0;
  function sound(all, tone, pan, place, at) {
    const { hz, up, ring } = tone;
    let begins = at;
    for (const old of all) {
      if (old.hz !== hz || old.ends <= at) continue;
      if (old.at > at) {
        if (old.at < at + ring) old.drop();
        continue;
      }
      begins = Math.max(begins, old.at + Math.ceil((at - old.at) * hz) / hz);
      old.fade(begins, up * 1.2);
    }
    const ends = begins + up + ring * LASTS, side = ctx.createStereoPanner(), hold = gain(tone.loud, side);
    hold.gain.setValueAtTime(tone.loud, begins);
    side.pan.value = pan;
    side.connect(tone.far ? place.far : place.near);
    const swell = (to, rises, rings) => {
      const node = gain(0, hold), level = node.gain;
      level.setValueAtTime(0, begins);
      for (let k = 1; k <= 8; k++) level.linearRampToValueAtTime(to * soft(k / 8), begins + rises * k / 8);
      level.setTargetAtTime(0, begins + rises, rings);
      level.setTargetAtTime(0, begins + rises + rings * RINGS, rings * GOES);
      return node;
    };
    const sources = [];
    const play = (wave, tuned, out, stops) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(wave);
      osc.frequency.value = tuned;
      osc.connect(out);
      osc.start(begins);
      osc.stop(stops);
      sources.push(osc);
      return osc;
    };
    const { beat } = tone, body = waveOf(tone.body), first = play(body, hz, swell(beat ? 0.72 : 1, up, ring), ends);
    if (beat) {
      const beside = play(body, hz + Math.abs(beat), swell(0.36, up, ring), ends);
      if (beat < 0) beside.frequency.setTargetAtTime(hz, begins + up, 0.6);
    }
    if (tone.shine.loud > 0) {
      const rises = up * 0.8, rings = ring * 0.34;
      play(waveOf([1]), tone.shine.hz, swell(tone.shine.loud, rises, rings), begins + rises + rings * LASTS);
    }
    if (tone.air) {
      const noise = ctx.createBufferSource(), air = hz < 300 ? 2 * hz : hz;
      noise.buffer = breath;
      noise.loop = true;
      noise.connect(tunedTo(air)).connect(tunedTo(air)).connect(swell(tone.air * BREATH * Math.sqrt(262 / air), up * 0.7, ring * 0.6));
      noise.start(begins, breaths++ * 1.618 % 3);
      noise.stop(ends);
      sources.push(noise);
    }
    const letGo = () => {
      hold.disconnect();
      side.disconnect();
      all.delete(voice);
    };
    const voice = {
      hz,
      at: begins,
      ends,
      count: 1 + (beat ? 1 : 0) + (tone.shine.loud > 0 ? 1 : 0),
      fade(at2, seconds) {
        const stops = Math.min(voice.ends, at2 + seconds * 7);
        hold.gain.cancelScheduledValues(at2);
        hold.gain.setTargetAtTime(0, at2, seconds);
        if (stops < voice.ends) for (const source of sources) source.stop(stops);
        voice.ends = stops;
      },
      drop() {
        for (const source of sources) source.stop();
        letGo();
      }
    };
    first.onended = letGo;
    all.add(voice);
  }
  function makeRoom(at) {
    const now = [...touched].filter((v) => v.at <= at && v.ends > at).sort((a, b) => a.at - b.at);
    let many = now.reduce((n, v) => n + v.count, 0);
    for (const voice of now) {
      if (many <= MOST) return;
      voice.fade(at, 0.15);
      many -= voice.count;
    }
  }
  const soon = (at) => Math.max(at ?? 0, ctx.currentTime + 5e-3);
  return {
    tap({ of, x }, at) {
      const t = soon(at), tone = hand.tap(of, t);
      if (!tone) return;
      sound(touched, tone, panAt(x), hands, t);
      makeRoom(t);
    },
    answers(all, at) {
      const from = soon(at);
      for (const { of, x, after } of all) {
        const t = from + Math.max(0, after), tone = hand.answer(of, t);
        if (tone) sound(touched, tone, panAt(x), hands, t);
      }
    },
    goOn(move, still, from, to) {
      for (const cue of due(move, still, from, to)) {
        const now = soon(), tone = rubbedTone(cue), others = [...rubbed].filter((v) => v.ends > now).length;
        tone.loud *= Math.min(1, TOGETHER / (others + 1));
        sound(rubbed, tone, cue.pan, onStage(), now);
      }
    },
    hush(seconds) {
      const now = soon();
      for (const all of [touched, rubbed]) for (const voice of [...all]) {
        if (voice.at > now) voice.drop();
        else voice.fade(now, Math.max(0.05, seconds) / 5);
      }
    }
  };
}
function rubbedTone({ pitch, loud, up, down, bare }) {
  const hz = hzOf(pitch);
  return {
    hz,
    up,
    ring: down,
    loud: loudAt(hz) * loud * RUBBED,
    body: bare ? [1] : bodyOf(pitch),
    shine: { hz: shineOf(pitch), loud: bare ? 0 : 0.07 },
    beat: 0.27,
    air: bare ? 0.15 : 0.25,
    far: !!bare
  };
}
export {
  createGlass
};
