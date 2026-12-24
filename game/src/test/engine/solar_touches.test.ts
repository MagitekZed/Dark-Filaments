// What a tap on T1's solar system touches, and how that answers.
import { beforeEach, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { startProgress } from '../../scene/components/solar/progress';
import { NEPTUNE, neptuneAngle } from '../../scene/components/solar/orbits';
import { orbitAngle, PLANETS } from '../../scene/components/solar/planets';
import { ANSWERS, NEPTUNE_INDEX, stepAnswers, touched, whatIsTouched, type Touch } from '../../scene/components/solar/touches';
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

  it('throws rocks that are still in the air less', () => {
    for (let i = 0; i < 4; i++) touched({ what: 'belt', belt: 0, angle: 1 }, 0, 1, 0);
    const hard = ANSWERS.knocks[0].value.map((k) => k.w * (k.z < 0.1 ? 1 : 0)).filter((w) => w > 0);
    expect(hard).toHaveLength(4);
    expect(hard.reduce((a, b) => a + b)).toBeLessThan(2);
  });

  it('starts every mote outside the sun, near what was touched', () => {
    const t = 12, jupiter = planet(4, t);
    for (let i = 0; i < 40; i++) {
      const up = mote(), round = mote(), loose = mote();
      touched({ what: 'sun', at: new Vector3(1, 0, 0) }, 0, 1, t)(up);
      expect(up.pos.length()).toBeGreaterThan(1.15);
      expect(up.vel.x).toBeGreaterThan(0);
      touched({ what: 'body', body: 4 }, 0, 1, t)(round);
      round.carry!(t, 0, round.pos);
      expect(round.pos.distanceTo(jupiter)).toBeLessThan(2.2);
      touched({ what: 'belt', belt: 1, angle: 2 }, 0, 1, t)(loose);
      expect(loose.pos.distanceTo(onPath(15.8, 2))).toBeLessThan(1.2);
    }
  });
});
