// The rules behind T1's solar system: how purchases arrive in it, and the paths it draws.
import { describe, it, expect } from 'vitest';
import { stepProgress, WIND_END, type SolarProgress } from '../../scene/components/solar/progress';
import { heliopauseRadius, NEPTUNE, neptuneAngle, PLUTO_PATH, plutoAnomaly, pointOn, roundPath } from '../../scene/components/solar/orbits';
import { FLOW, hollowRadius, windLines } from '../../scene/components/solar/magnetopause';

const SEEN = { covered: false, earth: false };
const run = (from: SolarProgress | null, levels: Record<string, number>, seconds: number, unseen = SEEN) => {
  let now = from ?? stepProgress(null, {}, SEEN, 0);
  for (let t = 0; t < seconds; t += 0.05) now = stepProgress(now, levels, unseen, 0.05);
  return now;
};

describe('stepProgress', () => {
  const OWNED = { 'Solar Wind': 7, 'Asteroid Belt': 3, Magnetosphere: 2, Heliopause: 1 };

  it('has everything in place that was owned at first look', () => {
    expect(stepProgress(null, OWNED, SEEN, 0.05)).toMatchObject({ wind: 7, belt: 3, magnetosphere: 2, heliopause: 1, photons: 0, windFront: WIND_END, gust: WIND_END });
  });

  it('brings a purchase in over some seconds and stops at what is owned', () => {
    const soon = run(null, OWNED, 1), later = run(soon, OWNED, 15);
    expect(soon.heliopause).toBeGreaterThan(0);
    expect(soon.heliopause).toBeLessThan(0.2);
    expect(later).toMatchObject({ wind: 7, belt: 3, magnetosphere: 2, heliopause: 1, resonance: 0 });
  });

  it('holds everything back while the sheet covers the scene', () => {
    const now = run(null, OWNED, 20, { covered: true, earth: false });
    expect(now).toMatchObject({ wind: 0, belt: 0, magnetosphere: 0, heliopause: 0 });
  });

  it('raises the shell around the Earth only once the Earth is in the picture', () => {
    const away = run(null, OWNED, 20, { covered: false, earth: true });
    expect(away).toMatchObject({ wind: 7, magnetosphere: 0 });
    expect(run(away, OWNED, 1).magnetosphere).toBeGreaterThan(0);
  });

  it('sends a gust with every level of the wind', () => {
    const settled = run(null, { 'Solar Wind': 1 }, 20);
    expect(settled.gust).toBe(WIND_END);
    expect(run(settled, { 'Solar Wind': 2 }, 1).gust).toBeLessThan(4);
  });

  it('empties again for a new universe', () => {
    expect(run(run(null, OWNED, 20), {}, 0.05)).toMatchObject({ wind: 0, belt: 0, magnetosphere: 0, heliopause: 0 });
  });
});

describe('Neptune and Pluto', () => {
  const at = (t: number) => ({ neptune: pointOn(roundPath(NEPTUNE.radius), neptuneAngle(t)), pluto: pointOn(PLUTO_PATH, plutoAnomaly(t)) });
  const times = Array.from({ length: 4000 }, (_, i) => i * NEPTUNE.seconds * 3 / 1000);

  it('never meet, and are farthest from it while Pluto is inside Neptune\'s path', () => {
    let nearest = Infinity, inside = 0;
    for (const t of times) {
      const { neptune, pluto } = at(t);
      const apart = Math.hypot(...neptune.map((v, k) => v - pluto[k]));
      nearest = Math.min(nearest, apart);
      if (Math.hypot(...pluto) < NEPTUNE.radius) {
        inside++;
        expect(apart).toBeGreaterThan(11);
      }
    }
    expect(inside).toBeGreaterThan(0);
    expect(nearest).toBeGreaterThan(2.4);
  });

  it('are back where they were after three turns of one and two of the other', () => {
    const now = at(0), later = at(NEPTUNE.seconds * 3);
    for (const world of ['neptune', 'pluto'] as const) now[world].forEach((v, k) => expect(later[world][k]).toBeCloseTo(v, 6));
  });

  it('stay inside the heliopause', () => {
    for (const t of times) {
      const { pluto } = at(t), r = Math.hypot(...pluto);
      expect(r * 1.03).toBeLessThan(heliopauseRadius(pluto[0] / r, pluto[1] / r, pluto[2] / r));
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
