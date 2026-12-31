// How the picture makes room for a phone's open list of upgrades and stays as it is behind the
// column of a wide window (scene/stage/room.ts), what the narrator's lines know of it
// (scene/whereabouts.ts), and when the line above "Upgrades" says that something new is within
// reach.
import { afterEach, describe, expect, it } from 'vitest';
import { Clock, Euler, PerspectiveCamera, Vector3 } from 'three';
import { acrossFreePart, roomFor, RoomForMenu } from '../../scene/stage/room';
import { lookFrom } from '../../scene/components/localGroup/onStage';
import { rest } from '../../scene/moves/ways';
import { GALAXY_VIEW_TILT, orbitPlace, sceneParamsForTier } from '../../scene/sceneParams';
import { places } from '../../scene/places/solarSystem';
import { lookThrough, whereabouts } from '../../scene/whereabouts';
import { selectSomethingNew } from '../../store/selectors';
import { storeApi, type GameStore } from '../../store';
import { NO_COVER } from '../../store/uiSlice';

const PHONE = [412, 915, { right: 0, bottom: 274 }] as const, SMALL = [360, 640, { right: 0, bottom: 212 }] as const, WIDE = [1280, 720, { right: 380, bottom: 0 }] as const;

describe('roomFor', () => {
  it('keeps Sculptor and Draco between the readouts and the list', () => {
    const [width, height, { bottom }] = PHONE, { scale, y } = roomFor(3, width, height, bottom);
    expect(0.14 * height * scale + y).toBeGreaterThan(80);
    expect(0.94 * height * scale + y).toBeLessThan(height - bottom);
  });
  it("keeps ours in T6 clear of the word Upgrades, which stands just above the list", () => {
    for (const [width, height, bottom] of [[412, 915, 274], [390, 844, 253], [360, 640, 212], [320, 568, 212]]) {
      const camera = new PerspectiveCamera(50, width / height), { scale, y } = roomFor(6, width, height, bottom);
      lookFrom(camera, rest('P1', width / height));
      // The lower end of its bright disc.
      const lowest = Math.max(...Array.from({ length: 24 }, (_, i) => {
        const p = new Vector3(3 * Math.cos(i), 0, 3 * Math.sin(i)).applyEuler(new Euler(...GALAXY_VIEW_TILT)).project(camera);
        return (0.5 - p.y / 2) * height * scale + y;
      }));
      expect(lowest, `${width} x ${height}`).toBeLessThan(height - bottom - 37);
    }
  });
  it('never makes the picture larger, nor moves the corner of T4', () => {
    for (const [width, height, { bottom }] of [PHONE, SMALL]) {
      for (const tier of [1, 2, 3, 4, 5, 6]) expect(roomFor(tier, width, height, bottom).scale).toBeLessThanOrEqual(1);
      expect(roomFor(4, width, height, bottom)).toMatchObject({ x: 0, y: 0 });
    }
  });
});

describe('the camera', () => {
  afterEach(() => storeApi.getState().setMenuCover(NO_COVER));
  /** Where the middle of the scene is seen after so many seconds, -1..1 across the window and
   *  up it. */
  const looking = (width: number, height: number) => {
    const camera = new PerspectiveCamera(40, width / height), room = new RoomForMenu();
    const middleAfter = (seconds: number, ...tierUp: [next: number, share: number] | []) => {
      for (let t = 0; t < seconds; t += 0.02) room.step(0.02, 1, width, height, ...tierUp);
      room.apply(camera, width, height);
      camera.updateProjectionMatrix();
      return new Vector3(0, 0, -10).project(camera);
    };
    return { camera, middleAfter };
  };

  it('moves up over the open list of a phone', () => {
    const [width, height, cover] = PHONE, { camera, middleAfter } = looking(width, height);
    expect(middleAfter(1).y).toBeCloseTo(0);
    storeApi.getState().setMenuCover(cover);
    const onTheWay = middleAfter(0.3).y, there = middleAfter(1).y;
    expect(onTheWay).toBeGreaterThan(0);
    expect(onTheWay).toBeLessThan(there);
    storeApi.getState().setMenuCover(NO_COVER);
    expect(middleAfter(1).y).toBeCloseTo(0);
    expect(camera.view).toBeNull();
  });

  it('goes over from the room of one tier to that of the next during a tier-up', () => {
    const [width, height, cover] = PHONE, { middleAfter } = looking(width, height);
    storeApi.getState().setMenuCover(cover);
    const middleIn = (tier: number) => {
      const { scale, y } = roomFor(tier, width, height, cover.bottom);
      return 1 - ((height / 2) * scale + y) / (height / 2);
    };
    expect(middleIn(4)).not.toBeCloseTo(middleIn(1));
    expect(middleAfter(1, 4, 0).y).toBeCloseTo(middleIn(1));
    expect(middleAfter(0.1, 4, 0.5).y).toBeCloseTo((middleIn(1) + middleIn(4)) / 2);
    expect(middleAfter(0.1, 4, 1).y).toBeCloseTo(middleIn(4));
  });

  it('does not move behind the column, nor during a tier-up', () => {
    const [width, height, cover] = WIDE, { camera, middleAfter } = looking(width, height);
    storeApi.getState().setMenuCover(cover);
    for (const tierUp of [[], [4, 0.5]] as const) expect(middleAfter(1, ...tierUp)).toMatchObject({ x: 0, y: 0 });
    expect(camera.view).toBeNull();
  });

  it('is told of the part of the window beside the column', () => {
    const [width, height, cover] = WIDE;
    storeApi.getState().setMenuCover(cover);
    const across = (pixel: number) => acrossFreePart(new Vector3((2 * pixel) / width - 1, 0, 0), width, height).x;
    expect(across(0)).toBeCloseTo(-1);
    expect(across((width - cover.right) / 2)).toBeCloseTo(0);
    expect(across(width - cover.right)).toBeCloseTo(1);
  });
});

describe('what the narrator knows of the picture', () => {
  afterEach(() => storeApi.getState().setMenuCover(NO_COVER));
  const { cameraDrift } = sceneParamsForTier(1);
  const look = (width: number, height: number) => {
    const camera = new PerspectiveCamera(cameraDrift!.fov, width / height);
    camera.position.set(...orbitPlace(cameraDrift!, 2));
    camera.lookAt(0, cameraDrift!.lookAtY, 0);
    lookThrough({ tier: 1, camera, clock: new Clock(false), places });
  };

  it('is where the camera and the list of a phone put it, now and while a line stands', () => {
    const [width, height, cover] = PHONE;
    look(width, height);
    const { thing, later } = whereabouts('Solar Wind', width, height);
    // The camera circles the sun at one distance, so the sun stays where it is.
    for (const { x, y, r } of [...thing, ...later]) {
      expect(x).toBeCloseTo(width / 2);
      expect(y).toBeCloseTo(height / 2);
      expect(r / thing[0].r).toBeCloseTo(1, 1);
    }
    storeApi.getState().setMenuCover(cover);
    const room = roomFor(1, width, height, cover.bottom), [sun] = whereabouts('Solar Wind', width, height).thing;
    expect(sun.y).toBeCloseTo((height / 2) * room.scale + room.y);
    expect(sun.r).toBeCloseTo(thing[0].r * room.scale);
  });

  it('is where the camera alone puts it behind the column', () => {
    const [width, height, cover] = WIDE;
    look(width, height);
    const before = whereabouts('Solar Wind', width, height);
    storeApi.getState().setMenuCover(cover);
    expect(whereabouts('Solar Wind', width, height)).toEqual(before);
  });

  it('has the middle of the picture in it while the camera leaves the old tier behind', () => {
    const [width, height] = WIDE;
    look(width, height);
    const before = whereabouts('arrival', width, height).heart, during = whereabouts('arrival', width, height, true).heart;
    expect(during).toHaveLength(before.length + 1);
    expect(during.at(-1)).toMatchObject({ x: width / 2, y: height / 2 });
  });
});

describe('something new', () => {
  const store = (affordable: string[], levels: Record<string, number>) => ({ snapshot: { affordable, levels } }) as unknown as GameStore;
  it('is within reach only if it was never bought', () => {
    const cards = ['Solar Wind', 'Heliopause'];
    expect(selectSomethingNew(store([], { 'Solar Wind': 0 }), cards)).toBe(false);
    expect(selectSomethingNew(store(['Solar Wind'], { 'Solar Wind': 0 }), cards)).toBe(true);
    expect(selectSomethingNew(store(['Solar Wind'], { 'Solar Wind': 1, Heliopause: 0 }), cards)).toBe(false);
    expect(selectSomethingNew({ snapshot: null } as GameStore, cards)).toBe(false);
  });
  it('is within reach only if its card is in the list', () => {
    expect(selectSomethingNew(store(['Andromeda'], { Andromeda: 0 }), ['Dwarf Galaxies'])).toBe(false);
  });
});
