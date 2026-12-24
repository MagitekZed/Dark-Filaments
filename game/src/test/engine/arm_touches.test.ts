// What a tap on T4's arm touches, how that answers, and the motes it sends.
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3, Vector4 } from 'three';
import { HII } from '../../scene/components/arm/armBuffers';
import { armLook } from '../../scene/components/arm/armLook';
import { armCoordinates, ARM_HOME, armPoint, globularAt, SGR_B2 } from '../../scene/components/arm/armMath';
import { ArmMotes, MOTES } from '../../scene/components/arm/armMotes';
import { ArmAnswers, laneAt, whatIsTouched, type Touch, type Touchable } from '../../scene/components/arm/armTouches';
import { TIER_SCENE_PARAMS } from '../../scene/sceneParams';
import { SPENT } from '../../scene/feedback/touch';

const W = 1280, H = 720, DT = 1 / 60;
const { position, target, fov } = TIER_SCENE_PARAMS[4].cameraSway!.wide;
const eye = new PerspectiveCamera(fov, W / H, 0.1, 500);
eye.position.set(...position);
eye.lookAt(...target);
eye.updateMatrixWorld();

const onScreen = (v: Vector3): [number, number] => {
  const p = v.clone().project(eye);
  return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H];
};
/** Where the finger points at the disc. */
const pointedAt = (x: number, y: number) => {
  const d = new Vector3((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(eye).sub(eye.position);
  return eye.position.clone().addScaledVector(d, -eye.position.y / d.y);
};
const ALL = armLook({ 'HII Region': 95, 'High-Velocity Cloud': 5, 'Galactic Bulge': 7, 'Sagittarius B2': 1, 'Globular Cluster': 1, 'Active Nucleus': 1 });
const CLOUD = new Vector3(12, 6.5, 46);
const seen = (look = ALL, more: Partial<Touchable> = {}): Touchable => ({
  look, regions: 0.2, clouds: [new Vector4(CLOUD.x, CLOUD.y, CLOUD.z, look.clouds ? 1 : 0)], tails: [new Vector3(-2, 1, 0)], globular: place(globularAt(5)), dwarf: true, ...more,
});
const tap = (at: Vector3 | [number, number], now = seen(), finger = false) => {
  const [x, y] = at instanceof Vector3 ? onScreen(at) : at;
  return whatIsTouched(eye, W, H, x, y, finger, pointedAt(x, y), now);
};
const place = (p: readonly [number, number, number]) => new Vector3(...p);

describe('armCoordinates', () => {
  it('finds the arm coordinates of any place on the arm', () => {
    for (const s of [-50, -12, 0, 33, 70, 100]) {
      for (const n of [-0.9, -0.2, 0, 0.6, 1.3]) {
        const [x, , z] = armPoint(s, n), found = armCoordinates(x, z);
        expect(found.s).toBeCloseTo(s, 0);
        expect(found.n).toBeCloseTo(n, 1);
      }
    }
  });
});

describe('whatIsTouched', () => {
  it('finds what was bought, and nothing that was not', () => {
    const bought: Array<[Vector3, Touch['what']]> = [
      [place([0, 0, 0]), 'nucleus'], [place(SGR_B2), 'sgrB2'], [place(globularAt(5)), 'globular'], [CLOUD, 'cloud'],
    ];
    for (const [at, what] of bought) {
      expect(tap(at).what).toBe(what);
      expect(tap(at, seen(armLook({}))).what).not.toBe(what);
    }
    expect(tap(place([0, 0, 0]), seen(armLook({}))).what).toBe('center');
  });

  it('finds the dwarf we were once this scene draws it', () => {
    expect(tap(place(ARM_HOME)).what).toBe('dwarf');
    expect(tap(place(ARM_HOME), seen(ALL, { dwarf: false })).what).not.toBe('dwarf');
  });

  it('finds each region that is lit, and only those', () => {
    const lit = HII.filter((h) => h.rank < 0.2 && h.s > 10);
    expect(lit.length).toBeGreaterThan(3);
    for (const h of lit) expect(tap(place(armPoint(h.s, h.n)))).toEqual({ what: 'region', region: HII.indexOf(h) });
    const dark = HII.findIndex((h) => h.rank > 0.5 && h.s > 10 && lit.every((l) => Math.abs(l.s - h.s) > 6));
    expect(tap(place(armPoint(HII[dark].s, HII[dark].n))).what).not.toBe('region');
  });

  it('tells the dust lane from the arm on both sides of it, and the arm from the disc', () => {
    const bare = seen(armLook({}), { regions: 0, dwarf: false });
    for (const s of [25, 40, 55]) {
      const lane = laneAt(s);
      expect(lane).toBeGreaterThan(-0.75);
      expect(lane).toBeLessThan(0.3);
      const touch = tap(place(armPoint(s, lane)), bare);
      expect(touch.what).toBe('dust');
      expect((touch as Extract<Touch, { s: number }>).s).toBeCloseTo(s, 0);
      expect(tap(place(armPoint(s, 0.9)), bare).what).toBe('arm');
      expect(tap(place(armPoint(s, -0.9)), bare).what).toBe('arm');
      expect(tap(place(armPoint(s, 2)), bare)).toEqual({ what: 'disc' });
      expect(tap(place(armPoint(s, -2)), bare)).toEqual({ what: 'disc' });
    }
  });

  it('forgives a finger more than a mouse', () => {
    const [x, y] = onScreen(place(globularAt(5)));
    expect(tap([x, y - 60], seen(), true).what).toBe('globular');
    expect(tap([x, y - 60]).what).not.toBe('globular');
  });
});

describe('the answers', () => {
  const HERE = new Vector3(-20, 0, 30);
  const run = (a: ArmAnswers, seconds: number) => { for (let t = 0; t < seconds; t += DT) a.step(DT); };

  it('light up at once and die down', () => {
    const a = new ArmAnswers();
    a.answer({ what: 'region', region: 3 }, HERE);
    a.answer({ what: 'dust', s: 40 }, HERE);
    a.answer({ what: 'disc' }, HERE);
    run(a, 0.1);
    expect(a.regions[3].x).toBeGreaterThan(0.7);
    expect(a.regions[4].x).toBe(0);
    expect(a.pinches.filter((p) => p.x === 40 && p.y > 0.7)).toHaveLength(1);
    expect(a.swells.filter((s) => s.x === HERE.x && s.y === HERE.z && s.z > 0.7)).toHaveLength(1);
    run(a, 7);
    expect(Math.max(a.regions[3].x, ...a.pinches.map((p) => p.y), ...a.swells.map((s) => s.z))).toBeLessThan(0.01);
  });

  it('keep one place one answer, however fast it is tapped', () => {
    const a = new ArmAnswers();
    for (let i = 0; i < 120; i++) {
      if (i % 6 === 0) {
        a.answer({ what: 'dust', s: 40 + (i % 4) * 0.5 }, HERE);
        a.answer({ what: 'disc' }, HERE.clone().setX(HERE.x + (i % 4) * 0.5));
      }
      a.step(DT);
    }
    expect(a.pinches.filter((p) => p.y > SPENT)).toHaveLength(1);
    expect(a.swells.filter((s) => s.z > SPENT)).toHaveLength(1);
  });

  it('are never moved or cut short while they show, wherever a fast finger goes', () => {
    const a = new ArmAnswers();
    const state = () => [...a.pinches.map((p) => ({ at: [p.x], light: p.y })), ...a.swells.map((s) => ({ at: [s.x, s.y], light: s.z }))];
    let before = state(), moved = 0;
    for (let i = 0; i < 1500; i++) {
      if (i % 5 === 0) {
        a.answer({ what: 'dust', s: 50 + Math.sin(i * 0.05) * 45 }, HERE);
        a.answer({ what: 'disc' }, new Vector3(Math.sin(i * 0.03) * 40, 0, 20 + Math.cos(i * 0.07) * 30));
      }
      a.step(DT);
      const now = state();
      now.forEach((n, k) => {
        if (n.at.some((x, j) => x !== before[k].at[j])) {
          expect(before[k].light).toBeLessThanOrEqual(SPENT);
          moved++;
        }
        expect(n.light).toBeGreaterThan(before[k].light - 0.05);
        expect(n.light).toBeLessThanOrEqual(1);
      });
      before = now;
    }
    expect(moved).toBeGreaterThan(20);
  });

  it('share the light of one swell in the disc, however many there are', () => {
    const a = new ArmAnswers();
    const together = () => a.swells.reduce((sum, s) => sum + s.z, 0);
    for (let i = 0; i < 480; i++) {
      if (i % 6 === 0) a.answer({ what: 'disc' }, new Vector3((i % 48) * 1.5, 0, 30));
      a.step(DT);
      if (i > 60) expect(together()).toBeLessThan(1.3);
    }
    expect(a.swells.filter((s) => s.z > SPENT).length).toBeGreaterThan(5);
    expect(together()).toBeGreaterThan(0.7);
    run(a, 5);
    a.answer({ what: 'disc' }, HERE);
    run(a, 0.1);
    expect(together()).toBeGreaterThan(0.7);
  });

  it('count the seconds only as long as anything depends on them', () => {
    const a = new ArmAnswers();
    a.answer({ what: 'globular' }, HERE);
    run(a, 3);
    expect(a.globular.age).toBeCloseTo(3, 1);
    run(a, 60);
    expect(a.globular.age).toBe(10);
  });

  it('send the light of the nucleus outward, front after front, each to its end', () => {
    const a = new ArmAnswers();
    let before = a.rings.map((r) => r.x), left = 0, shone = 0;
    for (let i = 0; i < 600; i++) {
      if (i % 6 === 0) a.answer({ what: 'nucleus' }, HERE);
      a.step(DT);
      a.rings.forEach((r, k) => {
        if (r.x < before[k]) {
          expect(before[k]).toBeGreaterThan(60);
          expect(r.x).toBe(0);
        }
        if (before[k] === 0 && r.x > 0) left++;
      });
      before = a.rings.map((r) => r.x);
      shone = Math.max(shone, a.shoneOn(30));
    }
    expect(left).toBeGreaterThan(6);
    expect(left).toBeLessThan(10);
    expect(shone).toBeGreaterThan(0.7);
  });
});

describe('the motes', () => {
  const PLAIN = { motion: 0, born: 0, reach: 1 }, FULL = { motion: 1, born: 1, reach: 1 };
  const HERE = new Vector3(...armPoint(30));
  const sent = (touch: Touch, power = PLAIN) => {
    const m = new ArmMotes();
    m.tap(touch, HERE, 30, power);
    m.step(0);
    return m;
  };

  it('are more, and carried farther, with Proper Motion', () => {
    const few = sent({ what: 'arm', s: 30 }), many = sent({ what: 'arm', s: 30 }, FULL);
    expect(few.alive).toBeGreaterThan(5);
    expect(many.alive).toBeGreaterThan(few.alive + 5);
    const farthest = (m: ArmMotes) => Math.max(...Array.from({ length: MOTES }, (_, i) => Math.abs(m.path[i * 4 + 1])));
    expect(farthest(many)).toBeGreaterThan(farthest(few));
  });

  it('start where the tap landed, and end as newborn stars with Sagittarius B2', () => {
    const m = sent({ what: 'arm', s: 30 }, FULL);
    for (let i = 0; i < m.alive; i++) {
      expect(new Vector3(...m.from.slice(i * 3, i * 3 + 3)).distanceTo(HERE)).toBeLessThan(1e-3);
      expect(m.time[i * 4 + 3]).toBe(1);
    }
    expect(sent({ what: 'arm', s: 30 }).time[3]).toBe(0);
  });

  it('are newborn stars from Sagittarius B2, but not from the old center', () => {
    expect(sent({ what: 'sgrB2' }, FULL).time[3]).toBe(1);
    expect(sent({ what: 'center' }, FULL).time[3]).toBe(0);
    expect(sent({ what: 'nucleus' }, FULL).time[3]).toBe(0);
  });

  it('light new stars in a tapped region and in the dust, but not without end', () => {
    const stars = (m: ArmMotes) => Array.from({ length: MOTES }, (_, i) => i).filter((i) => m.age[i] < m.time[i * 4] && m.time[i * 4 + 2] === 2).length;
    expect(stars(sent({ what: 'region', region: 2 }))).toBe(1);
    expect(stars(sent({ what: 'dust', s: 30 }))).toBeGreaterThan(3);
    const m = new ArmMotes();
    for (let i = 0; i < 600; i++) {
      if (i % 6 === 0) m.tap({ what: 'region', region: 2 }, HERE, 30, PLAIN);
      m.step(DT);
      expect(stars(m)).toBeLessThan(13);
    }
  });

  it('are never cut short, however fast the tapping, and share their light', () => {
    const m = new ArmMotes();
    let most = 0, cut = 0;
    for (let i = 0; i < 1200; i++) {
      const before = m.age.slice(), life = m.time.slice();
      if (i % 2 === 0) m.tap({ what: 'arm', s: 30 }, HERE, 30, FULL);
      cut += before.filter((age, k) => age < life[k * 4] && m.age[k] !== age).length;
      m.step(DT);
      most = Math.max(most, m.alive);
    }
    expect(cut).toBe(0);
    expect(most).toBe(MOTES);
    expect(m.share).toBeLessThan(0.3);
    for (let i = 0; i < 240; i++) m.step(DT);
    expect(m.alive).toBe(0);
    expect(m.share).toBeGreaterThan(0.95);
  });
});
