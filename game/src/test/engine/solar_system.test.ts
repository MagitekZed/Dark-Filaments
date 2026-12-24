// The rules behind T1's solar system: how purchases arrive in it, and the paths it draws.
import { describe, it, expect } from 'vitest';
import { startProgress, stepProgress, WIND_END, type SolarProgress } from '../../scene/components/solar/progress';
import { heliopauseRadius, NEPTUNE, neptuneAngle, PLUTO_PATH, plutoAnomaly, pointOn, roundPath } from '../../scene/components/solar/orbits';
import { FLOW, hollowRadius, windLines } from '../../scene/components/solar/magnetopause';

const SEEN = { covered: false, earth: false };
/** What `from` has become some seconds later. */
const run = (from: SolarProgress, levels: Record<string, number>, seconds: number, unseen = SEEN) => {
  const now = { ...from };
  for (let t = 0; t < seconds; t += 0.05) stepProgress(now, levels, unseen, 0.05);
  return now;
};
const NOTHING = startProgress({});

describe('stepProgress', () => {
  const OWNED = { 'Solar Wind': 7, 'Asteroid Belt': 3, Magnetosphere: 2, Heliopause: 1 };
  const THERE = { wind: 7, belt: 3, beltNext: 3, sweep: 1, magnetosphere: 2, heliopause: 1, photons: 0 };

  it('has everything in place that was owned at first look', () => {
    expect(run(startProgress(OWNED), OWNED, 0.05)).toMatchObject({ ...THERE, windFront: WIND_END, gust: WIND_END });
  });

  it('brings a purchase in over some seconds and stops at what is owned', () => {
    const soon = run(NOTHING, OWNED, 1), later = run(soon, OWNED, 15);
    expect(soon.heliopause).toBeGreaterThan(0);
    expect(soon.heliopause).toBeLessThan(0.2);
    expect(later).toMatchObject({ ...THERE, resonance: 0 });
  });

  it('holds everything back while the sheet covers the scene', () => {
    const now = run(NOTHING, OWNED, 20, { covered: true, earth: false });
    expect(now).toMatchObject({ wind: 0, belt: 0, beltNext: 0, magnetosphere: 0, heliopause: 0 });
  });

  it('raises the shell around the Earth only once the Earth is in the picture', () => {
    const away = run(NOTHING, OWNED, 20, { covered: false, earth: true });
    expect(away).toMatchObject({ wind: 7, magnetosphere: 0 });
    expect(run(away, OWNED, 1).magnetosphere).toBeGreaterThan(0);
  });

  it('has the arcs stand out while they grow, and settle after', () => {
    const grown = run(NOTHING, { 'Stellar Coupling': 1 }, 2.2);
    expect(grown.couplingNew).toBe(1);
    const settled = run(grown, { 'Stellar Coupling': 1 }, 6);
    expect(settled).toMatchObject({ coupling: 1, couplingNew: 0 });
    expect(run(settled, { 'Stellar Coupling': 2 }, 1).couplingNew).toBe(1);
    expect(startProgress({ 'Stellar Coupling': 7 }).couplingNew).toBe(0);
  });

  it('sends a gust with every level of the wind', () => {
    const settled = run(NOTHING, { 'Solar Wind': 1 }, 20);
    expect(settled.gust).toBe(WIND_END);
    expect(run(settled, { 'Solar Wind': 2 }, 1).gust).toBeLessThan(4);
  });

  it('brings rock into the belt with one sweep, however many levels it is', () => {
    const during = run(NOTHING, { 'Asteroid Belt': 2 }, 3);
    expect(during).toMatchObject({ belt: 0, beltNext: 2 });
    expect(during.sweep).toBeCloseTo(0.5, 1);
    // Bought meanwhile: it waits for a sweep of its own, a shorter one.
    const more = run(during, { 'Asteroid Belt': 3 }, 4);
    expect(more).toMatchObject({ belt: 2, beltNext: 3 });
    expect(run(more, { 'Asteroid Belt': 3 }, 2)).toMatchObject({ belt: 3, sweep: 1 });
  });

  it('empties again for a new universe', () => {
    expect(run(run(NOTHING, OWNED, 3), {}, 0.05)).toMatchObject({ wind: 0, belt: 0, beltNext: 0, sweep: 1, magnetosphere: 0, heliopause: 0 });
  });
});

const spot = () => ({ x: 0, y: 0, z: 0 });
const far = ({ x, y, z }: { x: number; y: number; z: number }) => Math.hypot(x, y, z);

describe('Neptune and Pluto', () => {
  const at = (t: number) => ({ neptune: pointOn(roundPath(NEPTUNE.radius), neptuneAngle(t), spot()), pluto: pointOn(PLUTO_PATH, plutoAnomaly(t), spot()) });
  const times = Array.from({ length: 4000 }, (_, i) => i * NEPTUNE.seconds * 3 / 1000);

  it('never meet, and are farthest from it while Pluto is inside Neptune\'s path', () => {
    let nearest = Infinity, inside = 0;
    for (const t of times) {
      const { neptune, pluto } = at(t);
      const apart = Math.hypot(neptune.x - pluto.x, neptune.y - pluto.y, neptune.z - pluto.z);
      nearest = Math.min(nearest, apart);
      if (far(pluto) < NEPTUNE.radius) {
        inside++;
        expect(apart).toBeGreaterThan(11);
      }
    }
    expect(inside).toBeGreaterThan(0);
    expect(nearest).toBeGreaterThan(2.4);
  });

  it('are back where they were after three turns of one and two of the other', () => {
    const now = at(0), later = at(NEPTUNE.seconds * 3);
    for (const world of ['neptune', 'pluto'] as const) for (const k of ['x', 'y', 'z'] as const) expect(later[world][k]).toBeCloseTo(now[world][k], 6);
  });

  it('stay inside the heliopause', () => {
    for (const t of times) {
      const { pluto } = at(t), r = far(pluto);
      expect(r * 1.03).toBeLessThan(heliopauseRadius(pluto.x / r, pluto.y / r, pluto.z / r));
    }
  });
});

describe('the wind around a magnetic field', () => {
  it('never enters the hollow', () => {
    const lines = windLines();
    for (let i = 0; i < FLOW.lines * FLOW.steps; i++) {
      const x = lines[i * 2], h = lines[i * 2 + 1];
      expect(Math.hypot(x, h)).toBeGreaterThan(0.99 * hollowRadius(Math.atan2(h, -x)));
    }
  });
});
