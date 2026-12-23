// arm/armLook.ts — what the player owns → how the arm looks. PURE.
//
// Every buffer in the scene is built once at full size; owning more only moves
// the numbers below, so a purchase can never rebuild or remount anything.
// Unit-tested in src/test/engine/arm_look.test.ts.

/** 0 at level 0, 1 at `max`, most of the change early. The first level alone is
 *  worth a tenth, so a first purchase is always visible. */
export function levelCurve(level: number, half: number, max: number): number {
  if (level <= 0) return 0;
  return 0.1 + 0.9 * Math.min(1, (level / (level + half)) * ((max + half) / max));
}

/** One of the bulge's visual states. */
export interface BulgeState {
  /** Fraction of its stars lit. */
  stars: number;
  radius: number;
  /** Height over width: a flat ember rounding into a true bulge. */
  flat: number;
  /** Share of young blue light among them. */
  young: number;
  glow: number;
  /** Gas falling in toward the center. */
  inflow: number;
  /** 0 = stars circle together, 1 = orbits point every way. */
  tangle: number;
  /** Orbital pace. The finished bulge turns at 0.6 of its earlier rate. */
  pace: number;
  /** Body color, linear RGB. Older and richer in metals = redder. */
  r: number;
  g: number;
  b: number;
}

const body = (hex: number) => {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return { r: lin((hex >> 16) / 255), g: lin(((hex >> 8) & 255) / 255), b: lin((hex & 255) / 255) };
};

// One state per level, following the seven locked flavor lines: gas falls in,
// stars form, orbits crowd, the motion loses its one direction, the young stars
// become old, the metals settle, and nothing falls in any more. Level 0 is the
// quiet center every disc has.
//
// It grows in size and number, never in peak brightness: a center that glared
// would look active before Active Nucleus is bought.
export const BULGE_STATES: readonly BulgeState[] = [
  { stars: 0.12, radius: 4.6, flat: 0.42, young: 0, glow: 0.2, inflow: 0, tangle: 0, pace: 1, ...body(0xd9a870) },
  { stars: 0.24, radius: 5.6, flat: 0.42, young: 0, glow: 0.27, inflow: 1, tangle: 0, pace: 1, ...body(0xd9a870) },
  { stars: 0.38, radius: 6.7, flat: 0.44, young: 0.8, glow: 0.34, inflow: 1, tangle: 0, pace: 1, ...body(0xe0b07a) },
  { stars: 0.54, radius: 7.8, flat: 0.47, young: 1, glow: 0.41, inflow: 0.5, tangle: 0.3, pace: 1, ...body(0xe0b07a) },
  { stars: 0.68, radius: 8.8, flat: 0.56, young: 0.6, glow: 0.48, inflow: 0, tangle: 1, pace: 1, ...body(0xecbd80) },
  { stars: 0.8, radius: 9.6, flat: 0.58, young: 0.15, glow: 0.53, inflow: 0, tangle: 1, pace: 1, ...body(0xf6c286) },
  { stars: 0.92, radius: 10.3, flat: 0.6, young: 0, glow: 0.68, inflow: 0, tangle: 1, pace: 0.8, ...body(0xf0ab60) },
  { stars: 1.1, radius: 12.0, flat: 0.67, young: 0, glow: 0.9, inflow: 0, tangle: 1, pace: 0.6, ...body(0xf0ab60) },
];

export interface ArmLook {
  /** Each 0..1, by level. */
  dust: number;
  hii: number;
  motion: number;
  wave: number;
  /** Seconds between density-wave crests. */
  waveGap: number;
  /** Whole levels: one cloud each. */
  clouds: number;
  bulge: BulgeState;
  /** 0 or 1: owned or not. */
  sgrB2: number;
  globular: number;
  nucleus: number;
}

export function armLook(levels: Record<string, number>): ArmLook {
  const lvl = (name: string) => levels[name] ?? 0;
  const owned = (name: string) => (lvl(name) >= 1 ? 1 : 0);
  return {
    dust: levelCurve(lvl('Dust Lane Density'), 60, 60),
    hii: levelCurve(lvl('HII Region'), 70, 95),
    motion: levelCurve(lvl('Proper Motion'), 20, 30),
    wave: levelCurve(lvl('Spiral Density Wave'), 8, 20),
    waveGap: 8 + 6 * Math.exp(-Math.max(0, lvl('Spiral Density Wave') - 1) / 6),
    clouds: Math.min(5, Math.max(0, lvl('High-Velocity Cloud'))),
    bulge: BULGE_STATES[Math.min(BULGE_STATES.length - 1, Math.max(0, lvl('Galactic Bulge')))],
    sgrB2: owned('Sagittarius B2'),
    globular: owned('Globular Cluster'),
    nucleus: owned('Active Nucleus'),
  };
}
