// src/test/engine/ground_sound.test.ts — the sound of the ground as it is calculated (sound/ground/calculate.ts, voice.ts,
// room.ts, made.ts), against the one the owner heard and chose on the listening page (experiments/ground/page/sound: b.js,
// stage.js, voice.js, room.js): the same tones and the same loops give the same numbers. The loops are simple waves here.

/// <reference lib="dom" />

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCalculation, type RawLoop } from '../../sound/ground/calculate';
import { shapeOf } from '../../sound/ground/made';
import { compose, levelAt, type Tone } from '../../sound/ground/score';
import { numbersOf, toneAt } from './groundAudio';

const PAGE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../experiments/ground/page/sound');
interface Row { name: string; file: string; midi: number; breath: boolean; piece: 'space' | 'minor'; loop: number; pre: number }
const table = (JSON.parse(fs.readFileSync(path.join(PAGE, 'tones/tones.json'), 'utf8')) as { tones: Row[] }).tones;
/** As tones.ts asks for them. */
const rateOf = (row: Row) => (!row.breath && row.midi < 60 ? 8000 : 12000);
const loops = table.map((row, place): RawLoop => {
  const rate = rateOf(row);
  return { place, midi: row.midi, breath: row.breath, piece: row.piece, rate, numbers: numbersOf(row.name, rate).slice(row.pre * rate, (row.pre + row.loop) * rate) };
});

/** Direct left and right, echo left and right. */
type Heard = Float32Array[];
const silence = (many: number): Heard => [0, 1, 2, 3].map(() => new Float32Array(many));
interface Cut { of: number; at: number; seconds: number }

function ours(rate: number, tones: readonly Tone[], cuts: readonly Cut[], seconds: number, its: readonly RawLoop[] = loops): Heard {
  const calculation = createCalculation(rate), heard = silence(seconds * rate);
  its.forEach((loop) => calculation.learn(loop));
  calculation.tell({ n: 1, now: 0, known: seconds + 1, tones: tones.map((tone, id) => ({ id, tone })), fades: cuts.map(({ of, at, seconds }) => ({ id: of, at, seconds })) });
  while (calculation.busy) {
    const sound = calculation.work()!;
    sound.pieces.forEach((piece, k) => piece.forEach((both, i) => {
      if (both) for (const ear of [0, 1]) heard[2 * i + ear].set(both.subarray(ear * sound.size, (ear + 1) * sound.size).subarray(0, Math.max(0, seconds * rate - sound.at - k * sound.size)), Math.min(seconds * rate, sound.at + k * sound.size));
    }));
  }
  return heard;
}

// ─── The page ───

/** A context without a clock, that only writes down what is started. The page takes it for one that is rendered. */
class Paper {
  static numbers = (_file: string, _rate: number): Float32Array => new Float32Array(0);
  currentTime = 0;
  readonly sampleRate: number;
  started: Array<{ sides: Float32Array[]; at: number; into: unknown }> = [];
  constructor(_channels: number, _length: number, sampleRate: number) { this.sampleRate = sampleRate; }
  decodeAudioData = async (bytes: { file: string }) => ({ sampleRate: this.sampleRate, getChannelData: () => Paper.numbers(bytes.file, this.sampleRate) });
  createGain() {
    const nothing = () => undefined;
    return { gain: { cancelScheduledValues: nothing, setValueAtTime: nothing, linearRampToValueAtTime: nothing }, connect: nothing, disconnect: nothing };
  }
  createBuffer(_: number, length: number) {
    const sides = [new Float32Array(length), new Float32Array(length)];
    return { sides, getChannelData: (i: number) => sides[i] };
  }
  createBufferSource() {
    const source = { buffer: null as { sides: Float32Array[] } | null, into: null as unknown, connect: (to: unknown) => (source.into = to), disconnect: () => undefined, start: (at: number) => this.started.push({ sides: source.buffer!.sides, at, into: source.into }) };
    return source;
  }
}
interface Stage { echo: unknown; tick(t: number): void }
interface Kit { makeRoom(ctx: Paper, out: unknown): Stage; play(ctx: Paper, stage: Stage, tone: Tone): { fade(at: number, seconds: number): void } }
let page: { ready(ctx: Paper, base: string): Promise<Kit> };
beforeAll(async () => { page = await import(/* @vite-ignore */ pathToFileURL(path.join(PAGE, 'b.js')).href); });
afterEach(() => vi.unstubAllGlobals());

async function theirs(rate: number, tones: readonly Tone[], cuts: readonly Cut[], seconds: number): Promise<Heard> {
  Paper.numbers = (file, rate) => numbersOf(file.replace('.mp3', ''), rate);
  vi.stubGlobal('OfflineAudioContext', Paper);
  vi.stubGlobal('fetch', async (url: string) => {
    const file = url.split('/').at(-1)!, bytes = { file, slice: () => bytes };
    return { json: async () => ({ tones: table }), arrayBuffer: async () => bytes };
  });
  const ctx = new Paper(2, 1, rate), kit = await page.ready(ctx, './'), stage = kit.makeRoom(ctx, ctx.createGain()), heard = silence(seconds * rate);
  const voices = tones.map((tone) => kit.play(ctx, stage, tone));
  for (const { of, at, seconds } of cuts) voices[of].fade(at, seconds);
  stage.tick(seconds + 1);
  for (const { sides, at, into } of ctx.started) sides.forEach((x, ear) => {
    const from = Math.round(at * rate), side = heard[(into === stage.echo ? 2 : 0) + ear];
    side.set(x.subarray(0, Math.max(0, side.length - from)), Math.min(from, side.length));
  });
  return heard;
}

/** How much the two differ against how strong they are, in dB. */
function apart(a: Heard, b: Heard): number {
  let differs = 0, is = 0;
  a.forEach((x, i) => x.forEach((v, n) => {
    differs += (v - b[i][n]) ** 2;
    is += v ** 2;
  }));
  expect(is).toBeGreaterThan(1);
  return 10 * Math.log10(differs / is + 1e-20);
}

/** The first tones of a visit, as the score asks for them. */
function visit(course: number, seconds: number): Tone[] {
  const score = compose('u3', course, { visit: 3 });
  score.jump(course, 0, 1);
  return score.until(seconds).tones;
}

describe('the sound of the ground', () => {
  it.each([[0, 48000], [3, 48000], [6, 48000], [6, 44100], [9, 22050], [6, 96000]])('at %i on the course is that of the listening page (%i numbers a second)', async (course, rate) => {
    const seconds = rate > 50000 ? 8 : 24, tones = visit(course, seconds), cuts = tones.flatMap(({ at, ends }, of) => (of % 4 === 1 ? [{ of, at: at + 0.4 * (ends - at), seconds: 1.2 }] : []));
    expect(tones.length).toBeGreaterThan(1);
    expect(apart(await theirs(rate, tones, cuts, seconds), ours(rate, tones, cuts, seconds))).toBeLessThan(-80);
  });

  it('comes and goes with each tone just as the score reckons', () => {
    for (const rings of [false, true]) {
      const tone = toneAt(2, { rings, swell: 1.7, stand: 3.1, fade: 4.3 });
      for (let t = 1; t < 12; t += 0.01) expect(shapeOf(tone, t)).toBeCloseTo(levelAt(tone, t), 12);
    }
  });

  it('is there with the first eight loops, and a breath waits for its own', () => {
    const few = ['G3', 'Eb4', 'Eb2', 'F5', 'C3', 'Bb4', 'C2', 'C4-minor'].map((name) => loops[table.findIndex((row) => row.name === name)]), strength = (heard: Heard) => heard[0].reduce((sum, v) => sum + v * v, 0);
    for (const midi of [34, 41, 53, 67, 84]) {
      const tones = [toneAt(0.2, { midi, stand: 2, fade: 1 })], ratio = strength(ours(16000, tones, [], 4, few)) / strength(ours(16000, tones, [], 4));
      expect(ratio).toBeGreaterThan(0.4);
      expect(ratio).toBeLessThan(2.5);
    }
    expect(strength(ours(16000, [toneAt(0.2, { layer: 'air', midi: 75 })], [], 4, few))).toBe(0);
    expect(strength(ours(16000, [toneAt(0.2, { layer: 'air', midi: 75 })], [], 4))).toBeGreaterThan(0);
  });

  it('has no echo of before in it if the page has slept for long', () => {
    const calculation = createCalculation(16000), all = () => {
      const pieces = [];
      while (calculation.busy) pieces.push(...calculation.work()!.pieces);
      return pieces;
    };
    loops.forEach((loop) => calculation.learn(loop));
    calculation.tell({ n: 1, now: 0, known: 4, tones: [{ id: 0, tone: toneAt(0.2, { stand: 1.5, fade: 1 }) }], fades: [] });
    expect(all().at(-1)![1]).not.toBe(null);
    calculation.tell({ n: 2, now: 60, known: 63, tones: [], fades: [] });
    expect(all().flat().every((x) => x === null)).toBe(true);
  });

  it.each([16000, 22050, 32000, 44100, 48000])('comes in pieces that are shorter than the silence after a return (SETTLES in play.ts), at %i', (rate) => {
    const calculation = createCalculation(rate);
    calculation.tell({ n: 1, now: 0, known: 2, tones: [], fades: [] });
    expect(calculation.work()!.size / rate).toBeLessThan(0.6);
  });

  it('does not build up, and is over when the tones are: five minutes of one after the other', () => {
    const calculation = createCalculation(16000);
    loops.forEach((loop) => calculation.learn(loop));
    let loudest = 0, last = 0;
    for (let t = 0, id = 0; t < 300; t += 2, id++) {
      calculation.tell({ n: id, now: t, known: t + 8, tones: t < 260 ? [{ id, tone: toneAt(t + 8, { midi: 48 + ((id * 7) % 24), stand: 2, fade: 2, grain: (id * 0.618) % 1 }) }] : [], fades: [] });
      while (calculation.busy) {
        const [direct, echo] = calculation.work()!.pieces.at(-1)!;
        for (const x of [direct, echo]) if (x) for (let i = 0; i < x.length; i += 97) loudest = Math.max(loudest, Math.abs(x[i]));
        last = direct || echo ? t : last;
      }
    }
    expect(loudest).toBeLessThan(0.5);
    // After the last tone the echo dies away, and then there is nothing at all.
    expect(last).toBeLessThan(290);
  }, 30000);
});
