// T4: taps, landings and the density wave travelling along the arm.
import { describe, it, expect } from 'vitest';
import { ArmWaves, CREST_SLOTS, RIPPLE_SLOTS, TAP_RIPPLES } from '../../scene/components/arm/armWaves';
import { ARM } from '../../scene/components/arm/armMath';

const DT = 1 / 60;
const QUIET = { wave: 0, waveGap: 14, motion: 0 };
const OWNED = { wave: 0.5, waveGap: 9, motion: 0.5 };
const amps = (w: ArmWaves) => Array.from({ length: RIPPLE_SLOTS }, (_, i) => w.ripple[i * 4 + 3]);
const crests = (w: ArmWaves) =>
  Array.from({ length: CREST_SLOTS }, (_, i) => ({ s: w.crest[i * 2], a: w.crest[i * 2 + 1] })).filter((c) => c.a > 0);
const run = (w: ArmWaves, seconds: number, input = QUIET, each?: () => void) => {
  for (let t = 0; t < seconds; t += DT) { w.update(DT, input); each?.(); }
};

describe('ArmWaves', () => {
  it('a tap ripples outward from where it landed, then is gone', () => {
    const w = new ArmWaves();
    w.tap(12);
    run(w, 0.5);
    expect(w.ripple[0]).toBe(12);
    const early = w.ripple[1];
    run(w, 0.5);
    expect(w.ripple[1]).toBeGreaterThan(early);
    run(w, 1.5);
    expect(amps(w).every((a) => a === 0)).toBe(true);
  });

  it('never cuts a ripple off, however fast the tapping', () => {
    const w = new ArmWaves();
    let last = amps(w);
    let biggestDrop = 0, highest = 0;
    for (let i = 0; i < 1200; i++) {
      if (i % 3 === 0) w.tap(i % 90);
      w.update(DT, OWNED);
      const now = amps(w);
      now.forEach((a, k) => { biggestDrop = Math.max(biggestDrop, last[k] - a); highest = Math.max(highest, a); });
      last = now;
    }
    expect(biggestDrop).toBeLessThan(0.06);
    expect(highest).toBeLessThanOrEqual(1.05);
  });

  it('taps draw the arm in a little, and it relaxes', () => {
    const w = new ArmWaves();
    for (let i = 0; i < 40; i++) { w.tap(0); w.update(DT, QUIET); }
    expect(w.tight).toBeGreaterThan(0.004);
    expect(w.tight).toBeLessThanOrEqual(0.01);
    run(w, 10);
    expect(w.tight).toBeLessThan(0.0005);
  });

  it('landings use their own slots, and a third at once is skipped', () => {
    const w = new ArmWaves();
    for (let i = 0; i < TAP_RIPPLES; i++) { w.tap(i); run(w, 0.4); }
    const taps = amps(w).slice(0, TAP_RIPPLES);
    w.land(40); w.land(41); w.land(42);
    expect(amps(w).slice(0, TAP_RIPPLES)).toEqual(taps);
    w.update(DT, QUIET);
    expect([w.ripple[TAP_RIPPLES * 4], w.ripple[(TAP_RIPPLES + 1) * 4]]).toEqual([40, 41]);
  });

  it('the density wave starts as soon as it is owned and runs inward, wrapping out of sight', () => {
    const w = new ArmWaves();
    run(w, 0.2, OWNED);
    expect(crests(w).length).toBe(1);
    let seen = 0;
    const last = [-Infinity, -Infinity];
    run(w, 60, OWNED, () => {
      for (let i = 0; i < CREST_SLOTS; i++) {
        const s = w.crest[i * 2], a = w.crest[i * 2 + 1];
        if (a > 0 && s < last[i]) {
          seen++;
          // What it lit (18 units behind, 28 to settle) must be dark by then.
          expect(Math.exp(-(((last[i] - 18 - ARM.sInner) / 28) ** 2))).toBeLessThan(0.02);
          expect(s).toBeLessThan(ARM.sOuter - 15);
        }
        if (a > 0) last[i] = s;
      }
    });
    expect(seen).toBeGreaterThan(3);
  });

  it('buying a level mid-crest does not move the crest', () => {
    const w = new ArmWaves();
    run(w, 5, { ...OWNED, wave: 0.2, waveGap: 14 });
    const at = crests(w)[0].s;
    w.update(DT, { ...OWNED, wave: 0.9, waveGap: 8 });
    expect(crests(w)[0].s - at).toBeCloseTo(20 * DT, 4);
  });

  it('is silent until owned', () => {
    const w = new ArmWaves();
    run(w, 20);
    expect(crests(w)).toEqual([]);
  });
});
