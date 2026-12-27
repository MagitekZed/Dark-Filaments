// The two moves of T6 as they are drawn (scene/moves/moves.ts), without a graphics card: where
// the camera is in every frame, how bright the picture is, and that everything is as it should be
// afterwards, however a move ends.

import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { EngineSnapshot } from '../../engine';
import { arrival, eye, lookFrom, restEye, restingView, viewOf } from '../../scene/components/localGroup/onStage';
import { Moves } from '../../scene/moves/moves';
import { ANDROMEDA_CARD, askFor, onTheWay, overAt, useMove, wanted } from '../../scene/moves/moveState';
import { timesOf } from '../../scene/moves/moveTimes';
import { putRight, restingPlace } from '../../scene/moves/owed';
import { ARRIVE, CROSS, rest, restOfT5, type View } from '../../scene/moves/ways';
import type { LayerHandle } from '../../scene/stage/layerHandle';
import { storeApi } from '../../store';
import { ARRIVAL } from '../../ui/narratorQueue';

const FRAME = 1 / 60, WIDE = 16 / 9, TALL = 412 / 915;
const ARRIVED = { of: ARRIVAL, level: 6 }, CROSSED = { of: ANDROMEDA_CARD, level: 1 };
/** A computer that has compiled everything the second time it is asked. */
let asked = 0;
const isReady = () => (asked += 1) % 2 === 0;
const gl = { getRenderTarget: () => null, setRenderTarget: () => {}, compile: () => new Set([{}]), properties: { get: () => ({ currentProgram: { isReady } }) } } as unknown as THREE.WebGLRenderer;
const into = {} as THREE.WebGLRenderTarget;

const layer = (tier: number): LayerHandle => ({ tier, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(50, WIDE, 0.1, 6000), taps: { owned: false, view: null } });
let t5: LayerHandle, t6: LayerHandle, moves: Moves, swayed: number, seq: number;

const universe = (levels: Record<string, number>, due = [] as Array<{ of: string; level: number }>) => {
  storeApi.getState().setNarrator({ due, quiet: [] });
  storeApi.getState().applySnapshot({ seq: (seq += 1), currentTier: 6, levels, recentPurchase: null, recentTierUp: null, offlineReturn: null } as unknown as EngineSnapshot);
  putRight(); // as the narrator does for every universe
};
/** What the rig of each tier does before the compositor has its turn: T5's camera sways, and T6's eye
 *  swings unless a move has it. */
const rigs = (dt: number, resting: boolean) => {
  swayed += dt;
  const { eye: at, ...view } = restOfT5(t5.camera.aspect);
  lookFrom(t5.camera, { ...view, eye: [at[0] + 3 * Math.sin(swayed / 30), at[1], at[2]] });
  if (!resting || eye.taken) return;
  if (!useMove.getState().move && eye.place !== restingPlace()) restEye(restingPlace());
  eye.seconds += dt;
  lookFrom(t6.camera, restingView(t6.camera.aspect));
};
const fromT5 = (dt = FRAME) => {
  rigs(dt, true);
  return moves.fromT5(t5, t6, gl, into, dt);
};
const inT6 = (dt = FRAME) => {
  rigs(dt, true);
  return moves.inT6(t6, dt);
};
/** Until T6 is there. Returns what T5 was seen from last. */
const tierUp = () => {
  let last = viewOf(t5.camera);
  for (let i = 0; i < 10; i++) {
    const seen = fromT5();
    if (seen.t6) return last;
    last = viewOf(t5.camera);
  }
  throw new Error('never began');
};

const camera = (view: View) => {
  const c = new THREE.PerspectiveCamera(50, WIDE, 0.1, 6000);
  lookFrom(c, view);
  return c;
};
/** How far apart two views are, in degrees and in shares of the distance from Andromeda. */
const apart = (a: View, b: View) => {
  const p = camera(a), q = camera(b);
  return Math.max(p.quaternion.angleTo(q.quaternion) * THREE.MathUtils.RAD2DEG, (100 * p.position.distanceTo(q.position)) / p.position.length(), Math.abs(p.fov - q.fov));
};
/** Frames until `done`, none of which may be far from the one before. Returns how many. */
const watch = (frame: () => unknown, done: () => boolean) => {
  let before = viewOf(t6.camera), many = 0;
  while (!done()) {
    frame();
    const now = viewOf(t6.camera);
    expect(apart(before, now), `second ${onTheWay.t.toFixed(2)}`).toBeLessThan(0.75);
    before = now;
    if ((many += 1) > 1e4) throw new Error('never ended');
  }
  return many;
};
const still = () => useMove.getState().move === null;
const expectClean = () => {
  expect(useMove.getState().move).toBeNull();
  expect(wanted.move).toBeNull();
  expect(arrival.at).toBeNull();
  expect(eye.taken).toBe(false);
};

beforeEach(() => {
  [t5, t6, moves, swayed, seq] = [layer(5), layer(6), new Moves(), 20, storeApi.getState().lastSeq];
  storeApi.setState({ lessMovement: 'off' });
  universe({});
  rigs(FRAME, false);
  restEye('P1');
});
afterEach(() => {
  moves.leave();
  putRight();
  storeApi.setState({ lessMovement: 'device' });
});

describe('the arrival from T5', () => {
  it('lets T5 stand until T6 is ready, and draws T6 unseen before', () => {
    expect(fromT5()).toEqual({ t6: false, unseen: false, light: 1, over: 0, rests: false });
    for (let i = 0; i < 2; i++) expect(fromT5()).toEqual({ t6: false, unseen: true, light: 1, over: 0, rests: false });
    expect(useMove.getState().move).toBeNull();
    expect(arrival.at).toBe(0);
    expect(fromT5()).toMatchObject({ t6: true, light: 1 });
    expect(useMove.getState().move).toBe('arrival');
  });

  it('sets out from where T5 is seen from, and comes to rest beside Andromeda without a jump', () => {
    const last = tierUp();
    expect(onTheWay.t).toBe(0);
    expect(apart(last, viewOf(t6.camera))).toBeLessThan(0.05);
    let over = false;
    const frames = watch(() => { over = fromT5().rests; }, () => over);
    expect(frames * FRAME).toBeCloseTo(ARRIVE.seconds, 1);
    expect(apart(viewOf(t6.camera), rest('P1', WIDE))).toBeLessThan(0.01);
    expectClean();
    // T5 may take another frame to go. Then T6 swings on by itself.
    watch(fromT5, () => eye.seconds > 0.1);
    watch(inT6, () => eye.seconds > 5);
    expect(inT6()).toBe(1);
  });

  it('stands still while Settings is open, and goes on from there', () => {
    tierUp();
    for (let i = 0; i < 300; i++) fromT5();
    const { t } = onTheWay;
    storeApi.setState({ activeModal: 'settings' });
    for (let i = 0; i < 600; i++) fromT5();
    expect(onTheWay.t).toBe(t);
    storeApi.setState({ activeModal: null });
    fromT5();
    expect(onTheWay.t).toBeCloseTo(t + FRAME, 5);
    // Less movement can be chosen there, and ends it.
    storeApi.setState({ activeModal: 'settings', lessMovement: 'on' });
    expect(fromT5().rests).toBe(true);
    storeApi.setState({ activeModal: null });
  });

  it('takes longer if the frames are slow, and leaves nothing out', () => {
    tierUp();
    const before = onTheWay.t;
    fromT5(4);
    expect(onTheWay.t - before).toBeCloseTo(0.05, 5);
  });

  it('goes on toward the same place if the window changes its shape', () => {
    tierUp();
    for (let i = 0; i < 20 * 60; i++) fromT5();
    t5.camera.aspect = t6.camera.aspect = TALL;
    fromT5();
    let over = false;
    watch(() => { over = fromT5().rests; }, () => over);
    expect(apart(viewOf(t6.camera), rest('P1', TALL))).toBeLessThan(0.01);
  });

  it('is over at once if T6 leaves the stage or another universe comes', () => {
    tierUp();
    for (let i = 0; i < 300; i++) fromT5();
    moves.leave();
    expectClean();

    t6 = layer(6);
    tierUp();
    for (let i = 0; i < 300; i++) fromT5();
    universe({ [ANDROMEDA_CARD]: 1 });
    expect(fromT5()).toEqual({ t6: true, light: 1, over: 1, rests: true });
    expect(apart(viewOf(t6.camera), rest('P2', WIDE))).toBeLessThan(0.01);
    expectClean();
  });

  it('is three still pictures with less movement, and each comes out of the dark', () => {
    storeApi.setState({ lessMovement: 'on' });
    tierUp();
    let before = viewOf(t6.camera), light = 1, over = false, changes = 0;
    while (!over) {
      const seen = fromT5(), now = viewOf(t6.camera);
      if (apart(before, now) > 0.3) {
        changes++;
        expect(Math.max(light, seen.light)).toBeLessThan(0.05);
      }
      [before, light, over] = [now, seen.light, seen.rests];
    }
    expect(changes).toBe(2);
    expect(light).toBe(1);
    expectClean();
  });

  it('leaves out the rest if less movement is chosen on the way', () => {
    tierUp();
    for (let i = 0; i < 300; i++) fromT5();
    storeApi.setState({ lessMovement: 'on' });
    expect(fromT5()).toEqual({ t6: true, light: 1, over: 1, rests: true });
    expect(apart(viewOf(t6.camera), rest('P1', WIDE))).toBeLessThan(0.01);
    expectClean();
  });
});

describe('a move that is asked for', () => {
  it('comes out of the dark in a game that is opened: nothing is seen before', () => {
    universe({}, [ARRIVED]);
    askFor('arrival', ARRIVE.again);
    while (still()) expect(inT6()).toBe(0);
    expect(onTheWay.t).toBe(ARRIVE.again);
    let light = 0;
    for (let i = 0; i < 90; i++) {
      const now = inT6();
      expect(now).toBeGreaterThanOrEqual(light);
      light = now;
    }
    expect(light).toBe(1);
    watch(inT6, still);
    expect(eye.place).toBe('P1');
    expectClean();
  });

  it('lets a picture that is there go dark before the arrival, and never jumps in the light', () => {
    for (let i = 0; i < 200; i++) inT6();
    askFor('arrival');
    let before = viewOf(t6.camera), light = 1, changes = 0;
    for (let i = 0; i < 300; i++) {
      const seen = inT6(), now = viewOf(t6.camera);
      if (apart(before, now) > 0.75) {
        changes++;
        expect(Math.max(light, seen)).toBeLessThan(0.05);
      }
      expect(Math.abs(seen - light)).toBeLessThan(0.06);
      [before, light] = [now, seen];
    }
    expect(changes).toBe(1);
    expect(light).toBe(1);
  });

  it('crosses from where the view swings, rests before the screen is back, and swings on there', () => {
    for (let i = 0; i < 40 * 60; i++) inT6();
    const before = viewOf(t6.camera);
    universe({ [ANDROMEDA_CARD]: 1 }, [CROSSED]);
    askFor('crossing');
    inT6();
    expect(useMove.getState().move).toBe('crossing');
    expect(apart(before, viewOf(t6.camera))).toBeLessThan(0.05);
    watch(inT6, () => !eye.taken);
    expect(onTheWay.t).toBeCloseTo(CROSS.seconds, 1);
    expect(apart(viewOf(t6.camera), rest('P2', WIDE))).toBeLessThan(0.01);
    watch(inT6, still);
    expect(onTheWay.t).toBeCloseTo(overAt('crossing'), 1);
    expect(eye.seconds).toBeGreaterThan(5);
    expect(eye.place).toBe('P2');
    expectClean();
    watch(inT6, () => eye.seconds > 20);
  });

  it('crosses for the next visit only once one has seen where one is', () => {
    universe({ [ANDROMEDA_CARD]: 1 }, [CROSSED]);
    askFor('crossing');
    let frames = 0;
    while (still()) {
      expect(inT6()).toBe(1);
      expect(apart(viewOf(t6.camera), rest('P1', WIDE))).toBeLessThan(0.1);
      frames++;
    }
    expect(frames * FRAME).toBeCloseTo(1.5, 1);
  });

  it('is over for good after three tries: the first picture is the one from beyond, and nothing moves', () => {
    const given = { ...CROSSED, tries: 3 };
    universe({ [ANDROMEDA_CARD]: 1 }, [given]);
    for (let i = 0; i < 300; i++) {
      expect(inT6()).toBe(1);
      expect(eye.place).toBe('P2');
      expect(apart(viewOf(t6.camera), rest('P2', WIDE))).toBeLessThan(0.2);
    }
    expectClean();
  });

  it('is one blend with less movement', () => {
    storeApi.setState({ lessMovement: 'on' });
    for (let i = 0; i < 200; i++) inT6();
    universe({ [ANDROMEDA_CARD]: 1 }, [CROSSED]);
    askFor('crossing');
    let before = viewOf(t6.camera), light = 1, changes = 0;
    do {
      const seen = inT6(), now = viewOf(t6.camera);
      if (apart(before, now) > 0.3) {
        changes++;
        expect(Math.max(light, seen)).toBeLessThan(0.05);
      }
      [before, light] = [now, seen];
    } while (!still());
    expect(changes).toBe(1);
    expect(apart(before, rest('P2', WIDE))).toBeLessThan(0.01);
    expect(onTheWay.t).toBeGreaterThan(timesOf('crossing', true).line[0]);
    expectClean();
  });

  it('ends where the universe is if another one comes on the way', () => {
    for (let i = 0; i < 200; i++) inT6();
    askFor('crossing');
    for (let i = 0; i < 600; i++) inT6();
    expect(useMove.getState().move).toBe('crossing');
    universe({});
    expect(inT6()).toBe(1);
    expect(apart(viewOf(t6.camera), rest('P1', WIDE))).toBeLessThan(0.01);
    expectClean();
  });

  it('does not begin while Settings is open', () => {
    for (let i = 0; i < 200; i++) inT6();
    askFor('crossing');
    storeApi.setState({ activeModal: 'settings' });
    for (let i = 0; i < 300; i++) expect(inT6()).toBe(1);
    expect(still()).toBe(true);
    storeApi.setState({ activeModal: null });
    inT6();
    expect(useMove.getState().move).toBe('crossing');
  });

  it('waits for the engine', () => {
    storeApi.setState({ snapshot: null });
    askFor('crossing');
    for (let i = 0; i < 300; i++) inT6();
    expect(still()).toBe(true);
  });
});
