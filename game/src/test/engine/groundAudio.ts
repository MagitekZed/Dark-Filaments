// For the tests of the ground's sound: an audio context whose clock is turned by hand and which says number by number what
// one would hear, a Worker that works beside it as fast or as slowly as a test wants, and loops made up of simple waves.

/// <reference lib="dom" />

import { attend, createCalculation, type FromWorker, type RawLoop, type ToWorker } from '../../sound/ground/calculate';
import type { Tone } from '../../sound/ground/score';

/** Whatever was promised and is there has arrived. */
export const settled = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

// ─── What one hears ───

type Event = { at: number; value: number; ramp: boolean };
class Param {
  private events: Event[] = [];
  value = 1;
  cancelScheduledValues(from: number) { this.events = this.events.filter((e) => e.at < from); }
  setValueAtTime(value: number, at: number) { this.plan({ at, value, ramp: false }); }
  linearRampToValueAtTime(value: number, at: number) { this.plan({ at, value, ramp: true }); }
  /** Only used where all ends: soon enough it is there. */
  setTargetAtTime(value: number) { this.events = []; this.value = value; }
  private plan(e: Event) { this.events = [...this.events, e].sort((a, b) => a.at - b.at); }
  at(t: number): number {
    let before: Event | null = null;
    for (const e of this.events) {
      if (e.at > t) return e.ramp && before ? before.value + ((e.value - before.value) * (t - before.at)) / (e.at - before.at) : (before?.value ?? this.value);
      before = e;
    }
    return before?.value ?? this.value;
  }
}
class Node {
  readonly gain = new Param();
  into: Node | null = null;
  connect(into: Node) { return (this.into = into); }
  disconnect() { this.into = null; }
}
class Source extends Node {
  buffer: { sides: Float32Array[] } | null = null;
  onended: (() => void) | null = null;
  begins = Infinity;
  ends = Infinity;
  private readonly ctx: Ears;
  constructor(ctx: Ears) { super(); this.ctx = ctx; }
  start(at: number) {
    this.ctx.ahead = Math.min(this.ctx.ahead, at - this.ctx.currentTime);
    this.begins = Math.round(at * this.ctx.sampleRate);
    this.ends = Math.min(this.ends, this.begins + this.buffer!.sides[0].length);
  }
  stop(at = 0) { this.ends = Math.min(this.ends, Math.max(this.ctx.number, Math.round(at * this.ctx.sampleRate))); }
}
export class Ears {
  readonly destination = new Node();
  readonly sampleRate: number;
  /** Seconds that the loudspeaker is behind, as browsers tell it. */
  baseLatency = 0;
  /** How many seconds before its time something was planned, at least. */
  ahead = Infinity;
  state = 'running';
  /** The number of the clock, and all that was heard on the left. */
  number = 0;
  heard: number[] = [];
  sources = new Set<Source>();
  constructor(sampleRate: number) { this.sampleRate = sampleRate; }
  get currentTime() { return this.number / this.sampleRate; }
  createGain() { return new Node(); }
  createBuffer(_: number, length: number) {
    const sides = [new Float32Array(length), new Float32Array(length)];
    return { sides, getChannelData: (i: number) => sides[i] };
  }
  createBufferSource() {
    const source = new Source(this);
    this.sources.add(source);
    return source;
  }
  /** So many numbers are heard. */
  run(many: number) {
    const from = this.number, to = from + many, now = new Float64Array(many);
    for (const source of this.sources) {
      const way: Node[] = [];
      for (let node: Node | null = source; node; node = node.into) way.push(node);
      if (way.at(-1) === this.destination) for (let n = Math.max(from, source.begins); n < Math.min(to, source.ends); n++) now[n - from] += way.reduce((v, node) => v * node.gain.at(n / this.sampleRate), source.buffer!.sides[0][n - source.begins]);
    }
    this.number = to;
    this.heard.push(...now);
    for (const source of this.sources) if (source.ends <= to) {
      this.sources.delete(source);
      source.onended?.();
    }
  }
}

// ─── The Worker ───

export class Beside {
  static all: Beside[] = [];
  /** How many pieces it calculates in a second. */
  static speed = Infinity;
  onmessage: ((e: { data: FromWorker }) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  ended = false;
  /** It says nothing any more, and nobody hears of it. */
  gone = false;
  /** Pieces of sound it has made. */
  made = 0;
  private tasks: Array<() => void> = [];
  /** What it is saying, and what is on its way to the page. */
  private says: FromWorker[] = [];
  private said: FromWorker[] = [];
  /** Pieces it has had time for. Below zero it is still at work on the last ones. */
  private time = 0;
  private readonly answer = attend((message) => {
    if ('sound' in message) this.made += message.sound.pieces.length;
    this.says.push(message);
  }, (what) => this.tasks.push(what));
  constructor() { Beside.all.push(this); }
  postMessage(message: ToWorker) {
    const its = structuredClone(message);
    this.tasks.push(() => this.answer(its));
  }
  terminate() { this.ended = true; }
  /** So many seconds pass. */
  work(seconds: number) {
    if (this.ended || this.gone) return;
    this.time = Math.min(1, this.time + seconds * Beside.speed);
    while (this.time > 0) {
      this.said.push(...this.says.splice(0)); // It has had the time it took.
      if (!this.tasks.length) return;
      const { made } = this;
      this.tasks.shift()!();
      if (Beside.speed < Infinity) this.time -= this.made - made;
    }
  }
  /** What it has said reaches the page. */
  deliver() { for (const message of this.said.splice(0)) if (!this.ended) this.onmessage?.({ data: message }); }
}

// ─── The loops ───

/** What fetch and decode bring: a wave of the height its name says, with an overtone, that closes into itself. */
export function numbersOf(name: string, rate: number): Float32Array {
  const [, note, octave] = /([A-G]b?)(\d)/.exec(name)!, midi = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'].indexOf(note) + 12 * (Number(octave) + 1);
  // Whole waves in every second: so every loop closes, however many seconds it has.
  const hz = Math.round(440 * 2 ** ((midi - 69) / 12)), numbers = new Float32Array(24 * rate);
  for (let i = 0; i < numbers.length; i++) numbers[i] = 0.2 * Math.sin((2 * Math.PI * hz * i) / rate) + 0.05 * Math.sin((4 * Math.PI * hz * i) / rate + 1);
  return numbers;
}
/** What the browser would have for fetching and decoding them. */
export const net = {
  /** All that was asked for, by name. */
  asked: [] as string[],
  /** Whether one comes. */
  comes: (_name: string): boolean => true,
  fetch: async (url: string) => {
    const name = /tones\/([^/?]+)\.mp3/.exec(url)![1];
    net.asked.push(name);
    if (!net.comes(name)) throw new Error('offline');
    return { ok: true, arrayBuffer: async () => name };
  },
  Decoder: class {
    readonly rate: number;
    constructor(_channels: number, _length: number, rate: number) { this.rate = rate; }
    decodeAudioData = async (name: string) => ({ getChannelData: () => numbersOf(name, this.rate) });
  },
};

// ─── Tones ───

export function toneAt(at: number, more: Partial<Tone> = {}): Tone {
  const { midi = 60, swell = 1, stand = 4, fade = 3 } = more;
  return { id: 0, layer: 'chord', pitch: '', midi, hz: 440 * 2 ** ((midi - 69) / 12), at, swell, stand, fade, ends: at + swell + stand + fade, rings: false, db: -24, bright: 0.4, cold: 0.1, pan: 0, far: 0.4, chord: '', notes: [], grain: 0.37, place: null, ...more };
}
export interface Told { tone: Tone; cut?: { at: number; seconds: number } }
/** The same, calculated in one go: the left side, so many numbers. */
export function atLeisure(rate: number, loops: readonly RawLoop[], told: readonly Told[], many: number): Float32Array {
  const it = createCalculation(rate), heard = new Float32Array(many);
  for (const loop of loops) it.learn(loop);
  it.tell({ n: 1, now: 0, known: many / rate + 1, tones: told.map(({ tone }, id) => ({ id, tone })), fades: told.flatMap(({ cut }, id) => (cut ? [{ id, ...cut }] : [])) });
  while (it.busy) {
    const sound = it.work();
    sound?.pieces.forEach((piece, k) => piece.forEach((x) => {
      if (x) for (let i = 0, n = sound.at + k * sound.size; i < sound.size && n < many; i++, n++) heard[n] += x[i];
    }));
  }
  return heard;
}
