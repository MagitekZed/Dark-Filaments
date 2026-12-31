// Where a narrator line stands (ui/linePlace.ts).
import { Clock, PerspectiveCamera, Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { lookFrom, restEye } from '../../scene/components/localGroup/onStage';
import { ANDROMEDA_AT, TRIANGULUM_AT } from '../../scene/components/localGroup/places';
import { ANDROMEDA, arrive, cross, rest, type V3, type View } from '../../scene/moves/ways';
import { places } from '../../scene/places/localGroup';
import { places as neighbourhood } from '../../scene/places/neighbourhood';
import { neighbourhoodFraming, orbitPlace, SUN_IN_NEIGHBOURHOOD } from '../../scene/sceneParams';
import { ball, lookThrough, whereabouts, type Ball } from '../../scene/whereabouts';
import { storeApi } from '../../store';
import { ARRIVAL } from '../../ui/narratorQueue';
import { atSpot, placeLine, spotFor, staysAt, type Around, type Box } from '../../ui/linePlace';

const FREE: Box = { x: 24, y: 24, width: 364, height: 715 };
const READOUTS: Box = { x: 0, y: 0, width: 412, height: 100 };
const WIDE = { width: 340, height: 90 }, NARROW = { width: 240, height: 120 };
const place = (around: Partial<Around>, shapes = [WIDE, NARROW]) => {
  const { shape, ...at } = placeLine(shapes, { free: FREE, seen: around.free ?? FREE, taken: [READOUTS], thing: [], later: [], heart: [], ...around });
  return { ...at, ...shape };
};
const gap = (b: Box, c: { x: number; y: number; r: number }) =>
  Math.hypot(Math.max(b.x - c.x, 0, c.x - b.x - b.width), Math.max(b.y - c.y, 0, c.y - b.y - b.height)) - c.r;

describe('placeLine', () => {
  it('stands beside its thing, close to it and off it, wherever that is', () => {
    for (const x of [40, 200, 380]) for (const y of [130, 400, 700]) {
      const thing = { x, y, r: 40 }, line = place({ thing: [thing] });
      expect(gap(line, thing)).toBeGreaterThan(0);
      expect(gap(line, thing)).toBeLessThan(60);
    }
  });

  it('stays in the free part, clear of the readouts', () => {
    for (const y of [60, 110, 720]) {
      const line = place({ thing: [{ x: 200, y, r: 50 }] });
      expect(line.y).toBeGreaterThanOrEqual(READOUTS.height);
      expect(line.x).toBeGreaterThanOrEqual(FREE.x);
      expect(line.x + line.width).toBeLessThanOrEqual(FREE.x + FREE.width);
      expect(line.y + line.height).toBeLessThanOrEqual(FREE.y + FREE.height);
    }
  });

  it('keeps out of the way its thing will take, or waits beside it for one that is still to come', () => {
    const now = { x: 100, y: 500, r: 20 }, later = [160, 220, 280].map((x) => ({ ...now, x }));
    const line = place({ thing: [now], later });
    expect(gap(line, now)).toBeLessThan(60);
    for (const c of later) expect(gap(line, c)).toBeGreaterThan(0);
    expect(gap(place({ thing: [{ ...now, x: -300 }], later }), later[0])).toBeLessThan(60);
  });

  it('goes around what is bright, in a narrower shape if that helps', () => {
    const sun = { x: 340, y: 300, r: 60 }, thing = { x: 150, y: 400, r: 30 };
    const line = place({ thing: [thing], heart: [sun] });
    expect(gap(line, sun)).toBeGreaterThanOrEqual(0);
    expect(gap(line, thing)).toBeGreaterThan(0);
  });

  it('does not cover what has to stay whole, and rather lies over what is bright', () => {
    // Between two bright ones there is something small, on the way to its thing.
    const small = { x: 206, y: 400, r: 30 }, bright = [{ x: 206, y: 130, r: 160 }, { x: 206, y: 660, r: 160 }];
    const line = place({ thing: [small], heart: bright, kept: [{ ...small, r: 45 }] }, [WIDE]);
    expect(gap(line, { ...small, r: 45 })).toBeGreaterThanOrEqual(0);
    expect(bright.some((c) => gap(line, c) < 0)).toBe(true);
  });

  it('hangs in the upper third when it speaks of nothing in particular, or of something out of the picture', () => {
    for (const thing of [[], [{ x: 900, y: 400, r: 30 }]]) {
      const line = place({ thing });
      expect(line.y + line.height / 2).toBeLessThan(FREE.y + FREE.height / 3);
      expect(line.lean).toBe(0.5);
    }
  });

  it('stands at the level that is asked for, still beside its thing', () => {
    const free = { x: 24, y: 24, width: 1232, height: 672 }, ring = { x: 640, y: 360, r: 330 };
    const line = place({ free, taken: [], thing: [ring], heart: [ring], level: 1 / 2 });
    expect(line.y + line.height / 2).toBeCloseTo(360, -1.5);
    expect(gap(line, ring)).toBeGreaterThan(0);
    expect(gap(line, ring)).toBeLessThan(30);
  });

  it('stands beside the column, as near as it can, when its thing is behind it', () => {
    const free = { x: 24, y: 24, width: 852, height: 672 }, seen = { ...free, width: 1232 }, thing = { x: 1100, y: 500, r: 40 };
    const line = place({ free, seen, taken: [], thing: [thing] });
    expect(line.x + line.width).toBeGreaterThan(free.x + free.width - 13);
    expect(line.x + line.width).toBeLessThanOrEqual(free.x + free.width);
    expect(line.y).toBeLessThan(thing.y);
    expect(line.y + line.height).toBeGreaterThan(thing.y - thing.r);
    expect(line.lean).toBe(1);
  });

  it('stays where it is when it is placed again, and follows its thing when the menu moves the picture', () => {
    // Below the bright cloud there would be room that touches nothing.
    const heart = [{ x: 206, y: 458, r: 105 }], thing = { x: 240, y: 200, r: 80 };
    const first = place({ thing: [thing], heart }, [WIDE]);
    expect(gap(first, thing)).toBeLessThan(60);
    expect(place({ thing: [thing], heart, from: first }, [WIDE])).toEqual(first);
    expect(place({ thing: [{ ...thing, x: 246 }], heart, from: first }, [WIDE])).toEqual(first);
    const moved = { x: 240, y: 560, r: 60 };
    expect(gap(place({ thing: [moved], from: first }, [WIDE]), moved)).toBeLessThan(60);
  });

  it('touches as little as it can where it fits nowhere, and rather what is not there yet', () => {
    const free = { x: 24, y: 24, width: 300, height: 250 }, size = { width: 280, height: 150 };
    const label = { x: 80, y: 260, width: 160, height: 40 }, button = { x: 20, y: 200, width: 300, height: 100 };
    const line = place({ free, taken: [READOUTS, label, { ...button, maybe: true }] }, [size]);
    expect(line.y).toBeGreaterThanOrEqual(READOUTS.height);
    expect(line.y + line.height).toBeLessThanOrEqual(label.y);
  });

  it('stays as long as all of it is in the free part and it touches nothing', () => {
    const line = { x: 600, y: 300, ...WIDE }, wheel = { x: 1204, y: 0, width: 76, height: 76 }, number = { x: 1050, y: 570, width: 230, height: 150 };
    const free = { x: 24, y: 24, width: 1232, height: 672 }, besideColumn = { ...free, width: 852 };
    const aside = (t: Box) => ({ ...t, x: t.x - 380 });
    expect(staysAt(line, { free, taken: [wheel, number] })).toBe(300);
    expect(staysAt(line, { free: besideColumn, taken: [aside(wheel), aside(number)] })).toBe(null);
    expect(staysAt({ ...line, x: 500 }, { free: besideColumn, taken: [aside(wheel), aside(number)] })).toBe(300);
    expect(staysAt({ ...line, x: 500, y: 560 }, { free: besideColumn, taken: [aside(wheel), aside(number)] })).toBe(null);
  });

  it('goes a little down for numbers that have become larger, and not across the picture', () => {
    // A phone of 800 x 360 held sideways: the column has closed.
    const free = { x: 24, y: 24, width: 752, height: 312 }, numbers = { x: -8, y: 10, width: 380, height: 74 }, line = { x: 24, y: 72, ...WIDE };
    expect(staysAt(line, { free, taken: [numbers] })).toBe(84);
    expect(staysAt(line, { free, taken: [{ ...numbers, height: 120 }] })).toBe(null);
    // Consolidate comes under it: up a little.
    expect(staysAt({ ...line, y: 170 }, { free, taken: [{ x: 0, y: 250, width: 300, height: 90 }] })).toBe(160);
  });

  it('leans toward its thing', () => {
    const wide = { free: { x: 24, y: 24, width: 1232, height: 500 }, taken: [], heart: [] };
    const beside = (x: number, blocked: number) => place({ ...wide, thing: [{ x, y: 270, r: 240 }], heart: [{ x: blocked, y: 270, r: 200 }] }).lean;
    expect(beside(300, -200)).toBe(0);
    expect(beside(980, 1500)).toBe(1);
  });
});

describe('the lines of the two moves', () => {
  const HERE = { scale: 1, x: 0, y: 0 }, SHAPES = [[1280, 720], [1920, 1080], [1024, 768], [768, 1024], [412, 915], [360, 640]];
  /** Where a place of T6 is in the window, in pixels. */
  const seen = ({ eye, to, up, fov }: View, at: V3, width: number, height: number) => {
    const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const unit = (a: V3): V3 => { const n = Math.hypot(...a); return [a[0] / n, a[1] / n, a[2] / n]; };
    const product = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const ahead = unit(minus(to, eye)), right = unit(product(ahead, up)), high = product(right, ahead), d = minus(at, eye);
    const pixels = height / 2 / Math.tan((fov * Math.PI) / 360) / dot(d, ahead);
    return { x: width / 2 + dot(d, right) * pixels, y: height / 2 - dot(d, high) * pixels };
  };

  it('stand across the dark, between ours below and Andromeda above, as long as the arrival has its line', () => {
    for (const [width, height] of SHAPES) for (const t of [22.4, 28, 34]) {
      const line = { width: 340, height: 150 }, { y } = atSpot(spotFor('arrival', width, height, 0, HERE), line, width), view = arrive(t, width / height);
      expect(seen(view, ANDROMEDA, width, height).y).toBeLessThan(y);
      expect(seen(view, [0, 0, 0], width, height).y).toBeGreaterThan(y + line.height);
    }
  });

  it('stand beside ours on a phone and under it on a wide window, clear of the column', () => {
    for (const [width, height] of SHAPES) {
      const upright = height > width, column = upright ? 0 : 380, spot = spotFor('crossing', width, height, column, HERE);
      const line = { width: spot.widest, height: 200 }, at = atSpot(spot, line, width), ours = seen(cross(24, width / height), [0, 0, 0], width, height);
      if (upright) expect(at.x).toBeGreaterThan(ours.x);
      else expect(at.y).toBeGreaterThan(ours.y);
      expect(at.x + line.width).toBeLessThanOrEqual(width - column);
      expect(at.x).toBeGreaterThan(0);
      expect(at.y + line.height).toBeLessThan(height);
    }
  });

  it('lie not over ours on a phone held sideways, with its column open or not', () => {
    for (const [width, height] of [[915, 412], [844, 390], [800, 360], [740, 360], [667, 375]]) for (const column of [0, 300]) {
      const spot = spotFor('crossing', width, height, column, HERE);
      // In letters of 16 pt the line needs 1,100 pixels in one row, and hardly breaks more evenly than into nine tenths of a row.
      const line = { width: spot.widest, height: 1.35 * 21.3 * Math.ceil(1100 / (0.9 * spot.widest)) }, at = atSpot(spot, line, width);
      const ours = seen(cross(24, width / height), [0, 0, 0], width, height);
      expect(at.y, `${width} x ${height}, column ${column}`).toBeGreaterThan(ours.y + 0.055 * height);
      expect(at.y + line.height).toBeLessThan(height - 44);
      expect(at.x + line.width).toBeLessThanOrEqual(width - column);
    }
  });

  it('go with the picture when the list of a phone opens', () => {
    const room = { scale: 0.7, x: 62, y: 60 }, line = { width: 170, height: 176 };
    const [full, small] = [HERE, room].map((r) => { const { x, y } = atSpot(spotFor('crossing', 412, 915, 0, r), line, 412); return { x, y: y + line.height / 2 }; });
    expect(small.x).toBeCloseTo(full.x * room.scale + room.x);
    expect(small.y).toBeCloseTo(full.y * room.scale + room.y);
  });

  it('end above what stands over the open list', () => {
    const spot = spotFor('crossing', 320, 568, 0, { scale: 0.6, x: 72, y: 37 }), line = { width: 148, height: 202 };
    expect(atSpot(spot, line, 320).y + line.height).toBeGreaterThan(316);
    expect(atSpot(spot, line, 320, 316).y + line.height).toBe(316);
    expect(atSpot(spot, { ...line, height: 120 }, 320, 316)).toEqual(atSpot(spot, { ...line, height: 120 }, 320));
  });
});

describe("the line of T6's arrival, when the view rests already", () => {
  afterEach(() => {
    lookThrough(null);
    storeApi.setState({ snapshot: null });
  });
  /** Where it stands, in letters of `em` pixels, and where the galaxies are. */
  const stands = (width: number, height: number, em: number) => {
    const camera = new PerspectiveCamera(50, width / height, 0.1, 6000), upright = height > width, low = height <= 500;
    restEye('P1');
    lookFrom(camera, rest('P1', width / height));
    lookThrough({ tier: 6, camera, clock: new Clock(false), places });
    // On a wide window the column has its room from the start.
    const free = { x: 24, y: 24, width: width - 48 - (upright || low ? 0 : Math.min(380, 0.32 * width)), height: height - 48 };
    const taken = [{ x: 0, y: 0, width: upright ? width : 420, height: upright ? 105 : low ? 74 : 118 }, { x: width - 230, y: height - (low ? 60 : 150), width: 230, height: 150 }];
    const shapes = [{ width: Math.min(13 * em, free.width), height: 5.75 * em }, { width: 9.3 * em, height: 7.1 * em }];
    const around = whereabouts(ARRIVAL, width, height), { shape, x, y, lean } = placeLine(shapes, { free, seen: free, taken, ...around });
    const at = (p: Vector3) => { const { x, y } = p.clone().project(camera); return { x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height, r: 0 }; };
    // First what it must not cover of ours, then Andromeda's bright middle.
    return { line: { x, y, ...shape }, lean, kept: around.kept!.slice(0, 25), andromeda: at(ANDROMEDA_AT), triangulum: at(TRIANGULUM_AT) };
  };

  it.each([[1280, 720, 28], [1366, 768, 30], [1440, 900, 31.7], [1920, 1080, 34.7], [2560, 1080, 34.7], [3440, 1440, 34.7], [1024, 768, 22.5], [900, 700, 21.3]])('is beside Andromeda and off ours and Triangulum, %i x %i', (width, height, em) => {
    for (const bought of [{}, { 'Magellanic Clouds': 1, 'Dwarf Galaxies': 8, 'Magellanic Stream': 3 }]) {
      storeApi.setState({ snapshot: { levels: bought } as never });
      const { line, lean, kept, andromeda, triangulum } = stands(width, height, em);
      expect(line.x + line.width).toBeLessThan(andromeda.x - 0.25 * height);
      expect(lean).toBe(1);
      expect(line.y).toBeGreaterThan(118);
      for (const c of kept) expect(gap(line, c)).toBeGreaterThan(0);
      // Its last words are "There is the other.": pale Triangulum is not meant.
      expect(gap(line, triangulum)).toBeGreaterThan(0.5 * height);
    }
  });

  it.each([[915, 412], [844, 390], [740, 360], [667, 375]])('leaves the middles of the galaxies free on a phone held sideways, %i x %i', (width, height) => {
    const { line, kept, triangulum } = stands(width, height, 21.3);
    for (const c of [...kept, triangulum]) expect(gap(line, c)).toBeGreaterThan(0);
  });

  it.each([[412, 915, 27.5], [360, 640, 21.3], [320, 568, 21.3]])('is above the middle of Andromeda on a phone, %i x %i', (width, height, em) => {
    const { line, andromeda } = stands(width, height, em);
    expect(line.y + line.height).toBeLessThan(andromeda.y);
    expect(line.y).toBeGreaterThan(105);
  });

  it('has wishes of its own, which the others do not have', () => {
    stands(1280, 720, 28);
    expect(whereabouts(ARRIVAL, 1280, 720).level).toBeGreaterThan(0);
    for (const of of ['Circumgalactic Medium', 'quiet']) {
      expect(whereabouts(of, 1280, 720).level).toBeUndefined();
      expect(whereabouts(of, 1280, 720).kept!.length).toBe(whereabouts(ARRIVAL, 1280, 720).kept!.length - 2);
    }
  });
});

describe('the line of the open cluster in T2', () => {
  afterEach(() => {
    lookThrough(null);
    storeApi.setState({ snapshot: null });
    storeApi.getState().setMenuCover({ right: 0, bottom: 0 });
  });

  /** From how many of 32 directions it lies over the sun as it begins, or later while it stands, or over the cluster. */
  const covers = (width: number, height: number, bottom: number) => {
    storeApi.setState({ snapshot: { levels: { 'Binary Partner': 1, 'Open Cluster': 1 } } as never });
    storeApi.getState().setMenuCover({ right: 0, bottom });
    const camera = new PerspectiveCamera(52, width / height), framing = neighbourhoodFraming(width / height), [x, z] = framing.center!;
    const sun = (): Ball[] => [ball(SUN_IN_NEIGHBOURHOOD.position, SUN_IN_NEIGHBOURHOOD.sunRadius)];
    lookThrough({ tier: 2, camera, clock: new Clock(false), places: { ...neighbourhood, things: { ...neighbourhood.things, sun } } });
    const free = { x: 24, y: 24, width: width - 48, height: height - bottom - 48 }, under = bottom ? 106 : Math.min(120, 0.18 * height) + 52;
    const taken = [{ x: -22, y: 8, width: 211, height: 55 }, { x: -22, y: 48, width: 163, height: 65 }, { x: width / 2 - 150, y: height - bottom - under, width: 300, height: under }];
    const found = { sun: 0, later: 0, cluster: 0 };
    for (let i = 0; i < 32; i++) {
      camera.position.set(...orbitPlace(framing, (i / 16) * Math.PI));
      camera.lookAt(x, framing.lookAtY, z);
      const around = whereabouts('Open Cluster', width, height), { thing, later } = whereabouts('sun', width, height);
      const { shape, ...at } = placeLine([{ width: 277, height: 115 }, { width: 239, height: 144 }, ...(around.narrow ? [{ width: 183, height: 173 }] : [])], { free, seen: free, taken, ...around });
      if (gap({ ...at, ...shape }, thing[0]) < 0) found.sun++;
      if (later.some((c) => gap({ ...at, ...shape }, c) < 0)) found.later++;
      if (gap({ ...at, ...shape }, around.thing[0]) < -4) found.cluster++;
    }
    return found;
  };

  it.each([[390, 844, 253], [430, 932, 280], [390, 844, 0], [360, 780, 0], [390, 664, 0], [360, 640, 0]])('is off our sun and off the cluster from wherever the view looks, %i x %i with a list of %i', (width, height, bottom) => {
    expect(covers(width, height, bottom)).toEqual({ sun: 0, later: 0, cluster: 0 });
  });

  it('begins beside the sun from many sides, if the open list leaves no room above it', () => {
    for (const [width, height] of [[390, 664], [375, 667]]) {
      const { sun, cluster } = covers(width, height, 212);
      expect(sun).toBeLessThan(22);
      expect(cluster).toBe(0);
    }
  });
});
