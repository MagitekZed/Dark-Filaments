// T4: what is owned decides how the arm looks.
import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { UPGRADES } from '../../engine/data';
import { armLook, BULGE_STATES, levelCurve } from '../../scene/components/arm/armLook';
import { ARM, ARM_HOME, armPoint } from '../../scene/components/arm/armMath';
import { puffTexture } from '../../scene/components/arm/armTextures';

const T4 = UPGRADES.filter((u) => u.tier === 4);

it('has the same clouds whether the nebula of T1 was there before or not', () => {
  // As React Three Fiber marks it for the nebula. If it had to, T4 would look different after that.
  expect(puffTexture().colorSpace).toBe(THREE.SRGBColorSpace);
});

describe('armLook', () => {
  it('every T4 upgrade changes the scene on its first purchase, and at every bulge level', () => {
    const bare = JSON.stringify(armLook({}));
    for (const u of T4) expect(JSON.stringify(armLook({ [u.name]: 1 })), u.name).not.toBe(bare);
    const bulge = Array.from({ length: 8 }, (_, l) => armLook({ 'Galactic Bulge': l }).bulge);
    expect(new Set(bulge).size).toBe(8);
  });

  it('has exactly one bulge state per level the engine sells', () => {
    expect(BULGE_STATES.length).toBe(T4.find((u) => u.name === 'Galactic Bulge')!.maxLevels + 1);
  });

  it('never looks poorer for owning more', () => {
    for (const name of ['Dust Lane Density', 'HII Region', 'Proper Motion', 'Spiral Density Wave']) {
      const key = ({ 'Dust Lane Density': 'dust', 'HII Region': 'hii', 'Proper Motion': 'motion', 'Spiral Density Wave': 'wave' } as const)[name]!;
      let last = -1;
      for (let l = 0; l <= 99; l++) {
        const v = armLook({ [name]: l })[key];
        expect(v).toBeGreaterThanOrEqual(last);
        expect(v).toBeLessThanOrEqual(1);
        last = v;
      }
    }
    for (let l = 1; l < BULGE_STATES.length; l++) {
      expect(BULGE_STATES[l].stars).toBeGreaterThan(BULGE_STATES[l - 1].stars);
      expect(BULGE_STATES[l].radius).toBeGreaterThan(BULGE_STATES[l - 1].radius);
    }
  });

  it('is finished exactly when the last level is bought', () => {
    const max = (name: string) => T4.find((u) => u.name === name)!.maxLevels;
    for (const [name, key] of [['Dust Lane Density', 'dust'], ['HII Region', 'hii']] as const) {
      expect(armLook({ [name]: max(name) })[key], name).toBeCloseTo(1, 5);
      expect(armLook({ [name]: max(name) - 1 })[key], name).toBeLessThan(1);
    }
  });

  it('shows one cloud per High-Velocity Cloud level and no more', () => {
    expect([0, 1, 3, 5, 9].map((l) => armLook({ 'High-Velocity Cloud': l }).clouds)).toEqual([0, 1, 3, 5, 5]);
  });

  it('levelCurve starts at 0 and gives most of its change early', () => {
    expect(levelCurve(0, 60, 60)).toBe(0);
    expect(levelCurve(1, 60, 60)).toBeGreaterThan(0.1);
    expect(levelCurve(20, 60, 60)).toBeCloseTo(0.55, 2);
    expect(levelCurve(99, 60, 60)).toBe(1);
  });
});

describe('armPoint', () => {
  it('is a trailing spiral that closes on the center without reaching it', () => {
    const radius = (s: number) => Math.hypot(armPoint(s)[0], armPoint(s)[2]);
    expect(radius(ARM.sOuter)).toBeGreaterThan(75);
    expect(radius(ARM.sInner)).toBeGreaterThan(14);
    expect(radius(ARM.sInner)).toBeLessThan(20);
  });

  it('has home on it, just above the disc', () => {
    const [x, , z] = armPoint(15);
    expect(Math.hypot(ARM_HOME[0] - x, ARM_HOME[2] - z)).toBeLessThan(6);
  });

  it('winds the way a positive rotation.y turns, trailing', () => {
    const phi = (s: number) => Math.atan2(armPoint(s)[2], armPoint(s)[0]);
    expect(phi(20)).toBeLessThan(phi(0));
  });

  it('puts positive n on the outer side', () => {
    const r = (n: number) => { const p = armPoint(20, n); return Math.hypot(p[0], p[2]); };
    expect(r(1)).toBeGreaterThan(r(0));
    expect(r(0)).toBeGreaterThan(r(-1));
  });
});
