// src/test/engine/music.test.ts — which piece comes when, and that there is only ever one (sound/music.ts). The audio
// clock is turned by hand (audioClock.ts).

// Only for the names of the browser's audio types; these tests run without a browser.
/// <reference lib="dom" />

import { beforeEach, describe, expect, it } from 'vitest';
import { Clock, LONG, type Gain } from './audioClock';
import { Music, Slope, alarm, gainOf, pieceOf, restOf, turnOf, type Around, type Files, type Piece } from '../../sound/music';

let clock: Clock, music: Music;
/** Everything that was fetched and decoded, in order. */
let done: string[];
/** What the net, and the decoder, do with the next ones. Without this they bring them at once. */
let net: Array<Promise<void>>, decoder: Array<Promise<void>>;
beforeEach(() => {
  clock = new Clock();
  done = [];
  net = [];
  decoder = [];
  const files: Files = {
    async fetch(piece, signal) {
      done.push(`fetch ${piece}`);
      await net.shift();
      if (signal.aborted) throw new Error('aborted');
      return piece as unknown as ArrayBuffer;
    },
    async decode(bytes) {
      done.push(`decode ${bytes as unknown as Piece} at ${clock.currentTime}`);
      await decoder.shift();
      return { piece: bytes } as unknown as AudioBuffer;
    },
  };
  music = new Music(clock as unknown as BaseAudioContext, clock.destination as unknown as AudioNode, files, () => 0.5);
});

describe('what decides', () => {
  it('one piece for T1 to T5, another for T6', () => {
    expect([1, 2, 3, 4, 5, 6].map(pieceOf)).toEqual(['space', 'space', 'space', 'space', 'space', 'minor']);
  });
  it('one to two minutes of silence', () => {
    expect([0, 0.5, 1].map(restOf)).toEqual([60, 90, 120]);
  });
  it('zero is silent, and one is the file as it is', () => {
    expect([0, 0.5, 1].map(gainOf)).toEqual([0, 0.25, 1]);
  });

  const at = (piece: Piece | null, move: Around['move'] = null, loud = true): Around => ({ piece, move, loud });
  it.each<[string, Around, Around, ReturnType<typeof turnOf>]>([
    ['the first tap', at(null, null, false), at('space'), { begin: 0 }],
    ['the first tap before the engine has spoken', at(null, null, false), at(null), null],
    ['the engine speaks after it', at(null), at('space'), { begin: 0 }],
    ['nothing has changed', at('space'), at('space'), null],
    ['T5 to T6', at('space'), at('minor'), { begin: 12 }],
    ['back to T1, or many tiers at once', at('minor'), at('space'), { begin: 12 }],
    ['the arrival begins', at('minor'), at('minor', 'arrival'), { begin: null }],
    ['it goes on', at('minor', 'arrival'), at('minor', 'arrival'), null],
    ['it is over', at('minor', 'arrival'), at('minor'), { begin: 1.5 }],
    ['it was cut off, and may begin again', at('minor', 'arrival'), { ...at('minor'), cut: true }, { begin: 12 }],
    ['the crossing is over', at('minor', 'crossing'), at('minor'), { begin: 16 }],
    ['the tier changes and the move begins at once', at('space'), at('minor', 'arrival'), { begin: null }],
    ['the move ends because another universe is there', at('minor', 'crossing'), at('space'), { begin: 12 }],
    ['the first tap during a move', at(null, null, false), at('minor', 'arrival'), { begin: null }],
    ['the volume goes to zero', at('space'), at('space', null, false), 'off'],
    ['and stays there, whatever happens', at('space', null, false), at('minor', 'arrival', false), null],
    ['it comes back', at('space', null, false), at('space'), { begin: 0 }],
    ['to zero during a move', at('minor', 'arrival'), at('minor', 'arrival', false), 'off'],
    ['and back during it', at('minor', 'arrival', false), at('minor', 'arrival'), { begin: null }],
  ])('%s', (_, before, now, turn) => expect(turnOf(before, now)).toEqual(turn));
});

describe('the music', () => {
  it('plays once, rests, and plays again from the start, without fetching anything again', async () => {
    music.begin('space', 0);
    await clock.run(1);
    expect(clock.heard()).toEqual({ piece: 'space', loud: 1, second: 1 });
    expect(music.silent).toBe(false);
    await clock.run(LONG - 2);
    expect(clock.heard()?.second).toBe(LONG - 1);
    await clock.run(2);
    expect(clock.heard()).toBeNull();
    expect(music.silent).toBe(true);
    await clock.run(88);
    expect(clock.heard()).toBeNull();
    await clock.run(2);
    expect(clock.heard()?.second).toBe(1);
    await clock.run(LONG + 90);
    expect(clock.heard()?.second).toBe(1);
    expect(done).toEqual(['fetch space', 'decode space at 0']);
  });

  it('another tier: six seconds to fade, the next after twelve, decoded only when the first is gone', async () => {
    music.begin('space', 0);
    await clock.run(100);
    music.begin('minor', 12);
    await clock.run(3);
    expect(clock.heard()).toEqual({ piece: 'space', loud: expect.closeTo(0.5, 2), second: 103 });
    await clock.run(8.9);
    expect(clock.heard()).toBeNull();
    await clock.run(1.1);
    expect(clock.heard()?.piece).toBe('minor');
    expect(clock.heard()?.second).toBeCloseTo(1, 6);
    expect(done).toEqual(['fetch space', 'decode space at 0', 'fetch minor', 'decode minor at 106']);
  });

  it('a fade is not the end of the piece: nothing comes after it by itself', async () => {
    music.begin('minor', 0);
    await clock.run(10);
    music.begin('minor', null);
    await clock.run(1000);
    expect(clock.heard()).toBeNull();
    music.begin('minor', 1.5);
    await clock.run(2.5);
    expect(clock.heard()?.second).toBe(1);
    expect(done).toHaveLength(2);
  });

  it('after a tier-up a move begins before the new piece does: it waits for the end of the move', async () => {
    music.begin('space', 0);
    await clock.run(50);
    music.begin('minor', 12);
    await clock.run(10);
    music.begin('minor', null);
    await clock.run(46);
    expect(clock.heard()).toBeNull();
    music.begin('minor', 1.5);
    await clock.run(2);
    expect(clock.heard()).toEqual({ piece: 'minor', loud: 1, second: 0.5 });
    expect(done.filter((what) => what.includes('minor'))).toHaveLength(2);
  });

  it('a move that is cut off while the music still fades: it begins again only after the fade', async () => {
    music.begin('minor', 0);
    await clock.run(30);
    music.begin('minor', null);
    await clock.run(2);
    music.begin('minor', 1.5);
    await clock.run(3.9);
    expect(clock.heard()?.second).toBeCloseTo(35.9, 6);
    await clock.run(0.2);
    expect(clock.heard()?.second).toBeCloseTo(0.1, 6);
  });

  it('comes as soon as it can if the net is slow', async () => {
    let bring = () => {};
    net.push(new Promise((resolve) => (bring = resolve)));
    music.begin('space', 0);
    await clock.run(20);
    expect(clock.heard()).toBeNull();
    bring();
    await clock.run(1);
    expect(clock.heard()).toEqual({ piece: 'space', loud: 1, second: 1 });
  });

  it('the newer wish wins, also if the older one is there first', async () => {
    let bringSpace = () => {}, bringMinor = () => {};
    net.push(new Promise((resolve) => (bringSpace = resolve)), new Promise((resolve) => (bringMinor = resolve)));
    music.begin('space', 0);
    await clock.run(1);
    music.begin('minor', 12);
    bringSpace();
    await clock.run(20);
    expect(clock.heard()).toBeNull();
    bringMinor();
    await clock.run(1);
    expect(clock.heard()?.piece).toBe('minor');
    expect(done).toEqual(['fetch space', 'fetch minor', 'decode minor at 21']);
  });

  it('also if the older one is just being decoded; never are two at once', async () => {
    let ready = () => {};
    decoder.push(new Promise((resolve) => (ready = resolve)));
    music.begin('space', 0);
    await clock.run(1);
    for (let i = 0; i < 3; i++) {
      music.off();
      music.begin(i < 2 ? 'space' : 'minor', 0);
      await clock.run(1);
    }
    expect(done.filter((what) => what.startsWith('decode'))).toEqual(['decode space at 0']);
    ready();
    await clock.run(1);
    expect(clock.heard()).toEqual({ piece: 'minor', loud: 1, second: 1 });
    expect(done.filter((what) => what.startsWith('decode'))).toEqual(['decode space at 0', 'decode minor at 4']);
  });

  it('what fails is tried once more after a rest, and then only when a piece is to begin', async () => {
    net.push(Promise.reject(new Error('offline')), Promise.reject(new Error('offline')));
    net.forEach((one) => one.catch(() => {}));
    music.begin('space', 0);
    await clock.run(89);
    expect(done).toEqual(['fetch space']);
    await clock.run(1000);
    expect(done).toEqual(['fetch space', 'fetch space']);
    music.begin('space', 1.5);
    await clock.run(2.5);
    expect(clock.heard()?.second).toBe(1);
  });

  it('or as soon as the player is back; and what was only to be got ready still waits', async () => {
    net.push(Promise.reject(new Error('offline')), Promise.reject(new Error('offline')));
    net.forEach((one) => one.catch(() => {}));
    music.begin('minor', null);
    await clock.run(500);
    music.again();
    await clock.run(500);
    expect(done).toEqual(['fetch minor', 'fetch minor', 'fetch minor', 'decode minor at 500']);
    expect(clock.heard()).toBeNull();
    music.begin('minor', 0);
    await clock.run(1);
    music.again(); // Nothing has failed since.
    await clock.run(1);
    expect(clock.heard()?.second).toBe(2);
  });

  it('nothing is tried again at zero', async () => {
    net.push(Promise.reject(new Error('offline')));
    net.forEach((one) => one.catch(() => {}));
    music.begin('space', 0);
    await clock.run(10);
    music.off();
    music.again();
    await clock.run(1000);
    expect(done).toEqual(['fetch space']);
  });

  it('that try is given up if something else is to come first', async () => {
    net.push(Promise.reject(new Error('offline')));
    net.forEach((one) => one.catch(() => {}));
    music.begin('space', 0);
    await clock.run(10);
    music.off();
    await clock.run(1000);
    expect(done).toEqual(['fetch space']);
  });

  it('at zero it stops at once and keeps nothing; then it begins from the start', async () => {
    music.begin('space', 0);
    await clock.run(40);
    music.off();
    await clock.run(0.2);
    expect(clock.heard()).toBeNull();
    await clock.run(500);
    music.begin('space', 0);
    await clock.run(1);
    expect(clock.heard()?.second).toBe(1);
    expect(done).toHaveLength(4);
  });

  it('to zero while it is being fetched: it does not come', async () => {
    let bring = () => {};
    net.push(new Promise((resolve) => (bring = resolve)));
    music.begin('space', 0);
    await clock.run(1);
    music.off();
    bring();
    await clock.run(10);
    expect(clock.heard()).toBeNull();
    expect(done).toEqual(['fetch space']);
  });

  it('called for in its rest, it comes at once', async () => {
    music.begin('space', 0);
    await clock.run(LONG + 5);
    expect(music.silent).toBe(true);
    music.begin('space', 0);
    await clock.run(1);
    expect(clock.heard()?.second).toBe(1);
    await clock.run(120);
    expect(clock.heard()?.second).toBe(121);
  });
});

describe('time on the audio clock', () => {
  it('a slope turns around where it is', async () => {
    const slope = new Slope(clock as unknown as BaseAudioContext, 0, clock.destination as unknown as AudioNode), node = slope.node as unknown as Gain;
    const loud = () => node.gain.value;
    slope.to(1, 2);
    await clock.run(1.01);
    expect(loud()).toBeCloseTo(0.5, 6);
    // Told again and again, as by a slider: the old line goes on until the new one begins, and nothing jumps.
    let before = loud();
    for (const [value, seconds] of [[0, 0.5], [1, 0.1], [0.3, 0.1], [0, 0.1], [1, 1]]) {
      slope.to(value, seconds);
      expect(loud()).toBeCloseTo(before, 9);
      for (let i = 0; i < 16; i++) {
        await clock.run(0.001);
        expect(Math.abs(loud() - before)).toBeLessThan(0.02);
        before = loud();
      }
    }
    await clock.run(5);
    expect(loud()).toBe(1);
    // Where it is told to begin, it is at once.
    slope.to(1, 1, 0);
    expect(loud()).toBe(0);
    await clock.run(0.51);
    expect(loud()).toBeCloseTo(0.5, 6);
    await clock.run(5);
    expect(loud()).toBe(1);
  });
  it('a slope that is to set out later stays where it is until then', async () => {
    const slope = new Slope(clock as unknown as BaseAudioContext, 0, clock.destination as unknown as AudioNode), node = slope.node as unknown as Gain;
    slope.to(1, 0.03, 0, 12);
    await clock.run(12);
    expect(node.gain.value).toBe(0);
    await clock.run(0.015);
    expect(node.gain.value).toBeCloseTo(0.5, 6);
    await clock.run(1);
    expect(node.gain.value).toBe(1);
  });
  it('an alarm rings once, and not if it is called off', async () => {
    let rang = 0;
    alarm(clock as unknown as BaseAudioContext, 3, () => rang++);
    const off = alarm(clock as unknown as BaseAudioContext, 4, () => (rang += 10));
    await clock.run(2.9);
    expect(rang).toBe(0);
    off();
    await clock.run(10);
    expect(rang).toBe(1);
  });
});
