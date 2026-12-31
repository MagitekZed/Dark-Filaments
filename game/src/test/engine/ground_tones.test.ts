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
import { net } from './groundAudio';

const here = path.dirname(fileURLToPath(import.meta.url));
let loops: RawLoop[], control: AbortController, enough: boolean, failed: unknown;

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
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const begin = () => void fetchTones((loop) => loops.push(loop), control.signal).then(() => (enough = true), (e: unknown) => (failed = e));
const pass = (seconds: number) => vi.advanceTimersByTimeAsync(1000 * seconds);

describe('the loops', () => {
  it('all come, each once, and those of the trial', async () => {
    begin();
    await pass(1);
    const files = fs.readdirSync(path.join(here, '../../sound/ground/tones')).map((file) => file.replace('.mp3', ''));
    expect([...net.asked].sort()).toEqual(files.sort());
    expect(new Set(loops.map(({ place }) => place)).size).toBe(27);
    const { tones } = JSON.parse(fs.readFileSync(path.join(here, '../../../../experiments/ground/page/sound/tones/tones.json'), 'utf8')) as { tones: Array<{ midi: number; breath: boolean; piece: string; loop: number }> };
    for (const { place, midi, breath, piece, numbers, rate } of loops) expect({ midi, breath, piece, loop: numbers.length / rate }).toEqual((({ midi, breath, piece, loop }) => ({ midi, breath, piece, loop }))(tones[place]));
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

  it('that are here stay if the net is gone later, and it is tried for minutes', async () => {
    net.comes = () => net.asked.length <= 10;
    begin();
    await pass(60);
    expect(enough).toBe(true);
    net.comes = () => true;
    await pass(120);
    expect(loops).toHaveLength(27);
    expect(failed).toBe(null);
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
});
