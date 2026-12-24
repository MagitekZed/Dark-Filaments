// What a tap in T2 touches, how that answers, and what falls into the sun from there.
import { beforeEach, describe, expect, it } from 'vitest';
import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { ANSWERS, answer, SHELL_SECONDS, stepAnswers, surgeAt, WAVE_SECONDS } from '../../scene/components/neighbourhood/answers';
import { inPairs, setsOut } from '../../scene/components/neighbourhood/falling';
import { COMPANION, OURS, PAIR } from '../../scene/components/neighbourhood/gasStream';
import { COMPANION_LIGHT, FIRST_DWARF_LIGHT, gasAt, lightAt, LIGHTS, memberAt, PARTNER_LIGHT, SUN, SUN_LIGHT, type Owned, type Places } from '../../scene/components/neighbourhood/things';
import { whatIsTouched, type Touch } from '../../scene/components/neighbourhood/touches';
import { BOB, bobbing, FIELD_STARS, ROCHE_LOBE_HOST, WOLF_RAYET_HOSTS } from '../../scene/components/neighbours';
import { OPEN_CLUSTER } from '../../scene/components/openClusterStars';
import { orbitAngle, PLANETS } from '../../scene/components/solar/planets';
import { startProgress } from '../../scene/components/solar/progress';
import { neighbourhoodFraming, STAR_SWELL, SUN_IN_NEIGHBOURHOOD } from '../../scene/sceneParams';
import { stepCarried, type Mote } from '../../scene/feedback/mote';

const NOTHING_OWNED: Owned = { partner: false, streams: false, dwarfs: 0, wolfRayets: 0 };
const ALL: Owned = { partner: true, streams: true, dwarfs: 5, wolfRayets: 3 };
const NOW = startProgress({});

const placesWith = (turned = new Quaternion(), bubble = 7.4): Places => ({
  solar: new Matrix4().compose(SUN, turned, new Vector3().setScalar(SUN_IN_NEIGHBOURHOOD.scale)),
  cluster: new Matrix4().makeRotationY(0.4).setPosition(...OPEN_CLUSTER.center),
  bubble,
});
const PLACES = placesWith(), NO_BUBBLE = placesWith(undefined, 0), BARE: Places = { ...NO_BUBBLE, cluster: null };

/** The camera part of the way around its circle, on a phone or a monitor. */
function view(around: number, phone = false) {
  const [width, height] = phone ? [412, 915] : [1280, 720];
  const { fov, baseDistance, height: up, lookAtY, center = [0, 0] } = neighbourhoodFraming(width / height);
  const eye = new PerspectiveCamera(fov, width / height, 0.1, 1000);
  eye.position.set(center[0] + Math.sin(around) * baseDistance, up, center[1] + Math.cos(around) * baseDistance);
  eye.lookAt(center[0], lookAtY, center[1]);
  eye.updateMatrixWorld();
  const onScreen = (v: Vector3) => {
    const p = v.clone().project(eye);
    return { x: (p.x * 0.5 + 0.5) * width, y: (0.5 - p.y * 0.5) * height, seen: p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 };
  };
  const tap = (at: Vector3, owned: Owned, t = 0, places = PLACES, swell = STAR_SWELL, finger = phone) => {
    const { x, y } = onScreen(at);
    return whatIsTouched(eye, width, height, x, y, finger, owned, places, swell, NOW, t);
  };
  return { eye, onScreen, tap };
}
const AROUND = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
const light = (touch: Touch) => (touch.what === 'light' ? touch.light : null);

describe('the T2 stars', () => {
  it('drift, each in its own time, and never far from their places', () => {
    const at = new Vector3(), later = new Vector3();
    FIELD_STARS.forEach(({ position }, i) => {
      for (let t = 0; t < 300; t += 7) expect(bobbing(position, i + 1, BOB, t, at).distanceTo(new Vector3(...position))).toBeLessThan(0.45);
      expect(bobbing(position, i + 1, BOB, 20, later).distanceTo(at)).toBeGreaterThan(0.001);
    });
  });
});

describe('whatIsTouched', () => {
  it('finds whatever shines under the finger, if it is owned and nothing nearer hides it', () => {
    const found = new Set<number>();
    for (const phone of [false, true]) {
      for (const around of AROUND) {
        const { eye, onScreen, tap } = view(around, phone);
        for (let i = 0; i < LIGHTS; i++) {
          const at = lightAt(i, 30, new Vector3());
          if (i === SUN_LIGHT || !onScreen(at).seen) continue;
          const touch = tap(at, ALL, 30), touched = light(touch);
          if (touched === i) found.add(i);
          else if (touched !== null) expect(eye.position.distanceTo(lightAt(touched, 30, new Vector3()))).toBeLessThan(eye.position.distanceTo(at));
          else expect(['gas', 'solar']).toContain(touch.what);
          expect(light(tap(at, NOTHING_OWNED, 30)) ?? 0).toBeLessThan(PARTNER_LIGHT);
        }
      }
    }
    expect(found.size).toBe(LIGHTS - 1);
  });

  it('gives the way out from the star to where it was touched', () => {
    const { eye, tap } = view(0), at = lightAt(ROCHE_LOBE_HOST, 0, new Vector3());
    const touch = tap(at, NOTHING_OWNED) as Extract<Touch, { what: 'light' }>;
    expect(touch.at.length()).toBeCloseTo(1, 5);
    expect(touch.at.dot(eye.position.clone().sub(at).normalize())).toBeGreaterThan(0.99);
  });

  it('knows the solar system, however it is turned and however large its sun is drawn', () => {
    let found = 0;
    for (const turn of [0, 1.1, 2.6, 4]) {
      for (const swell of [1, STAR_SWELL]) {
        const places = placesWith(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn)), { eye, tap } = view(0.3);
        const sun = tap(SUN, ALL, 5, places, swell) as Extract<Touch, { what: 'solar' }>;
        expect(sun).toMatchObject({ what: 'solar', touch: { what: 'sun' } });
        // The place is on the side that faces the camera.
        const at = (sun.touch as { at: Vector3 }).at;
        expect(at.length()).toBeCloseTo(1, 5);
        expect(at.clone().transformDirection(places.solar).dot(eye.position.clone().sub(SUN).normalize())).toBeGreaterThan(0.99);
        const SATURN = 5, a = orbitAngle(PLANETS[SATURN], 5), r = PLANETS[SATURN].orbitRadius;
        const saturn = new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r).applyMatrix4(places.solar);
        const touch = (tap(saturn, NOTHING_OWNED, 5, places, swell) as Extract<Touch, { what: 'solar' }>).touch;
        if (touch.what === 'body' && touch.body === SATURN) found++;
        else expect(['sun', 'body']).toContain(touch.what);
      }
    }
    expect(found).toBeGreaterThan(4);
  });

  it('does not find what the sun hides', () => {
    // Looking past the edge of the sun at a star straight behind it.
    const star = lightAt(0, 0, new Vector3()), eye = new PerspectiveCamera(38, 16 / 9, 0.1, 1000);
    eye.position.copy(SUN).add(SUN.clone().sub(star).setLength(20));
    eye.lookAt(SUN);
    eye.updateMatrixWorld();
    const unit = (eye.projectionMatrix.elements[5] * 720) / 2 / 20;
    const touch = whatIsTouched(eye, 1280, 720, 640 + SUN_IN_NEIGHBOURHOOD.sunRadius * unit + 4, 360, false, NOTHING_OWNED, PLACES, STAR_SWELL, null, 0);
    expect(touch).toMatchObject({ what: 'solar', touch: { what: 'sun' } });
  });

  it('finds the gas between two stars, once it streams', () => {
    let found = 0;
    for (const around of AROUND) {
      const { tap } = view(around, true);
      for (const stream of [PAIR, OURS]) {
        const touch = tap(gasAt(stream, 0.6, 12, new Vector3()), ALL, 12, PLACES, STAR_SWELL, false);
        if (touch.what === 'gas') {
          expect(touch.stream).toBe(stream);
          expect(touch.k).toBeCloseTo(0.6, 0);
          found++;
        }
        expect(tap(gasAt(stream, 0.6, 12, new Vector3()), NOTHING_OWNED, 12).what).not.toBe('gas');
      }
    }
    expect(found).toBeGreaterThan(8);
  });

  it('finds stars of the open cluster, the nearest first', () => {
    const { tap } = view(2, true), member = memberAt(7, PLACES.cluster!, new Vector3());
    const touch = tap(member, NOTHING_OWNED);
    expect(touch.what).toBe('cluster');
    expect((touch as Extract<Touch, { what: 'cluster' }>).members[0]).toBe(7);
    expect(tap(member, NOTHING_OWNED, 0, BARE).what).toBe('nothing');
  });

  it('still finds a star of the cluster from so far away that a finger covers all of it', () => {
    const eye = new PerspectiveCamera(38, 16 / 9, 0.1, 1000), middle = new Vector3(...OPEN_CLUSTER.center);
    eye.position.copy(middle).add(new Vector3(0, 40, 150));
    eye.lookAt(middle);
    eye.updateMatrixWorld();
    let found = 0;
    for (let x = 580; x < 700; x += 4) {
      const touch = whatIsTouched(eye, 1280, 720, x, 360, true, NOTHING_OWNED, NO_BUBBLE, STAR_SWELL, null, 0);
      if (touch.what !== 'cluster') continue;
      expect(touch.members.length).toBeGreaterThan(0);
      found++;
    }
    expect(found).toBeGreaterThan(5);
  });

  it('finds the bubble at its edge only, as far out as that has got', () => {
    const { eye, tap } = view(0);
    const toEye = eye.position.clone().sub(SUN), far = toEye.length(), side = new Vector3(0, 1, 0).cross(toEye).normalize();
    // Where a line from the eye just grazes it.
    const edge = (radius: number) => SUN.clone().addScaledVector(toEye, (radius / far) ** 2).addScaledVector(side, -radius * Math.sqrt(1 - (radius / far) ** 2));
    for (const radius of [4, 7]) {
      const places = placesWith(undefined, radius), touch = tap(edge(radius), NOTHING_OWNED, 0, places) as Extract<Touch, { what: 'bubble' }>;
      expect(touch.what).toBe('bubble');
      expect(touch.at.dot(side)).toBeLessThan(-0.95);
      expect(tap(edge(11 - radius), NOTHING_OWNED, 0, places).what).toBe('nothing');
      expect(tap(edge(radius), NOTHING_OWNED, 0, NO_BUBBLE).what).toBe('nothing');
    }
  });

  it('starts what falls from empty sky in front of the sun', () => {
    const { eye, tap } = view(1), touch = tap(new Vector3(4, 9, 2), NOTHING_OWNED, 0, NO_BUBBLE) as Extract<Touch, { what: 'nothing' }>;
    expect(touch.what).toBe('nothing');
    const far = eye.position.distanceTo(SUN);
    expect(touch.start).toBeGreaterThan(0.5 * far);
    expect(touch.start).toBeLessThan(0.9 * far);
  });
});

const star = (light: number): Touch => ({ what: 'light', light, at: new Vector3(0, 1, 0) });
const run = (seconds: number) => { for (let i = 0; i < seconds * 60; i++) stepAnswers(1 / 60); };

describe('the answers', () => {
  beforeEach(() => run(8));

  it('light a star up at once, bend light around it, and die down', () => {
    const l = ANSWERS.lights[2];
    answer(star(2), ALL, PLACES);
    expect(l.passing).toBe(-1);
    run(0.1);
    expect(l.value).toBeGreaterThan(0.8);
    expect(Math.abs(l.passing)).toBeLessThan(0.2);
    expect(ANSWERS.lights[3].value).toBeLessThan(0.01);
    run(6);
    expect(l.value).toBeLessThan(0.01);
    expect(l.passing).toBe(1);
  });

  it('never jump, however fast the taps come', () => {
    const l = ANSWERS.lights[WOLF_RAYET_HOSTS[0]], rim = new Vector3(1, 0, 0);
    let was = { value: l.value, shells: ANSWERS.shells.map((s) => s.age), waves: ANSWERS.waves.map((w) => w.age), gas: surgeAt(ANSWERS.streams[OURS], 0.5) }, most = 0;
    for (let frame = 0; frame < 600; frame++) {
      if (frame % 6 === 0) {
        answer(star(WOLF_RAYET_HOSTS[0]), ALL, PLACES);
        answer({ what: 'gas', stream: OURS, k: 0.5 }, ALL, PLACES);
        answer({ what: 'bubble', at: rim.clone() }, ALL, PLACES);
        rim.applyAxisAngle(new Vector3(0, 0, 1), 0.05);
      }
      // Only what is over is sent out again.
      ANSWERS.shells.forEach(({ age }, i) => { if (age < was.shells[i]) expect(was.shells[i]).toBeGreaterThanOrEqual(SHELL_SECONDS); });
      ANSWERS.waves.forEach(({ age }, i) => { if (age < was.waves[i]) expect(was.waves[i]).toBeGreaterThanOrEqual(WAVE_SECONDS); });
      stepAnswers(1 / 60);
      const gas = surgeAt(ANSWERS.streams[OURS], 0.5);
      if (frame > 12) expect(l.value).toBeGreaterThan(0.6);
      expect(Math.abs(gas - was.gas)).toBeLessThan(1.2);
      most = Math.max(most, ANSWERS.shells.filter((s) => s.age < SHELL_SECONDS).length);
      was = { value: l.value, shells: ANSWERS.shells.map((s) => s.age), waves: ANSWERS.waves.map((w) => w.age), gas };
    }
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThan(7);
  });

  it('blow off a shell only from a Wolf-Rayet star', () => {
    answer(star(WOLF_RAYET_HOSTS[1]), { ...ALL, wolfRayets: 1 }, PLACES);
    expect(ANSWERS.shells.every((s) => s.age >= SHELL_SECONDS)).toBe(true);
    answer(star(WOLF_RAYET_HOSTS[1]), ALL, PLACES);
    expect(ANSWERS.shells.filter((s) => s.age === 0 && s.star === WOLF_RAYET_HOSTS[1])).toHaveLength(1);
  });

  it('light the wall of the bubble wherever it is touched', () => {
    const lit = (at: Vector3) => Math.max(...ANSWERS.wall.map((w) => (w.at.angleTo(at) < 0.1 ? w.value : 0)));
    const touch = (at: Vector3) => answer({ what: 'bubble', at: at.clone() }, ALL, PLACES);
    const right = new Vector3(1, 0, 0), left = new Vector3(-1, 0, 0), beside = new Vector3(1, 0.3, 0).normalize();
    touch(right);
    run(0.3);
    touch(left);
    run(0.1);
    expect(lit(right)).toBeGreaterThan(0.5);
    expect(lit(left)).toBeGreaterThan(0.8);
    // The light that is there follows the finger.
    for (let i = 0; i < 10; i++) {
      touch(beside);
      run(0.1);
    }
    expect(lit(beside)).toBeGreaterThan(0.8);
    expect(ANSWERS.wall.filter((w) => w.value > 0.7)).toHaveLength(1);
  });

  it('light the wall under each of two fingers that land at the same moment', () => {
    const fingers = [new Vector3(1, 0, 0), new Vector3(-1, 0, 0)];
    for (const at of fingers) answer({ what: 'bubble', at }, ALL, PLACES);
    run(0.1);
    for (const at of fingers) expect(ANSWERS.wall.filter((w) => w.value > 0.8 && w.at.angleTo(at) < 0.01)).toHaveLength(1);
  });

  it('let the stars of the cluster sparkle one after the other', () => {
    answer({ what: 'cluster', members: [4, 9, 30] }, ALL, PLACES);
    const peaks = [4, 9, 30].map(() => ({ most: 0, at: 0 }));
    for (let i = 0; i < 90; i++) {
      stepAnswers(1 / 60);
      [4, 9, 30].forEach((m, k) => { if (ANSWERS.members[m].value > peaks[k].most) peaks[k] = { most: ANSWERS.members[m].value, at: i }; });
    }
    expect(Math.min(...peaks.map((p) => p.most))).toBeGreaterThan(0.8);
    expect(peaks[0].at).toBeLessThan(peaks[1].at);
    expect(peaks[1].at).toBeLessThan(peaks[2].at);
  });

  it('send gas on from a touched star, which lights up the one it lands on', () => {
    answer(star(ROCHE_LOBE_HOST), ALL, PLACES);
    run(0.5);
    expect(surgeAt(ANSWERS.streams[PAIR], 0.5)).toBeGreaterThan(3);
    expect(ANSWERS.lights[COMPANION_LIGHT].value).toBeLessThan(0.01);
    run(0.6);
    expect(ANSWERS.lights[COMPANION_LIGHT].value).toBeGreaterThan(0.6);
  });
});

describe('what falls from there', () => {
  const mote = () => ({ alive: true, spawnTime: 1, flashStart: 0, pos: new Vector3(), vel: new Vector3(), tint: null, carry: null, carriedFor: 0 }) as unknown as Mote;
  const eye = new Vector3(0, 5, 28), t = 9;
  const from = (touch: Touch) => {
    const setOut = setsOut(touch, ALL, PLACES, STAR_SWELL, 0, eye, t);
    return Array.from({ length: 30 }, () => {
      const m = mote();
      setOut(m);
      m.carry?.(t, 0, m.pos);
      return m;
    });
  };

  it('starts at what was touched, and outside the sun', () => {
    const cases: [Touch, Vector3, number][] = [
      [star(5), lightAt(5, t, new Vector3()), 0.5],
      [star(FIRST_DWARF_LIGHT + 1), lightAt(FIRST_DWARF_LIGHT + 1, t, new Vector3()), 0.3],
      [star(COMPANION_LIGHT), lightAt(COMPANION_LIGHT, t, new Vector3()), 2 * COMPANION.radius],
      [{ what: 'gas', stream: PAIR, k: 0.5 }, gasAt(PAIR, 0.5, t, new Vector3()), 0.2],
      [{ what: 'solar', touch: { what: 'sun', at: new Vector3(0, 0, 1) } }, SUN, 0.7],
      [{ what: 'solar', touch: { what: 'belt', belt: 1, angle: 2 } }, SUN, 3.4],
      [{ what: 'bubble', at: new Vector3(0, 1, 0) }, SUN.clone().add(new Vector3(0, PLACES.bubble, 0)), 2],
    ];
    for (const [touch, at, within] of cases) {
      for (const { pos } of from(touch)) {
        expect(pos.distanceTo(at)).toBeLessThan(within);
        expect(pos.distanceTo(SUN)).toBeGreaterThan(0.62);
      }
    }
  });

  it('is thrown up to where it can be seen, even from the middle of the sun', () => {
    const toEye = eye.clone().sub(SUN).normalize();
    for (const { pos } of from({ what: 'solar', touch: { what: 'sun', at: toEye } })) {
      const out = pos.clone().sub(SUN);
      expect(out.addScaledVector(toEye, -out.dot(toEye)).length()).toBeGreaterThan(SUN_IN_NEIGHBOURHOOD.sunRadius);
    }
  });

  it('waits at each star of the cluster until its turn', () => {
    const motes = from({ what: 'cluster', members: [3, 8] });
    for (const [i, m] of motes.entries()) {
      m.carry!(t, m.carriedFor - 0.1, m.pos);
      expect(m.pos.distanceTo(memberAt([3, 8][i % 2], PLACES.cluster!, new Vector3()))).toBeLessThan(1e-6);
    }
    expect(motes[1].carriedFor).toBeGreaterThan(motes[0].carriedFor);
  });

  it('goes two by two with a partner star, until one of them has landed', () => {
    const setOut = inPairs((m) => (m.pos.set(3, 0, 0), m.vel.set(-0.5, 0, 0))), one = mote(), two = mote();
    setOut(one);
    setOut(two);
    // The whole burst is as fast as those that lead.
    expect(two.vel).toEqual(one.vel);
    for (let age = 0; age < 3; age += 0.1) {
      one.pos.x -= 0.05;
      two.carry!(0, age, two.pos);
      expect(two.pos.distanceTo(one.pos)).toBeLessThan(0.3);
      expect(two.pos.distanceTo(one.pos)).toBeGreaterThan(0.1);
    }
    const before = two.pos.clone();
    one.pos.x -= 0.05;
    stepCarried(two, 0, 3.05, 0.05);
    const was = two.pos.clone(), speed = was.clone().sub(before).divideScalar(0.05);
    one.flashStart = 4;
    one.pos.set(0, 0, 0);
    // From here on it falls by itself, as fast as it was.
    stepCarried(two, 0, 3.1, 0.05);
    expect(two.carry).toBeNull();
    expect(two.pos).toEqual(was);
    expect(two.vel.distanceTo(speed)).toBeLessThan(1e-9);
  });
});
