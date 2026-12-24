// How the picture makes room for the open upgrade menu (scene/stage/room.ts), and when the
// line above "Upgrades" says that something new is within reach.
import { afterEach, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { acrossFreePart, roomFor, RoomForMenu } from '../../scene/stage/room';
import { selectSomethingNew } from '../../store/selectors';
import { storeApi, type GameStore } from '../../store';
import { NO_COVER } from '../../store/uiSlice';

const PHONE = [412, 915, { right: 0, bottom: 274 }] as const, WIDE = [1280, 720, { right: 358, bottom: 0 }] as const, SIDEWAYS = [800, 360, { right: 300, bottom: 0 }] as const;

describe('roomFor', () => {
  it('keeps the whole width of T1 to T3 beside the column', () => {
    for (const [width, height, cover] of [WIDE, SIDEWAYS]) for (const tier of [1, 2, 3]) {
      const { scale, x } = roomFor(tier, width, height, cover);
      expect(x).toBeCloseTo(0);
      expect(scale * width).toBeCloseTo(width - cover.right);
    }
  });
  it('keeps Sculptor and Draco between the readouts and the list', () => {
    const [width, height, cover] = PHONE, { scale, y } = roomFor(3, width, height, cover);
    expect(0.14 * height * scale + y).toBeGreaterThan(80);
    expect(0.94 * height * scale + y).toBeLessThan(height - cover.bottom);
  });
  it('never makes the picture larger, nor moves the corner of T4', () => {
    for (const [width, height, cover] of [PHONE, WIDE, SIDEWAYS]) for (const tier of [1, 2, 3, 4, 5, 6]) expect(roomFor(tier, width, height, cover).scale).toBeLessThanOrEqual(1);
    for (const [width, height, cover] of [PHONE, WIDE, SIDEWAYS]) expect(roomFor(4, width, height, cover)).toMatchObject({ x: 0, y: 0 });
  });
});

describe('the camera', () => {
  afterEach(() => storeApi.getState().setMenuCover(NO_COVER));
  const [width, height, cover] = WIDE;
  const camera = new PerspectiveCamera(40, width / height), room = new RoomForMenu();
  /** Where the middle of the scene is seen, -1..1 across the window. */
  const middleAfter = (seconds: number, wholeWindow = false) => {
    for (let t = 0; t < seconds; t += 0.02) room.step(0.02, 1, width, height, wholeWindow);
    room.apply(camera, width, height);
    camera.updateProjectionMatrix();
    return new Vector3(0, 0, -10).project(camera);
  };

  it('moves over while the menu is open, and has the whole window for a tier-up', () => {
    expect(middleAfter(1).x).toBeCloseTo(0);
    storeApi.getState().setMenuCover(cover);
    const onTheWay = middleAfter(0.3).x, there = middleAfter(1).x;
    expect(onTheWay).toBeLessThan(0);
    expect(onTheWay).toBeGreaterThan(there);
    expect(there).toBeCloseTo(-cover.right / width);
    expect(acrossFreePart(middleAfter(0), width, height).x).toBeCloseTo(0);
    expect(middleAfter(1, true).x).toBeCloseTo(0);
    expect(camera.view).toBeNull();
  });
});

describe('something new', () => {
  const store = (affordable: string[], levels: Record<string, number>) => ({ snapshot: { affordable, levels } }) as unknown as GameStore;
  it('is within reach only if it was never bought', () => {
    expect(selectSomethingNew(store([], { 'Solar Wind': 0 }))).toBe(false);
    expect(selectSomethingNew(store(['Solar Wind'], { 'Solar Wind': 0 }))).toBe(true);
    expect(selectSomethingNew(store(['Solar Wind'], { 'Solar Wind': 1, Heliopause: 0 }))).toBe(false);
    expect(selectSomethingNew({ snapshot: null } as GameStore)).toBe(false);
  });
});
