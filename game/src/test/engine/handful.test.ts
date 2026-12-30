// The handful of motes a tap throws in T5 and T6: one formula, one pool, and a bucket they come out of.
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { Bucket, FLASH, Handful, handOf, soFar, standing, wayAt, type Sent } from '../../scene/feedback/handful';

const DT = 1 / 60;
const mote = (more: Partial<Sent> = {}): Sent => ({
  from: new Vector3(1, 0, 2), thrown: new Vector3(0.5, 2, 0), land: new Vector3(4, 0, 2), seconds: 1.4, pow: 2.6, k: 7, tint: [1, 0.5, 0.2], size: 0.1, trail: 0.1, flash: 1, star: 1.5, ...more,
});
const run = (pool: Handful, seconds: number, each?: (t: number) => void) => {
  for (let t = 0; t < seconds; t += DT) {
    each?.(t);
    pool.step(DT);
  }
};

describe('the way of a mote', () => {
  it('begins under the finger, hangs, and ends where it lands, at its fastest', () => {
    for (const m of [mote(), mote({ drift: new Vector3(0, 0, 1) }), mote({ slide: new Vector3(1.8, 0, 0) }), mote({ near: 0.3, pow: 1.8, k: 0.9 })]) {
      expect(wayAt(m, 0).distanceTo(m.from)).toBeCloseTo(0, 6);
      expect(wayAt(m, m.seconds).distanceTo(m.land)).toBeCloseTo(0, 6);
      expect(wayAt(m, m.seconds + 1).distanceTo(m.land)).toBeCloseTo(0, 6);
    }
    const m = mote(), speed = (t: number) => wayAt(m, t + 0.01).distanceTo(wayAt(m, t)) / 0.01;
    // It hangs where it was thrown to, high above the disc.
    expect(wayAt(m, 0.45).y).toBeGreaterThan(0.85 * m.thrown.y);
    expect(speed(0.45)).toBeLessThan(0.35 * speed(1.38));
    expect(speed(1.38)).toBeGreaterThan(speed(1.1));
  });

  it('stands where it would have hung with less movement, and then its star is where it would have landed', () => {
    const m = mote({ drift: new Vector3(0, 0, 1), slide: new Vector3(1.8, 0, 0), wait: 0.4 }), still = standing(m, 0.8), hangs = m.from.clone().add(m.thrown);
    for (const t of [0, 0.2, 0.4, 0.68]) expect(wayAt(still, t).distanceTo(hangs)).toBeLessThan(1e-6);
    expect(wayAt(still, 0.8).distanceTo(m.land)).toBeCloseTo(0, 6);
    expect([still.wait, still.trail, still.star]).toEqual([0, 0, m.star]);
  });

  it('crosses the picture evenly though it comes from far away', () => {
    const eye = new PerspectiveCamera(40, 1, 0.1, 500);
    eye.updateMatrixWorld();
    const from = new Vector3(-60, 0, -200), land = new Vector3(3, 0, -20), at = (m: Sent, t: number) => wayAt(m, t).project(eye).x;
    const fastest = (near: number) => {
      const m = mote({ from, land, thrown: new Vector3(), near, pow: 1 });
      return Math.max(...Array.from({ length: 100 }, (_, i) => Math.abs(at(m, (i + 1) * 0.014) - at(m, i * 0.014))));
    };
    const even = Math.abs(at(mote({ from, land, thrown: new Vector3() }), 0) - at(mote({ from, land }), 1.4)) / 100;
    expect(fastest(20 / 200)).toBeLessThan(1.05 * even);
    expect(fastest(1)).toBeGreaterThan(4 * even);
  });
});

describe('Handful', () => {
  it('flies, flashes, is a star, and then its place is free', () => {
    const pool = new Handful(1, { flying: 36, stars: 10 });
    let landed = 0;
    expect(pool.send(mote({ wait: 0.2, onLand: () => landed++ }))).toBe(true);
    expect(pool.age[0]).toBeCloseTo(-0.2);
    run(pool, 0.2 + 1.4 - 2 * DT);
    expect(landed).toBe(0);
    run(pool, 1.4);
    expect(landed).toBe(1);
    expect(pool.send(mote())).toBe(false);
    run(pool, 0.2);
    expect(pool.send(mote({ star: 0 }))).toBe(true);
    // Without a star it is over once it has flashed; with neither, as it lands.
    run(pool, 1.4 + FLASH + 2 * DT);
    expect(pool.send(mote({ star: 0, flash: 0 }))).toBe(true);
    run(pool, 1.4 + 2 * DT);
    expect(pool.send(mote())).toBe(true);
  });

  it('cuts none off and never has more than there is room for, however fast the taps', () => {
    const pool = new Handful(144, { flying: 36, stars: 10 }), bucket = new Bucket(), age = pool.age.slice();
    let landed = 0, sent = 0, without = 0, taps = 0;
    run(pool, 20, () => {
      bucket.step(DT, 24, 18);
      age.set(pool.age);
      // 40 a second.
      for (let i = Math.random() < 1 / 3 ? 0 : 1; i < 1 + Math.round(Math.random()); i++) {
        let got = 0;
        for (let k = bucket.take(18); k > 0; k--) if (pool.send(mote({ onLand: () => landed++ }))) got++;
        sent += got;
        taps++;
        if (!got) without++;
      }
      // Only a slot whose mote was over is given to another one.
      pool.age.forEach((a, i) => { if (a < age[i]) expect(age[i]).toBeGreaterThanOrEqual(1.4 + 1.5); });
    });
    expect(without / taps).toBeLessThan(0.75);
    run(pool, 3);
    expect(landed).toBe(sent);
    expect(pool.alive).toBe(0);
  });

  it('shares its light: many fly at less each, all stars together have the light of ten', () => {
    const pool = new Handful(144, { flying: 36, stars: 10 });
    for (let i = 0; i < 120; i++) pool.send(mote());
    run(pool, 1.2);
    expect(pool.share.flying).toBeCloseTo((36 / 120) ** 0.6, 2);
    expect(pool.share.star).toBe(1);
    run(pool, 0.2 + 2 * DT);
    const flashes = pool.share.flash;
    expect(flashes).toBeLessThan(1);
    run(pool, 0.45);
    expect(120 * pool.share.star).toBeLessThan(13);
    run(pool, 4);
    expect(pool.share.star).toBeGreaterThan(0.99);
  });

  it('follows another one, so that everything is where it is there', () => {
    const one = new Handful(20, { flying: 36, stars: 10 }), other = new Handful(20, { flying: 36, stars: 10 });
    one.send(mote());
    run(one, 0.5);
    other.follow(one);
    for (const key of ['from', 'thrown', 'drift', 'land', 'slide', 'look', 'time', 'kind', 'age'] as const) expect(other[key]).toEqual(one[key]);
    run(one, 0.3);
    other.follow(one);
    expect(other.age[0]).toBeCloseTo(0.8, 1);
    expect([other.alive, other.share.flying]).toEqual([one.alive, one.share.flying]);
    // Then it goes on by itself, and none of its places is given away before its time.
    run(other, 0.5);
    expect(other.age[0]).toBeCloseTo(1.3, 1);
    other.send(mote());
    expect(other.age[0]).toBeCloseTo(1.3, 1);
  });
});

describe('the bucket', () => {
  it('gives a full handful to whoever is in no hurry, fewer to quick taps, and never fewer than three', () => {
    const bucket = new Bucket(), gets = (perSecond: number) => {
      const all: number[] = [];
      for (let i = 0; i < 1200; i++) {
        bucket.step(DT, 24, 18);
        if (i % Math.round(60 / perSecond) === 0) all.push(bucket.take(18));
      }
      return all.slice(-20).reduce((a, b) => a + b) / 20;
    };
    expect(gets(1)).toBe(18);
    expect(gets(2)).toBeCloseTo(12, 0);
    expect(gets(5)).toBeCloseTo(4.8, 0);
    expect(gets(12)).toBe(3);
    // A handful can be smaller than that, as in thin mist in the trial of one thread.
    expect(new Bucket().take(2)).toBe(2);
  });
});

it('soFar goes along a curve until it is far enough away, and no farther than it may', () => {
  expect(soFar((s) => 30 * Math.abs(s), 45, 0.05, 4)).toBeCloseTo(1.5, 1);
  expect(soFar((s) => 30 * Math.abs(s), 45, -0.05, 4)).toBeCloseTo(-1.5, 1);
  expect(soFar(() => 0, 45, 0.05, 4)).toBeCloseTo(4, 1);
});

it('the hand is a fifth of a phone, less with a mouse, and never larger than a hand', () => {
  expect(handOf(true, 412, 915)).toBeCloseTo(82.4);
  expect(handOf(false, 1280, 720)).toBeCloseTo(108);
  expect(handOf(true, 1024, 1366)).toBe(110);
});
