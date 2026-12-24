// What a tap on T3's dwarf spheroidal touches, and how that answers.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Quaternion, ShaderLib, Vector2, Vector3, type WebGLProgramParametersWithUniforms } from 'three';
import { alongStream, COMPANIONS, STREAMS, streamLength } from '../../scene/components/dwarfStars';
import { rippling, tidal } from '../../scene/components/dwarf/answering';
import { leaningPoints, leanOf, LEANS_NOW, leanTo } from '../../scene/components/dwarf/lean';
import { CELL, Ripples } from '../../scene/components/dwarf/ripples';
import { ANSWERS, DRACO_BENDS, FALL, LENS_RADIUS, PULSATORS, roomForMotes, SHOWN, stepAnswers, TOO_MANY, touched, whatIsTouched, type Touch } from '../../scene/components/dwarf/touches';
import { arcsAt } from '../../scene/components/dwarf/arcs';
import { patches, swelling } from '../../scene/components/pointsPatch';
import { stepCarried, type Mote } from '../../scene/feedback/mote';

const W = 1280, H = 720;
const eye = new PerspectiveCamera(46, W / H, 0.1, 1000);
eye.position.set(53.8, 13, -4.3);
eye.lookAt(0, 0, 0);
eye.updateMatrixWorld();

const onScreen = (v: Vector3): [number, number] => {
  const p = v.clone().project(eye);
  return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H];
};
const tap = ([x, y]: [number, number], finger = false, t = 0) => whatIsTouched(eye, W, H, x, y, finger, t);
const hide = () => {
  SHOWN.pulsators.fill(0);
  SHOWN.companions['Sculptor Dwarf'] = SHOWN.companions['Draco Dwarf'] = 0;
  SHOWN.streams['Orphan Stream'] = SHOWN.streams['Sagittarius Stream'] = SHOWN.lens = 0;
};
const settle = () => { for (let i = 0; i < 200; i++) stepAnswers(0.1); };
beforeEach(() => { hide(); settle(); });
afterEach(hide);

describe('whatIsTouched', () => {
  it('finds what is owned, and only that', () => {
    const sculptor = onScreen(new Vector3(...COMPANIONS['Sculptor Dwarf'].center)), star = onScreen(new Vector3(...PULSATORS[3].pos));
    expect(tap(sculptor).what).toBe('space');
    expect(tap(star).what).toBe('cloud');
    SHOWN.companions['Sculptor Dwarf'] = 1;
    SHOWN.pulsators[3] = 1;
    expect(tap(sculptor)).toMatchObject({ what: 'companion', name: 'Sculptor Dwarf' });
    expect(tap(star)).toMatchObject({ what: 'pulsator', star: 3 });
  });

  it('is the cloud in the middle, and nothing out where no star is', () => {
    const touch = tap([W / 2 + 40, H / 2 - 30]);
    expect(touch.what).toBe('cloud');
    const [x, y] = onScreen(touch.at);
    expect(x).toBeCloseTo(W / 2 + 40, 1);
    expect(y).toBeCloseTo(H / 2 - 30, 1);
    expect(tap([60, 60]).what).toBe('space');
  });

  it('finds a stream at the place that was touched, on both sides of the cloud, but not through its core', () => {
    const name = 'Sagittarius Stream', cells = streamLength(STREAMS[name]) / CELL;
    SHOWN.streams[name] = 1;
    let found = 0, farSide = 0;
    for (let u = 0.1; u < 0.9; u += 0.025) {
      const at = alongStream(STREAMS[name], u, new Vector3()), [x, y] = onScreen(at), touch = tap([x, y]);
      const behind = at.distanceTo(eye.position) > eye.position.length(), out = Math.hypot(x - W / 2, y - H / 2);
      if (behind && out < 75) expect(touch.what).not.toBe('stream');
      if (touch.what !== 'stream' || (behind && out < 100)) continue;
      if (behind && out < 220) farSide++;
      const [sx, sy] = onScreen(alongStream(STREAMS[name], touch.cell / cells, new Vector3()));
      // Within half a cell, which is most pixels where the stream comes closest.
      expect(Math.hypot(sx - x, sy - y)).toBeLessThan(20);
      found++;
    }
    expect(found).toBeGreaterThan(20);
    expect(farSide).toBeGreaterThan(3);
  });

  it('finds the bent light only where it shows', () => {
    SHOWN.lens = 4;
    SHOWN.lensFacing.copy(eye.quaternion);
    let bright = 0;
    for (let a = -3.1; a < 3.1; a += 0.1) {
      const at = new Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(LENS_RADIUS).applyQuaternion(eye.quaternion);
      const touch = tap(onScreen(at));
      if (arcsAt(a, 0, 4) < 0.25) expect(touch.what).not.toBe('lens');
      if (arcsAt(a, 0, 4) < 0.35) continue;
      expect(touch.what).toBe('lens');
      expect((touch as Extract<Touch, { what: 'lens' }>).angle).toBeCloseTo(a, 1);
      bright++;
    }
    expect(bright).toBeGreaterThan(5);
  });

  it('bends light farther around at every level, never all the way, and where a phone sees it from the first on', () => {
    const angles = [...Array(360).keys()].map((k) => (k * Math.PI) / 180), LOWER_LEFT = (238 * Math.PI) / 180;
    for (let t = 0; t < 400; t += 20) {
      const shown = (level: number) => angles.reduce((sum, a) => sum + arcsAt(a, t, level), 0) / angles.length;
      for (let level = 1; level < 10; level++) expect(shown(level + 1)).toBeGreaterThan(shown(level) + 0.02);
      expect(shown(10)).toBeLessThan(0.8);
      expect(arcsAt(LOWER_LEFT, t, 1)).toBeGreaterThan(0.5);
    }
  });

  it('takes the light bent around Draco for Draco', () => {
    SHOWN.companions['Draco Dwarf'] = 1;
    const middle = new Vector3(...COMPANIONS['Draco Dwarf'].center), [x, y] = onScreen(middle);
    const unit = eye.projectionMatrix.elements[5] * H / 2 / -middle.applyMatrix4(eye.matrixWorldInverse).z;
    const around = (a: number) => tap([x + Math.cos(a) * 7 * unit, y - Math.sin(a) * 7 * unit]).what;
    const angles = [...Array(60).keys()].map((k) => k * 0.1);
    expect(angles.filter((a) => arcsAt(a, 0, DRACO_BENDS) > 0.35).every((a) => around(a) === 'companion')).toBe(true);
    expect(angles.filter((a) => arcsAt(a, 0, DRACO_BENDS) < 0.25).some((a) => around(a) === 'companion')).toBe(false);
  });

  it('forgives a finger more than a mouse', () => {
    SHOWN.pulsators[3] = 1;
    const [x, y] = onScreen(new Vector3(...PULSATORS[3].pos));
    expect(tap([x, y - 18], true).what).toBe('pulsator');
    expect(tap([x, y - 18]).what).toBe('cloud');
  });
});

describe('the old stars', () => {
  const STARS = Array.from({ length: 60 }, (_, i) => new Vector3(Math.sin(i * 2.1) * 9, Math.cos(i * 1.3) * 6, Math.sin(i * 0.7) * 8));
  const lean = () => STARS.map((s) => leanOf(s, s, eye.position, new Vector3()));

  it('come toward the finger, swing back past their places, and end up where they were', () => {
    const at = new Vector3(), star = new Vector3(0, 3, 0), way: number[] = [];
    leanTo(at, 5);
    for (let i = 0; i < 240; i++) {
      stepAnswers(1 / 60);
      way.push(-leanOf(star, star, eye.position, new Vector3()).y);
    }
    const nearest = Math.max(...way), past = Math.min(...way);
    expect(nearest).toBeGreaterThan(0.2);
    expect(nearest).toBeLessThan(0.6);
    expect(way.indexOf(nearest)).toBeLessThan(60);
    expect(past).toBeLessThan(-0.03);
    settle();
    for (const l of lean()) expect(l.length()).toBe(0);
  });

  it('never jump, and never go far, wherever a fast finger goes', () => {
    let before = lean(), farthest = 0;
    const at = new Vector3();
    for (let frame = 0; frame < 900; frame++) {
      if (frame % 6 === 0) leanTo(at.set(Math.sin(frame * 0.021) * 8, Math.cos(frame * 0.033) * 6, Math.sin(frame * 0.013) * 5), 5.2);
      stepAnswers(1 / 60);
      const now = lean();
      now.forEach((l, i) => {
        expect(l.distanceTo(before[i])).toBeLessThan(0.1);
        farthest = Math.max(farthest, l.length());
      });
      before = now;
    }
    expect(farthest).toBeGreaterThan(0.2);
    expect(farthest).toBeLessThan(0.7);
  });

  it('come toward each of two fingers that land at the same moment', () => {
    const left = new Vector3(0, 0, -7), right = new Vector3(0, 0, 7), stars = [left, right].map((at) => at.clone().add(new Vector3(0, 2, 0)));
    leanTo(left, 5);
    leanTo(right, 5);
    for (let i = 0; i < 20; i++) stepAnswers(1 / 60);
    for (const s of stars) expect(leanOf(s, s, eye.position, new Vector3()).y).toBeLessThan(-0.08);
  });

  it('light up where they are for someone who has asked for less movement', () => {
    const star = new Vector3(0, 3, 0);
    leanTo(new Vector3(), 5);
    let light = 0;
    for (let i = 0; i < 120; i++) {
      stepAnswers(1 / 60, 0);
      light = Math.max(light, ...LEANS_NOW.uLeanHow.value.map((how) => how.w));
      expect(leanOf(star, star, eye.position, new Vector3()).length()).toBe(0);
    }
    expect(light).toBeGreaterThan(0.5);
  });
});

describe('a ripple', () => {
  const run = (fps: number, seconds: number, tapsAt: (t: number) => number | null) => {
    const r = new Ripples(120);
    for (let i = 0; i < seconds * fps; i++) {
      const cell = tapsAt(i / fps);
      if (cell !== null) r.tap(cell);
      r.step(1 / fps);
    }
    return r.light;
  };
  const once = (t: number) => (t === 0 ? 50 : null);

  it('is there at once, runs both ways, and dies out', () => {
    expect(run(60, 0.1, once)[50]).toBeGreaterThan(0.6);
    const later = run(60, 1.2, once), left = later.slice(0, 50), right = later.slice(51);
    expect(later[50]).toBeLessThan(0.05);
    expect(left.indexOf(Math.max(...left))).toBeLessThan(38);
    expect(right.indexOf(Math.max(...right))).toBeGreaterThan(12);
    expect(Math.max(...left)).toBeCloseTo(Math.max(...right), 1);
    expect(run(60, 9, once).every((x) => x === 0)).toBe(true);
  });

  it('runs the same at any frame rate', () => {
    const a = run(60, 1, once), b = run(120, 1, once);
    a.forEach((x, i) => expect(Math.abs(x - b[i])).toBeLessThan(0.06));
  });

  it('never jumps or piles up, however fast the taps', () => {
    const r = new Ripples(120);
    let before = r.light.slice();
    for (let frame = 0; frame < 600; frame++) {
      if (frame % 6 === 0) r.tap(20 + ((frame * 7) % 70));
      r.step(1 / 60);
      r.light.forEach((x, i) => {
        expect(x).toBeLessThanOrEqual(1);
        expect(Math.abs(x - before[i])).toBeLessThan(0.45);
      });
      before = r.light.slice();
    }
  });
});

describe('the other answers', () => {
  it('light up at once and die down', () => {
    SHOWN.pulsators[3] = SHOWN.companions['Draco Dwarf'] = 1;
    touched(tap(onScreen(new Vector3(...PULSATORS[3].pos))), eye.position, false);
    touched(tap(onScreen(new Vector3(...COMPANIONS['Draco Dwarf'].center))), eye.position, false);
    for (let i = 0; i < 6; i++) stepAnswers(1 / 60);
    expect(ANSWERS.pulsators[3].value).toBeGreaterThan(0.8);
    expect(ANSWERS.pulsators[4].value).toBeLessThan(0.01);
    expect(ANSWERS.companions['Draco Dwarf'].how.x).toBeGreaterThan(0.8);
    expect(ANSWERS.companions['Sculptor Dwarf'].how.x).toBeLessThan(0.01);
    settle();
    expect(ANSWERS.companions['Draco Dwarf'].how.length()).toBeLessThan(1e-3);
  });

  it('keep one place on the ring one place, however fast it is tapped', () => {
    for (let i = 0; i < 20; i++) {
      touched({ what: 'lens', angle: 3.1 + 0.1 * (i % 2), from: new Vector3(), at: new Vector3(), inCloud: false, reach: 5 }, eye.position, false);
      stepAnswers(1 / 30);
    }
    expect(ANSWERS.lens.value.filter((l) => l.z > 0.05)).toHaveLength(1);
  });
});

describe('the motes', () => {
  const mote = () => ({ pos: new Vector3(), vel: new Vector3(), tint: null, carry: null, carriedFor: 0 }) as unknown as Mote;
  const TOUCHES: Partial<Touch>[] = [
    { what: 'pulsator', star: 5 }, { what: 'companion', name: 'Sculptor Dwarf' }, { what: 'stream', name: 'Orphan Stream', cell: 20 }, { what: 'lens', angle: 1 }, { what: 'cloud' }, { what: 'space' },
  ];
  /** One frame of a fall, as in PullParticles. True once the mote is at the well. */
  const fall = (m: Mote, age: number, dt = 1 / 60) => {
    stepCarried(m, age, age, dt);
    if (!m.carry) {
      m.vel.addScaledVector(m.pos, (-FALL.gravity * dt) / m.pos.length()).multiplyScalar(Math.exp(-FALL.drag * dt));
      m.pos.addScaledVector(m.vel, dt);
    }
    return m.pos.length() <= 1.6;
  };
  const places = { from: new Vector3(0, 8, 0), at: new Vector3(0, 8, 0), inCloud: true, reach: 5 };

  it.each([false, true])('set out from what was touched and all reach the well (one stream: %s)', (stream) => {
    SHOWN.lensFacing.copy(new Quaternion());
    for (const what of TOUCHES) {
      const setOut = touched({ ...places, ...what } as Touch, eye.position, stream);
      for (let i = 0; i < 19; i++) {
        const m = mote();
        setOut(m);
        m.carry?.(0, 0, m.pos);
        let age = 0;
        while (age < 8 && !fall(m, age)) age += 1 / 60;
        expect(age).toBeGreaterThan(0.05);
        expect(age).toBeLessThan(8);
      }
    }
  });

  it.each(['stream', 'lens'] as const)('leave a %s fast enough to go once past the well', (what) => {
    SHOWN.lensFacing.copy(new Quaternion());
    const setOut = touched({ ...places, what, name: 'Orphan Stream', cell: 20, angle: 1 } as Touch, eye.position, true);
    for (let i = 0; i < 19; i++) {
      const m = mote();
      setOut(m);
      m.carry!(0, 0, m.pos);
      let age = 0;
      while (m.carry) stepCarried(m, 0, (age += 1 / 60), 1 / 60);
      expect(m.vel.length()).toBeGreaterThan(3.5);
      expect(m.vel.length()).toBeLessThan(4.6);
    }
  });

  it.each([[3, true], [10, true], [50, true], [3, false], [10, false], [50, false]])('are never so many that some are given up on the way (%i taps a second, one stream: %s)', (rate, stream) => {
    const from = new Vector3(4, -9, 27);
    let falling: { m: Mote; age: number }[] = [], most = 0, sent = 0;
    for (let frame = 0; frame < 20 * 60; frame++) {
      if (frame % Math.round(60 / rate) === 0) {
        const count = Math.floor(Math.min(19, roomForMotes()) + Math.random()), setOut = touched({ ...places, from, inCloud: false, what: 'space' }, eye.position, stream);
        for (let i = 0; i < count; i++) {
          const m = mote();
          setOut(m);
          falling.push({ m, age: 0 });
        }
        sent += count;
      }
      stepAnswers(1 / 60);
      falling = falling.filter((one) => !fall(one.m, (one.age += 1 / 60)));
      most = Math.max(most, falling.length);
    }
    expect(most).toBeLessThan(TOO_MANY);
    // By hand, no tap goes without.
    if (rate <= 10) expect(sent).toBeGreaterThan(20 * rate * 1.5);
  });

  it('follow each other down one path once Orphan Stream is owned', () => {
    const setOut = touched({ ...places, what: 'space' }, eye.position, true), file = Array.from({ length: 12 }, mote);
    file.forEach(setOut);
    const [first] = file;
    for (let i = 1; i < file.length; i++) {
      // Where the first one is by the time it has fallen as long as this one.
      const fall = first.pos.clone(), vel = first.vel.clone();
      for (let left = 0.055 * i; left > 1e-6; left -= 1 / 60) {
        const dt = Math.min(left, 1 / 60);
        vel.addScaledVector(fall, (-FALL.gravity * dt) / fall.length()).multiplyScalar(Math.exp(-FALL.drag * dt));
        fall.addScaledVector(vel, dt);
      }
      expect(file[i].pos.distanceTo(fall)).toBeLessThan(1.1);
    }
  });
});

it('changes the points shader that three.js ships', () => {
  const changed = (patch: ReturnType<typeof patches>) => {
    const shader = { vertexShader: ShaderLib.points.vertexShader, uniforms: {} } as WebGLProgramParametersWithUniforms;
    patch.onBeforeCompile(shader);
    return shader.vertexShader;
  };
  const all = changed(patches(swelling, leaningPoints({ value: new Vector2() })));
  for (const part of ['gl_PointSize *= aSwell', 'mvPosition.xyz += lean.xyz', '0.3 * lean.w']) expect(all).toContain(part);
  for (const part of ['transformed += uHow.y', '0.25 * uHow.x']) expect(changed(tidal('Draco Dwarf'))).toContain(part);
  for (const part of ['uMoves * ripple', '0.3 * shown']) expect(changed(rippling('Orphan Stream'))).toContain(part);
});
