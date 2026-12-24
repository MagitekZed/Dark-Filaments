// What a tap on T1's solar system touches, and how that answers.
import { beforeEach, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { startProgress } from '../../scene/components/solar/progress';
import { NEPTUNE, neptuneAngle } from '../../scene/components/solar/orbits';
import { orbitAngle, PLANETS } from '../../scene/components/solar/planets';
import { ANSWERS, KNOCKED_FOR, NEPTUNE_INDEX, stepAnswers, thrown, touched, whatIsTouched, type Touch } from '../../scene/components/solar/touches';
import type { Mote } from '../../scene/feedback/mote';

const W = 1280, H = 720;
const eye = new PerspectiveCamera(40, W / H, 0.1, 500);
eye.position.set(0, 12, 26);
eye.lookAt(0, 0, 0);
eye.updateMatrixWorld();

const onScreen = (v: Vector3): [number, number] => {
  const p = v.clone().project(eye);
  return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H];
};
const NOW = startProgress({}), ALL = startProgress({ 'Orbital Resonance': 1 });
const tap = ([x, y]: [number, number], t: number, now = NOW, finger = false) => whatIsTouched(eye, W, H, x, y, finger, 1, now, t);
const onPath = (radius: number, angle: number) => new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
const planet = (i: number, t: number) => onPath(PLANETS[i].orbitRadius, orbitAngle(PLANETS[i], t));

describe('whatIsTouched', () => {
  it('finds each planet under the finger, unless the sun or a nearer one hides it', () => {
    let found = 0;
    for (let i = 0; i < PLANETS.length; i++) {
      for (let t = 0; t < 400; t += 37) {
        const touch = tap(onScreen(planet(i, t)), t);
        const hidden = touch?.what === 'sun' || (touch?.what === 'body' && touch.body !== i) || touch?.what === 'comet';
        if (!hidden) expect(touch).toEqual({ what: 'body', body: i });
        if (!hidden) found++;
      }
    }
    expect(found).toBeGreaterThan(50);
  });

  it('gives the place on the sun that was touched', () => {
    // At a moment with no planet in front of it.
    const t = [...Array(200).keys()].find((s) => tap([W / 2 + 12, H / 2 - 9], s)?.what === 'sun')!;
    const touch = tap([W / 2 + 12, H / 2 - 9], t) as Extract<Touch, { what: 'sun' }>;
    expect(touch.at.length()).toBeCloseTo(1, 3);
    const [x, y] = onScreen(touch.at);
    expect(x).toBeCloseTo(W / 2 + 12, 1);
    expect(y).toBeCloseTo(H / 2 - 9, 1);
  });

  it('takes the edge of the sun for the sun, and the ends of its rings for Saturn', () => {
    const rim = [...Array(24).keys()].map((k) => tap([W / 2 + Math.cos(k) * 38, H / 2 + Math.sin(k) * 38], 0)?.what);
    expect(rim.filter((what) => what === 'sun').length).toBeGreaterThan(16);
    const SATURN = 5, { planetRadius, rings } = PLANETS[SATURN];
    for (const side of [-1, 1]) {
      const tip = planet(SATURN, 40).add(new Vector3(side * 0.95 * planetRadius! * rings!.outerRadius, 0, 0));
      expect(tap(onScreen(tip), 40)).toEqual({ what: 'body', body: SATURN });
    }
  });

  it('finds the belt where nothing else is, at the angle it was touched', () => {
    const angle = 0.9, touch = tap(onScreen(onPath(8.55, angle)), 5);
    expect(touch).toMatchObject({ what: 'belt', belt: 0 });
    expect((touch as Extract<Touch, { what: 'belt' }>).angle).toBeCloseTo(angle, 1);
  });

  it('knows Neptune only once it is there', () => {
    const t = 3, at = onScreen(onPath(NEPTUNE.radius, neptuneAngle(t)));
    expect(tap(at, t)).not.toEqual({ what: 'body', body: NEPTUNE_INDEX });
    expect(tap(at, t, ALL)).toEqual({ what: 'body', body: NEPTUNE_INDEX });
  });

  it('forgives a finger more than a mouse, and answers nothing for empty space', () => {
    const [x, y] = onScreen(planet(0, 0));
    expect(tap([x, y - 18], 0, NOW, true)).toEqual({ what: 'body', body: 0 });
    expect(tap([x, y - 18], 0)).not.toEqual({ what: 'body', body: 0 });
    expect(tap([W / 2, 20], 0)).toBeNull();
  });
});

describe('the answers', () => {
  const settle = () => { for (let i = 0; i < 300; i++) stepAnswers(0.1); };
  beforeEach(settle);
  const mote = () => ({ pos: new Vector3(), vel: new Vector3(), tint: null, carry: null, carriedFor: 0 }) as unknown as Mote;

  it('lights a planet up at once and lets it die down', () => {
    touched({ what: 'body', body: 2 }, 0, 1, 0);
    for (let i = 0; i < 6; i++) stepAnswers(1 / 60);
    expect(ANSWERS.bodies[2].gleam.x).toBeGreaterThan(0.8);
    expect(ANSWERS.bodies[1].gleam.x).toBeLessThan(0.01);
    settle();
    expect(ANSWERS.bodies[2].gleam.x).toBeLessThan(0.01);
  });

  it('keeps one spot on the sun one flare, however fast it is tapped', () => {
    for (let i = 0; i < 20; i++) {
      touched({ what: 'sun', at: new Vector3(0, 0.05 * (i % 2), 1) }, 0, 1, 0);
      stepAnswers(1 / 30);
    }
    expect(ANSWERS.sun.filter((s) => s.value > 0.05)).toHaveLength(1);
    expect(Math.max(...ANSWERS.sun.map((s) => s.value))).toBeLessThanOrEqual(1);
  });

  it('flares under each of two fingers that land at the same moment', () => {
    const fingers = [new Vector3(1, 0, 0), new Vector3(0, 0, 1)];
    for (const at of fingers) touched({ what: 'sun', at }, 0, 1, 0);
    for (let i = 0; i < 6; i++) stepAnswers(1 / 60);
    for (const at of fingers) expect(ANSWERS.sun.filter((s) => s.value > 0.8 && s.at.angleTo(at) < 0.01)).toHaveLength(1);
  });

  it('never cuts an answer short, wherever a fast finger goes', () => {
    /** How far out the rocks at each place are, and how bright each flare. */
    const rocks = () => Array.from({ length: 60 }, (_, i) => ANSWERS.knocks[0].value.reduce((sum, k) => sum + k.w * thrown(k.z) * Math.exp(-(((k.x - i * 0.1) * 8.55) ** 2) * 1.5), 0));
    const flares = () => ANSWERS.sun.map((s) => s.value);
    let before = { rocks: rocks(), flares: flares() }, thrownAtAll = 0;
    for (let frame = 0; frame < 900; frame++) {
      if (frame % 6 === 0) {
        const step = frame / 6;
        touched({ what: 'belt', belt: 0, angle: 3 + Math.sin(step * 0.7) * 1.4 }, 0, 1, 0);
        touched({ what: 'sun', at: new Vector3(Math.sin(step), Math.cos(step * 0.6), 0.8) }, 0, 1, 0);
      }
      const tapped = { rocks: rocks(), flares: flares() };
      tapped.rocks.forEach((r, i) => expect(Math.abs(r - before.rocks[i])).toBeLessThan(0.08));
      tapped.flares.forEach((f, i) => expect(f).toBeGreaterThan(before.flares[i] - 0.08));
      stepAnswers(1 / 60);
      before = { rocks: rocks(), flares: flares() };
      thrownAtAll = Math.max(thrownAtAll, ...before.rocks);
    }
    expect(thrownAtAll).toBeGreaterThan(0.7);
  });

  it('puts every rock back in the end', () => {
    touched({ what: 'belt', belt: 1, angle: 1 }, 0, 1, 0);
    expect(ANSWERS.knocks[1].value.some((k) => k.w > 0)).toBe(true);
    settle();
    expect(ANSWERS.knocks[1].value.every((k) => k.w === 0)).toBe(true);
    expect(thrown(KNOCKED_FOR)).toBe(0);
  });

  it('starts every mote outside the sun, near what was touched', () => {
    const t = 12, jupiter = planet(4, t);
    let outward = 0;
    for (let i = 0; i < 40; i++) {
      const up = mote(), round = mote(), loose = mote();
      touched({ what: 'sun', at: new Vector3(1, 0, 0) }, 0, 1, t)(up);
      expect(up.pos.length()).toBeGreaterThan(1.15);
      outward += up.vel.x / 40;
      touched({ what: 'body', body: 4 }, 0, 1, t)(round);
      round.carry!(t, 0, round.pos);
      expect(round.pos.distanceTo(jupiter)).toBeLessThan(2.2);
      touched({ what: 'belt', belt: 1, angle: 2 }, 0, 1, t)(loose);
      expect(loose.pos.distanceTo(onPath(15.8, 2))).toBeLessThan(1.2);
    }
    // Now and then one goes its own way, but together they are thrown up.
    expect(outward).toBeGreaterThan(2);
  });
});
