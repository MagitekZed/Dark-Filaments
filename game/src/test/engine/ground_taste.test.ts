// src/test/engine/ground_taste.test.ts — the owner's warmth, width, room and loudness as ground.ts builds them, against what
// their sliders made of the same sound on the listening page (experiments/ground/page/sound/engine.js). Both are built on an
// audio context that only remembers what was plugged in where, and then it is reckoned what becomes of a tone on its way.

/// <reference lib="dom" />

import { afterEach, expect, it, vi } from 'vitest';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Ground, type Universe } from '../../sound/ground/ground';
import { BUILT_IN, dBAt, LOUDNESS } from '../../sound/ground/loudness';
import { OWNERS_TASTE } from '../../sound/ground/score';
import { numbersOf } from './groundAudio';

const PAGE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../experiments/ground/page/sound');

// ─── A context that remembers ───

/** It is at once wherever it is told to go. */
class Param {
  value = 1;
  setValueAtTime(value: number) { this.value = value; }
  linearRampToValueAtTime(value: number) { this.value = value; }
  setTargetAtTime(value: number) { this.value = value; }
  cancelScheduledValues() {}
}
class Node {
  readonly kind: string;
  type = '';
  plugs: Array<{ to: Node; out: number; into: number }> = [];
  readonly gain = new Param();
  readonly frequency = new Param();
  readonly Q = new Param();
  readonly offset = new Param();
  readonly playbackRate = new Param();
  readonly frequencyBinCount = 1;
  constructor(kind: string) { this.kind = kind; }
  connect(to: Node, out = 0, into = 0) {
    this.plugs.push({ to, out, into });
    return to;
  }
  disconnect() { this.plugs = []; }
  start() {}
  stop() {}
}
class Context {
  currentTime = 0;
  state = 'running';
  readonly sampleRate = 48000;
  readonly destination = new Node('out');
  createGain() { return new Node('gain'); }
  createBiquadFilter() { return new Node('shelf'); }
  createChannelSplitter() { return new Node('split'); }
  createChannelMerger() { return new Node('merge'); }
  createAnalyser() { return new Node('ear'); }
  createWaveShaper() { return new Node('curve'); }
  createConvolver() { return new Node('room'); }
  createBufferSource() { return new Node('source'); }
  createConstantSource() { return new Node('source'); }
  createOscillator() { return new Node('source'); }
  createBuffer(channels: number, length: number) {
    const sides = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, duration: length / this.sampleRate, getChannelData: (i: number) => sides[i] };
  }
}

type Sides = readonly [left: number, right: number];
/** What arrives at `end` of a tone of so many Hz that goes in at `node` left and right as loud as `sides` say. */
function through(node: Node, end: Node, hz: number, [left, right]: Sides): Sides {
  if (node === end) return [left, right];
  const high = (hz / node.frequency.value) ** 2 / (1 + (hz / node.frequency.value) ** 2), { value } = node.gain;
  // Not quite the filter of a browser. But both of them go through the same.
  const times = node.kind === 'gain' ? value : node.kind === 'shelf' ? 10 ** ((value * (node.type === 'highshelf' ? high : 1 - high)) / 20) : 1;
  return node.plugs.reduce<Sides>((sum, { to, out, into }) => {
    // What a splitter gives has one side, and a merger puts it where it was plugged in.
    const one = [left, right][out] * times, goes: Sides = to.kind === 'merge' ? (into ? [0, left * times] : [left * times, 0]) : node.kind === 'split' ? [one, one] : [left * times, right * times];
    const [l, r] = through(to, end, hz, goes);
    return [sum[0] + l, sum[1] + r];
  }, [0, 0]);
}

// ─── The two of them ───

const made = vi.hoisted(() => ({ stage: null as unknown as { dry: Node; echo: Node } }));
vi.mock('../../sound/ground/stage', () => ({
  AHEAD: 8,
  ready: async () => ({
    makeRoom(ctx: Context, out: Node) {
      const [dry, echo] = [ctx.createGain(), ctx.createGain()];
      for (const node of [dry, echo]) node.connect(out);
      return (made.stage = Object.assign({ dry, echo }, { delay: 0.1, breaks: 0, ready: 8, tick() {} }));
    },
    play: () => ({ ends: 0, fade() {} }),
    end() {},
  }),
}));
async function ours(more: Partial<Universe> = {}) {
  const ctx = new Context(), universe: Universe = { currentTier: 6, consolidation: 0, consolidationThreshold: 1, levels: { Andromeda: 1 }, sessionStart: 1, tickCount: 1, ...more };
  const ground = new Ground(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, () => {});
  ground.begin(universe, 0);
  await vi.waitUntil(() => ground.isHere);
  ground.end(0);
  ground['duck'].node.gain.value = 1;
  return { dry: made.stage.dry, echo: made.stage.echo, end: ground['duck'].node as unknown as Node };
}

interface Engine {
  ground(name: string): Promise<void>;
  nodes: { duck: { node: Node } };
  inside(): { rooms: Record<string, { room: { dry: Node; echo: Node } }> };
}
async function theirs() {
  const numbers = (file: string, rate: number) => numbersOf(file.replace('.mp3', ''), rate), table = fs.readFileSync(path.join(PAGE, 'tones/tones.json'), 'utf8');
  vi.stubGlobal('OfflineAudioContext', class {
    readonly sampleRate: number;
    constructor(_channels: number, _length: number, rate: number) { this.sampleRate = rate; }
    decodeAudioData = async ({ file }: { file: string }) => ({ sampleRate: this.sampleRate, getChannelData: () => numbers(file, this.sampleRate) });
  });
  vi.stubGlobal('fetch', async (url: string) => {
    const file = url.split('/').at(-1)!, bytes = { file, slice: () => bytes };
    return { ok: true, json: async () => JSON.parse(table), arrayBuffer: async () => bytes };
  });
  const { createEngine } = (await import(/* @vite-ignore */ pathToFileURL(path.join(PAGE, 'engine.js')).href)) as { createEngine(ctx: Context, out: Node, options: object): Engine };
  const ctx = new Context(), engine = createEngine(ctx, ctx.destination, { place: 6, taste: OWNERS_TASTE });
  await engine.ground('b');
  const [{ room }] = Object.values(engine.inside().rooms);
  for (const { gain } of [room.dry, room.echo]) gain.value = 1; // They had got to where the sound that is ready ends, and it sinks.
  return { dry: room.dry, echo: room.echo, end: engine.nodes.duck.node };
}
afterEach(() => {
  vi.unstubAllGlobals();
  Object.assign(LOUDNESS, BUILT_IN);
});

it('a tone is as loud, as warm and as wide as on the page, and so is its echo', async () => {
  LOUDNESS.t6 = 2; // As loud as it was there.
  const a = await ours(), b = await theirs();
  for (const way of ['dry', 'echo'] as const) for (const hz of [60, 260, 650, 3000]) for (const sides of [[1, 0], [0, 1], [1, 1]] as const) {
    const is = through(a[way], a.end, hz, sides), should = through(b[way], b.end, hz, sides);
    expect(Math.abs(should[0]) + Math.abs(should[1]), 'it gets there').toBeGreaterThan(0.5);
    for (const ear of [0, 1]) expect(is[ear], `${way}, ${hz} Hz, ${sides}, ear ${ear}`).toBeCloseTo(should[ear], 9);
  }
});

it('in each tier it is as much louder as loudness.ts says: 5 dB with the sun, 3.5 in the middle and 1 at the high point', async () => {
  expect([0, 3, 6, 7].map((course) => dBAt(course))).toEqual([5, 3.5, 1, 1]);
  const dB = async (more: Partial<Universe>) => {
    const { dry, end } = await ours(more);
    return 20 * Math.log10(through(dry, end, 260, [1, 1])[0]);
  };
  const high = await dB({});
  expect((await dB({ currentTier: 1, levels: {} })) - high).toBeCloseTo(4, 9);
  expect((await dB({ currentTier: 4, levels: {} })) - high).toBeCloseTo(2.5, 9);
  // The owner's sliders in the dev panel.
  Object.assign(LOUDNESS, { t1: 8, t6: -2 });
  expect((await dB({ currentTier: 1, levels: {} })) - high).toBeCloseTo(7, 9);
  expect((await dB({})) - high).toBeCloseTo(-3, 9);
});
