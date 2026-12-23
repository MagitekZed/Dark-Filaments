// solar/progress.ts — how far each T1 purchase has come into the picture. PURE.
//
// Stackables are their level, eased; named ones run 0..1 over the seconds they take to
// arrive. What is owned the first time anyone looks was always there.

const STACKED = { wind: 'Solar Wind', belt: 'Asteroid Belt', coupling: 'Stellar Coupling', magnetosphere: 'Magnetosphere' } as const;
const NAMED = { resonance: 'Orbital Resonance', heliopause: 'Heliopause', photons: 'First Photons' } as const;
type Stacked = keyof typeof STACKED;
type Named = keyof typeof NAMED;

export interface SolarProgress extends Record<Stacked | Named, number> {
  /** 0..1, how much of the latest level is still to come. */
  rising: Record<Stacked, number>;
  /** How far out the first of the wind has got, and the gust each purchase sends. */
  windFront: number;
  gust: number;
}

export const WIND_SPEED = 0.85;
const GUST_SPEED = 2.4;
/** The wind is lost to sight before this, wherever it goes. */
export const WIND_END = 27;

/** Seconds each takes to arrive. */
const ARRIVE = { resonance: 9, heliopause: 9, photons: 9 };
const FIRST_LEVEL_SECONDS = 3;
const MORE_LEVELS_SECONDS = 1.2;

/** What keeps a purchase waiting: the upgrade sheet over the scene; or, for the shell
 *  around the Earth, the Earth being out of the picture. */
export interface Unseen {
  covered: boolean;
  earth: boolean;
}

export function stepProgress(was: SolarProgress | null, levels: Record<string, number>, unseen: Unseen, dt: number): SolarProgress {
  const next = { rising: {} } as SolarProgress;
  const step = unseen.covered ? 0 : dt;
  for (const key of Object.keys(STACKED) as Stacked[]) {
    const goal = levels[STACKED[key]] ?? 0, from = was?.[key] ?? goal;
    const waits = key === 'magnetosphere' && from === 0 && unseen.earth;
    next[key] = waits ? 0 : Math.min(goal, from + step * Math.max((goal - from) / MORE_LEVELS_SECONDS, 1 / FIRST_LEVEL_SECONDS));
    next.rising[key] = Math.min(1, goal - next[key]);
  }
  for (const key of Object.keys(NAMED) as Named[]) {
    const goal = levels[NAMED[key]] ? 1 : 0;
    next[key] = Math.min(goal, (was?.[key] ?? goal) + step / ARRIVE[key]);
  }
  const further = (from: number) => Math.min(WIND_END, from + step * GUST_SPEED);
  next.windFront = next.wind <= 0 ? 0 : was ? further(was.windFront) : WIND_END;
  // A level at rest is a whole number: one more sends the next gust.
  next.gust = !was ? WIND_END : next.wind > was.wind && Number.isInteger(was.wind) ? 0 : further(was.gust);
  return next;
}
