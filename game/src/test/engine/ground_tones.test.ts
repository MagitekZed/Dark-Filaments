// src/test/engine/ground_tones.test.ts — how the loops of the ground come (sound/ground/tones.ts), with a net that a test
// may cut.

/// <reference lib="dom" />
/// <reference types="vite/client" />

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RawLoop } from '../../sound/ground/calculate';
import { fetchTones } from '../../sound/ground/tones';
import { net, numbersOf } from './groundAudio';

const here = path.dirname(fileURLToPath(import.meta.url));
let loops: RawLoop[], control: AbortController, enough: boolean, failed: unknown, calledOff: number;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', net.fetch);
  vi.stubGlobal('OfflineAudioContext', net.Decoder);
  net.asked = [];
  net.comes = () => true;
  loops = [];
  control = new AbortController();
  enough = false;
  failed = null;
  calledOff = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const begin = () => void fetchTones((loop) => loops.push(loop), control.signal).then(() => (enough = true), (e: unknown) => (failed = e));
const pass = (seconds: number) => vi.advanceTimersByTimeAsync(1000 * seconds);
const files = path.join(here, '../../sound/ground/tones');
/** A line on which a file takes so many seconds, unless it is called off. */
const line = (secondsOf: (name: string) => number) => vi.stubGlobal('fetch', async (url: string, { signal }: { signal: AbortSignal }) => {
  const answer = net.fetch(url), name = net.asked.at(-1)!;
  await new Promise<void>((come, no) => {
    const timer = secondsOf(name) < Infinity ? setTimeout(come, 1000 * secondsOf(name)) : undefined;
    signal.addEventListener('abort', () => {
      calledOff++;
      clearTimeout(timer);
      no(new Error('called off'));
    });
  });
  return answer;
});

describe('the loops', () => {
  it('all come, each once, and those of the trial', async () => {
    begin();
    await pass(1);
    expect([...net.asked].sort()).toEqual(fs.readdirSync(files).map((file) => file.replace('.mp3', '')).sort());
    expect(new Set(loops.map(({ place }) => place)).size).toBe(27);
    const { tones } = JSON.parse(fs.readFileSync(path.join(here, '../../../../experiments/ground/page/sound/tones/tones.json'), 'utf8')) as { tones: Array<{ name: string; midi: number; breath: boolean; piece: string; loop: number; pre: number }> };
    for (const { place, midi, breath, piece, numbers, rate } of loops) {
      const { name, pre, ...its } = tones[place];
      expect({ midi, breath, piece, loop: numbers.length / rate }).toEqual((({ midi, breath, piece, loop }) => ({ midi, breath, piece, loop }))(its));
      // What stands in the file before the loop is left out, and nothing is lost that is in it: 5000 Hz, and 2500 in the deep ones.
      expect(numbers.slice(0, 9)).toEqual(numbersOf(name, rate).slice(pre * rate, pre * rate + 9));
      expect(rate).toBeGreaterThan(!breath && midi < 60 ? 5000 : 10000);
    }
  });

  it('come one after the other, and eight are enough', async () => {
    let under = 0, most = 0;
    vi.stubGlobal('fetch', async (url: string) => {
      most = Math.max(most, ++under);
      await new Promise((go) => setTimeout(go, 100));
      under--;
      return net.fetch(url);
    });
    begin();
    await pass(0.75);
    expect(enough).toBe(false);
    await pass(0.1);
    expect(loops).toHaveLength(8);
    expect(enough).toBe(true);
    await pass(3);
    expect(loops).toHaveLength(27);
    expect(most).toBe(1);
  });

  it('that do not come are asked for again, after the others', async () => {
    let times = 0;
    net.comes = (name) => name !== 'Eb4' || ++times > 2;
    begin();
    await pass(1.5);
    expect(enough).toBe(true);
    expect(loops).toHaveLength(26);
    await pass(3);
    expect(loops).toHaveLength(27);
    expect(net.asked.filter((name) => name === 'Eb4')).toHaveLength(3);
  });

  it('are given up within seconds if there is no net, and nothing is asked for any more', async () => {
    net.comes = () => false;
    begin();
    await pass(5);
    expect(failed).toBeInstanceOf(Error);
    const { length } = net.asked;
    expect(length).toBe(3);
    await pass(600);
    expect(net.asked).toHaveLength(length);
  });

  it('that are here stay if the net is gone later, and the others come when it is back, hours later', async () => {
    net.comes = () => net.asked.length <= 10;
    begin();
    await pass(6 * 3600);
    expect(enough).toBe(true);
    expect(loops).toHaveLength(10);
    // Seldom enough that it is no work.
    expect(net.asked.length).toBeLessThan(100);
    net.comes = () => true;
    await pass(301);
    expect(loops).toHaveLength(27);
    expect(failed).toBe(null);
  });

  it('are waited for as long as they come, however thin the line', async () => {
    line((name) => fs.statSync(path.join(files, `${name}.mp3`)).size / 7500);
    begin();
    await pass(91);
    expect(enough).toBe(false);
    expect(failed).toBe(null);
    await pass(20);
    expect(enough).toBe(true);
  });

  it('are given up within a minute and a half if the line hangs', async () => {
    line(() => Infinity);
    begin();
    await pass(60);
    expect(failed).toBe(null);
    await pass(35);
    expect(failed).toBeInstanceOf(Error);
  });

  it('do not keep each other waiting: one that hangs is asked for again after the others', async () => {
    let hangs = true;
    line((name) => (name === 'breath-C5' && hangs ? Infinity : 0.1));
    begin();
    await pass(40);
    expect(loops).toHaveLength(26);
    hangs = false;
    await pass(60);
    expect(loops).toHaveLength(27);
  });

  it('stop coming when they are called off', async () => {
    net.comes = () => net.asked.length <= 3;
    begin();
    await pass(0.5);
    control.abort();
    await pass(100);
    expect(net.asked.length).toBeLessThan(6);
    expect(failed).toBeInstanceOf(Error);
  });

  it('stop coming also in the middle of one', async () => {
    line(() => 10);
    begin();
    await pass(95);
    expect(loops).toHaveLength(9);
    expect(calledOff).toBe(0);
    control.abort();
    expect(calledOff).toBe(1);
    await pass(1000);
    expect(loops).toHaveLength(9);
    expect(net.asked).toHaveLength(10);
  });
});
