// arm/armTouches.ts — what a tap in T4 touches, and how that answers. PURE.
//
// What stands clear of the disc or lies in it as one object is found on screen; the arm,
// its dust lane and the disc by the place in the disc the finger points at. Each answers
// in its own way (ArmAnswers, read by createArm), and what the tap draws into the arm
// starts from there (armMotes.ts).
//
// Unit-tested in src/test/engine/arm_touches.test.ts.

import * as THREE from 'three';
import { HELD, least, lit, SPENT, stepLit, UnderFinger, type Lit } from '../../feedback/touch';
import { CLOUD_SIZES, HII } from './armBuffers';
import type { ArmLook } from './armLook';
import { ARM, ARM_HOME, armPoint, globularAt, onArm, SGR_B2 } from './armMath';
import { CLOUD_SLOTS, PINCH_SLOTS, RING_SLOTS, SWELL_SLOTS } from './armShaders';
import { noiseTexture } from './armTextures';

export type Touch =
  | { what: 'nucleus' | 'center' | 'sgrB2' | 'globular' | 'dwarf' | 'disc' }
  | { what: 'cloud'; cloud: number }
  | { what: 'region'; region: number }
  | { what: 'dust' | 'arm'; s: number };
export type Touched = Touch['what'];

// ── what is touched ─────────────────────────────────────────────────────────

/** What there is to touch at the moment. */
export interface Touchable {
  look: ArmLook;
  /** Regions of a lower rank than this are lit. */
  regions: number;
  /** Where each cloud is, and in w how far it has arrived. */
  clouds: readonly THREE.Vector4[];
  /** From each to the end of its tail. */
  tails: readonly THREE.Vector3[];
  /** The dwarf we were is drawn by this scene, not by the one being left. */
  dwarf: boolean;
  sceneClock: number;
}

/** What has arrived this far can be touched. */
const THERE = 0.5;
/** Across the arm, in half-widths: how far out it is arm, and half the dust lane, thin and
 *  as thick as it gets. */
const ARM_FROM = -1, ARM_TO = 1.45, THIN_LANE = 0.18, THICK_LANE = 0.34;

const { smoothstep } = THREE.MathUtils;
const p = new THREE.Vector3();

/** @param hit where the finger points at the disc */
export function whatIsTouched(eye: THREE.PerspectiveCamera, width: number, height: number, x: number, y: number, finger: boolean, hit: THREE.Vector3, now: Touchable): Touch {
  const under = new UnderFinger<Touch>(eye, width, height, x, y, finger);
  const { look } = now;
  if (look.nucleus > THERE) under.consider({ what: 'nucleus' }, under.see(p.set(0, 0, 0)), 1.5);
  if (look.sgrB2 > THERE) under.consider({ what: 'sgrB2' }, under.see(p.set(...SGR_B2)), 1.8);
  if (look.globular > THERE) under.consider({ what: 'globular' }, under.see(p.set(...globularAt(now.sceneClock))), 2.2);
  if (now.dwarf) under.consider({ what: 'dwarf' }, under.see(p.set(...ARM_HOME)), 1.9);
  now.clouds.forEach((c, cloud) => {
    if (c.w > THERE) under.consider({ what: 'cloud', cloud }, under.see(p.set(c.x, c.y, c.z).addScaledVector(now.tails[cloud], 0.3)), 1.9 * CLOUD_SIZES[cloud]);
  });
  HII.forEach((h, region) => {
    if (h.rank < now.regions) under.consider({ what: 'region', region }, under.see(p.set(...armPoint(h.s, h.n))), 1.9 * h.size);
  });
  const best = under.best();
  if (best) return best;

  if (Math.hypot(hit.x, hit.z) < look.bulge.radius * 1.25) return { what: 'center' };
  const { s, n } = onArm(hit.x, hit.z);
  if (s <= ARM.sOuter + 4 || s >= ARM.sFade + 8) return { what: 'disc' };
  if (Math.abs(n - laneAt(s)) < THREE.MathUtils.lerp(THIN_LANE, THICK_LANE, look.dust)) return { what: 'dust', s };
  return n > ARM_FROM && n < ARM_TO ? { what: 'arm', s } : { what: 'disc' };
}

/** Across the arm, in half-widths, where the dark middle of the dust lane runs at s. It
 *  strays with the noise it is cut from (FS_DUST in armShaders.ts). */
export function laneAt(s: number): number {
  const { data, width } = noiseTexture().image as { data: Uint8Array; width: number };
  const along = ((s - ARM.sOuter) / (ARM.sInner - ARM.sOuter)) * 4;
  let n = -0.24;
  for (let i = 0; i < 2; i++) {
    let sum = 0;
    for (let dy = -2; dy < 2; dy++) {
      for (let dx = -2; dx < 2; dx++) {
        const tx = Math.floor((along - Math.floor(along)) * width + dx + width) % width;
        const ty = Math.floor((n * 0.17 + 1) * width + dy + width) % width;
        sum += data[(ty * width + tx) * 4 + 2];
      }
    }
    n = -0.24 + (sum / 16 / 255 - 0.5) * 0.95;
  }
  return n;
}

// ── how it answers ──────────────────────────────────────────────────────────

/** Something that also changes with the seconds since it was lit from dark. */
interface Aged extends Lit { age: number }
const aged = (): Aged => ({ ...lit(), age: 0 });

/** Seconds in which each dies down to a third. */
const FADES = { region: 1.1, dust: 1.1, swell: 0.8, center: 0.9, sgrB2: 1.0, globular: 0.9, nucleus: 0.8, cloud: 1.3, dwarf: 0.9 };
/** Taps closer together than this, along the arm or in the disc, are one place, whose
 *  answer goes on. In units. */
const SAME_DUST = 4, SAME_SWELL = 5;
/** Seconds after which nothing about an answer depends on its age any more. */
const AGED = 10;

/** The light the nucleus sends out: how fast its front crosses the disc, in units a
 *  second, how far it is seen, and how long after one the next can leave. */
const RING_SPEED = 21, RING_REACH = 62, RING_GAP = 0.85;
/** How deep a front is, in units, for what it lights as it passes. */
const FRONT = 3.5;

export class ArmAnswers {
  readonly center = lit();
  readonly sgrB2 = lit();
  readonly dwarf = lit();
  readonly nucleus = lit();
  readonly globular = aged();
  readonly clouds = Array.from({ length: CLOUD_SLOTS }, lit);
  /** Per region: how brightly it answers, and the seconds since it began to. */
  readonly regions = HII.map(() => new THREE.Vector2());
  /** Per place where the dust is drawn together: s along the arm, and how much. */
  readonly pinches = Array.from({ length: PINCH_SLOTS }, () => new THREE.Vector2());
  /** Per swell of light in the disc: x, z, how bright, and the seconds since. */
  readonly swells = Array.from({ length: SWELL_SLOTS }, () => new THREE.Vector4(0, 40, 0, 0));
  /** Per front of light from the nucleus: how far out, and how bright. */
  readonly rings = Array.from({ length: RING_SLOTS }, () => new THREE.Vector2());

  private readonly regionLit = HII.map(aged);
  private readonly pinchLit = Array.from({ length: PINCH_SLOTS }, lit);
  private readonly swellLit = Array.from({ length: SWELL_SLOTS }, aged);
  /** Of its full light, what each swell has. Together they shine as brightly as one, or
   *  fast tapping would turn the dark disc into fog. */
  private swellShare = 1;
  private sinceRing = Infinity;

  /** @param hit where the finger points at the disc */
  answer(touch: Touch, hit: THREE.Vector3): void {
    switch (touch.what) {
      case 'region': return hold(this.regionLit[touch.region]);
      case 'cloud': return hold(this.clouds[touch.cloud]);
      case 'center': case 'sgrB2': case 'dwarf': return hold(this[touch.what]);
      case 'globular': return hold(this.globular);
      case 'nucleus':
        hold(this.nucleus);
        if (this.sinceRing < RING_GAP) return;
        this.sinceRing = 0;
        this.rings.find((r) => r.x === 0)?.set(0.01, 0);
        return;
      case 'dust': {
        const slot = this.slotFor(this.pinchLit, (i) => Math.abs(this.pinches[i].x - touch.s), SAME_DUST);
        if (!busy(this.pinchLit[slot])) this.pinches[slot].x = touch.s;
        return hold(this.pinchLit[slot]);
      }
      case 'disc': {
        const slot = this.slotFor(this.swellLit, (i) => Math.hypot(this.swells[i].x - hit.x, this.swells[i].y - hit.z), SAME_SWELL);
        if (!busy(this.swellLit[slot])) this.swells[slot].set(hit.x, hit.z, 0, 0);
        return hold(this.swellLit[slot]);
      }
    }
  }

  /** The answer going on within `same` of the place, else a dark slot; with none left, the
   *  nearest, whose answer then goes on. */
  private slotFor(slots: readonly Lit[], away: (slot: number) => number, same: number): number {
    const all = slots.map((_, i) => i);
    const nearest = least(all, (i) => (busy(slots[i]) ? away(i) : Infinity));
    const free = all.find((i) => !busy(slots[i]));
    return free === undefined || (busy(slots[nearest]) && away(nearest) < same) ? nearest : free;
  }

  /** @param reach 1, or less to keep the nucleus's light nearer to it */
  step(dt: number, reach = 1): void {
    for (const key of ['center', 'sgrB2', 'dwarf', 'nucleus'] as const) stepLit(this[key], dt, FADES[key]);
    stepAged(this.globular, dt, FADES.globular);
    for (const c of this.clouds) stepLit(c, dt, FADES.cloud);
    this.regionLit.forEach((l, i) => {
      stepAged(l, dt, FADES.region);
      this.regions[i].set(l.value, l.age);
    });
    this.pinchLit.forEach((l, i) => {
      stepLit(l, dt, FADES.dust);
      this.pinches[i].y = l.value;
    });
    for (const l of this.swellLit) stepAged(l, dt, FADES.swell);
    const light = this.swellLit.reduce((sum, l) => sum + l.value, 0);
    this.swellShare += (1 / Math.max(1, light) - this.swellShare) * Math.min(1, dt * 4);
    this.swellLit.forEach((l, i) => {
      this.swells[i].z = l.value * this.swellShare;
      this.swells[i].w = l.age;
    });
    this.sinceRing += dt;
    const end = RING_REACH * reach;
    for (const r of this.rings) {
      if (r.x === 0) continue;
      r.x += RING_SPEED * reach * dt;
      if (r.x >= end) r.set(0, 0);
      else r.y = smoothstep(r.x, 0, 9) * (1 - smoothstep(r.x, end * 0.35, end));
    }
  }

  /** How brightly the nucleus's light falls right now on something this far from it. */
  shoneOn(distance: number): number {
    return this.rings.reduce((most, r) => Math.max(most, r.y * Math.exp(-(((distance - r.x) / FRONT) ** 2))), 0);
  }
}

const hold = (l: Lit): void => { l.held = HELD; };
/** Still shows, or is about to. */
const busy = (l: Lit): boolean => l.value > SPENT || l.held > 0;

function stepAged(l: Aged, dt: number, fades: number): void {
  // Lit again from dark, it starts over.
  l.age = l.held > 0 && l.value <= SPENT ? 0 : Math.min(AGED, l.age + dt);
  stepLit(l, dt, fades);
}
