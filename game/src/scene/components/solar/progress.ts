// solar/progress.ts — how far each T1 purchase has come into the picture. PURE.
//
// Stackables are their level, eased; named ones run 0..1 over the seconds they take to
// arrive. The asteroid belt is its level at rest: what a purchase adds to it comes in
// with one sweep of light around it. What is owned the first time anyone looks was
// always there.

type Levels = Record<string, number>;

const EASED = [['wind', 'Solar Wind'], ['coupling', 'Stellar Coupling'], ['magnetosphere', 'Magnetosphere']] as const;
/** Seconds Orbital Resonance takes, the last of them settling (solar/FarPair.tsx). */
export const RESONANCE_SECONDS = 18;
/** Upgrade, and the seconds it takes to arrive. */
const NAMED = [['resonance', 'Orbital Resonance', RESONANCE_SECONDS], ['heliopause', 'Heliopause', 9], ['photons', 'First Photons', 9]] as const;
const BELT = 'Asteroid Belt';

export interface SolarProgress extends Record<(typeof EASED | typeof NAMED)[number][0], number> {
  /** 0..1, how much of Stellar Coupling's latest level is still to come. */
  reaching: number;
  /** 0..1, how far the arcs stand out: all the way while they grow, then less and less. */
  couplingNew: number;
  /** The belt's level before and after the sweep around it, and how far that has got. */
  belt: number;
  beltNext: number;
  sweep: number;
  /** How far out the first of the wind has got, and the gust each purchase sends. */
  windFront: number;
  gust: number;
}

export const WIND_SPEED = 0.85;
const GUST_SPEED = 2.4;
/** The wind is lost to sight before this, wherever it goes. */
export const WIND_END = 27;

const FIRST_LEVEL_SECONDS = 3;
const MORE_LEVELS_SECONDS = 1.2;
const ARCS_RISE_SECONDS = 0.5;
/** Seconds the arcs take to settle after they have grown, the first time and later. */
const FIRST_ARCS_SETTLE = 5;
const MORE_ARCS_SETTLE = 2;
const FIRST_SWEEP_SECONDS = 6;
const NEXT_SWEEP_SECONDS = 2;

/** What keeps a purchase waiting: the upgrade sheet over the scene; or, for the shell
 *  around the Earth, the Earth being out of the picture, or about to leave it. */
export interface Unseen {
  covered: boolean;
  earth: boolean;
}

export function startProgress(levels: Levels): SolarProgress {
  const level = (name: string) => levels[name] ?? 0;
  const named = (name: string) => (level(name) ? 1 : 0);
  return {
    wind: level('Solar Wind'), coupling: level('Stellar Coupling'), magnetosphere: level('Magnetosphere'), reaching: 0, couplingNew: 0,
    belt: level(BELT), beltNext: level(BELT), sweep: 1,
    resonance: named('Orbital Resonance'), heliopause: named('Heliopause'), photons: named('First Photons'),
    windFront: level('Solar Wind') ? WIND_END : 0, gust: WIND_END,
  };
}

/** Carries `now` on by dt seconds. */
export function stepProgress(now: SolarProgress, levels: Levels, unseen: Unseen, dt: number): void {
  const step = unseen.covered ? 0 : dt;
  const windBefore = now.wind, couplingBefore = now.coupling;
  for (const [key, name] of EASED) {
    const goal = levels[name] ?? 0, from = now[key];
    if (key === 'magnetosphere' && from === 0 && unseen.earth) continue;
    now[key] = Math.min(goal, from + step * Math.max((goal - from) / MORE_LEVELS_SECONDS, 1 / FIRST_LEVEL_SECONDS));
  }
  now.reaching = Math.min(1, (levels['Stellar Coupling'] ?? 0) - now.coupling);
  const standOut = now.coupling > couplingBefore ? step / ARCS_RISE_SECONDS : -step / (now.coupling > 1 ? MORE_ARCS_SETTLE : FIRST_ARCS_SETTLE);
  now.couplingNew = Math.min(1, Math.max(0, now.couplingNew + standOut));
  for (const [key, name, seconds] of NAMED) now[key] = Math.min(levels[name] ? 1 : 0, now[key] + step / seconds);

  const belt = levels[BELT] ?? 0;
  if (belt < now.beltNext) {
    now.belt = now.beltNext = belt;
    now.sweep = 1;
  } else if (now.sweep >= 1 && belt > now.belt && step > 0) {
    now.beltNext = belt;
    now.sweep = 0;
  }
  now.sweep = Math.min(1, now.sweep + step / (now.belt === 0 ? FIRST_SWEEP_SECONDS : NEXT_SWEEP_SECONDS));
  if (now.sweep >= 1) now.belt = now.beltNext;

  const out = step * GUST_SPEED;
  now.windFront = now.wind <= 0 ? 0 : Math.min(WIND_END, now.windFront + out);
  // A level at rest is a whole number: one more sends the next gust.
  now.gust = now.wind > windBefore && Number.isInteger(windBefore) ? 0 : Math.min(WIND_END, now.gust + out);
}
