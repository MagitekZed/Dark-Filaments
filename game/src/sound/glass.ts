// sound/glass.ts — the voices: glasses that are touched with felt or rubbed with a wet finger, in one dark room. All of it is
// made by the browser (Web Audio), without a sound file. Nothing sounds by itself: only taps, answers, the glasses of the
// two moves of T6, and one before the black hole in T5.
//
// Which thing has which tone, and how quick taps share their loudness: tones.ts. What the moves sound like when: cues.ts.
// Everything is planned on the clock of the AudioContext, and every glass gives its parts back once it is silent.

import type { Answer, Heard } from '../scene/feedback/heard';
import type { MoveName } from '../scene/moves/moveState';
import { due, type Cue } from './cues';
import { bodyOf, createHand, hzOf, loudAt, shineOf, type Tone } from './tones';

export interface Glass {
  /** A tap, `at` a time of ctx (default: now). */
  tap(thing: Heard, at?: number): void;
  /** The others' answers, each `after` seconds. */
  answers(all: readonly Answer[], at?: number): void;
  /** A move has gone from second `from` to second `to` of its own time since the last call; lets sound what lies between. */
  goOn(move: MoveName, still: boolean, from: number, to: number): void;
  /** This one is rubbed now. */
  rub(cue: Cue): void;
  /** All that sounds dies away within so many seconds, and nothing planned comes any more. */
  hush(seconds: number): void;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const soft = (x: number) => x * x * (3 - 2 * x);
/** From the left edge of the screen to the right one, never quite into one ear. */
const panAt = (x: number) => 0.7 * (2 * clamp(x) - 1);

/** So many oscillators may sound for taps and answers. If there are more, the oldest glasses go. With those that are just
 *  going it is never more than about 60. */
const MOST = 40;
/** A glass rings evenly for so many of its `ring`, then it goes faster, and after LASTS of them nothing is left. */
const RINGS = 2.6, GOES = 0.35, LASTS = 4.4;
/** Tuned to one tone, little is left of the breath. This makes it as strong as `air` says, against the tone. */
const BREATH = 8;
/** The moves carry the moment alone, so their glasses are louder than those of a tap. */
const RUBBED = 1.6;
/** So many of them can still be heard at once in a move at its own pace. If the dev panel makes it run faster, there are more,
 *  and each new one is fainter. */
const TOGETHER = 7;

/** Numbers between -1 and 1, always the same ones. */
function chance(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
}

/** The room: an echo of four seconds that loses its light first, without deep tones. It is made at one rate and laid onto the
 *  device's own, so that it is the same everywhere. An echo made of chance answers some tones more than others, and one ear
 *  more than the other. Of 2500 this one is the most even over the five notes (within 4.4 dB). */
function makeEcho(ctx: BaseAudioContext): AudioBuffer {
  const RATE = 24000, SECONDS = 4, length = RATE * SECONDS, next = chance(1496);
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
      const x = (i * RATE) / ctx.sampleRate, n = Math.floor(x);
      out[i] = one[n] + (one[n + 1] - one[n]) * (x - n);
    }
  }
  return echo;
}
/** The breath of a finger on glass, before it is tuned. */
function makeAir(ctx: BaseAudioContext): AudioBuffer {
  const air = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3), ctx.sampleRate), out = air.getChannelData(0), next = chance(1912);
  for (let i = 0; i < out.length; i++) out[i] = next();
  return air;
}

/** One glass that sounds, or will. */
interface Voice {
  hz: number;
  at: number;
  /** Nothing of it is left at this time. */
  ends: number;
  /** How many oscillators it has. */
  count: number;
  /** Dies away softly from `at` on: about a third of it is left after `seconds`. */
  fade(at: number, seconds: number): void;
  /** It has not begun, and does not come any more. */
  drop(): void;
}
/** Where a glass stands: what one hears of it directly, and what of it goes into the room. */
interface Place { near: AudioNode; far: AudioNode }

export function createGlass(ctx: BaseAudioContext, taps: AudioNode, moves: AudioNode): Glass {
  const echo = makeEcho(ctx), breath = makeAir(ctx), hand = createHand();
  const waves = new Map<string, PeriodicWave>();
  /** A wave from its tone and the multiples of it. Making one is slow, so each is kept. */
  const waveOf = (parts: readonly number[]): PeriodicWave => {
    const key = parts.join();
    let wave = waves.get(key);
    if (!wave) waves.set(key, (wave = ctx.createPeriodicWave(new Float32Array(parts.length + 1), Float32Array.of(0, ...parts), { disableNormalization: true })));
    return wave;
  };
  const gain = (value: number, ...to: AudioNode[]): GainNode => {
    const node = ctx.createGain();
    node.gain.value = value;
    to.forEach((next) => node.connect(next));
    return node;
  };
  const tunedTo = (hz: number): BiquadFilterNode => {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = 4.5;
    return filter;
  };
  /** One room for each way out, because each has its own volume. */
  const makePlace = (out: AudioNode): Place => {
    const room = ctx.createConvolver();
    room.buffer = echo;
    room.connect(gain(0.9, out));
    return { near: gain(1, out, gain(0.5, room)), far: gain(0.6, out, gain(0.75, room)) };
  };
  const hands = makePlace(taps);
  let stage: Place | null = null;
  const onStage = (): Place => (stage ??= makePlace(moves));
  // Ahead, and in a step of its own: on a phone the picture stands still for each room, and never in the middle of a move.
  setTimeout(onStage, 500);

  const touched = new Set<Voice>(), rubbed = new Set<Voice>();
  let breaths = 0;

  /** One glass: its tone, a second one beside it if it beats, the overtone that goes first, and the breath. */
  function sound(all: Set<Voice>, tone: Tone, pan: number, place: Place, at: number): void {
    const { hz, up, ring } = tone;
    // The same glass touched again: it begins anew, in step with itself, so that the two never take from one another.
    let begins = at;
    for (const old of all) {
      if (old.hz !== hz || old.ends <= at) continue;
      if (old.at > at) { if (old.at < at + ring) old.drop(); continue; }
      begins = Math.max(begins, old.at + Math.ceil((at - old.at) * hz) / hz);
      old.fade(begins, up * 1.2);
    }
    const ends = begins + up + ring * LASTS, side = ctx.createStereoPanner(), hold = gain(tone.loud, side);
    hold.gain.setValueAtTime(tone.loud, begins);
    side.pan.value = pan;
    side.connect(tone.far ? place.far : place.near);
    /** Comes softly, rings, and is silent before it is let go. */
    const swell = (to: number, rises: number, rings: number): GainNode => {
      const node = gain(0, hold), level = node.gain;
      level.setValueAtTime(0, begins);
      for (let k = 1; k <= 8; k++) level.linearRampToValueAtTime(to * soft(k / 8), begins + (rises * k) / 8);
      level.setTargetAtTime(0, begins + rises, rings);
      level.setTargetAtTime(0, begins + rises + rings * RINGS, rings * GOES);
      return node;
    };
    const sources: AudioScheduledSourceNode[] = [];
    const play = (wave: PeriodicWave, tuned: number, out: AudioNode, stops: number): OscillatorNode => {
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
      // The breath of a deep one is an octave higher, where one hears it.
      const noise = ctx.createBufferSource(), air = hz < 300 ? 2 * hz : hz;
      noise.buffer = breath;
      noise.loop = true;
      noise.connect(tunedTo(air)).connect(tunedTo(air)).connect(swell(tone.air * BREATH * Math.sqrt(262 / air), up * 0.7, ring * 0.6));
      noise.start(begins, (breaths++ * 1.618) % 3);
      noise.stop(ends);
      sources.push(noise);
    }
    const letGo = () => { hold.disconnect(); side.disconnect(); all.delete(voice); };
    const voice: Voice = {
      hz, at: begins, ends, count: 1 + (beat ? 1 : 0) + (tone.shine.loud > 0 ? 1 : 0),
      fade(at, seconds) {
        const stops = Math.min(voice.ends, at + seconds * 7);
        hold.gain.cancelScheduledValues(at);
        hold.gain.setTargetAtTime(0, at, seconds);
        if (stops < voice.ends) for (const source of sources) source.stop(stops);
        voice.ends = stops;
      },
      drop() {
        for (const source of sources) source.stop();
        letGo();
      },
    };
    first.onended = letGo;
    all.add(voice);
  }

  /** The oldest go if too many sound at `at`. */
  function makeRoom(at: number): void {
    const now = [...touched].filter((v) => v.at <= at && v.ends > at).sort((a, b) => a.at - b.at);
    let many = now.reduce((n, v) => n + v.count, 0);
    for (const voice of now) {
      if (many <= MOST) return;
      voice.fade(at, 0.15);
      many -= voice.count;
    }
  }
  const soon = (at?: number) => Math.max(at ?? 0, ctx.currentTime + 0.005);
  function rub(cue: Cue): void {
    const now = soon(), tone = rubbedTone(cue), others = [...rubbed].filter((v) => v.ends > now).length;
    tone.loud *= Math.min(1, TOGETHER / (others + 1));
    sound(rubbed, tone, cue.pan, onStage(), now);
  }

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
      due(move, still, from, to).forEach(rub);
    },
    rub,
    hush(seconds) {
      const now = soon();
      for (const all of [touched, rubbed]) for (const voice of [...all]) {
        if (voice.at > now) voice.drop();
        else voice.fade(now, Math.max(0.05, seconds) / 5);
      }
    },
  };
}

/** A glass that is rubbed: with the breath of the finger, a second glass close beside it, and an overtone that grows with it. */
function rubbedTone({ pitch, loud, up, down, bare }: Cue): Tone {
  const hz = hzOf(pitch);
  return {
    hz, up, ring: down, loud: loudAt(hz) * loud * RUBBED, body: bare ? [1] : bodyOf(pitch),
    shine: { hz: shineOf(pitch), loud: bare ? 0 : 0.07 }, beat: 0.27, air: bare ? 0.15 : 0.25, far: !!bare,
  };
}
