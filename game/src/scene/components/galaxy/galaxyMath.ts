// galaxy/galaxyMath.ts — the shape of the T5 galaxy. PURE.
//
// Disc frame: galactic center at the origin, disc in the plane y = 0, one unit
// being 1.63 kpc. Angles are atan2(z, x). The disc turns toward decreasing angle
// and the arms wind outward toward increasing angle, so they trail.
//
// Two main arms leave the two ends of a bar. The first is T4's, curve for curve
// (galaxyArmPoint in arm/armMath.ts). The second is wound tighter near the bar and
// more open beyond it, and ends sooner: in real two-armed galaxies the pair never
// match. Two faint broken arms of young stars lie midway between them.
//
// Every curve is worked out here for the points and again in galaxyShaders.ts for
// the soft light and dust. In (ln r, angle) a logarithmic spiral is a straight
// line, which makes "how far from the arm is this?" one subtraction.

import { ARM, ARM_IN_GALAXY, galaxyArmPoint } from '../arm/armMath';

const DEG = Math.PI / 180;

/** The disc's drawn brightness falls by e every `fade` units. (True starlight falls
 *  faster, by e every 1.6; this is the same disc under one photographic exposure.)
 *  At `edge` it breaks to a steeper fall, and nothing is drawn past `end`. */
export const DISC = { fade: 2.7, edge: 5.8, edgeFade: 0.8, end: 7.5 } as const;

/** 3.6 kpc from center to tip, the Milky Way's own (Lucey 2023: about 3.5). */
export const BAR_TIP = 2.2;
const tipOnArm = galaxyArmPoint(BAR_TIP, 0, 0);
/** Aimed at where the player's arm really passes, strays included. */
export const BAR_ANGLE = Math.atan2(tipOnArm.z, tipOnArm.x);

/** Where each main arm's light fades: it starts to thin at `thins`, gone at `ends`. */
export const ARM_THINS = 4.6;
export const ARM_ENDS = [6.3, 5.9] as const;

/** The second arm: 16 degrees out to `turn`, then 21, eased over about half a unit. */
export const FAR = { inner: 16 * DEG, outer: 21 * DEG, turn: 3.4, ease: 0.045 } as const;

/** The two broken arms: where each begins and ends. Half as wide as a main arm. */
export const MINOR = [
  { from: 2.8, to: 5.2 },
  { from: 3.2, to: 4.6 },
] as const;
export const MINOR_SIGMA = 0.07;

export const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function discLight(r: number): number {
  const inner = Math.exp(-Math.min(r, DISC.edge) / DISC.fade);
  return inner * Math.exp(-Math.max(0, r - DISC.edge) / DISC.edgeFade) * (1 - smoothstep(6.4, DISC.end, r));
}

const lnTip = Math.log(BAR_TIP), lnTurn = Math.log(FAR.turn);
const cotIn = 1 / Math.tan(FAR.inner), cotOut = 1 / Math.tan(FAR.outer);

/** Angle of the second arm's centerline at ln r. */
export function farAngle(lnR: number): number {
  const past = FAR.ease * Math.log(1 + Math.exp((lnR - lnTurn) / FAR.ease));
  return BAR_ANGLE + Math.PI + (lnR - lnTip) * cotIn - past * (cotIn - cotOut);
}

const nearAngle = (lnR: number) => (lnR - Math.log(1.6)) / Math.tan(ARM.pitch);

/** Its strays, in half-widths. None at the bar, which it has to meet. */
export const farStray = (r: number): number =>
  smoothstep(2.2, 2.9, r) * (0.42 * Math.sin(r * 2.1 + 0.8) + 0.22 * Math.sin(r * 5.3));

export interface Spot { x: number; y: number; z: number }

/** A point on either main arm. @param across half-widths, + on the outer side */
export function mainArmPoint(arm: number, r: number, across: number, y: number): Spot {
  if (arm === 0) return galaxyArmPoint(r, across, y);
  const lnR = Math.log(r);
  const k = smoothstep(lnTurn - 0.08, lnTurn + 0.08, lnR);
  const pitch = FAR.inner + (FAR.outer - FAR.inner) * k;
  const d = (across + farStray(r)) * ARM.sigma;
  const rr = Math.exp(lnR + d * Math.cos(pitch));
  const a = farAngle(lnR) - d * Math.sin(pitch);
  return { x: rr * Math.cos(a), y: y * ARM.sigma * r, z: rr * Math.sin(a) };
}

/** A point on one of the two broken arms, midway between the main ones. */
export function minorArmPoint(which: number, r: number, across: number, y: number): Spot {
  const lnR = Math.log(r);
  const a = (nearAngle(lnR) + farAngle(lnR)) / 2 + which * Math.PI - across * MINOR_SIGMA * 0.34;
  const rr = Math.exp(lnR + across * MINOR_SIGMA * 0.94);
  return { x: rr * Math.cos(a), y: y * MINOR_SIGMA * r, z: rr * Math.sin(a) };
}

/** How rich the second arm is along its length: uneven, with a real gap at its kink. */
export function farDensity(r: number): number {
  const lumps = 0.62 + 0.24 * Math.sin(r * 4.3 + 0.6) + 0.16 * Math.sin(r * 9.7 + 2.2);
  return Math.max(0.12, lumps * (1 - 0.72 * Math.exp(-(((r - 3.52) / 0.17) ** 2))));
}

/** The broken arms come in three or four pieces each. */
export function minorDensity(which: number, r: number): number {
  const { from, to } = MINOR[which];
  const pieces = smoothstep(-0.25, 0.45, Math.sin((r - from) * (which ? 11.5 : 9.2) + 0.5));
  return pieces * smoothstep(from, from + 0.35, r) * (1 - smoothstep(to - 0.5, to, r));
}

/** Feathers of dust and spurs of young stars, alternating along each arm. On the
 *  player's arm they are T4's own 34, in the same places (dustPuffs in
 *  arm/armBuffers.ts). On the other they stand 0.35 units apart near the bar and
 *  0.6 near the rim, as real ones spread out with radius. Each leaves nearly square
 *  to the arm and bends back to trail; `out` and `back` set how sharply. */
export const SPUR = { near: 34, far: 35, gap: 0.1425, spread: 0.083, out: 0.55, back: 0.42 } as const;

/** Radius on the arm level with a point `m` half-widths out along spur number i.
 *  The other arm's numbers run from 14 at the rim to 37 near the bar. */
export function spurRadius(arm: number, i: number, m: number): number {
  const count = i + SPUR.out * m - SPUR.back * m * m;
  if (arm === 1) return (Math.exp(-count / SPUR.far) - SPUR.gap) / SPUR.spread;
  return radiusFromT4(ARM.sOuter + (count / SPUR.near) * (ARM.sInner - ARM.sOuter));
}

/** T4's distance along the arm for a radius here. */
export const alongT4 = (r: number): number => (ARM.r0 - r / ARM_IN_GALAXY.scale) / Math.sin(ARM.pitch);
export const radiusFromT4 = (s: number): number => (ARM.r0 - s * Math.sin(ARM.pitch)) * ARM_IN_GALAXY.scale;

// ── the old center, as blobs of light ─────────────────────────────────────────
//
// Each is [distance along the bar, sizes along / up / across, light, color], first
// as part of the round bulge and then as part of the bar. Its total light is the
// same in both: a bar is made of stars that were already there.
export interface Blob { round: readonly [number, number, number]; at: number; barred: readonly [number, number, number]; light: number; color: string }
const BULGE: readonly Blob[] = [
  { round: [0.085, 0.07, 0.085], at: 0, barred: [0.085, 0.07, 0.085], light: 0.00016, color: '#fff0d8' },
  { round: [0.28, 0.2, 0.28], at: 0, barred: [0.25, 0.16, 0.2], light: 0.001, color: '#ffe0b4' },
  { round: [0.52, 0.35, 0.52], at: 0, barred: [0.58, 0.27, 0.4], light: 0.0084, color: '#f8c88c' },
];
const BAR: readonly Blob[] = [
  [0.24, 0.2, 0.36, 0.0064, '#f3c48e'],
  [0.73, 0.18, 0.34, 0.0076, '#f3c48e'],
  [1.22, 0.13, 0.28, 0.0072, '#e8b684'],
  [1.76, 0.09, 0.21, 0.0062, '#d9a878'],
].flatMap(([x, up, across, light, color]) => [-1, 1].map((side): Blob => ({
  round: [1.05, 0.45, 1.05], at: side * (x as number), barred: [0.32, up as number, across as number], light: light as number, color: color as string,
})));
export const BLOBS: readonly Blob[] = [...BULGE, ...BAR];

// ── the bar's two dust lanes ──────────────────────────────────────────────────
//
// Gas on the bar piles up along its leading side and slides in to the nuclear
// ring. Each lane is nearly straight, then turns the corner at the tip into the
// arm's own lane. x runs along the bar toward the tip, z across it toward
// increasing angle.
const LANE: ReadonlyArray<readonly [number, number]> = [
  [0, -0.3], [0.45, -0.29], [0.9, -0.26], [1.4, -0.21], [1.85, -0.12],
];
/** Where across the arm its dust lies, half-widths. */
export const DUST_ACROSS = -0.24;
export const LANE_POINTS = 14;

/** One lane per half, as points in the disc frame from the center outward. */
export function barLane(half: number): Array<[number, number]> {
  const turn = BAR_ANGLE + half * Math.PI, c = Math.cos(turn), k = Math.sin(turn);
  const knots = LANE.map(([x, z]): [number, number] => [x * c - z * k, x * k + z * c]);
  for (const r of [2.33, 2.5, 2.75]) {
    const p = mainArmPoint(half, r, DUST_ACROSS, 0);
    knots.push([p.x, p.z]);
  }
  // Catmull-Rom through the knots.
  const at = (i: number) => knots[Math.min(knots.length - 1, Math.max(0, i))];
  return Array.from({ length: LANE_POINTS }, (_, i) => {
    const u = (i / (LANE_POINTS - 1)) * (knots.length - 1), j = Math.min(knots.length - 2, Math.floor(u)), t = u - j;
    const mix = (d: 0 | 1) => {
      const [a, b, e, f] = [at(j - 1)[d], at(j)[d], at(j + 1)[d], at(j + 2)[d]];
      return 0.5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t);
    };
    return [mix(0), mix(1)];
  });
}
